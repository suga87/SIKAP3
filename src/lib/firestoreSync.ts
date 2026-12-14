import {
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  onSnapshot,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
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
import { chunkArray, mergeChunks } from '../utils/cloudPayload';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface SikapCloudData {
  schemaVersion?: number;
  students: Student[];
  pointCategories: PointCategory[];
  pointLogs: PointLog[];
  rewards: Reward[];
  redemptions: Redemption[];
  users: User[];
  settings: AppSettings;
  studentChunkCount?: number;
  logChunkCount?: number;
  studentCount?: number;
  logCount?: number;
  updatedAt: string;
  updatedBy?: string;
}

const SIKAP_DOC_PATH = 'schools/sikap_primary_data';
const SIKAP_DOC_REF = doc(db, 'schools', 'sikap_primary_data');
const STUDENT_CHUNK_SIZE = 250;
const LOG_CHUNK_SIZE = 300;
const INLINE_STUDENT_LIMIT = 100;
const INLINE_LOG_LIMIT = 150;

// Startup Firestore connection verification
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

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

function isQuotaError(error: any): boolean {
  const code = error?.code || '';
  const msg = error?.message || '';
  return (
    code === 'resource-exhausted' ||
    msg.includes('quota') ||
    msg.includes('Quota') ||
    msg.includes('resource-exhausted')
  );
}

function isPermissionError(error: any): boolean {
  const code = error?.code || '';
  const msg = error?.message || '';
  return code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
}

/**
 * Load chunked students/logs when schemaVersion >= 2, or return inline arrays for legacy schema v1.
 */
async function hydrateCloudData(raw: SikapCloudData): Promise<SikapCloudData> {
  let students = Array.isArray(raw.students) ? raw.students : [];
  let pointLogs = Array.isArray(raw.pointLogs) ? raw.pointLogs : [];

  const studentChunkCount = Number(raw.studentChunkCount || 0);
  const logChunkCount = Number(raw.logChunkCount || 0);

  if (studentChunkCount > 0) {
    const chunkReads = Array.from({ length: studentChunkCount }, (_, idx) =>
      getDoc(doc(db, 'schools', 'sikap_primary_data', 'chunks', `students_${idx}`))
    );
    const snaps = await Promise.all(chunkReads);
    const chunks: Student[][] = snaps.map((snap) =>
      snap.exists() && Array.isArray(snap.data()?.items) ? (snap.data().items as Student[]) : []
    );
    students = mergeChunks(chunks);
  }

  if (logChunkCount > 0) {
    const chunkReads = Array.from({ length: logChunkCount }, (_, idx) =>
      getDoc(doc(db, 'schools', 'sikap_primary_data', 'chunks', `logs_${idx}`))
    );
    const snaps = await Promise.all(chunkReads);
    const chunks: PointLog[][] = snaps.map((snap) =>
      snap.exists() && Array.isArray(snap.data()?.items) ? (snap.data().items as PointLog[]) : []
    );
    pointLogs = mergeChunks(chunks);
  }

  return {
    ...raw,
    students,
    pointLogs,
  };
}

/**
 * Core write routine supporting automatic chunking for 695+ students & large log histories.
 */
async function writePayloadWithChunking(
  data: Partial<SikapCloudData>,
  userLabel: string
): Promise<void> {
  const now = new Date().toISOString();
  const students = Array.isArray(data.students) ? data.students : [];
  const pointLogs = Array.isArray(data.pointLogs) ? data.pointLogs : [];

  const shouldChunkStudents = students.length > INLINE_STUDENT_LIMIT;
  const shouldChunkLogs = pointLogs.length > INLINE_LOG_LIMIT;

  const studentChunks = shouldChunkStudents ? chunkArray(students, STUDENT_CHUNK_SIZE) : [];
  const logChunks = shouldChunkLogs ? chunkArray(pointLogs, LOG_CHUNK_SIZE) : [];

  // Read existing chunk counts so we can clean up stale trailing chunks if dataset shrinks
  let prevStudentChunks = 0;
  let prevLogChunks = 0;
  try {
    const existingSnap = await getDoc(SIKAP_DOC_REF);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as SikapCloudData;
      prevStudentChunks = Number(existingData.studentChunkCount || 0);
      prevLogChunks = Number(existingData.logChunkCount || 0);
    }
  } catch {
    // Ignore pre-read error; proceed with write
  }

  // Write chunks first in batches
  if (studentChunks.length > 0 || logChunks.length > 0) {
    const batch = writeBatch(db);
    studentChunks.forEach((items, idx) => {
      const chunkRef = doc(db, 'schools', 'sikap_primary_data', 'chunks', `students_${idx}`);
      batch.set(chunkRef, {
        kind: 'students',
        chunkIndex: idx,
        items,
        updatedAt: now,
      });
    });
    logChunks.forEach((items, idx) => {
      const chunkRef = doc(db, 'schools', 'sikap_primary_data', 'chunks', `logs_${idx}`);
      batch.set(chunkRef, {
        kind: 'logs',
        chunkIndex: idx,
        items,
        updatedAt: now,
      });
    });
    await batch.commit();
  }

  // Write primary school document
  const primaryPayload: Record<string, unknown> = {
    schemaVersion: 2,
    students: shouldChunkStudents ? [] : students,
    pointLogs: shouldChunkLogs ? [] : pointLogs,
    studentChunkCount: studentChunks.length,
    logChunkCount: logChunks.length,
    studentCount: students.length,
    logCount: pointLogs.length,
    updatedAt: now,
    updatedBy: userLabel,
  };

  if (data.pointCategories !== undefined) primaryPayload.pointCategories = data.pointCategories;
  if (data.rewards !== undefined) primaryPayload.rewards = data.rewards;
  if (data.redemptions !== undefined) primaryPayload.redemptions = data.redemptions;
  if (data.users !== undefined) primaryPayload.users = data.users;
  if (data.settings !== undefined) primaryPayload.settings = data.settings;

  await setDoc(SIKAP_DOC_REF, primaryPayload, { merge: true });

  // Best-effort cleanup of stale extra chunk docs if count decreased
  if (prevStudentChunks > studentChunks.length) {
    for (let i = studentChunks.length; i < prevStudentChunks; i++) {
      void deleteDoc(doc(db, 'schools', 'sikap_primary_data', 'chunks', `students_${i}`)).catch(() => {});
    }
  }
  if (prevLogChunks > logChunks.length) {
    for (let i = logChunks.length; i < prevLogChunks; i++) {
      void deleteDoc(doc(db, 'schools', 'sikap_primary_data', 'chunks', `logs_${i}`)).catch(() => {});
    }
  }
}

