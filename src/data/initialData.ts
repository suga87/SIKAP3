import { Student, PointCategory, Reward, User, AppSettings, PointLog } from '../types';
import bundledDefaultRaw from './defaultData.json';

interface BundledDefaultShape {
  enabled?: boolean;
  users?: User[];
  students?: Student[];
  pointCategories?: PointCategory[];
  pointLogs?: PointLog[];
  rewards?: Reward[];
  settings?: AppSettings;
}

const BUNDLED_DEFAULT = bundledDefaultRaw as BundledDefaultShape;
const HAS_BUNDLED_STUDENTS =
  Boolean(BUNDLED_DEFAULT?.enabled !== false) &&
  Array.isArray(BUNDLED_DEFAULT?.students) &&
  BUNDLED_DEFAULT.students.length > 0;

export const INITIAL_USERS: User[] =
  HAS_BUNDLED_STUDENTS && Array.isArray(BUNDLED_DEFAULT.users) && BUNDLED_DEFAULT.users.length > 0
    ? BUNDLED_DEFAULT.users
    : [
  {
    id: 'usr_admin',
    username: 'admin',
    password: 'admin123',
    name: 'Administrator SIKAP',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    phone: '081234567890',
  },
  {
    id: 'usr_guru1',
    username: 'guru',
    password: 'guru123',
    name: 'Bpk. Budi Santoso, S.Pd',
    role: 'guru',
    teacherType: 'wali_kelas',
    subject: 'Matematika',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    className: 'X-A',
    phone: '081298765432',
  },
  {
    id: 'usr_guru2',
    username: 'guru_bk',
    password: 'guru123',
    name: 'Ibu Ratna Dewi, S.Psi',
    role: 'guru',
    teacherType: 'bk',
    subject: 'Bimbingan Konseling',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    className: 'Semua Kelas',
    phone: '081345678901',
  },
  {
    id: 'usr_guru3',
    username: 'guru_ahmad',
    password: 'guru123',
    name: 'Bpk. Ahmad Fauzi, M.Pd',
    role: 'guru',
    teacherType: 'mapel',
    subject: 'Pendidikan Agama Islam (PAI)',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    className: 'Semua Kelas',
    phone: '081399887766',
  }
];

const DEMO_STUDENTS: Student[] = [
  {
    id: 'std_001',
    nisn: '0081234561',
    name: 'Nur Azizah',
    className: 'X-A',
    gender: 'P',
    parentName: 'H. Suryadi',
    parentPhone: '081234567801',
    positivePoints: 125,
    negativePoints: 0,
    totalPoints: 125,
    status: 'Sangat Baik',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    notes: 'Siswa aktif, rajin sholat dhuha & juara 1 lomba cerdas cermat.',
    createdAt: '2024-07-15',
  },
  {
    id: 'std_002',
    nisn: '0081234562',
    name: 'Muhammad Farhan',
    className: 'X-A',
    gender: 'L',
    parentName: 'Bambang Irawan',
    parentPhone: '081234567802',
    positivePoints: 95,
    negativePoints: 10,
    totalPoints: 85,
    status: 'Baik',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    notes: 'Ketua OSIS, aktif kegiatan pramuka.',
    createdAt: '2024-07-15',
  },
  {
    id: 'std_003',
    nisn: '0081234563',
    name: 'Rian Pratama',
    className: 'X-A',
    gender: 'L',
    parentName: 'Siti Rahmah',
    parentPhone: '081234567803',
    positivePoints: 15,
    negativePoints: 65,
    totalPoints: -50,
    status: 'Perlu Pembinaan',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    notes: 'Sering terlambat dan tidak mengumpulkan tugas tepat waktu.',
    createdAt: '2024-07-15',
  },
  {
    id: 'std_004',
    nisn: '0081234564',
    name: 'Aisyah Putri Maharani',
    className: 'X-B',
    gender: 'P',
    parentName: 'Drs. Hendra Gunawan',
    parentPhone: '081234567804',
    positivePoints: 140,
    negativePoints: 5,
    totalPoints: 135,
    status: 'Sangat Baik',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80',
    notes: 'Peringkat 1 kelas, rajin membaca di perpustakaan sekolah.',
    createdAt: '2024-07-15',
  },
  {
    id: 'std_005',
    nisn: '0081234565',
    name: 'Dimas Bagas Satrio',
    className: 'X-B',
    gender: 'L',
    parentName: 'Wahyu Nugroho',
    parentPhone: '081234567805',
    positivePoints: 70,
    negativePoints: 15,
    totalPoints: 55,
    status: 'Baik',
    avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150&auto=format&fit=crop&q=80',
    notes: 'Atlet bulutangkis sekolah, sopan santun baik.',
    createdAt: '2024-07-15',
  },
  {
    id: 'std_006',
    nisn: '0081234566',
    name: 'Zahra Amelia',
    className: 'XI-IPA 1',
    gender: 'P',
    parentName: 'Eko Prasetyo',
    parentPhone: '081234567806',
    positivePoints: 110,
    negativePoints: 0,
    totalPoints: 110,
    status: 'Sangat Baik',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    notes: 'Juara olimpiade biologi tingkat kabupaten.',
    createdAt: '2024-07-15',
  },
  {
    id: 'std_007',
    nisn: '0081234567',
    name: 'Kevin Jonathan',
    className: 'XI-IPA 1',
    gender: 'L',
    parentName: 'David Tan',
    parentPhone: '081234567807',
    positivePoints: 20,
    negativePoints: 85,
    totalPoints: -65,
    status: 'Peringatan Keras',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    notes: 'Pelanggaran atribut dan menggunakan gadget di jam pelajaran.',
    createdAt: '2024-07-15',
  },
  {
    id: 'std_008',
    nisn: '0081234568',
    name: 'Tiara Andini',
    className: 'XI-IPS 2',
    gender: 'P',
    parentName: 'Sunarto',
    parentPhone: '081234567808',
    positivePoints: 80,
    negativePoints: 10,
    totalPoints: 70,
    status: 'Baik',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    notes: 'Aktif di teater dan paduan suara sekolah.',
    createdAt: '2024-07-15',
  }
];

