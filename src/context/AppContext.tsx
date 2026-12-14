import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Student,
  PointCategory,
  PointLog,
  Reward,
  Redemption,
  User,
  AppSettings,
  NotificationItem,
  PointType,
  TeacherType
} from '../types';
import {
  INITIAL_STUDENTS,
  INITIAL_POINT_CATEGORIES,
  INITIAL_REWARDS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
  INITIAL_LOGS
} from '../data/initialData';
import { sound } from '../utils/soundEffects';
import {
  saveSikapDataToFirestore,
  forceSaveSikapDataToFirestore,
  subscribeToSikapData,
  isFirestoreQuotaExceeded,
  SikapCloudData
} from '../lib/firestoreSync';
import {
  isDemoOnlyDataset,
  shouldPreserveLocalOverCloud,
  sanitizeDataForDefaultExport,
  parseBackupOrDefaultBundle,
} from '../utils/cloudPayload';

interface AppContextType {
  currentUser: User | null;
  users: User[];
  students: Student[];
  pointCategories: PointCategory[];
  pointLogs: PointLog[];
  rewards: Reward[];
  redemptions: Redemption[];
  settings: AppSettings;
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  activeTab: string;
  isSyncing: boolean;
  isCloudConnected: boolean;
  isQuotaExceeded: boolean;
  lastCloudSync: string | null;
  selectedStudentForAction: Student | null;

  // Actions
  setActiveTab: (tab: string) => void;
  setCurrentUser: (user: User | null) => void;
  setSelectedStudentForAction: (student: Student | null) => void;
  login: (usernameOrNisn: string, password: string, role?: 'admin' | 'guru' | 'siswa') => { success: boolean; message: string; user?: User };
  loginAs: (role: 'admin' | 'guru' | 'siswa', usernameOrNisn?: string, password?: string) => { success: boolean; message: string; user?: User };
  logout: () => void;

  // Points
  addPointLog: (params: {
    studentId: string;
    categoryId?: string;
    categoryName: string;
    points: number;
    type: PointType;
    notes: string;
  }) => { success: boolean; log: PointLog; student: Student };
  deletePointLog: (logId: string) => void;