/**
 * Save school data to Firebase Firestore with quota awareness, chunking, and loop breaker
 */
export async function saveSikapDataToFirestore(
  data: Partial<SikapCloudData>,
  userLabel: string = 'Sistem SIKAP'
): Promise<boolean> {
  if (isFirestoreQuotaExceeded()) {
    return false;
  }

  if (isWriting) {
    pendingWritePayload = { data, userLabel };
    return false;
  }

  isWriting = true;
  try {
    await writePayloadWithChunking(data, userLabel);
    return true;
  } catch (error: any) {
    if (isQuotaError(error)) {
      console.warn(
        '[SIKAP Firestore] Kuota harian Firestore gratis tercapai. Beralih ke mode penyimpanan lokal (LocalStorage). Data tetap tersimpan aman.'
      );
      setFirestoreQuotaExceeded(true);
      pendingWritePayload = null;
    } else if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.WRITE, SIKAP_DOC_PATH);
    } else {
      console.warn('Pemberitahuan Firestore (data tetap tersimpan di lokal):', error);
    }
    return false;
  } finally {
    isWriting = false;
    if (pendingWritePayload && !isFirestoreQuotaExceeded()) {
      const next = pendingWritePayload;
      pendingWritePayload = null;
      setTimeout(() => {
        if (!isFirestoreQuotaExceeded()) {
          void saveSikapDataToFirestore(next.data, next.userLabel);
        }
      }, 1000);
    } else {
      pendingWritePayload = null;
    }
  }
}

/**
 * Explicit user-triggered save & read-back verification for permanent hosting persistence.
 */
export async function forceSaveSikapDataToFirestore(
  data: SikapCloudData,
  userLabel: string = 'Admin SIKAP'
): Promise<{ success: boolean; message: string; verifiedStudentCount?: number }> {
  if (isFirestoreQuotaExceeded()) {
    return {
      success: false,
      message:
        'Kuota harian Firestore gratis sedang tercapai hari ini. Gunakan Unduh Backup JSON terlebih dahulu agar data tetap aman.',
    };
  }

  try {
    await writePayloadWithChunking(data, userLabel);
    const verified = await fetchSikapDataFromFirestore();
    const count = verified?.students?.length ?? data.students.length;
    return {
      success: true,
      verifiedStudentCount: count,
      message: `Berhasil! ${count} data siswa beserta log & pengaturan kini tersimpan permanen di Cloud Firestore dan siap di-hosting.`,
    };
  } catch (error: any) {
    if (isQuotaError(error)) {
      setFirestoreQuotaExceeded(true);
      return {
        success: false,
        message: 'Kuota harian Firestore tercapai hari ini. Data tetap aman tersimpan di browser lokal.',
      };
    }
    return {
      success: false,
      message: `Gagal menyimpan ke Cloud Firestore: ${error?.message || String(error)}`,
    };
  }
}

/**
 * Fetch one-time data from Firestore (with chunk hydration)
 */
export async function fetchSikapDataFromFirestore(): Promise<SikapCloudData | null> {
  if (isFirestoreQuotaExceeded()) {
    return null;
  }

  try {
    const snap = await getDoc(SIKAP_DOC_REF);
    if (snap.exists()) {
      return await hydrateCloudData(snap.data() as SikapCloudData);
    }
    return null;
  } catch (error: any) {
    if (isQuotaError(error)) {
      setFirestoreQuotaExceeded(true);
    } else if (isPermissionError(error)) {
      handleFirestoreError(error, OperationType.GET, SIKAP_DOC_PATH);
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
  onError?: (err: Error) => void,
  onMissingDoc?: () => void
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
      async (snapshot) => {
        if (snapshot.metadata.hasPendingWrites) {
          return;
        }
        if (snapshot.exists()) {
          try {
            const hydrated = await hydrateCloudData(snapshot.data() as SikapCloudData);
            onDataChanged(hydrated);
          } catch (err: any) {
            if (onError) onError(err);
          }
        } else if (onMissingDoc) {
          onMissingDoc();
        }
      },
      (err: any) => {
        if (isQuotaError(err)) {
          console.warn('[SIKAP Firestore] Kuota listener Firestore tercapai. Beralih ke penyimpanan lokal.');
          setFirestoreQuotaExceeded(true);
        } else if (isPermissionError(err)) {
          try {
            handleFirestoreError(err, OperationType.GET, SIKAP_DOC_PATH);
          } catch (wrappedErr: any) {
            if (onError) onError(wrappedErr);
            return;
          }
        } else {
          console.warn('Firestore subscription status:', err);
        }
        if (onError) onError(err);
      }
    );
  } catch (err: any) {
    if (isQuotaError(err)) {
      setFirestoreQuotaExceeded(true);
    }
    if (onError) onError(err);
    return () => {};
  }
}