export const INITIAL_STUDENTS: Student[] = HAS_BUNDLED_STUDENTS
  ? (BUNDLED_DEFAULT.students as Student[])
  : DEMO_STUDENTS;

const DEMO_POINT_CATEGORIES: PointCategory[] = [
  // POSITIF
  {
    id: 'cat_pos_1',
    name: 'Sholat Berjamaah / Ibadah Tepat Waktu',
    type: 'positive',
    points: 10,
    category: 'Keagamaan',
    description: 'Melaksanakan ibadah bersama di masjid / ruang ibadah sekolah.',
  },
  {
    id: 'cat_pos_2',
    name: 'Juara Lomba / Prestasi Akademik & Non-Akademik',
    type: 'positive',
    points: 50,
    category: 'Prestasi',
    description: 'Mewakili sekolah dan meraih juara 1, 2, atau 3.',
  },
  {
    id: 'cat_pos_3',
    name: 'Membantu Teman / Guru / Menjaga Kebersihan',
    type: 'positive',
    points: 15,
    category: 'Karakter & Budi Pekerti',
    description: 'Inisiatif sosial yang membangun lingkungan positif.',
  },
  {
    id: 'cat_pos_4',
    name: 'Piket Kelas Mandiri & Sangat Bersih',
    type: 'positive',
    points: 10,
    category: 'Kedisiplinan',
    description: 'Menjaga kebersihan dan kerapian kelas tanpa disuruh.',
  },
  {
    id: 'cat_pos_5',
    name: 'Kehadiran Sempurna (100% Tepat Waktu 1 Bulan)',
    type: 'positive',
    points: 25,
    category: 'Kedisiplinan',
    description: 'Tidak pernah terlambat atau alpa selama 1 bulan penuh.',
  },
  {
    id: 'cat_pos_6',
    name: 'Literasi / Membaca Buku Perpustakaan',
    type: 'positive',
    points: 15,
    category: 'Akademik',
    description: 'Menyelesaikan review buku literasi perpustakaan.',
  },
  {
    id: 'cat_pos_7',
    name: 'Kejujuran (Mengembalikan Barang Hilang)',
    type: 'positive',
    points: 30,
    category: 'Karakter & Budi Pekerti',
    description: 'Menyerahkan dompet/uang/barang temuan ke ruang piket.',
  },
  {
    id: 'cat_pos_8',
    name: 'Aktif Kepengurusan OSIS / MPK / Pramuka',
    type: 'positive',
    points: 20,
    category: 'Sosial & Lingkungan',
    description: 'Kontribusi nyata dalam kegiatan sekolah.',
  },

  // NEGATIF (PELANGGARAN)
  {
    id: 'cat_neg_1',
    name: 'Terlambat Masuk Sekolah / Masuk Jam Pelajaran',
    type: 'negative',
    points: 5,
    category: 'Kedisiplinan',
    description: 'Hadir melebihi batas bel masuk pukul 07.00 WIB.',
  },
  {
    id: 'cat_neg_2',
    name: 'Seragam / Atribut Tidak Lengkap (Dasi, Ikat Pinggang, Kaos Kaki)',
    type: 'negative',
    points: 5,
    category: 'Ketertiban',
    description: 'Tidak memakai atribut resmi sesuai jadwal seragam.',
  },
  {
    id: 'cat_neg_3',
    name: 'Tidak Mengerjakan Tugas / PR Sekolah',
    type: 'negative',
    points: 10,
    category: 'Akademik',
    description: 'Tidak mengumpulkan tugas pada batas waktu yang ditentukan.',
  },
  {
    id: 'cat_neg_4',
    name: 'Membuang Sampah Sembarangan / Mengotori Lingkungan',
    type: 'negative',
    points: 10,
    category: 'Sosial & Lingkungan',
    description: 'Meninggalkan sampah plastik / sisa makanan di meja atau laci.',
  },
  {
    id: 'cat_neg_5',
    name: 'Bermain Gadget / HP saat Jam Pelajaran',
    type: 'negative',
    points: 15,
    category: 'Ketertiban',
    description: 'Menggunakan HP untuk game/sosmed tanpa instruksi guru.',
  },
  {
    id: 'cat_neg_6',
    name: 'Keluar Lingkungan Sekolah Tanpa Izin (Bolos)',
    type: 'negative',
    points: 25,
    category: 'Kedisiplinan',
    description: 'Meninggalkan kelas atau memanjat pagar saat jam sekolah.',
  },
  {
    id: 'cat_neg_7',
    name: 'Merokok / Vape di Lingkungan atau Seragam Sekolah',
    type: 'negative',
    points: 50,
    category: 'Ketertiban',
    description: 'Pelanggaran berat ketertiban sekolah.',
  },
  {
    id: 'cat_neg_8',
    name: 'Perundungan / Bullying / Perkelahian',
    type: 'negative',
    points: 75,
    category: 'Karakter & Budi Pekerti',
    description: 'Tindakan kekerasan fisik, verbal, atau cyber bullying.',
  }
];

