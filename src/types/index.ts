export type UserRole = 'admin' | 'guru' | 'siswa';

export type TeacherType = 'mapel' | 'wali_kelas' | 'bk';

export interface User {
  id: string;
  username: string;
  password?: string;
  name: string;
  role: UserRole;
  avatar?: string;
  nisn?: string; // For student/parent login
  className?: string;
  phone?: string;
  teacherType?: TeacherType;
  subject?: string;
  nip?: string;
}

export interface Student {
  id: string;
  nisn: string;
  name: string;
  className: string;
  gender: 'L' | 'P';
  parentName: string;
  parentPhone: string;
  positivePoints: number;
  negativePoints: number;
  totalPoints: number; // positive - negative
  avatar?: string;
  status: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Perlu Pembinaan' | 'Peringatan Keras';
  notes?: string;
  createdAt: string;
}

export type PointType = 'positive' | 'negative';

export interface PointCategory {
  id: string;
  name: string;
  type: PointType;
  points: number;
  category: 'Kedisiplinan' | 'Akademik' | 'Karakter & Budi Pekerti' | 'Keagamaan' | 'Sosial & Lingkungan' | 'Ketertiban' | 'Prestasi' | 'Lainnya';
  description?: string;
}

export interface PointLog {
  id: string;
  studentId: string;
  studentName: string;
  studentNisn: string;
  studentClass: string;
  categoryId?: string;
  categoryName: string;
  type: PointType;
  points: number;
  date: string;
  timestamp: number;
  notes: string;
  teacherId: string;
  teacherName: string;
  notifiedParent: boolean;
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  stock: number;
  icon: string;
  category: 'Alat Tulis' | 'Apresiasi & Piagam' | 'Fasilitas Khusus' | 'Voucher' | 'Lainnya';
}

export interface Redemption {
  id: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  rewardId: string;
  rewardTitle: string;
  pointsCost: number;
  date: string;
  timestamp: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  approvedBy?: string;
}

export interface AppSettings {
  schoolName: string;
  schoolLogo?: string; // URL / Base64 image of school logo
  npsn?: string; // Nomor Pokok Sekolah Nasional
  schoolPhone?: string;
  schoolEmail?: string;
  schoolWebsite?: string;
  academicYear: string;
  schoolAddress: string;
  principalName: string;
  principalNip?: string;
  counselorName: string; // Guru BK / Kesiswaan
  counselorNip?: string;
  warningThreshold: number; // Minimum negative points for warning status
  praiseThreshold: number; // Minimum positive points for top student
  appsScriptUrl: string; // Google Apps Script Web App URL
  sheetId: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'point_add' | 'point_deduct' | 'reward' | 'sync' | 'system';
  studentName?: string;
  points?: number;
  timestamp: number;
  read: boolean;
}
