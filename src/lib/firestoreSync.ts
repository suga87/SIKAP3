import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import {
  Student,
  PointCategory,
  PointLog,
  Reward,
  Redemption,
  User,
  AppSettings,
} from '../types';

export interface SikapCloudData {
  students: Student[];
  pointCategories: PointCategory[];
  pointLogs: PointLog[];
  rewards: Reward[];
  redemptions: Redemption[];
  users: User[];
  settings: AppSettings;
  updatedAt: string;
  updatedBy?: string;
}

// Single root document to hold real-time synced school data
const SIKAP_DOC_REF = doc(db, 'schools', 'sikap_primary_data');

// Track quota exceeded status to stop spamming Firestore when daily limits are hit
const QUOTA_STORAGE_KEY = 'SIKAP_FIRESTORE_QUOTA_EXCEEDED_DATE';

export function isFirestoreQuotaExceeded(): boolean {
  try {
    const recordedDate = localStorage.getItem(QUOTA_STORAGE_KEY);
    const today = new Date().toISOString().split('T')[0];
    return recordedDate === today;
  } catch {
    return false;
  }
}

export function setFirestoreQuotaExceeded(exceeded: boolean): void {
  try {
    if (exceeded) {
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem(QUOTA_STORAGE_KEY, today);
    } else {
      localStorage.removeItem(QUOTA_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

// Track in-flight write and prevent overlapping writes
let isWriting = false;
let pendingWritePayload: { data: Partial<SikapCloudData>; userLabel: string } | null = null;

/**
 * Save school data to Firebase Firestore with quota awareness and loop breaker
 */
export async function saveSikapDataToFirestore(
  data: Partial<SikapCloudData>,
  userLabel: string = 'Sistem SIKAP'
): Promise<boolean> {
  // If quota was already exceeded today, skip Firestore writes to prevent error flood
  if (isFirestoreQuotaExceeded()) {
    return false;
  }

  if (isWriting) {
    // Keep only the latest update instead of spamming Firestore write stream
    pendingWritePayload = { data, userLabel };
    return false;
  }

  isWriting = true;
  try {
    const payload = {
      ...data,
      updatedAt: new Date().toISOString(),
      updatedBy: userLabel,
    };
    await setDoc(SIKAP_DOC_REF, payload, { merge: true });
    return true;
  } catch (error: any) {
    const errorCode = error?.code || '';
    const errorMsg = error?.message || '';

    // Detect quota exhaustion (Free tier 20,000 writes per day limit)
    if (errorCode === 'resource-exhausted' || errorMsg.includes('quota') || errorMsg.includes('Quota')) {
      console.warn('[SIKAP Firestore] Kuota harian Firestore gratis tercapai. Beralih ke mode penyimpanan lokal (LocalStorage). Data tetap tersimpan aman.');
      setFirestoreQuotaExceeded(true);
      // Cancel any pending writes so we don't hammer the backend
      pendingWritePayload = null;
    } else {
      console.warn('Pemberitahuan Firestore (data tetap tersimpan di lokal):', error);
    }
    return false;
  } finally {
    isWriting = false;
    // Only process next write if quota is NOT exceeded
    if (pendingWritePayload && !isFirestoreQuotaExceeded()) {
      const next = pendingWritePayload;
      pendingWritePayload = null;
      // Execute pending update with slight pause
      setTimeout(() => {
        if (!isFirestoreQuotaExceeded()) {
          saveSikapDataToFirestore(next.data, next.userLabel);
        }
      }, 1000);
    } else {
      pendingWritePayload = null;
    }
  }
}

/**
 * Fetch one-time data from Firestore
 */
export async function fetchSikapDataFromFirestore(): Promise<SikapCloudData | null> {
  if (isFirestoreQuotaExceeded()) {
    return null;
  }

  try {
    const snap = await getDoc(SIKAP_DOC_REF);
    if (snap.exists()) {
      return snap.data() as SikapCloudData;
    }
    return null;
  } catch (error: any) {
    if (error?.code === 'resource-exhausted') {
      setFirestoreQuotaExceeded(true);
    }
    console.warn('Gagal mengambil data dari Firestore:', error);
    return null;
  }
}

/**
 * Real-time listener for Firestore changes across all devices
 */
export function subscribeToSikapData(
  onDataChanged: (cloudData: SikapCloudData) => void,
  onError?: (err: Error) => void
): () => void {
  if (isFirestoreQuotaExceeded()) {
    if (onError) {
      onError(new Error('Firestore quota exceeded for today. Using local storage.'));
    }
    return () => {};
  }

  try {
    return onSnapshot(
      SIKAP_DOC_REF,
      { includeMetadataChanges: false },
      (snapshot) => {
        // Ignore local pending writes to prevent feedback echo loops
        if (snapshot.metadata.hasPendingWrites) {
          return;
        }
        if (snapshot.exists()) {
          const data = snapshot.data() as SikapCloudData;
          onDataChanged(data);
        }
      },
      (err: any) => {
        if (err?.code === 'resource-exhausted') {
          console.warn('[SIKAP Firestore] Kuota listener Firestore tercapai. Beralih ke penyimpanan lokal.');
          setFirestoreQuotaExceeded(true);
        } else {
          console.warn('Firestore subscription status:', err);
        }
        if (onError) onError(err);
      }
    );
  } catch (err: any) {
    if (err?.code === 'resource-exhausted') {
      setFirestoreQuotaExceeded(true);
    }
    if (onError) onError(err);
    return () => {};
  }
}