export const INITIAL_POINT_CATEGORIES: PointCategory[] =
  HAS_BUNDLED_STUDENTS &&
  Array.isArray(BUNDLED_DEFAULT.pointCategories) &&
  BUNDLED_DEFAULT.pointCategories.length > 0
    ? BUNDLED_DEFAULT.pointCategories
    : DEMO_POINT_CATEGORIES;

const DEMO_REWARDS: Reward[] = [
  {
    id: 'rew_1',
    title: 'Paket Alat Tulis Premium SIKAP',
    description: 'Pulpen gel, notebook eksklusif, highlighter, dan correction tape.',
    pointsCost: 50,
    stock: 25,
    icon: 'PenTool',
    category: 'Alat Tulis',
  },
  {
    id: 'rew_2',
    title: 'Voucher Kantin Sehat Rp 20.000',
    description: 'Kupon jajan makanan bergizi di kantin sekolah mitra.',
    pointsCost: 75,
    stock: 40,
    icon: 'Coffee',
    category: 'Voucher',
  },
  {
    id: 'rew_3',
    title: 'Piagam Penghargaan Bintang Kebaikan',
    description: 'Sertifikat resmi ditandatangani Kepala Sekolah untuk portofolio.',
    pointsCost: 100,
    stock: 99,
    icon: 'Award',
    category: 'Apresiasi & Piagam',
  },
  {
    id: 'rew_4',
    title: 'Bebas Antri Perpustakaan & Pinjam 4 Buku',
    description: 'Kartu VIP perpustakaan berlaku selama 1 semester.',
    pointsCost: 120,
    stock: 15,
    icon: 'BookOpen',
    category: 'Fasilitas Khusus',
  },
  {
    id: 'rew_5',
    title: 'Kupon Bebas 1x Tugas Tambahan / Bonus Nilai Sikap',
    description: 'Keringanan khusus disetujui Guru BK & Wali Kelas.',
    pointsCost: 150,
    stock: 10,
    icon: 'CheckCircle',
    category: 'Fasilitas Khusus',
  },
  {
    id: 'rew_6',
    title: 'Tumbler Eksklusif Generasi Berkarakter',
    description: 'Botol minum ramah lingkungan dengan grafir nama siswa.',
    pointsCost: 200,
    stock: 8,
    icon: 'Gift',
    category: 'Alat Tulis',
  }
];

export const INITIAL_REWARDS: Reward[] =
  HAS_BUNDLED_STUDENTS && Array.isArray(BUNDLED_DEFAULT.rewards)
    ? BUNDLED_DEFAULT.rewards
    : DEMO_REWARDS;

