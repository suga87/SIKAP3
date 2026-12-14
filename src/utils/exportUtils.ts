import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Student, PointLog, AppSettings, Reward, PointCategory } from '../types';

// EXCEL / CSV EXPORT FOR STUDENTS
export function exportStudentsToExcel(students: Student[], schoolName: string, format: 'xlsx' | 'csv' = 'xlsx') {
  const data = students.map((s, index) => ({
    'No': index + 1,
    'NISN': s.nisn,
    'Nama Lengkap': s.name,
    'Kelas': s.className,
    'Jenis Kelamin': s.gender === 'L' ? 'Laki-laki' : 'Perempuan',
    'Nama Orang Tua / Wali': s.parentName,
    'No. WhatsApp Ortu': s.parentPhone,
    'Poin Prestasi (+)': s.positivePoints,
    'Poin Pelanggaran (-)': s.negativePoints,
    'Total Saldo Poin': s.totalPoints,
    'Status Karakter': s.status,
    'Catatan Khusus': s.notes || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Siswa SIKAP');

  const fileName = `Data_Siswa_SIKAP_${schoolName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.${format}`;
  XLSX.writeFile(workbook, fileName, { bookType: format });
}

// EXCEL / CSV EXPORT FOR POINT LOGS
export function exportPointLogsToExcel(logs: PointLog[], schoolName: string, format: 'xlsx' | 'csv' = 'xlsx') {
  const data = logs.map((l, index) => ({
    'No': index + 1,
    'Tanggal & Waktu': new Date(l.timestamp).toLocaleString('id-ID'),
    'NISN': l.studentNisn,
    'Nama Siswa': l.studentName,
    'Kelas': l.studentClass,
    'Tipe': l.type === 'positive' ? 'Prestasi (+)' : 'Pelanggaran (-)',
    'Poin': l.type === 'positive' ? `+${l.points}` : `-${l.points}`,
    'Kategori Karakter': l.categoryName,
    'Keterangan / Kejadian': l.notes,
    'Guru Pencatat': l.teacherName,
    'Notifikasi Terkirim ke Ortu': l.notifiedParent ? 'Sudah' : 'Belum',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Riwayat Poin SIKAP');

  const fileName = `Laporan_Aktivitas_Poin_${schoolName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.${format}`;
  XLSX.writeFile(workbook, fileName, { bookType: format });
}

// DOWNLOAD EXCEL TEMPLATE FOR IMPORT
export function downloadStudentTemplate() {
  const templateData = [
    {
      'NISN': '0089876541',
      'Nama Lengkap': 'Andi Pratama',
      'Kelas': 'X-A',
      'Jenis Kelamin (L/P)': 'L',
      'Nama Orang Tua': 'Bambang Pratama',
      'No WA Orang Tua': '081234567890',
      'Catatan': 'Aktif di pramuka',
    },
    {
      'NISN': '0089876542',
      'Nama Lengkap': 'Siti Nabila',
      'Kelas': 'X-A',
      'Jenis Kelamin (L/P)': 'P',
      'Nama Orang Tua': 'Supriyadi',
      'No WA Orang Tua': '081234567891',
      'Catatan': 'Anggota tim olimpiade sains',
    },
    {
      'NISN': '0089876543',
      'Nama Lengkap': 'Rizky Ramadhan',
      'Kelas': 'X-B',
      'Jenis Kelamin (L/P)': 'L',
      'Nama Orang Tua': 'H. Darmawan',
      'No WA Orang Tua': '081234567892',
      'Catatan': '-',
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Siswa');
  XLSX.writeFile(workbook, 'Template_Import_Data_Siswa_SIKAP.xlsx');
}

// PARSE IMPORTED EXCEL FILE
export async function parseExcelFile(file: File): Promise<Partial<Student>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawJson = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        const parsedStudents: Partial<Student>[] = rawJson.map((row) => {
          // Flexible key mapping
          const nisn = String(row['NISN'] || row['nisn'] || row['Nomor Induk'] || '').trim();
          const name = String(row['Nama Lengkap'] || row['Nama Siswa'] || row['Nama'] || row['name'] || '').trim();
          const className = String(row['Kelas'] || row['class'] || row['Kelas Siswa'] || 'X-A').trim();
          const rawGender = String(row['Jenis Kelamin (L/P)'] || row['Jenis Kelamin'] || row['gender'] || 'L').toUpperCase().trim();
          const gender: 'L' | 'P' = rawGender.startsWith('P') || rawGender === 'PEREMPUAN' ? 'P' : 'L';
          const parentName = String(row['Nama Orang Tua'] || row['Nama Orang Tua / Wali'] || row['Nama Wali'] || row['parentName'] || '-').trim();
          const parentPhone = String(row['No WA Orang Tua'] || row['No. WhatsApp Ortu'] || row['No Telepon Ortu'] || row['parentPhone'] || '').trim();
          const notes = String(row['Catatan'] || row['Catatan Khusus'] || row['notes'] || '').trim();

          return {
            nisn: nisn || Math.floor(1000000000 + Math.random() * 9000000000).toString(),
            name: name || 'Siswa Baru',
            className: className || 'X-A',
            gender,
            parentName: parentName || 'Wali Murid',
            parentPhone: parentPhone || '081234567890',
            positivePoints: 0,
            negativePoints: 0,
            totalPoints: 0,
            status: 'Baik',
            notes,
            createdAt: new Date().toISOString().split('T')[0],
          };
        });

        resolve(parsedStudents);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

// EXCEL / CSV EXPORT FOR REWARDS
export function exportRewardsToExcel(rewards: Reward[], schoolName: string, format: 'xlsx' | 'csv' = 'xlsx') {
  const data = rewards.map((r, index) => ({
    'No': index + 1,
    'Judul Hadiah': r.title,
    'Kategori': r.category,
    'Biaya Poin': r.pointsCost,
    'Stok': r.stock,
    'Deskripsi': r.description || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Katalog Hadiah SIKAP');

  const fileName = `Katalog_Hadiah_SIKAP_${schoolName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.${format}`;
  XLSX.writeFile(workbook, fileName, { bookType: format });
}

// DOWNLOAD EXCEL TEMPLATE FOR REWARDS IMPORT
export function downloadRewardTemplate() {
  const templateData = [
    {
      'Judul Hadiah': 'Buku Tulis Hardcover Eksekutif',
      'Kategori': 'Alat Tulis',
      'Biaya Poin': 50,
      'Stok': 25,
      'Deskripsi': 'Buku catatan bersampul tebal 100 lembar untuk menunjang kegiatan belajar siswa.'
    },
    {
      'Judul Hadiah': 'Set Pulpen Gel & Stabilo Pastel',
      'Kategori': 'Alat Tulis',
      'Biaya Poin': 60,
      'Stok': 30,
      'Deskripsi': 'Paket 3 pulpen gel warna hitam dan 2 stabilo warna pastel.'
    },
    {
      'Judul Hadiah': 'Piagam Penghargaan Karakter Teladan',
      'Kategori': 'Apresiasi & Piagam',
      'Biaya Poin': 150,
      'Stok': 10,
      'Deskripsi': 'Sertifikat apresiasi resmi ditandatangani Kepala Sekolah & Guru BK saat upacara.'
    },
    {
      'Judul Hadiah': 'Voucher Jajan Kantin Sehat Rp 20.000',
      'Kategori': 'Voucher',
      'Biaya Poin': 120,
      'Stok': 20,
      'Deskripsi': 'Kupon belanja makanan/minuman sehat di kantin sekolah mitra.'
    },
    {
      'Judul Hadiah': 'Akses VIP Prioritas Buku Baru Perpustakaan',
      'Kategori': 'Fasilitas Khusus',
      'Biaya Poin': 80,
      'Stok': 15,
      'Deskripsi': 'Hak istimewa meminjam buku koleksi khusus dan baru di perpustakaan lebih awal.'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Hadiah');
  XLSX.writeFile(workbook, 'Template_Import_Katalog_Hadiah_SIKAP.xlsx');
}

// PARSE IMPORTED REWARDS EXCEL FILE
export async function parseRewardsExcelFile(file: File): Promise<Partial<Reward>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawJson = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        const validCategories: Reward['category'][] = [
          'Alat Tulis',
          'Apresiasi & Piagam',
          'Fasilitas Khusus',
          'Voucher',
          'Lainnya'
        ];

        const parsedRewards: Partial<Reward>[] = rawJson.map((row) => {
          const title = String(
            row['Judul Hadiah'] ||
            row['Nama Hadiah'] ||
            row['Hadiah'] ||
            row['title'] ||
            row['name'] ||
            ''
          ).trim();

          const rawCategory = String(
            row['Kategori'] ||
            row['category'] ||
            'Alat Tulis'
          ).trim();

          const category = validCategories.find(
            c => c.toLowerCase() === rawCategory.toLowerCase()
          ) || 'Lainnya';

          const pointsCost = Math.max(
            1,
            parseInt(String(row['Biaya Poin'] || row['Poin'] || row['Harga Poin'] || row['pointsCost'] || '50'), 10) || 50
          );

          const stock = Math.max(
            0,
            parseInt(String(row['Stok'] || row['Jumlah Stok'] || row['stock'] || row['qty'] || '10'), 10) || 10
          );

          const description = String(
            row['Deskripsi'] ||
            row['Keterangan'] ||
            row['description'] ||
            'Tersedia untuk penukaran poin positif siswa.'
          ).trim();

          // Select matching icon
          let icon = 'Gift';
          if (category === 'Alat Tulis') icon = 'PenTool';
          else if (category === 'Apresiasi & Piagam') icon = 'Award';
          else if (category === 'Fasilitas Khusus') icon = 'Coffee';
          else if (category === 'Voucher') icon = 'BookOpen';

          return {
            title: title || 'Hadiah Tanpa Judul',
            description,
            pointsCost,
            stock,
            category,
            icon
          };
        }).filter(r => r.title && r.title !== 'Hadiah Tanpa Judul');

        resolve(parsedRewards);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

// EXCEL / CSV EXPORT FOR POINT CATEGORIES
export function exportCategoriesToExcel(categories: PointCategory[], schoolName: string, format: 'xlsx' | 'csv' = 'xlsx') {
  const data = categories.map((c, index) => ({
    'No': index + 1,
    'Nama Penilaian': c.name,
    'Tipe': c.type === 'positive' ? 'Positif (Prestasi/Budi Pekerti)' : 'Negatif (Pelanggaran/Tata Tertib)',
    'Besaran Poin': c.points,
    'Kategori Bidang': c.category,
    'Keterangan Deskripsi': c.description || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rubrik Penilaian SIKAP');

  const fileName = `Rubrik_Penilaian_Poin_${schoolName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.${format}`;
  XLSX.writeFile(workbook, fileName, { bookType: format });
}

// DOWNLOAD EXCEL TEMPLATE FOR POINT CATEGORIES IMPORT
export function downloadCategoryTemplate() {
  const templateData = [
    {
      'Nama Penilaian': 'Sholat Berjamaah Tepat Waktu / Doa Bersama',
      'Tipe (Positif / Negatif)': 'Positif',
      'Besaran Poin': 10,
      'Kategori Bidang': 'Keagamaan',
      'Keterangan Deskripsi': 'Mengikuti ibadah sholat dhuha/dzuhur atau kegiatan keagamaan rutin tepat waktu.'
    },
    {
      'Nama Penilaian': 'Juara 1 Lomba Akademik / Non-Akademik',
      'Tipe (Positif / Negatif)': 'Positif',
      'Besaran Poin': 50,
      'Kategori Bidang': 'Prestasi',
      'Keterangan Deskripsi': 'Meraih juara tingkat kota/kabupaten mewakili nama baik sekolah.'
    },
    {
      'Nama Penilaian': 'Inisiatif Piket & Merawat Lingkungan',
      'Tipe (Positif / Negatif)': 'Positif',
      'Besaran Poin': 15,
      'Kategori Bidang': 'Sosial & Lingkungan',
      'Keterangan Deskripsi': 'Membersihkan kelas tanpa disuruh dan mengelola sampah dengan baik.'
    },
    {
      'Nama Penilaian': 'Terlambat Masuk Sekolah (> 07.00 WIB)',
      'Tipe (Positif / Negatif)': 'Negatif',
      'Besaran Poin': 5,
      'Kategori Bidang': 'Kedisiplinan',
      'Keterangan Deskripsi': 'Hadir setelah gerbang sekolah ditutup atau bel dibunyikan.'
    },
    {
      'Nama Penilaian': 'Atribut Seragam Tidak Lengkap (Dasi / Topi / Sabuk)',
      'Tipe (Positif / Negatif)': 'Negatif',
      'Besaran Poin': 5,
      'Kategori Bidang': 'Ketertiban',
      'Keterangan Deskripsi': 'Tidak memakai atribut wajib sesuai jadwal tata tertib seragam.'
    },
    {
      'Nama Penilaian': 'Menggunakan HP Saat KBM Tanpa Izin Guru',
      'Tipe (Positif / Negatif)': 'Negatif',
      'Besaran Poin': 15,
      'Kategori Bidang': 'Kedisiplinan',
      'Keterangan Deskripsi': 'Bermain gadget / game saat kegiatan belajar mengajar berlangsung.'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Kriteria Poin');
  XLSX.writeFile(workbook, 'Template_Import_Rubrik_Penilaian_Poin.xlsx');
}

// PARSE IMPORTED POINT CATEGORIES EXCEL FILE
export async function parseCategoriesExcelFile(file: File): Promise<Partial<PointCategory>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawJson = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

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

        const parsedCategories: Partial<PointCategory>[] = rawJson.map((row) => {
          const name = String(
            row['Nama Penilaian'] ||
            row['Judul Penilaian'] ||
            row['Kriteria Penilaian'] ||
            row['Nama'] ||
            row['name'] ||
            ''
          ).trim();

          const rawType = String(
            row['Tipe (Positif / Negatif)'] ||
            row['Tipe'] ||
            row['Jenis'] ||
            row['type'] ||
            'Positif'
          ).toLowerCase();

          const type: 'positive' | 'negative' =
            rawType.includes('neg') || rawType.includes('pelanggaran') || rawType.includes('-')
              ? 'negative'
              : 'positive';

          const points = Math.max(
            1,
            parseInt(String(row['Besaran Poin'] || row['Poin'] || row['Nilai Poin'] || row['points'] || '10'), 10) || 10
          );

          const rawField = String(
            row['Kategori Bidang'] ||
            row['Bidang'] ||
            row['Kategori'] ||
            row['category'] ||
            'Kedisiplinan'
          ).trim();

          const category = validFields.find(
            f => f.toLowerCase() === rawField.toLowerCase()
          ) || 'Lainnya';

          const description = String(
            row['Keterangan Deskripsi'] ||
            row['Deskripsi'] ||
            row['Keterangan'] ||
            row['description'] ||
            '-'
          ).trim();

          return {
            name: name || 'Penilaian Baru',
            type,
            points,
            category,
            description
          };
        }).filter(c => c.name && c.name !== 'Penilaian Baru');

        resolve(parsedCategories);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

// PDF EXPORT: REKAPITULASI LAPORAN POIN & KARAKTER RESMI
export function generateClassReportPDF(
  students: Student[],
  settings: AppSettings,
  filterClass: string = 'Semua Kelas'
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Try adding school logo if available
  if (settings.schoolLogo) {
    try {
      doc.addImage(settings.schoolLogo, 'PNG', 14, 8, 20, 20);
    } catch {
      // Ignore if image format not directly parsable by jsPDF
    }
  }

  // KOP SURAT
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(20, 30, 80);
  doc.text(settings.schoolName.toUpperCase(), pageWidth / 2, 13, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(70, 70, 70);
  const contactLine = [
    settings.npsn ? `NPSN: ${settings.npsn}` : '',
    settings.schoolPhone ? `Telp: ${settings.schoolPhone}` : '',
    settings.schoolEmail ? `Email: ${settings.schoolEmail}` : ''
  ].filter(Boolean).join(' | ');
  
  doc.text(settings.schoolAddress + (contactLine ? ` (${contactLine})` : ''), pageWidth / 2, 18, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text(`LAPORAN SISTEM INFORMASI KARAKTER DAN POIN MURID (SIKAP)`, pageWidth / 2, 25, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Tahun Pelajaran: ${settings.academicYear} | Kelas: ${filterClass} | Dicetak: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, pageWidth / 2, 30, { align: 'center' });

  // Divider line
  doc.setLineWidth(0.6);
  doc.setDrawColor(37, 99, 235);
  doc.line(14, 33, pageWidth - 14, 33);

  // Table columns
  const tableHead = [
    ['No', 'NISN', 'Nama Siswa', 'Kelas', 'L/P', 'Nama Ortu/Wali', 'Poin (+)', 'Poin (-)', 'Saldo Poin', 'Status Karakter']
  ];

  const tableBody = students.map((s, idx) => [
    idx + 1,
    s.nisn,
    s.name,
    s.className,
    s.gender,
    s.parentName,
    `+${s.positivePoints}`,
    `-${s.negativePoints}`,
    s.totalPoints,
    s.status
  ]);

  autoTable(doc, {
    startY: 36,
    head: tableHead,
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2,
      halign: 'left',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'center', cellWidth: 24 },
      2: { cellWidth: 50 },
      3: { halign: 'center', cellWidth: 18 },
      4: { halign: 'center', cellWidth: 12 },
      5: { cellWidth: 40 },
      6: { halign: 'center', textColor: [22, 163, 74], fontStyle: 'bold', cellWidth: 20 },
      7: { halign: 'center', textColor: [220, 38, 38], fontStyle: 'bold', cellWidth: 20 },
      8: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
      9: { halign: 'center', cellWidth: 32 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 9) {
        const val = String(data.cell.raw);
        if (val.includes('Perlu Pembinaan') || val.includes('Peringatan Keras')) {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        } else if (val.includes('Sangat Baik')) {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });

  // Tanda Tangan
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY || 160;
  const signY = finalY > 150 ? finalY + 12 : 155;

  if (signY < 185) {
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);

    // Left Signature: Guru BK / Kesiswaan
    doc.text('Mengetahui,', 30, signY);
    doc.text('Guru BK / Koordinator Kesiswaan', 30, signY + 5);
    doc.text(`( ${settings.counselorName} )`, 30, signY + 25);
    doc.text(`NIP. ${settings.counselorNip || '19850412 201001 2 018'}`, 30, signY + 30);

    // Right Signature: Kepala Sekolah
    doc.text(`Tanggal: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, pageWidth - 80, signY);
    doc.text('Kepala Sekolah', pageWidth - 80, signY + 5);
    doc.text(`( ${settings.principalName} )`, pageWidth - 80, signY + 25);
    doc.text(`NIP. ${settings.principalNip || '19740921 199903 1 005'}`, pageWidth - 80, signY + 30);
  }

  doc.save(`Laporan_SIKAP_${filterClass.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);
}

// PDF EXPORT: INDIVIDUAL STUDENT REPORT (KARTU POIN SIKAP SISWA)
export function generateStudentCardPDF(student: Student, logs: PointLog[], settings: AppSettings) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  if (settings.schoolLogo) {
    try {
      doc.addImage(settings.schoolLogo, 'PNG', 15, 10, 16, 16);
    } catch {
      // Fallback if image not directly parsable
    }
  }

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 58, 138);
  doc.text(settings.schoolName.toUpperCase(), pageWidth / 2, 14, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text(settings.schoolAddress, pageWidth / 2, 19, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text('KARTU LAPORAN KARAKTER DAN POIN SISWA (BUKU SAKU SIKAP)', pageWidth / 2, 27, { align: 'center' });

  doc.setLineWidth(0.5);
  doc.setDrawColor(37, 99, 235);
  doc.line(15, 30, pageWidth - 15, 30);

  // Student Profile Box
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, 34, pageWidth - 30, 36, 3, 3, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, 34, pageWidth - 30, 36, 3, 3, 'S');

  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.text('Nama Siswa', 20, 41);
  doc.text('NISN', 20, 47);
  doc.text('Kelas', 20, 53);
  doc.text('Nama Orang Tua', 20, 59);
  doc.text('No. WhatsApp Ortu', 20, 65);

  doc.setFont('helvetica', 'normal');
  doc.text(`:  ${student.name}`, 55, 41);
  doc.text(`:  ${student.nisn}`, 55, 47);
  doc.text(`:  ${student.className} (${student.gender === 'L' ? 'Laki-laki' : 'Perempuan'})`, 55, 53);
  doc.text(`:  ${student.parentName}`, 55, 59);
  doc.text(`:  ${student.parentPhone}`, 55, 65);

  // Poin badges on right side of card
  doc.setFont('helvetica', 'bold');
  doc.text('Poin Prestasi (+)', 125, 41);
  doc.text('Poin Pelanggaran (-)', 125, 47);
  doc.text('Total Saldo Poin', 125, 53);
  doc.text('Status Karakter', 125, 59);

  doc.setTextColor(22, 163, 74);
  doc.text(`:  +${student.positivePoints}`, 160, 41);

  doc.setTextColor(220, 38, 38);
  doc.text(`:  -${student.negativePoints}`, 160, 47);

  doc.setTextColor(37, 99, 235);
  doc.text(`:  ${student.totalPoints} Poin`, 160, 53);

  doc.setTextColor(student.status.includes('Pembinaan') ? 220 : 15, student.status.includes('Pembinaan') ? 38 : 23, student.status.includes('Pembinaan') ? 38 : 42);
  doc.text(`:  ${student.status}`, 160, 59);

  // Table Logs
  const studentLogs = logs.filter(l => l.studentId === student.id || l.studentNisn === student.nisn);

  const tableHead = [['No', 'Tanggal', 'Tipe', 'Poin', 'Kategori & Keterangan', 'Guru Pencatat']];
  const tableBody = studentLogs.length > 0
    ? studentLogs.map((l, i) => [
        i + 1,
        new Date(l.timestamp).toLocaleDateString('id-ID'),
        l.type === 'positive' ? 'Prestasi' : 'Pelanggaran',
        l.type === 'positive' ? `+${l.points}` : `-${l.points}`,
        `${l.categoryName}\n"${l.notes}"`,
        l.teacherName
      ])
    : [[1, '-', 'Info', '0', 'Belum ada catatan poin untuk siswa ini.', '-']];

  autoTable(doc, {
    startY: 75,
    head: tableHead,
    body: tableBody,
    theme: 'striped',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      halign: 'center'
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'center', cellWidth: 22 },
      2: { halign: 'center', cellWidth: 24 },
      3: { halign: 'center', fontStyle: 'bold', cellWidth: 16 },
      4: { cellWidth: 70 },
      5: { cellWidth: 38 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 3) {
        const txt = String(data.cell.raw);
        if (txt.startsWith('+')) data.cell.styles.textColor = [22, 163, 74];
        if (txt.startsWith('-')) data.cell.styles.textColor = [220, 38, 38];
      }
    }
  });

  // Footer Signatures
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY || 180;
  const signY = finalY + 15 < 240 ? finalY + 15 : 240;

  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  // Left
  doc.text('Orang Tua / Wali Murid', 20, signY);
  doc.text(`( ${student.parentName} )`, 20, signY + 22);

  // Center
  doc.text('Guru BK / Wali Kelas', 85, signY);
  doc.text(`( ${settings.counselorName} )`, 85, signY + 22);
  doc.text(`NIP. ${settings.counselorNip || '-'}`, 85, signY + 26);

  // Right
  doc.text(`Tanggal: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, 140, signY);
  doc.text('Kepala Sekolah', 140, signY + 5);
  doc.text(`( ${settings.principalName} )`, 140, signY + 22);
  doc.text(`NIP. ${settings.principalNip || '-'}`, 140, signY + 26);

  doc.save(`Kartu_SIKAP_${student.nisn}_${student.name.replace(/\s+/g, '_')}.pdf`);
}

// GENERATE WHATSAPP MESSAGE URL
export function createWhatsAppNotificationUrl(student: Student, log: PointLog, schoolName: string): string {
  const isPos = log.type === 'positive';
  const cleanPhone = student.parentPhone.replace(/[^0-9]/g, '');
  const formattedPhone = cleanPhone.startsWith('0') ? `62${cleanPhone.slice(1)}` : cleanPhone;

  const message = `*NOTIFIKASI RESMI SIKAP - ${schoolName.toUpperCase()}*\n\n` +
    `Yth. Bapak/Ibu Wali dari Ananda:\n` +
    `👤 *Nama*: ${student.name}\n` +
    `🔢 *NISN*: ${student.nisn}\n` +
    `🏫 *Kelas*: ${student.className}\n\n` +
    `Memberitahukan bahwa ananda baru saja tercatat mendapatkan ${isPos ? '✅ *POIN PRESTASI / KEBAIKAN*' : '⚠️ *POIN PELANGGARAN / PERHATIAN*'}:\n` +
    `📋 *Kategori*: ${log.categoryName}\n` +
    `⭐ *Perubahan Poin*: ${isPos ? `+${log.points}` : `-${log.points}`} Poin\n` +
    `📝 *Keterangan*: ${log.notes}\n` +
    `👨‍🏫 *Guru Pencatat*: ${log.teacherName}\n` +
    `📅 *Waktu*: ${new Date(log.timestamp).toLocaleString('id-ID')}\n\n` +
    `📊 *Total Saldo Poin Siswa Saat Ini*: ${student.totalPoints} Poin\n` +
    `🏷️ *Status Karakter*: ${student.status}\n\n` +
    `_Terima kasih atas perhatian dan kerja sama Bapak/Ibu dalam membina karakter ananda._\n` +
    `_Sistem Informasi Karakter dan Poin Murid (SIKAP)_`;

  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
}
