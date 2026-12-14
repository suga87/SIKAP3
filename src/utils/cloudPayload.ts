import {
  AppSettings,
  PointCategory,
  PointLog,
  Redemption,
  Reward,
  Student,
  User,
} from '../types';

export interface SikapDefaultBundle {
  version: string;
  exportedAt: string;
  schoolName: string;
  students: Student[];
  pointCategories: PointCategory[];
  pointLogs: PointLog[];
  rewards: Reward[];
  redemptions: Redemption[];
  users: User[];
  settings: AppSettings;
}

/**
 * Split an array into deterministic chunks so Firestore documents never exceed the 1 MiB limit.
 */
export function chunkArray<T>(items: T[], chunkSize: number = 250): T[][] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const safeSize = Math.max(1, Math.floor(chunkSize));
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    chunks.push(items.slice(i, i + safeSize));
  }
  return chunks;
}

/**
 * Reconstruct an ordered array from ordered chunk arrays.
 */
export function mergeChunks<T>(chunks: T[][]): T[] {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  const result: T[] = [];
  for (const chunk of chunks) {
    if (Array.isArray(chunk)) {
      result.push(...chunk);
    }
  }
  return result;
}

/**
 * Detect whether a student list matches only the built-in 8-student demo sample.
 */
export function isDemoOnlyDataset(
  students: Student[],
  demoStudents: Student[]
): boolean {
  if (!Array.isArray(students) || students.length === 0) return true;
  if (students.length !== demoStudents.length) return false;
  const demoIds = new Set(demoStudents.map((s) => s.id));
  const demoNisns = new Set(demoStudents.map((s) => s.nisn));
  return students.every((s) => demoIds.has(s.id) && demoNisns.has(s.nisn));
}

/**
 * Guard against overwriting real local school data (e.g., 695 students in localStorage)
 * with empty or untouched demo data from a fresh cloud document.
 */
export function shouldPreserveLocalOverCloud(
  localStudents: Student[],
  cloudStudents: Student[] | undefined,
  demoStudents: Student[]
): boolean {
  const localIsDemo = isDemoOnlyDataset(localStudents, demoStudents);
  if (localIsDemo) return false;

  if (!Array.isArray(cloudStudents) || cloudStudents.length === 0) {
    return true;
  }

  const cloudIsDemo = isDemoOnlyDataset(cloudStudents, demoStudents);
  if (cloudIsDemo && localStudents.length > demoStudents.length) {
    return true;
  }

  return false;
}

/**
 * Build a clean JSON snapshot suitable for backup or bundling as default data.
 */
export function sanitizeDataForDefaultExport(payload: {
  students: Student[];
  pointCategories: PointCategory[];
  pointLogs: PointLog[];
  rewards: Reward[];
  redemptions: Redemption[];
  users: User[];
  settings: AppSettings;
}): SikapDefaultBundle {
  return {
    version: '2.0.0',
    exportedAt: new Date().toISOString(),
    schoolName: payload.settings.schoolName,
    users: payload.users,
    students: payload.students,
    pointCategories: payload.pointCategories,
    pointLogs: payload.pointLogs,
    rewards: payload.rewards,
    redemptions: payload.redemptions,
    settings: payload.settings,
  };
}

/**
 * Parse and validate a backup or default-data JSON string.
 */
export function parseBackupOrDefaultBundle(jsonStr: string): {
  success: boolean;
  message: string;
  data?: Partial<SikapDefaultBundle>;
} {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object') {
      return {
        success: false,
        message: 'Format file backup tidak valid.',
      };
    }

    // Support either full SikapDefaultBundle or { students: [...] }
    if (!Array.isArray(parsed.students)) {
      return {
        success: false,
        message: 'Format file backup tidak valid (data siswa tidak ditemukan).',
      };
    }

    return {
      success: true,
      message: `Data valid (${parsed.students.length} siswa siap dipulihkan).`,
      data: parsed as Partial<SikapDefaultBundle>,
    };
  } catch {
    return {
      success: false,
      message: 'Gagal membaca file JSON backup. Pastikan format valid.',
    };
  }
}