const DEMO_SETTINGS: AppSettings = {
  schoolName: 'SMA Negeri 1 Prestasi Bangsa',
  schoolLogo: 'https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=150&auto=format&fit=crop&q=80',
  npsn: '20108990',
  schoolPhone: '(021) 7890123',
  schoolEmail: 'info@sman1prestasibangsa.sch.id',
  schoolWebsite: 'www.sman1prestasibangsa.sch.id',
  academicYear: '2024/2025 - Semester Ganjil',
  schoolAddress: 'Jl. Pendidikan Karakter No. 88, Jakarta Selatan',
  principalName: 'Drs. H. Mulyadi, M.Pd.',
  principalNip: '19680512 199303 1 005',
  counselorName: 'Ibu Ratna Dewi, S.Psi.',
  counselorNip: '19840210 200801 2 012',
  warningThreshold: 30, // Jika poin pelanggaran >= 30 atau total < 0
  praiseThreshold: 100, // Top reward
  appsScriptUrl: '',
  sheetId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
  autoSync: false,
  lastSyncedAt: undefined,
};

export const INITIAL_SETTINGS: AppSettings =
  HAS_BUNDLED_STUDENTS && BUNDLED_DEFAULT.settings
    ? BUNDLED_DEFAULT.settings
    : DEMO_SETTINGS;

const DEMO_LOGS: PointLog[] = [
  {
    id: 'log_1',
    studentId: 'std_001',
    studentName: 'Nur Azizah',
    studentNisn: '0081234561',
    studentClass: 'X-A',
    categoryId: 'cat_pos_3',
    categoryName: 'Membantu Teman / Guru / Menjaga Kebersihan',
    type: 'positive',
    points: 15,
    date: '2026-08-31',
    timestamp: Date.now() - 3600000 * 2,
    notes: 'Membantu merapikan proyektor kelas dan meja guru setelah jam pelajaran selesai.',
    teacherId: 'usr_guru1',
    teacherName: 'Bpk. Budi Santoso, S.Pd',
    notifiedParent: true,
  },
  {
    id: 'log_2',
    studentId: 'std_004',
    studentName: 'Aisyah Putri Maharani',
    studentNisn: '0081234564',
    studentClass: 'X-B',
    categoryId: 'cat_pos_2',
    categoryName: 'Juara Lomba / Prestasi Akademik & Non-Akademik',
    type: 'positive',
    points: 50,
    date: '2026-08-31',
    timestamp: Date.now() - 3600000 * 5,
    notes: 'Meraih Juara 1 Lomba Pidato Bahasa Indonesia Tingkat Kota.',
    teacherId: 'usr_guru2',
    teacherName: 'Ibu Ratna Dewi, S.Psi',
    notifiedParent: true,
  },
  {
    id: 'log_3',
    studentId: 'std_003',
    studentName: 'Rian Pratama',
    studentNisn: '0081234563',
    studentClass: 'X-A',
    categoryId: 'cat_neg_1',
    categoryName: 'Terlambat Masuk Sekolah / Masuk Jam Pelajaran',
    type: 'negative',
    points: 5,
    date: '2026-08-31',
    timestamp: Date.now() - 3600000 * 7,
    notes: 'Terlambat 20 menit saat upacara bendera hari Senin.',
    teacherId: 'usr_guru1',
    teacherName: 'Bpk. Budi Santoso, S.Pd',
    notifiedParent: true,
  },
  {
    id: 'log_4',
    studentId: 'std_007',
    studentName: 'Kevin Jonathan',
    studentNisn: '0081234567',
    studentClass: 'XI-IPA 1',
    categoryId: 'cat_neg_5',
    categoryName: 'Bermain Gadget / HP saat Jam Pelajaran',
    type: 'negative',
    points: 15,
    date: '2026-08-30',
    timestamp: Date.now() - 86400000,
    notes: 'Menggunakan game online saat guru menerangkan rumus matematika.',
    teacherId: 'usr_admin',
    teacherName: 'Administrator SIKAP',
    notifiedParent: false,
  },
  {
    id: 'log_5',
    studentId: 'std_002',
    studentName: 'Muhammad Farhan',
    studentNisn: '0081234562',
    studentClass: 'X-A',
    categoryId: 'cat_pos_1',
    categoryName: 'Sholat Berjamaah / Ibadah Tepat Waktu',
    type: 'positive',
    points: 10,
    date: '2026-08-30',
    timestamp: Date.now() - 86400000 * 1.5,
    notes: 'Menjadi muadzin sholat Dzuhur berjamaah di musholla sekolah.',
    teacherId: 'usr_guru3',
    teacherName: 'Bpk. Ahmad Fauzi, M.Pd',
    notifiedParent: true,
  }
];

export const INITIAL_LOGS: PointLog[] =
  HAS_BUNDLED_STUDENTS && Array.isArray(BUNDLED_DEFAULT.pointLogs)
    ? BUNDLED_DEFAULT.pointLogs
    : DEMO_LOGS;

export const IS_BUNDLED_DATA_ACTIVE = HAS_BUNDLED_STUDENTS;