  // Students
  addStudent: (student: Omit<Student, 'id' | 'createdAt' | 'positivePoints' | 'negativePoints' | 'totalPoints' | 'status'>) => void;
  editStudent: (id: string, updated: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  deleteStudents: (ids: string[]) => void;
  bulkImportStudents: (students: Partial<Student>[]) => void;

  // Categories / Rubrik Penilaian
  addCategory: (cat: Omit<PointCategory, 'id'>) => void;
  editCategory: (id: string, updated: Partial<PointCategory>) => void;
  deleteCategory: (id: string) => void;
  bulkImportCategories: (categories: Partial<PointCategory>[]) => void;
  resetDefaultCategories: () => void;

  // Rewards
  addReward: (reward: Omit<Reward, 'id'>) => void;
  editReward: (id: string, updated: Partial<Reward>) => void;
  deleteReward: (id: string) => void;
  bulkImportRewards: (rewards: Partial<Reward>[]) => void;
  requestRedemption: (studentId: string, rewardId: string) => { success: boolean; message: string };
  approveRedemption: (redemptionId: string, approved: boolean) => void;

  // Teachers / Users
  addTeacherUser: (user: Omit<User, 'id'>) => void;
  editTeacherUser: (id: string, updated: Partial<User>) => void;
  deleteTeacherUser: (id: string) => void;
  restoreDefaultAdmin: () => { success: boolean; message: string; user: User };

  // Settings & Sync
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  syncWithGoogleSheet: (overrideConfig?: {
    appsScriptUrl?: string;
    sheetId?: string;
    silent?: boolean;
  }) => Promise<{ success: boolean; message: string }>;
  pullFromGoogleSheet: (overrideConfig?: {
    appsScriptUrl?: string;
    sheetId?: string;
    mode?: 'replace' | 'merge';
  }) => Promise<{
    success: boolean;
    message: string;
    summary?: {
      students: number;
      logs: number;
      categories: number;
      rewards: number;
      redemptions: number;
      teachers: number;
    };
  }>;
  testAppsScriptConnection: (overrideConfig?: {
    appsScriptUrl?: string;
    sheetId?: string;
  }) => Promise<{
    success: boolean;
    message: string;
    spreadsheetName?: string;
  }>;
  backupData: () => string;
  restoreData: (jsonStr: string) => { success: boolean; message: string };
  resetToDefaultData: () => void;
  forceSyncToCloud: () => Promise<{ success: boolean; message: string; verifiedStudentCount?: number }>;

  // Notifications
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'SIKAP_APP_DATABASE_V1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load state from localStorage or initial fallback
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_USERS`);
    let loaded: User[] = saved ? JSON.parse(saved) : INITIAL_USERS;
    // Automatic safeguard: ensure at least one Administrator account always exists
    if (!loaded.some(u => u.role === 'admin')) {
      loaded = [INITIAL_USERS[0], ...loaded];
    }
    return loaded;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_CURRENT_USER`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_STUDENTS`);
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  const [pointCategories, setPointCategories] = useState<PointCategory[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_CATEGORIES`);
    return saved ? JSON.parse(saved) : INITIAL_POINT_CATEGORIES;
  });

  const [pointLogs, setPointLogs] = useState<PointLog[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_LOGS`);
    return saved ? JSON.parse(saved) : INITIAL_LOGS;
  });

  const [rewards, setRewards] = useState<Reward[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_REWARDS`);
    return saved ? JSON.parse(saved) : INITIAL_REWARDS;
  });

  const [redemptions, setRedemptions] = useState<Redemption[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_REDEMPTIONS`);
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_SETTINGS`);
    return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(!isFirestoreQuotaExceeded());
  const [isQuotaExceeded, setIsQuotaExceeded] = useState<boolean>(() => isFirestoreQuotaExceeded());
  const [lastCloudSync, setLastCloudSync] = useState<string | null>(null);
  const [selectedStudentForAction, setSelectedStudentForAction] = useState<Student | null>(null);

  // Add Notification Helper
  const pushNotification = useCallback((item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    const newNotif: NotificationItem = {
      ...item,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev.slice(0, 49)]); // Keep last 50
  }, []);

  // Track data signature to completely eliminate infinite ping-pong echo loops
  const lastSavedSignature = useRef<string>('');

  const computeSignature = useCallback((payload: {
    students?: Student[];
    pointCategories?: PointCategory[];
    pointLogs?: PointLog[];
    rewards?: Reward[];
    redemptions?: Redemption[];
    users?: User[];
    settings?: AppSettings;
  }): string => {
    const sList = payload.students || [];
    const pList = payload.pointLogs || [];
    const rList = payload.rewards || [];
    const cList = payload.pointCategories || [];
    const redList = payload.redemptions || [];
    const uList = payload.users || [];
    const school = payload.settings?.schoolName || '';
    const lastLogId = pList[0]?.id || '';
    const pointsSum = sList.reduce((acc, s) => acc + (s.positivePoints || 0) + (s.negativePoints || 0), 0);
    return `${sList.length}_${pointsSum}_${pList.length}_${lastLogId}_${rList.length}_${cList.length}_${redList.length}_${uList.length}_${school}`;
  }, []);

  // Track whether an update originated from Firestore snapshot or Apps Script pull to prevent feedback loops
  const isIncomingFromCloud = useRef(false);
  const isPullingFromSheet = useRef(false);

  // Always keep latest state accessible to async cloud callbacks without stale closures
  const latestStateRef = useRef({
    students,
    pointCategories,
    pointLogs,
    rewards,
    redemptions,
    users,
    settings,
    currentUser,
  });

  useEffect(() => {
    latestStateRef.current = {
      students,
      pointCategories,
      pointLogs,
      rewards,
      redemptions,
      users,
      settings,
      currentUser,
    };
  }, [students, pointCategories, pointLogs, rewards, redemptions, users, settings, currentUser]);

  // Firestore Real-time Synchronization across all devices
  useEffect(() => {
    let isInitialMount = true;

    // Check quota state first
    if (isFirestoreQuotaExceeded()) {
      setIsQuotaExceeded(true);
      setIsCloudConnected(false);
      return;
    }

    const unsubscribe = subscribeToSikapData(
      (cloudData: SikapCloudData) => {
        setIsCloudConnected(true);
        setIsQuotaExceeded(false);
        if (cloudData.updatedAt) {
          setLastCloudSync(cloudData.updatedAt);
        }

        const localSnapshot = latestStateRef.current;

        // Safeguard: never overwrite real local data (e.g., 695 imported students) with empty/demo cloud data
        if (shouldPreserveLocalOverCloud(localSnapshot.students, cloudData.students, INITIAL_STUDENTS)) {
          const payload: Partial<SikapCloudData> = {
            students: localSnapshot.students,
            pointCategories: localSnapshot.pointCategories,
            pointLogs: localSnapshot.pointLogs,
            rewards: localSnapshot.rewards,
            redemptions: localSnapshot.redemptions,
            users: localSnapshot.users,
            settings: localSnapshot.settings,
          };
          void saveSikapDataToFirestore(
            payload,
            localSnapshot.currentUser?.name || 'Auto-Protect Lokal'
          ).then((ok) => {
            if (ok) {
              lastSavedSignature.current = computeSignature(payload);
              setLastCloudSync(new Date().toISOString());
              pushNotification({
                title: 'Data Lokal Diamankan ke Cloud',
                message: `${localSnapshot.students.length} data siswa lokal otomatis disinkronkan permanen ke Cloud Firestore.`,
                type: 'sync',
              });
            }
          });
          isInitialMount = false;
          return;
        }

        // Set flag and record the signature of the incoming cloud data
        isIncomingFromCloud.current = true;
        lastSavedSignature.current = computeSignature({
          students: cloudData.students || [],
          pointCategories: cloudData.pointCategories || [],
          pointLogs: cloudData.pointLogs || [],
          rewards: cloudData.rewards || [],
          redemptions: cloudData.redemptions || [],
          users: cloudData.users || [],
          settings: cloudData.settings,
        });

        // Merge incoming cloud data into local states
        if (cloudData.students && Array.isArray(cloudData.students)) {
          setStudents(cloudData.students);
        }
        if (cloudData.pointCategories && Array.isArray(cloudData.pointCategories)) {
          setPointCategories(cloudData.pointCategories);
        }
        if (cloudData.pointLogs && Array.isArray(cloudData.pointLogs)) {
          setPointLogs(cloudData.pointLogs);
        }
        if (cloudData.rewards && Array.isArray(cloudData.rewards)) {
          setRewards(cloudData.rewards);
        }
        if (cloudData.redemptions && Array.isArray(cloudData.redemptions)) {
          setRedemptions(cloudData.redemptions);
        }
        if (cloudData.users && Array.isArray(cloudData.users)) {
          setUsers(cloudData.users);
        }
        if (cloudData.settings) {
          setSettings(cloudData.settings);
        }

        // Reset flag after states settle
        setTimeout(() => {
          isIncomingFromCloud.current = false;
        }, 500);

        if (!isInitialMount && cloudData.updatedBy) {
          pushNotification({
            title: 'Sinkronisasi Real-time Diterima',
            message: `Data telah diperbarui dari cloud oleh: ${cloudData.updatedBy}.`,
            type: 'sync'
          });
        }
        isInitialMount = false;
      },
      (error: any) => {
        if (error?.code === 'resource-exhausted' || error?.message?.includes('quota') || error?.message?.includes('resource-exhausted')) {
          setIsQuotaExceeded(true);
          setIsCloudConnected(false);
        } else {
          console.warn('Firestore real-time status:', error);
          setIsCloudConnected(false);
        }
      },
      () => {
        // Firestore doc doesn't exist yet: if localStorage already holds real data (e.g. 695 students), seed cloud automatically!
        setIsCloudConnected(true);
        const localSnapshot = latestStateRef.current;
        if (!isDemoOnlyDataset(localSnapshot.students, INITIAL_STUDENTS)) {
          const payload: Partial<SikapCloudData> = {
            students: localSnapshot.students,
            pointCategories: localSnapshot.pointCategories,
            pointLogs: localSnapshot.pointLogs,
            rewards: localSnapshot.rewards,
            redemptions: localSnapshot.redemptions,
            users: localSnapshot.users,
            settings: localSnapshot.settings,
          };
          void saveSikapDataToFirestore(
            payload,
            localSnapshot.currentUser?.name || 'Migrasi Data Lokal'
          ).then((ok) => {
            if (ok) {
              lastSavedSignature.current = computeSignature(payload);
              setLastCloudSync(new Date().toISOString());
              pushNotification({
                title: 'Data Lokal Berhasil Diunggah ke Cloud',
                message: `Sebanyak ${localSnapshot.students.length} data siswa dari perangkat ini kini tersimpan permanen di Cloud Firestore!`,
                type: 'sync',
              });
            }
          });
        }
        isInitialMount = false;
      }
    );

    return () => unsubscribe();
  }, [computeSignature, pushNotification]);

  // Helper to push all changes to Cloud Firestore
  const syncToCloud = useCallback(
    async (
      override?: Partial<SikapCloudData>,
      userLabel?: string
    ) => {
      // If Firestore daily quota was exceeded, skip network write (stored locally in LocalStorage)
      if (isFirestoreQuotaExceeded()) {
        setIsQuotaExceeded(true);
        setIsCloudConnected(false);
        return;
      }

      const payload: Partial<SikapCloudData> = {
        students: override?.students || students,
        pointCategories: override?.pointCategories || pointCategories,
        pointLogs: override?.pointLogs || pointLogs,
        rewards: override?.rewards || rewards,
        redemptions: override?.redemptions || redemptions,
        users: override?.users || users,
        settings: override?.settings || settings,
      };

      // Check signature: if payload is identical to last known cloud state, DO NOT write!
      const currentSignature = computeSignature(payload);
      if (currentSignature === lastSavedSignature.current) {
        return;
      }

      const success = await saveSikapDataToFirestore(
        payload,
        userLabel || currentUser?.name || 'Pengguna SIKAP'
      );

      if (success) {
        lastSavedSignature.current = currentSignature;
        setLastCloudSync(new Date().toISOString());
        setIsCloudConnected(true);
        setIsQuotaExceeded(false);
      } else {
        if (isFirestoreQuotaExceeded()) {
          setIsQuotaExceeded(true);
          setIsCloudConnected(false);
        }
      }
    },
    [students, pointCategories, pointLogs, rewards, redemptions, users, settings, currentUser, computeSignature]
  );

  // Persistence to LocalStorage
  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_USERS`, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_CURRENT_USER`, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(`${LOCAL_STORAGE_KEY}_CURRENT_USER`);
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_STUDENTS`, JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_CATEGORIES`, JSON.stringify(pointCategories));
  }, [pointCategories]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_LOGS`, JSON.stringify(pointLogs));
  }, [pointLogs]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_REWARDS`, JSON.stringify(rewards));
  }, [rewards]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_REDEMPTIONS`, JSON.stringify(redemptions));
  }, [redemptions]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_SETTINGS`, JSON.stringify(settings));
  }, [settings]);

  // Debounced auto-save to Cloud Firestore ONLY for local user edits (not snapshot echoes or untouched demo)
  const isInitialLoad = useRef(true);
  useEffect(() => {
    // Skip writing on first app load
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }
    // Skip writing if quota is already exceeded today
    if (isFirestoreQuotaExceeded()) {
      return;
    }
    // Skip writing if the state update was triggered by an incoming cloud snapshot
    if (isIncomingFromCloud.current) {
      return;
    }
    // Skip auto-writing untouched 8-student demo data
    if (
      isDemoOnlyDataset(students, INITIAL_STUDENTS) &&
      pointLogs.length === INITIAL_LOGS.length &&
      settings.schoolName === INITIAL_SETTINGS.schoolName
    ) {
      return;
    }

    const timer = setTimeout(() => {
      syncToCloud();
    }, 2500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, pointCategories, pointLogs, rewards, redemptions, settings, users]);

  // Helper to calculate student status
  const calculateStudentStatus = useCallback((positive: number, negative: number, warningThreshold: number): Student['status'] => {
    const balance = positive - negative;
    if (negative >= 60 || balance <= -40) return 'Peringatan Keras';
    if (negative >= warningThreshold || balance < 0) return 'Perlu Pembinaan';
    if (positive >= 100 && negative <= 10) return 'Sangat Baik';
    if (balance >= 30) return 'Baik';
    return 'Cukup';
  }, []);

  // Point Addition Engine
  const addPointLog = useCallback((params: {
    studentId: string;
    categoryId?: string;
    categoryName: string;
    points: number;
    type: PointType;
    notes: string;
  }) => {
    const targetStudent = students.find(s => s.id === params.studentId);
    if (!targetStudent) {
      throw new Error('Siswa tidak ditemukan');
    }

    const isPos = params.type === 'positive';
    const newPositive = targetStudent.positivePoints + (isPos ? params.points : 0);
    const newNegative = targetStudent.negativePoints + (!isPos ? params.points : 0);
    const newTotal = newPositive - newNegative;
    const newStatus = calculateStudentStatus(newPositive, newNegative, settings.warningThreshold);

    const updatedStudent: Student = {
      ...targetStudent,
      positivePoints: newPositive,
      negativePoints: newNegative,
      totalPoints: newTotal,
      status: newStatus,
    };

    const newLog: PointLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      studentId: targetStudent.id,
      studentName: targetStudent.name,
      studentNisn: targetStudent.nisn,
      studentClass: targetStudent.className,
      categoryId: params.categoryId,
      categoryName: params.categoryName,
      type: params.type,
      points: params.points,
      date: new Date().toISOString().split('T')[0],
      timestamp: Date.now(),
      notes: params.notes || (isPos ? 'Poin Prestasi' : 'Poin Pelanggaran'),
      teacherId: currentUser?.id || 'usr_guru',
      teacherName: currentUser?.name || 'Guru SIKAP',
      notifiedParent: true,
    };

    // Update students and logs
    setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s));
    setPointLogs(prev => [newLog, ...prev]);

    // Real-time sound and visual cues
    if (isPos) {
      sound.playPositiveChime();
      if (params.points >= 25) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
      pushNotification({
        title: 'Poin Prestasi Berhasil Ditambahkan (+)',
        message: `${targetStudent.name} (${targetStudent.className}) mendapatkan +${params.points} poin: "${params.categoryName}"`,
        type: 'point_add',
        studentName: targetStudent.name,
        points: params.points
      });
    } else {
      sound.playWarningChime();
      pushNotification({
        title: 'Poin Pelanggaran Tercatat (-)',
        message: `${targetStudent.name} (${targetStudent.className}) terkena -${params.points} poin: "${params.categoryName}"`,
        type: 'point_deduct',
        studentName: targetStudent.name,
        points: params.points
      });
    }

    return { success: true, log: newLog, student: updatedStudent };
  }, [students, settings.warningThreshold, currentUser, calculateStudentStatus, pushNotification]);

  const deletePointLog = useCallback((logId: string) => {
    setPointLogs(prev => {
      const logToDelete = prev.find(l => l.id === logId);
      if (!logToDelete) return prev;

      // Recalculate target student's points
      setStudents(studentList => studentList.map(s => {
        if (s.id === logToDelete.studentId) {
          let positivePoints = s.positivePoints;
          let negativePoints = s.negativePoints;
          if (logToDelete.type === 'positive') {
            positivePoints = Math.max(0, positivePoints - logToDelete.points);
          } else {
            negativePoints = Math.max(0, negativePoints - logToDelete.points);
          }
          const totalPoints = positivePoints - negativePoints;
          const status = calculateStudentStatus(positivePoints, negativePoints, settings.warningThreshold);
          return {
            ...s,
            positivePoints,
            negativePoints,
            totalPoints,
            status
          };
        }
        return s;
      }));

      return prev.filter(l => l.id !== logId);
    });

    pushNotification({
      title: 'Riwayat Poin Dibatalkan',
      message: 'Catatan poin berhasil dihapus dan akumulasi nilai siswa telah disesuaikan kembali.',
      type: 'system'
    });
  }, [calculateStudentStatus, settings.warningThreshold, pushNotification]);

  // Student CRUD
  const addStudent = useCallback((data: Omit<Student, 'id' | 'createdAt' | 'positivePoints' | 'negativePoints' | 'totalPoints' | 'status'>) => {
    const newStudent: Student = {
      ...data,
      id: `std_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      positivePoints: 0,
      negativePoints: 0,
      totalPoints: 0,
      status: 'Baik',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setStudents(prev => [newStudent, ...prev]);
    pushNotification({
      title: 'Siswa Baru Ditambahkan',
      message: `${newStudent.name} (${newStudent.className}) berhasil didaftarkan. Akun portal siswa/ortu aktif dengan NISN ${newStudent.nisn}.`,
      type: 'system',
      studentName: newStudent.name
    });
  }, [pushNotification]);

  const editStudent = useCallback((id: string, updated: Partial<Student>) => {
    setStudents(prev => prev.map(s => {
      if (s.id === id) {
        const merged = { ...s, ...updated };
        const status = calculateStudentStatus(merged.positivePoints, merged.negativePoints, settings.warningThreshold);
        return { ...merged, status };
      }
      return s;
    }));
  }, [calculateStudentStatus, settings.warningThreshold]);

  const deleteStudent = useCallback((id: string) => {
    const target = students.find(s => s.id === id);
    setStudents(prev => prev.filter(s => s.id !== id));
    if (target) {
      setPointLogs(prev => prev.filter(l => l.studentId !== id && l.studentNisn !== target.nisn));
      setRedemptions(prev => prev.filter(r => r.studentId !== id));
      pushNotification({
        title: 'Data Siswa Dihapus',
        message: `Data siswa ${target.name} telah berhasil dihapus dari sistem.`,
        type: 'system'
      });
    }
  }, [students, pushNotification]);

  const deleteStudents = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    const targets = students.filter(s => idSet.has(s.id));
    const nisnSet = new Set(targets.map(s => s.nisn));
    setStudents(prev => prev.filter(s => !idSet.has(s.id)));
    setPointLogs(prev => prev.filter(l => !idSet.has(l.studentId) && !nisnSet.has(l.studentNisn)));
    setRedemptions(prev => prev.filter(r => !idSet.has(r.studentId)));
    pushNotification({
      title: 'Data Siswa Dihapus',
      message: `${ids.length} data siswa terpilih telah dihapus dari sistem.`,
      type: 'system'
    });
  }, [students, pushNotification]);

  const bulkImportStudents = useCallback((importedList: Partial<Student>[]) => {
    const newStudents: Student[] = importedList.map(item => {
      const pos = item.positivePoints || 0;
      const neg = item.negativePoints || 0;
      const total = pos - neg;
      const status = calculateStudentStatus(pos, neg, settings.warningThreshold);

      return {
        id: item.id || `std_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        nisn: item.nisn || Math.floor(1000000000 + Math.random() * 9000000000).toString(),
        name: item.name || 'Siswa',
        className: item.className || 'X-A',
        gender: item.gender || 'L',
        parentName: item.parentName || 'Orang Tua / Wali',
        parentPhone: item.parentPhone || '081234567890',
        positivePoints: pos,
        negativePoints: neg,
        totalPoints: total,
        status: item.status || status,
        notes: item.notes || '',
        createdAt: item.createdAt || new Date().toISOString().split('T')[0],
      };
    });

    setStudents(prev => {
      // Upsert by NISN
      const map = new Map<string, Student>();
      prev.forEach(s => map.set(s.nisn, s));
      newStudents.forEach(s => map.set(s.nisn, s));
      return Array.from(map.values());
    });

    pushNotification({
      title: 'Impor Massal Excel Berhasil',
      message: `Sebanyak ${newStudents.length} data siswa berhasil dimuat dan diperbarui ke database SIKAP.`,
      type: 'system'
    });
  }, [calculateStudentStatus, settings.warningThreshold, pushNotification]);

  // Categories
  const addCategory = useCallback((cat: Omit<PointCategory, 'id'>) => {
    const newCat: PointCategory = {
      ...cat,
      id: `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    setPointCategories(prev => [...prev, newCat]);
    pushNotification({
      title: 'Kriteria Poin Ditambahkan',
      message: `"${newCat.name}" (${newCat.type === 'positive' ? '+' : '-'}${newCat.points} Poin) berhasil disimpan ke master rubrik.`,
      type: 'system'
    });
  }, [pushNotification]);

  const editCategory = useCallback((id: string, updated: Partial<PointCategory>) => {
    setPointCategories(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));
    pushNotification({
      title: 'Rubrik Penilaian Diperbarui',
      message: 'Kriteria penilaian poin berhasil diedit.',
      type: 'system'
    });
  }, [pushNotification]);

  const deleteCategory = useCallback((id: string) => {
    setPointCategories(prev => prev.filter(c => c.id !== id));
    pushNotification({
      title: 'Kriteria Penilaian Dihapus',
      message: 'Kriteria telah dihapus dari daftar rubrik penilaian poin.',
      type: 'system'
    });
  }, [pushNotification]);

  const bulkImportCategories = useCallback((importedList: Partial<PointCategory>[]) => {
    const validFields: PointCategory['category'][] = [
      'Kedisiplinan',
      'Akademik',
      'Karakter & Budi Pekerti',
      'Keagamaan',
      'Sosial & Lingkungan',
      'Ketertiban',
      'Prestasi',
      'Lainnya'
    ];

    const newCategories: PointCategory[] = importedList.map(item => {
      const cat = (validFields.includes(item.category as PointCategory['category'])
        ? item.category
        : 'Lainnya') as PointCategory['category'];

      return {
        id: item.id || `cat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: item.name || 'Kriteria Penilaian',
        type: item.type === 'negative' ? 'negative' : 'positive',
        points: Math.max(1, Number(item.points) || 10),
        category: cat,
        description: item.description || '-',
      };
    });

    setPointCategories(prev => {
      // Upsert by name
      const map = new Map<string, PointCategory>();
      prev.forEach(c => map.set(c.name.toLowerCase().trim(), c));
      newCategories.forEach(c => {
        const key = c.name.toLowerCase().trim();
        if (map.has(key)) {
          const existing = map.get(key)!;
          map.set(key, { ...existing, ...c, id: existing.id });
        } else {
          map.set(key, c);
        }
      });
      return Array.from(map.values());
    });

    pushNotification({
      title: 'Impor Rubrik Penilaian Berhasil',
      message: `Sebanyak ${newCategories.length} kriteria penilaian poin berhasil diperbarui ke master rubrik SIKAP.`,
      type: 'system'
    });
  }, [pushNotification]);

  const resetDefaultCategories = useCallback(() => {
    setPointCategories(INITIAL_POINT_CATEGORIES);
    pushNotification({
      title: 'Rubrik Penilaian Direset',
      message: 'Kriteria penilaian poin dikembalikan ke standar bawaan tata tertib sekolah.',
      type: 'system'
    });
  }, [pushNotification]);

  // Rewards
  const addReward = useCallback((reward: Omit<Reward, 'id'>) => {
    const newReward: Reward = {
      ...reward,
      id: `rew_${Date.now()}`,
    };
    setRewards(prev => [...prev, newReward]);
  }, []);

  const editReward = useCallback((id: string, updated: Partial<Reward>) => {
    setRewards(prev => prev.map(r => r.id === id ? { ...r, ...updated } : r));
  }, []);

  const deleteReward = useCallback((id: string) => {
    setRewards(prev => prev.filter(r => r.id !== id));
  }, []);

  const bulkImportRewards = useCallback((importedList: Partial<Reward>[]) => {
    const validCategories: Reward['category'][] = [
      'Alat Tulis',
      'Apresiasi & Piagam',
      'Fasilitas Khusus',
      'Voucher',
      'Lainnya'
    ];

    const newRewards: Reward[] = importedList.map(item => {
      const cat = (validCategories.includes(item.category as Reward['category'])
        ? item.category
        : 'Lainnya') as Reward['category'];

      let icon = item.icon;
      if (!icon) {
        if (cat === 'Alat Tulis') icon = 'PenTool';
        else if (cat === 'Apresiasi & Piagam') icon = 'Award';
        else if (cat === 'Fasilitas Khusus') icon = 'Coffee';
        else if (cat === 'Voucher') icon = 'BookOpen';
        else icon = 'Gift';
      }

      return {
        id: item.id || `rew_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        title: item.title || 'Hadiah',
        description: item.description || 'Tersedia untuk penukaran poin positif siswa.',
        pointsCost: Math.max(1, Number(item.pointsCost) || 50),
        stock: Math.max(0, Number(item.stock) || 10),
        category: cat,
        icon,
      };
    });

    setRewards(prev => {
      // Upsert by reward title (case-insensitive)
      const map = new Map<string, Reward>();
      prev.forEach(r => map.set(r.title.toLowerCase().trim(), r));
      newRewards.forEach(r => {
        const key = r.title.toLowerCase().trim();
        if (map.has(key)) {
          // If already exists, update properties while preserving existing ID
          const existing = map.get(key)!;
          map.set(key, { ...existing, ...r, id: existing.id });
        } else {
          map.set(key, r);
        }
      });
      return Array.from(map.values());
    });

    pushNotification({
      title: 'Impor Katalog Hadiah Berhasil',
      message: `Sebanyak ${newRewards.length} data hadiah berhasil dimuat dan diperbarui ke katalog SIKAP.`,
      type: 'system'
    });
  }, [pushNotification]);

  const requestRedemption = useCallback((studentId: string, rewardId: string) => {
    const student = students.find(s => s.id === studentId);
    const reward = rewards.find(r => r.id === rewardId);

    if (!student || !reward) return { success: false, message: 'Data tidak valid' };
    if (reward.stock <= 0) return { success: false, message: 'Stok hadiah ini sudah habis!' };
    if (student.totalPoints < reward.pointsCost) {
      return {
        success: false,
        message: `Poin tidak mencukupi. Butuh ${reward.pointsCost} poin, saldo Anda ${student.totalPoints} poin.`
      };
    }

    // Deduct student positive points / stock
    const newRedemption: Redemption = {
      id: `rdm_${Date.now()}`,
      studentId: student.id,
      studentName: student.name,
      studentClass: student.className,
      rewardId: reward.id,
      rewardTitle: reward.title,
      pointsCost: reward.pointsCost,
      date: new Date().toISOString().split('T')[0],
      timestamp: Date.now(),
      status: 'pending',
    };

    setRedemptions(prev => [newRedemption, ...prev]);
    sound.playRewardChime();

    pushNotification({
      title: 'Permintaan Tukar Hadiah Diajukan',
      message: `${student.name} mengajukan penukaran hadiah "${reward.title}" seharga ${reward.pointsCost} poin.`,
      type: 'reward',
      studentName: student.name,
    });

    return { success: true, message: 'Permintaan penukaran hadiah berhasil diajukan dan menunggu persetujuan Guru/Admin!' };
  }, [students, rewards, pushNotification]);

  const approveRedemption = useCallback((redemptionId: string, approved: boolean) => {
    const item = redemptions.find(r => r.id === redemptionId);
    if (!item) return;

    if (approved) {
      // Deduct stock and student total point
      setRewards(prev => prev.map(r => r.id === item.rewardId ? { ...r, stock: Math.max(0, r.stock - 1) } : r));
      setStudents(prev => prev.map(s => {
        if (s.id === item.studentId) {
          const newPos = Math.max(0, s.positivePoints - item.pointsCost);
          const newTotal = newPos - s.negativePoints;
          const status = calculateStudentStatus(newPos, s.negativePoints, settings.warningThreshold);
          return { ...s, positivePoints: newPos, totalPoints: newTotal, status };
        }
        return s;
      }));

      setRedemptions(prev => prev.map(r => r.id === redemptionId ? { ...r, status: 'approved', approvedBy: currentUser?.name || 'Admin' } : r));
      sound.playRewardChime();
      pushNotification({
        title: 'Penukaran Hadiah Disetujui',
        message: `Klaim hadiah "${item.rewardTitle}" untuk siswa ${item.studentName} telah disetujui!`,
        type: 'reward'
      });
    } else {
      setRedemptions(prev => prev.map(r => r.id === redemptionId ? { ...r, status: 'rejected', approvedBy: currentUser?.name || 'Admin' } : r));
      pushNotification({
        title: 'Penukaran Hadiah Ditolak',
        message: `Klaim hadiah "${item.rewardTitle}" untuk siswa ${item.studentName} ditolak.`,
        type: 'reward'
      });
    }
  }, [redemptions, currentUser?.name, calculateStudentStatus, settings.warningThreshold, pushNotification]);

  // Teachers / Users
  const addTeacherUser = useCallback((userData: Omit<User, 'id'>) => {
    const newUser: User = {
      ...userData,
      id: `usr_${Date.now()}`,
    };
    setUsers(prev => [...prev, newUser]);
    pushNotification({
      title: 'Akun Guru Berhasil Dibuat',
      message: `Akun untuk ${newUser.name} (username: ${newUser.username}) berhasil ditambahkan.`,
      type: 'system'
    });
  }, [pushNotification]);

  const editTeacherUser = useCallback((id: string, updatedData: Partial<User>) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...updatedData } : u));
    pushNotification({
      title: 'Akun Guru Diperbarui',
      message: 'Perubahan data guru berhasil disimpan.',
      type: 'system'
    });
  }, [pushNotification]);

  const deleteTeacherUser = useCallback((id: string) => {
    setUsers(prev => {
      const target = prev.find(u => u.id === id);
      if (target?.role === 'admin') {
        const adminCount = prev.filter(u => u.role === 'admin').length;
        if (adminCount <= 1) {
          pushNotification({
            title: 'Hapus Akun Ditolak',
            message: 'Akun Administrator utama tidak boleh dihapus agar Anda tidak terkunci dari sistem.',
            type: 'system'
          });
          return prev;
        }
      }
      return prev.filter(u => u.id !== id);
    });
  }, [pushNotification]);

  const restoreDefaultAdmin = useCallback((): { success: boolean; message: string; user: User } => {
    let restoredAdmin: User;
    setUsers(prev => {
      const existing = prev.find(u => u.role === 'admin' || u.username.toLowerCase() === 'admin');
      if (existing) {
        restoredAdmin = {
          ...existing,
          username: 'admin',
          password: 'admin123',
          name: existing.name || 'Administrator SIKAP',
          role: 'admin'
        };
        return prev.map(u => u.id === existing.id ? restoredAdmin : u);
      } else {
        restoredAdmin = {
          id: 'usr_admin',
          username: 'admin',
          password: 'admin123',
          name: 'Administrator SIKAP',
          role: 'admin',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          phone: '081234567890'
        };
        return [restoredAdmin, ...prev];
      }
    });

    sound.playPositiveChime();
    pushNotification({
      title: 'Akun Admin Dipulihkan',
      message: 'Kredensial Admin berhasil dipulihkan: username "admin", password "admin123".',
      type: 'system'
    });

    return {
      success: true,
      message: 'Akun Administrator berhasil dipulihkan! Gunakan username: "admin" dan password: "admin123" untuk login.',
      user: INITIAL_USERS[0]
    };
  }, [pushNotification]);

  // Settings
  const updateSettings = useCallback((newSettings: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
    pushNotification({
      title: 'Pengaturan SIKAP Diperbarui',
      message: 'Konfigurasi sekolah dan ambang batas peringatan telah disimpan.',
      type: 'system'
    });
  }, [pushNotification]);

  // Helper: Build Apps Script URL with query parameters safely
  const buildAppsScriptUrl = useCallback((baseUrl: string, params: Record<string, string>) => {
    const cleanBase = baseUrl.trim();
    const urlObj = new URL(cleanBase);
    Object.entries(params).forEach(([k, v]) => {
      if (v) urlObj.searchParams.set(k, v);
    });
    return urlObj.toString();
  }, []);

  // Helper: Parse JSON safely from Apps Script response
  const parseAppsScriptResponse = useCallback(async (res: Response) => {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      if (text.includes('accounts.google.com') || text.includes('<!DOCTYPE html') || text.includes('<html')) {
        throw new Error(
          'Respons bukan JSON. Pastikan di Apps Script Anda sudah Deploy sebagai "Aplikasi Web" dengan akses "Siapa saja (Anyone)".'
        );
      }
      throw new Error('Respons dari Google Apps Script tidak valid.');
    }
  }, []);

  // Test Connection (Ping Apps Script)
  const testAppsScriptConnection = useCallback(
    async (overrideConfig?: {
      appsScriptUrl?: string;
      sheetId?: string;
    }): Promise<{ success: boolean; message: string; spreadsheetName?: string }> => {
      const targetUrl = (overrideConfig?.appsScriptUrl ?? settings.appsScriptUrl ?? '').trim();
      const targetSheetId = (overrideConfig?.sheetId ?? settings.sheetId ?? '').trim();

      if (!targetUrl || !targetUrl.startsWith('http')) {
        return {
          success: false,
          message: 'Masukkan URL Google Apps Script Web App yang valid terlebih dahulu.'
        };
      }

      setIsSyncing(true);
      try {
        const pingUrl = buildAppsScriptUrl(targetUrl, {
          action: 'ping',
          ...(targetSheetId ? { sheetId: targetSheetId } : {})
        });
        const res = await fetch(pingUrl, { method: 'GET', redirect: 'follow' });
        const data = await parseAppsScriptResponse(res);
        setIsSyncing(false);

        if (data.status !== 'success') {
          return {
            success: false,
            message: data.message || 'Gagal terhubung ke Google Apps Script.'
          };
        }

        const c = data.counts || {};
        return {
          success: true,
          spreadsheetName: data.spreadsheetName,
          message: `Terhubung ke "${data.spreadsheetName || 'Google Sheet'}"! Isi Sheet: ${c.students ?? 0} Murid, ${c.logs ?? 0} Log Poin, ${c.categories ?? 0} Kategori, ${c.rewards ?? 0} Hadiah.`
        };
      } catch (err: any) {
        setIsSyncing(false);
        return {
          success: false,
          message: `Gagal menguji koneksi: ${err?.message || err}`
        };
      }
    },
    [settings.appsScriptUrl, settings.sheetId, buildAppsScriptUrl, parseAppsScriptResponse]
  );

  // Google Sheet & Apps Script Sync (PUSH: App -> Google Sheet)
  const syncWithGoogleSheet = useCallback(
    async (overrideConfig?: {
      appsScriptUrl?: string;
      sheetId?: string;
      silent?: boolean;
    }): Promise<{ success: boolean; message: string }> => {
      const targetUrl = (overrideConfig?.appsScriptUrl ?? settings.appsScriptUrl ?? '').trim();
      const targetSheetId = (overrideConfig?.sheetId ?? settings.sheetId ?? '').trim();

      if (!targetUrl || !targetUrl.startsWith('http')) {
        if (overrideConfig?.silent) {
          return { success: false, message: 'URL Apps Script belum diisi.' };
        }
        // Still try Firestore cloud sync when no Apps Script URL is set
        await syncToCloud();
        return {
          success: false,
          message: 'URL Google Apps Script Web App belum diatur. Buka "Setelan Google Sheets" dan tempelkan URL Web App Anda.'
        };
      }

      if (!overrideConfig?.silent) {
        setIsSyncing(true);
      }

      try {
        const payload = {
          action: 'syncAll',
          sheetId: targetSheetId,
          students,
          logs: pointLogs,
          categories: pointCategories,
          rewards,
          redemptions,
          teachers: users
            .filter(u => u.role === 'guru')
            .map(({ password: _pw, avatar: _av, ...rest }) => rest),
          timestamp: new Date().toISOString()
        };

        const res = await fetch(targetUrl, {
          method: 'POST',
          mode: 'cors',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });

        const data = await parseAppsScriptResponse(res);
        if (!overrideConfig?.silent) {
          setIsSyncing(false);
        }

        if (data.status !== 'success') {
          return {
            success: false,
            message: data.message || 'Sinkronisasi ke Google Apps Script gagal.'
          };
        }

        const syncTime = new Date().toISOString();
        setSettings(prev => ({
          ...prev,
          appsScriptUrl: targetUrl,
          sheetId: targetSheetId,
          lastSyncedAt: syncTime
        }));

        if (!overrideConfig?.silent) {
          sound.playPositiveChime();
          pushNotification({
            title: 'Sinkronisasi Google Sheet Sukses',
            message: `Seluruh data (${students.length} murid, ${pointLogs.length} log poin) berhasil dikirim ke Google Spreadsheet!`,
            type: 'sync'
          });
        }

        return {
          success: true,
          message: data.message || 'Sinkronisasi data ke Google Sheet berhasil!'
        };
      } catch (err: any) {
        if (!overrideConfig?.silent) {
          setIsSyncing(false);
        }
        return {
          success: false,
          message: `Gagal sinkron ke Apps Script: ${err?.message || err}`
        };
      }
    },
    [
      settings.appsScriptUrl,
      settings.sheetId,
      students,
      pointLogs,
      pointCategories,
      rewards,
      redemptions,
      users,
      pushNotification,
      syncToCloud,
      parseAppsScriptResponse
    ]
  );

  // Pull Data from Google Sheet via Apps Script (PULL: Google Sheet -> App)
  const pullFromGoogleSheet = useCallback(
    async (overrideConfig?: {
      appsScriptUrl?: string;
      sheetId?: string;
      mode?: 'replace' | 'merge';
    }): Promise<{
      success: boolean;
      message: string;
      summary?: {
        students: number;
        logs: number;
        categories: number;
        rewards: number;
        redemptions: number;
        teachers: number;
      };
    }> => {
      const targetUrl = (overrideConfig?.appsScriptUrl ?? settings.appsScriptUrl ?? '').trim();
      const targetSheetId = (overrideConfig?.sheetId ?? settings.sheetId ?? '').trim();
      const mode = overrideConfig?.mode || 'merge';

      if (!targetUrl || !targetUrl.startsWith('http')) {
        return {
          success: false,
          message: 'URL Google Apps Script Web App belum diatur. Masukkan URL Web App terlebih dahulu.'
        };
      }

      setIsSyncing(true);
      try {
        const pullUrl = buildAppsScriptUrl(targetUrl, {
          action: 'getData',
          ...(targetSheetId ? { sheetId: targetSheetId } : {})
        });

        const res = await fetch(pullUrl, {
          method: 'GET',
          mode: 'cors',
          redirect: 'follow'
        });

        const json = await parseAppsScriptResponse(res);
        if (json.status !== 'success' || !json.data) {
          setIsSyncing(false);
          return {
            success: false,
            message: json.message || 'Gagal menarik data dari Google Apps Script.'
          };
        }

        const raw = json.data;
        const rawStudents: any[] = Array.isArray(raw.students) ? raw.students : [];
        const rawLogs: any[] = Array.isArray(raw.logs) ? raw.logs : [];
        const rawCategories: any[] = Array.isArray(raw.categories) ? raw.categories : [];
        const rawRewards: any[] = Array.isArray(raw.rewards) ? raw.rewards : [];
        const rawRedemptions: any[] = Array.isArray(raw.redemptions) ? raw.redemptions : [];
        const rawTeachers: any[] = Array.isArray(raw.teachers) ? raw.teachers : [];

        // Normalize Students
        const pulledStudents: Student[] = rawStudents
          .filter(r => r && (r.name || r.nisn))
          .map((r, idx) => {
            const pos = Math.max(0, Number(r.positivePoints) || 0);
            const neg = Math.max(0, Number(r.negativePoints) || 0);
            const total = r.totalPoints !== undefined && r.totalPoints !== '' && !isNaN(Number(r.totalPoints))
              ? Number(r.totalPoints)
              : pos - neg;
            const nisnStr = String(r.nisn || '').trim() || `008000${1000 + idx}`;
            const rawGender = String(r.gender || 'L').toUpperCase().trim();
            const gender: 'L' | 'P' = rawGender.startsWith('P') ? 'P' : 'L';
            const computedStatus = calculateStudentStatus(pos, neg, settings.warningThreshold);
            const validStatuses: Student['status'][] = [
              'Sangat Baik',
              'Baik',
              'Cukup',
              'Perlu Pembinaan',
              'Peringatan Keras'
            ];
            const status = validStatuses.includes(r.status) ? r.status : computedStatus;

            return {
              id: String(r.id || `std_gs_${nisnStr}_${idx}`).trim(),
              nisn: nisnStr,
              name: String(r.name || 'Siswa').trim(),
              className: String(r.className || 'X-A').trim(),
              gender,
              parentName: String(r.parentName || '-').trim(),
              parentPhone: String(r.parentPhone || '').trim(),
              positivePoints: pos,
              negativePoints: neg,
              totalPoints: total,
              status,
              notes: String(r.notes || '').trim(),
              createdAt: String(r.createdAt || new Date().toISOString().split('T')[0]).trim()
            };
          });

        // Normalize Point Logs
        const pulledLogs: PointLog[] = rawLogs
          .filter(r => r && (r.studentName || r.studentNisn || r.categoryName))
          .map((r, idx) => {
            const tsNum = Number(r.timestamp);
            const parsedDateMs = r.date ? Date.parse(String(r.date)) : NaN;
            const timestamp = !isNaN(tsNum) && tsNum > 0
              ? tsNum
              : !isNaN(parsedDateMs)
              ? parsedDateMs
              : Date.now() - idx * 1000;
            const dateStr = String(r.date || new Date(timestamp).toISOString().split('T')[0]).trim();
            const rawType = String(r.type || 'positive').toLowerCase();
            const type: PointType = rawType.includes('neg') || rawType === '-' ? 'negative' : 'positive';

            return {
              id: String(r.id || `log_gs_${timestamp}_${idx}`).trim(),
              studentId: String(r.studentId || '').trim(),
              studentName: String(r.studentName || '').trim(),
              studentNisn: String(r.studentNisn || '').trim(),
              studentClass: String(r.studentClass || '').trim(),
              categoryId: r.categoryId ? String(r.categoryId).trim() : undefined,
              categoryName: String(r.categoryName || 'Pencatatan Poin').trim(),
              type,
              points: Math.max(0, Number(r.points) || 0),
              date: dateStr,
              timestamp,
              notes: String(r.notes || '').trim(),
              teacherId: String(r.teacherId || 'usr_guru1').trim(),
              teacherName: String(r.teacherName || 'Guru SIKAP').trim(),
              notifiedParent: Boolean(r.notifiedParent)
            };
          })
          .sort((a, b) => b.timestamp - a.timestamp);

        // Normalize Categories
        const validCatFields: PointCategory['category'][] = [
          'Kedisiplinan',
          'Akademik',
          'Karakter & Budi Pekerti',
          'Keagamaan',
          'Sosial & Lingkungan',
          'Ketertiban',
          'Prestasi',
          'Lainnya'
        ];
        const pulledCategories: PointCategory[] = rawCategories
          .filter(r => r && r.name)
          .map((r, idx) => {
            const rawType = String(r.type || 'positive').toLowerCase();
            const type: PointType = rawType.includes('neg') ? 'negative' : 'positive';
            const catField = validCatFields.find(
              c => c.toLowerCase() === String(r.category || '').toLowerCase()
            ) || 'Lainnya';

            return {
              id: String(r.id || `cat_gs_${idx}`).trim(),
              name: String(r.name).trim(),
              type,
              points: Math.max(1, Number(r.points) || 10),
              category: catField,
              description: String(r.description || '').trim()
            };
          });

        // Normalize Rewards
        const validRewardCats: Reward['category'][] = [
          'Alat Tulis',
          'Apresiasi & Piagam',
          'Fasilitas Khusus',
          'Voucher',
          'Lainnya'
        ];
        const pulledRewards: Reward[] = rawRewards
          .filter(r => r && r.title)
          .map((r, idx) => {
            const rCat = validRewardCats.find(
              c => c.toLowerCase() === String(r.category || '').toLowerCase()
            ) || 'Lainnya';

            return {
              id: String(r.id || `rew_gs_${idx}`).trim(),
              title: String(r.title).trim(),
              description: String(r.description || '').trim(),
              pointsCost: Math.max(1, Number(r.pointsCost) || 50),
              stock: Math.max(0, Number(r.stock) || 0),
              icon: String(r.icon || 'Gift').trim(),
              category: rCat
            };
          });

        // Normalize Redemptions
        const validStatuses: Redemption['status'][] = ['pending', 'approved', 'rejected', 'completed'];
        const pulledRedemptions: Redemption[] = rawRedemptions
          .filter(r => r && (r.studentName || r.rewardTitle))
          .map((r, idx) => {
            const tsNum = Number(r.timestamp);
            const timestamp = !isNaN(tsNum) && tsNum > 0 ? tsNum : Date.now() - idx * 1000;
            const status = validStatuses.includes(r.status) ? r.status : 'pending';

            return {
              id: String(r.id || `red_gs_${timestamp}_${idx}`).trim(),
              studentId: String(r.studentId || '').trim(),
              studentName: String(r.studentName || '').trim(),
              studentClass: String(r.studentClass || '').trim(),
              rewardId: String(r.rewardId || '').trim(),
              rewardTitle: String(r.rewardTitle || '').trim(),
              pointsCost: Math.max(0, Number(r.pointsCost) || 0),
              date: String(r.date || new Date(timestamp).toISOString().split('T')[0]).trim(),
              timestamp,
              status,
              approvedBy: r.approvedBy ? String(r.approvedBy).trim() : undefined
            };
          })
          .sort((a, b) => b.timestamp - a.timestamp);

        // Normalize Teachers
        const pulledTeachers: User[] = rawTeachers
          .filter(r => r && (r.username || r.name))
          .map((r, idx) => {
            const existing = users.find(
              u => u.id === r.id || u.username.toLowerCase() === String(r.username || '').toLowerCase()
            );
            const tType: TeacherType | undefined =
              r.teacherType === 'mapel' || r.teacherType === 'wali_kelas' || r.teacherType === 'bk'
                ? r.teacherType
                : undefined;

            return {
              id: String(r.id || existing?.id || `usr_guru_gs_${idx}`).trim(),
              username: String(r.username || `guru_${idx}`).trim(),
              password: existing?.password || 'guru123',
              name: String(r.name || 'Guru SIKAP').trim(),
              role: 'guru',
              avatar: existing?.avatar,
              teacherType: tType,
              subject: r.subject ? String(r.subject).trim() : undefined,
              className: r.className ? String(r.className).trim() : undefined,
              phone: r.phone ? String(r.phone).trim() : undefined,
              nip: r.nip ? String(r.nip).trim() : undefined
            };
          });

        const totalPulled =
          pulledStudents.length +
          pulledLogs.length +
          pulledCategories.length +
          pulledRewards.length +
          pulledRedemptions.length +
          pulledTeachers.length;

        if (totalPulled === 0) {
          setIsSyncing(false);
          return {
            success: false,
            message: `Google Sheet "${json.spreadsheetName || ''}" masih kosong (0 baris data). Gunakan tombol "Kirim ke Sheet" terlebih dahulu untuk mengisi spreadsheet.`
          };
        }

        // Prevent autoSync loop right after pulling
        isPullingFromSheet.current = true;

        if (mode === 'replace') {
          if (pulledStudents.length > 0 || rawStudents.length > 0) {
            setStudents(pulledStudents);
          }
          if (pulledLogs.length > 0 || rawLogs.length > 0) {
            setPointLogs(pulledLogs);
          }
          if (pulledCategories.length > 0) {
            setPointCategories(pulledCategories);
          }
          if (pulledRewards.length > 0) {
            setRewards(pulledRewards);
          }
          if (pulledRedemptions.length > 0 || rawRedemptions.length > 0) {
            setRedemptions(pulledRedemptions);
          }
          if (pulledTeachers.length > 0) {
            setUsers(prev => {
              const admins = prev.filter(u => u.role === 'admin');
              return [...admins, ...pulledTeachers];
            });
          }
        } else {
          // Merge mode (match by id or nisn/username)
          if (pulledStudents.length > 0) {
            setStudents(prev => {
              const merged = [...prev];
              pulledStudents.forEach(ps => {
                const idx = merged.findIndex(m => m.id === ps.id || m.nisn === ps.nisn);
                if (idx >= 0) {
                  merged[idx] = { ...merged[idx], ...ps, avatar: merged[idx].avatar };
                } else {
                  merged.push(ps);
                }
              });
              return merged;
            });
          }
          if (pulledLogs.length > 0) {
            setPointLogs(prev => {
              const map = new Map<string, PointLog>();
              prev.forEach(l => map.set(l.id, l));
              pulledLogs.forEach(pl => map.set(pl.id, pl));
              return Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
            });
          }
          if (pulledCategories.length > 0) {
            setPointCategories(prev => {
              const merged = [...prev];
              pulledCategories.forEach(pc => {
                const idx = merged.findIndex(
                  m => m.id === pc.id || m.name.toLowerCase() === pc.name.toLowerCase()
                );
                if (idx >= 0) merged[idx] = pc;
                else merged.push(pc);
              });
              return merged;
            });
          }
          if (pulledRewards.length > 0) {
            setRewards(prev => {
              const merged = [...prev];
              pulledRewards.forEach(pr => {
                const idx = merged.findIndex(
                  m => m.id === pr.id || m.title.toLowerCase() === pr.title.toLowerCase()
                );
                if (idx >= 0) merged[idx] = pr;
                else merged.push(pr);
              });
              return merged;
            });
          }
          if (pulledRedemptions.length > 0) {
            setRedemptions(prev => {
              const map = new Map<string, Redemption>();
              prev.forEach(r => map.set(r.id, r));
              pulledRedemptions.forEach(pr => map.set(pr.id, pr));
              return Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
            });
          }
          if (pulledTeachers.length > 0) {
            setUsers(prev => {
              const merged = [...prev];
              pulledTeachers.forEach(pt => {
                const idx = merged.findIndex(
                  m => m.role === 'guru' && (m.id === pt.id || m.username.toLowerCase() === pt.username.toLowerCase())
                );
                if (idx >= 0) merged[idx] = { ...merged[idx], ...pt };
                else merged.push(pt);
              });
              return merged;
            });
          }
        }

        const syncTime = new Date().toISOString();
        setSettings(prev => ({
          ...prev,
          appsScriptUrl: targetUrl,
          sheetId: targetSheetId,
          lastSyncedAt: syncTime
        }));

        setTimeout(() => {
          isPullingFromSheet.current = false;
        }, 1200);

        setIsSyncing(false);
        sound.playPositiveChime();

        const summary = {
          students: pulledStudents.length,
          logs: pulledLogs.length,
          categories: pulledCategories.length,
          rewards: pulledRewards.length,
          redemptions: pulledRedemptions.length,
          teachers: pulledTeachers.length
        };

        pushNotification({
          title: 'Tarik Data Google Sheet Berhasil',
          message: `Berhasil menarik ${summary.students} murid, ${summary.logs} log poin, ${summary.categories} kategori, ${summary.rewards} hadiah (${mode === 'replace' ? 'Timpa Lokal' : 'Gabung'}).`,
          type: 'sync'
        });

        return {
          success: true,
          summary,
          message: `Berhasil menarik data dari "${json.spreadsheetName || 'Google Sheet'}" (${summary.students} Murid, ${summary.logs} Log Poin, ${summary.categories} Kategori, ${summary.rewards} Hadiah).`
        };
      } catch (err: any) {
        isPullingFromSheet.current = false;
        setIsSyncing(false);
        return {
          success: false,
          message: `Gagal menarik data dari Apps Script: ${err?.message || err}`
        };
      }
    },
    [
      settings.appsScriptUrl,
      settings.sheetId,
      settings.warningThreshold,
      users,
      buildAppsScriptUrl,
      parseAppsScriptResponse,
      calculateStudentStatus,
      pushNotification
    ]
  );

  // Auto-sync to Google Apps Script when enabled
  const isFirstAutoSyncMount = useRef(true);
  useEffect(() => {
    if (isFirstAutoSyncMount.current) {
      isFirstAutoSyncMount.current = false;
      return;
    }
    if (!settings.autoSync || !settings.appsScriptUrl || !settings.appsScriptUrl.startsWith('http')) {
      return;
    }
    if (isIncomingFromCloud.current || isPullingFromSheet.current) {
      return;
    }
    const timer = setTimeout(() => {
      syncWithGoogleSheet({ silent: true });
    }, 3500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, pointLogs, pointCategories, rewards, redemptions, settings.autoSync, settings.appsScriptUrl]);

  // Backup & Restore
  const backupData = useCallback((): string => {
    const backupObj = sanitizeDataForDefaultExport({
      users,
      students,
      pointCategories,
      pointLogs,
      rewards,
      redemptions,
      settings,
    });
    return JSON.stringify(backupObj, null, 2);
  }, [users, students, pointCategories, pointLogs, rewards, redemptions, settings]);

  const restoreData = useCallback((jsonStr: string): { success: boolean; message: string } => {
    const parsed = parseBackupOrDefaultBundle(jsonStr);
    if (!parsed.success || !parsed.data) {
      return { success: false, message: parsed.message };
    }

    const data = parsed.data;
    const nextUsers = data.users || users;
    const nextStudents = data.students || students;
    const nextCategories = data.pointCategories || pointCategories;
    const nextLogs = data.pointLogs || pointLogs;
    const nextRewards = data.rewards || rewards;
    const nextRedemptions = data.redemptions || redemptions;
    const nextSettings = data.settings || settings;

    if (data.users) setUsers(data.users);
    if (data.students) setStudents(data.students);
    if (data.pointCategories) setPointCategories(data.pointCategories);
    if (data.pointLogs) setPointLogs(data.pointLogs);
    if (data.rewards) setRewards(data.rewards);
    if (data.redemptions) setRedemptions(data.redemptions);
    if (data.settings) setSettings(data.settings);

    // Immediately persist restored data to Cloud Firestore so it survives across hosted URLs
    void syncToCloud(
      {
        users: nextUsers,
        students: nextStudents,
        pointCategories: nextCategories,
        pointLogs: nextLogs,
        rewards: nextRewards,
        redemptions: nextRedemptions,
        settings: nextSettings,
      },
      currentUser?.name || 'Restore Database'
    );

    sound.playPositiveChime();
    pushNotification({
      title: 'Restore Database Berhasil',
      message: `Sebanyak ${nextStudents.length} data siswa berhasil dipulihkan dan disinkronkan.`,
      type: 'system'
    });

    return { success: true, message: `Data SIKAP (${nextStudents.length} siswa) berhasil dipulihkan & disimpan permanen!` };
  }, [users, students, pointCategories, pointLogs, rewards, redemptions, settings, currentUser?.name, syncToCloud, pushNotification]);

  const forceSyncToCloud = useCallback(async () => {
    setIsSyncing(true);
    const snap = latestStateRef.current;
    const payload: SikapCloudData = {
      students: snap.students,
      pointCategories: snap.pointCategories,
      pointLogs: snap.pointLogs,
      rewards: snap.rewards,
      redemptions: snap.redemptions,
      users: snap.users,
      settings: snap.settings,
      updatedAt: new Date().toISOString(),
      updatedBy: snap.currentUser?.name || 'Admin SIKAP',
    };

    const res = await forceSaveSikapDataToFirestore(payload, snap.currentUser?.name || 'Admin SIKAP');
    setIsSyncing(false);

    if (res.success) {
      lastSavedSignature.current = computeSignature(payload);
      setLastCloudSync(new Date().toISOString());
      setIsCloudConnected(true);
      setIsQuotaExceeded(false);
      sound.playPositiveChime();
      pushNotification({
        title: 'Data Tersimpan Permanen di Cloud',
        message: res.message,
        type: 'sync',
      });
    } else if (isFirestoreQuotaExceeded()) {
      setIsQuotaExceeded(true);
      setIsCloudConnected(false);
    }

    return res;
  }, [computeSignature, pushNotification]);

  const resetToDefaultData = useCallback(() => {
    setUsers(INITIAL_USERS);
    setCurrentUser(INITIAL_USERS[0]);
    setStudents(INITIAL_STUDENTS);
    setPointCategories(INITIAL_POINT_CATEGORIES);
    setPointLogs(INITIAL_LOGS);
    setRewards(INITIAL_REWARDS);
    setRedemptions([]);
    setSettings(INITIAL_SETTINGS);
    setActiveTab('dashboard');

    pushNotification({
      title: 'Database Di-reset',
      message: 'Data aplikasi telah dikembalikan ke pengaturan awal standar.',
      type: 'system'
    });
  }, [pushNotification]);

  // Login Engine with strict Username & Password validation
  const loginAs = useCallback((role: 'admin' | 'guru' | 'siswa', usernameOrNisn?: string, password?: string) => {
    const inputUser = (usernameOrNisn || '').trim();
    const inputPass = (password || '').trim();

    if (!inputUser) {
      return {
        success: false,
        message: role === 'siswa' ? 'Silakan masukkan NISN Siswa.' : `Silakan masukkan Username ${role === 'admin' ? 'Admin' : 'Guru'}.`
      };
    }

    if (!inputPass) {
      return {
        success: false,
        message: 'Silakan masukkan Password / Kata Sandi Anda.'
      };
    }

    if (role === 'admin') {
      let adminUser = users.find(u => u.role === 'admin' && u.username.toLowerCase() === inputUser.toLowerCase());
      
      // If admin was deleted or not found but user inputs 'admin', auto-restore it!
      if (!adminUser && inputUser.toLowerCase() === 'admin') {
        adminUser = INITIAL_USERS[0];
        setUsers(prev => [INITIAL_USERS[0], ...prev.filter(u => u.id !== INITIAL_USERS[0].id)]);
      }

      if (!adminUser) {
        return {
          success: false,
          message: `Username Admin "${inputUser}" tidak ditemukan di sistem. Klik tombol "Pulihkan Akun Admin" di bawah jika akun terhapus.`
        };
      }

      const expectedPass = adminUser.password || 'admin123';
      if (inputPass !== expectedPass) {
        return {
          success: false,
          message: 'Password Administrator salah! Silakan periksa kembali kata sandi Anda.'
        };
      }

      setCurrentUser(adminUser);
      setActiveTab('dashboard');
      sound.playPositiveChime();
      pushNotification({
        title: 'Login Berhasil',
        message: `Selamat datang kembali, ${adminUser.name}!`,
        type: 'system'
      });
      return { success: true, message: `Selamat datang, ${adminUser.name}!`, user: adminUser };
    }

    if (role === 'guru') {
      const teacher = users.find(u => u.role === 'guru' && u.username.toLowerCase() === inputUser.toLowerCase());

      if (!teacher) {
        return {
          success: false,
          message: `Akun Guru dengan username "${inputUser}" tidak ditemukan di sistem.`
        };
      }

      const expectedPass = teacher.password || 'guru123';
      if (inputPass !== expectedPass) {
        return {
          success: false,
          message: `Password salah untuk akun Guru @${teacher.username}. Silakan periksa kembali kata sandi Anda.`
        };
      }

      setCurrentUser(teacher);
      setActiveTab('input'); // Guru directs straight to point input interface
      sound.playPositiveChime();
      pushNotification({
        title: 'Login Guru Berhasil',
        message: `Selamat datang kembali, ${teacher.name}!`,
        type: 'system'
      });
      return { success: true, message: `Selamat datang, ${teacher.name}!`, user: teacher };
    }

    if (role === 'siswa') {
      const student = students.find(s => s.nisn === inputUser);
      if (!student) {
        return {
          success: false,
          message: `Siswa dengan NISN "${inputUser}" tidak ditemukan di database sekolah.`
        };
      }

      if (inputPass !== student.nisn && inputPass !== '123456' && inputPass !== 'siswa123') {
        return {
          success: false,
          message: 'Password salah! Password default untuk Siswa/Orang Tua adalah NISN siswa.'
        };
      }

      const studentUser: User = {
        id: student.id,
        username: student.nisn,
        name: student.name,
        role: 'siswa',
        avatar: student.avatar,
        nisn: student.nisn,
        className: student.className,
        phone: student.parentPhone,
      };

      setCurrentUser(studentUser);
      setActiveTab('portal'); // Portal Siswa & Wali Murid
      sound.playPositiveChime();
      pushNotification({
        title: 'Login Portal Siswa Berhasil',
        message: `Selamat datang di Portal SIKAP, Ananda ${student.name}.`,
        type: 'system'
      });
      return { success: true, message: `Login Berhasil! Selamat datang di Portal SIKAP, Ananda ${student.name}.`, user: studentUser };
    }

    return { success: false, message: 'Role tidak dikenal' };
  }, [users, students, pushNotification]);

  // Universal Login by Username & Password
  const login = useCallback((usernameOrNisn: string, password: string, roleHint?: 'admin' | 'guru' | 'siswa') => {
    const inputUser = (usernameOrNisn || '').trim();
    const inputPass = (password || '').trim();

    if (!inputUser || !inputPass) {
      return { success: false, message: 'Harap isi Username/NISN dan Password.' };
    }

    if (roleHint) {
      return loginAs(roleHint, inputUser, inputPass);
    }

    const adminMatch = users.find(u => u.role === 'admin' && u.username.toLowerCase() === inputUser.toLowerCase());
    if (adminMatch) {
      return loginAs('admin', inputUser, inputPass);
    }

    const teacherMatch = users.find(u => u.role === 'guru' && u.username.toLowerCase() === inputUser.toLowerCase());
    if (teacherMatch) {
      return loginAs('guru', inputUser, inputPass);
    }

    const studentMatch = students.find(s => s.nisn === inputUser);
    if (studentMatch) {
      return loginAs('siswa', inputUser, inputPass);
    }

    return { success: false, message: `Akun dengan Username/NISN "${inputUser}" tidak ditemukan.` };
  }, [users, students, loginAs]);

  const logout = useCallback(() => {
    setCurrentUser(null);
    setActiveTab('dashboard');
    sound.playRewardChime();
    pushNotification({
      title: 'Logout Sesi Berhasil',
      message: 'Anda telah berhasil keluar dari akun SIKAP.',
      type: 'system'
    });
  }, [pushNotification]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadNotificationCount = useMemo(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        students,
        pointCategories,
        pointLogs,
        rewards,
        redemptions,
        settings,
        notifications,
        unreadNotificationCount,
        activeTab,
        isSyncing,
        isCloudConnected,
        isQuotaExceeded,
        lastCloudSync,
        selectedStudentForAction,
        setActiveTab,
        setCurrentUser,
        setSelectedStudentForAction,
        login,
        loginAs,
        logout,
        addPointLog,
        deletePointLog,
        addStudent,
        editStudent,
        deleteStudent,
        deleteStudents,
        bulkImportStudents,
        addCategory,
        editCategory,
        deleteCategory,
        bulkImportCategories,
        resetDefaultCategories,
        addReward,
        editReward,
        deleteReward,
        bulkImportRewards,
        requestRedemption,
        approveRedemption,
        addTeacherUser,
        editTeacherUser,
        deleteTeacherUser,
        restoreDefaultAdmin,
        updateSettings,
        syncWithGoogleSheet,
        pullFromGoogleSheet,
        testAppsScriptConnection,
        backupData,
        restoreData,
        resetToDefaultData,
        forceSyncToCloud,
        markAllNotificationsRead,
        clearNotifications,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
