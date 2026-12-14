import React, { useState, useMemo, useRef } from 'react';
import {
  Users,
  UserPlus,
  FileSpreadsheet,
  Download,
  Search,
  PlusCircle,
  FileText,
  Trash2,
  Edit2,
  Upload,
  QrCode,
  X,
  Sparkles,
  Phone,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  ArrowUpDown,
  ArrowUpAZ,
  ArrowDownZA,
  Filter,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Student } from '../types';
import {
  exportStudentsToExcel,
  downloadStudentTemplate,
  parseExcelFile,
  generateClassReportPDF,
  generateStudentCardPDF
} from '../utils/exportUtils';

export const StudentsView: React.FC = () => {
  const {
    students,
    pointLogs,
    settings,
    addStudent,
    editStudent,
    deleteStudent,
    deleteStudents,
    bulkImportStudents,
    setSelectedStudentForAction,
    setActiveTab,
    currentUser
  } = useApp();

  const canManageStudents = currentUser?.role === 'admin' || currentUser?.role === 'guru';

  // Filters, Search & Sort
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('Semua');
  const [selectedStatus, setSelectedStatus] = useState('Semua');
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc' | 'class_asc' | 'points_desc' | 'points_asc'>('name_asc');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [qrModalStudent, setQrModalStudent] = useState<Student | null>(null);

  // Deletion modals & selection state
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);

  // Selection handlers
  const toggleSelectStudent = (id: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleConfirmSingleDelete = () => {
    if (studentToDelete) {
      deleteStudent(studentToDelete.id);
      setSelectedStudentIds(prev => prev.filter(id => id !== studentToDelete.id));
      setStudentToDelete(null);
    }
  };

  const handleConfirmBulkDelete = () => {
    if (selectedStudentIds.length > 0) {
      deleteStudents(selectedStudentIds);
      setSelectedStudentIds([]);
      setIsBulkDeleteModalOpen(false);
    }
  };

  const handleConfirmClearAll = () => {
    const allIds = students.map(s => s.id);
    if (allIds.length > 0) {
      deleteStudents(allIds);
      setSelectedStudentIds([]);
      setIsClearAllModalOpen(false);
    }
  };

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    nisn: '',
    name: '',
    className: 'X-A',
    gender: 'L' as 'L' | 'P',
    parentName: '',
    parentPhone: '',
    notes: '',
  });

  // Import file ref & state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importedPreview, setImportedPreview] = useState<Partial<Student>[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState('');

  // Class list with counts, sorted naturally (e.g., X-A, X-B, XI-A)
  const classStats = useMemo(() => {
    const counts: Record<string, number> = {};
    students.forEach(s => {
      const cls = (s.className || '').trim() || 'Tanpa Kelas';
      counts[cls] = (counts[cls] || 0) + 1;
    });
    const sortedClasses = Object.keys(counts).sort((a, b) =>
      a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' })
    );
    return { counts, sortedClasses };
  }, [students]);

  const classesList = useMemo(() => {
    return ['Semua', ...classStats.sortedClasses];
  }, [classStats]);

  // Filtered & Sorted Students (defaults to A-Z by name)
  const filteredStudents = useMemo(() => {
    const filtered = students.filter(s => {
      const matchSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.nisn.includes(searchTerm) ||
        s.parentName.toLowerCase().includes(searchTerm.toLowerCase());

      const normalizedClass = (s.className || '').trim() || 'Tanpa Kelas';
      const matchClass = selectedClass === 'Semua' || normalizedClass === selectedClass;
      const matchStatus = selectedStatus === 'Semua' || s.status === selectedStatus;

      return matchSearch && matchClass && matchStatus;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name_asc') {
        const nameCmp = a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
        if (nameCmp !== 0) return nameCmp;
        return a.className.localeCompare(b.className, 'id', { numeric: true, sensitivity: 'base' });
      }
      if (sortBy === 'name_desc') {
        const nameCmp = b.name.localeCompare(a.name, 'id', { sensitivity: 'base' });
        if (nameCmp !== 0) return nameCmp;
        return a.className.localeCompare(b.className, 'id', { numeric: true, sensitivity: 'base' });
      }
      if (sortBy === 'class_asc') {
        const classCmp = a.className.localeCompare(b.className, 'id', { numeric: true, sensitivity: 'base' });
        if (classCmp !== 0) return classCmp;
        return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      }
      if (sortBy === 'points_desc') {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      }
      // points_asc
      if (a.totalPoints !== b.totalPoints) return a.totalPoints - b.totalPoints;
      return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
    });
  }, [students, searchTerm, selectedClass, selectedStatus, sortBy]);

  const hasActiveFilter = searchTerm !== '' || selectedClass !== 'Semua' || selectedStatus !== 'Semua';

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedClass('Semua');
    setSelectedStatus('Semua');
    setSortBy('name_asc');
  };

  const isAllFilteredSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every(s => selectedStudentIds.includes(s.id));

  const toggleSelectAllFiltered = () => {
    if (isAllFilteredSelected) {
      const filteredIdSet = new Set(filteredStudents.map(s => s.id));
      setSelectedStudentIds(prev => prev.filter(id => !filteredIdSet.has(id)));
    } else {
      const combined = new Set([...selectedStudentIds, ...filteredStudents.map(s => s.id)]);
      setSelectedStudentIds(Array.from(combined));
    }
  };

  // Handle open add modal
  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFormData({
      nisn: Math.floor(1000000000 + Math.random() * 9000000000).toString(),
      name: '',
      className: 'X-A',
      gender: 'L',
      parentName: '',
      parentPhone: '0812',
      notes: '',
    });
    setIsAddModalOpen(true);
  };

  // Handle open edit modal
  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      nisn: student.nisn,
      name: student.name,
      className: student.className,
      gender: student.gender,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      notes: student.notes || '',
    });
    setIsAddModalOpen(true);
  };

  // Handle Save Student
  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.nisn) return;

    if (editingStudent) {
      editStudent(editingStudent.id, {
        nisn: formData.nisn,
        name: formData.name,
        className: formData.className,
        gender: formData.gender,
        parentName: formData.parentName,
        parentPhone: formData.parentPhone,
        notes: formData.notes,
      });
    } else {
      addStudent({
        nisn: formData.nisn,
        name: formData.name,
        className: formData.className,
        gender: formData.gender,
        parentName: formData.parentName,
        parentPhone: formData.parentPhone,
        notes: formData.notes,
      });
    }
    setIsAddModalOpen(false);
  };

  // Handle File Upload for Excel Import
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    setImportError('');

    try {
      const parsed = await parseExcelFile(file);
      if (parsed.length === 0) {
        setImportError('File Excel kosong atau kolom tidak sesuai.');
      } else {
        setImportedPreview(parsed);
      }
    } catch {
      setImportError('Gagal memproses file Excel. Pastikan file valid (.xlsx / .csv).');
    }
  };

  const handleConfirmBulkImport = () => {
    if (importedPreview.length > 0) {
      bulkImportStudents(importedPreview);
      setIsImportModalOpen(false);
      setImportedPreview([]);
      setImportFileName('');
    }
  };

  const handleExportExcel = () => {
    exportStudentsToExcel(filteredStudents, settings.schoolName, 'xlsx');
  };

  const handleExportPDF = () => {
    generateClassReportPDF(filteredStudents, settings, selectedClass);
  };

  const handlePrintStudentCard = (student: Student) => {
    generateStudentCardPDF(student, pointLogs, settings);
  };

  const handleAddPointForStudent = (student: Student) => {
    setSelectedStudentForAction(student);
    setActiveTab('input');
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">Manajemen Data Murid</h2>
              <p className="text-[11px] text-slate-500">
                Kelola data profil siswa, impor massal Excel/CSV, dan unduh laporan PDF resmi.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {canManageStudents && (
            <>
              <button
                onClick={handleOpenAdd}
                className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Tambah Murid</span>
              </button>

              {currentUser?.role === 'admin' && (
                <>
                  <button
                    onClick={() => {
                      setImportedPreview([]);
                      setImportFileName('');
                      setImportError('');
                      setIsImportModalOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Impor Excel</span>
                  </button>

                  {students.length > 0 && (
                    <button
                      onClick={() => setIsClearAllModalOpen(true)}
                      className="px-2.5 py-1.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs border border-rose-200 flex items-center gap-1 transition-colors cursor-pointer"
                      title="Kosongkan seluruh data murid untuk memulai dari data sekolah Anda (Khusus Admin)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Kosongkan Semua</span>
                    </button>
                  )}
                </>
              )}
            </>
          )}

          <button
            onClick={handleExportExcel}
            className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
            title="Ekspor Data ke Format Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ekspor</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
            title="Unduh Laporan Format PDF Resmi"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Search, Filter Per Kelas & Sort Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          
          {/* Search */}
          <div className="sm:col-span-5 relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama siswa, NISN, atau orang tua..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          </div>

          {/* Class Filter Dropdown */}
          <div className="sm:col-span-2">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer"
              aria-label="Filter Kelas"
            >
              {classesList.map(c => (
                <option key={c} value={c}>
                  {c === 'Semua' ? 'Semua Kelas' : `Kelas ${c}`}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer"
              aria-label="Filter Status Karakter"
            >
              <option value="Semua">Semua Status Karakter</option>
              <option value="Sangat Baik">Sangat Baik</option>
              <option value="Baik">Baik</option>
              <option value="Cukup">Cukup</option>
              <option value="Perlu Pembinaan">Perlu Pembinaan</option>
              <option value="Peringatan Keras">Peringatan Keras</option>
            </select>
          </div>

          {/* Sort A-Z & Options */}
          <div className="sm:col-span-2 flex items-center gap-1.5">
            <div className="relative flex-1">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full py-1.5 pl-7 pr-2 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer"
                aria-label="Urutkan Daftar Murid"
              >
                <option value="name_asc">Nama A - Z</option>
                <option value="name_desc">Nama Z - A</option>
                <option value="class_asc">Kelas & Nama A-Z</option>
                <option value="points_desc">Poin Tertinggi</option>
                <option value="points_asc">Poin Terendah</option>
              </select>
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2 pointer-events-none" />
            </div>
            <button
              type="button"
              onClick={() => setSortBy(prev => (prev === 'name_asc' ? 'name_desc' : 'name_asc'))}
              className={`p-1.5 rounded-md border text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                sortBy === 'name_asc' || sortBy === 'name_desc'
                  ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
              title={sortBy === 'name_asc' ? 'Urutan A-Z (Klik untuk Z-A)' : 'Urutkan Nama A-Z'}
            >
              {sortBy === 'name_desc' ? (
                <ArrowDownZA className="w-4 h-4" />
              ) : (
                <ArrowUpAZ className="w-4 h-4" />
              )}
            </button>
          </div>

        </div>

        {/* Quick Class Filter Tabs */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 shrink-0 mr-1">
              <Filter className="w-3 h-3" />
              <span>Kelas:</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedClass('Semua')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                selectedClass === 'Semua'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <span>Semua</span>
              <span className={`text-[10px] px-1 rounded tabular-nums ${
                selectedClass === 'Semua' ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
              }`}>
                {students.length}
              </span>
            </button>
            {classStats.sortedClasses.map(cls => {
              const isActive = selectedClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setSelectedClass(cls)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <span>{cls}</span>
                  <span className={`text-[10px] px-1 rounded tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                  }`}>
                    {classStats.counts[cls]}
                  </span>
                </button>
              );
            })}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="shrink-0 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              title="Reset semua filter"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {canManageStudents && selectedStudentIds.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl animate-in fade-in">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <span className="w-6 h-6 rounded-full bg-amber-200 flex items-center justify-center font-bold text-amber-950 text-xs">
              {selectedStudentIds.length}
            </span>
            <span>Murid dipilih untuk tindakan massal</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus {selectedStudentIds.length} Murid Terpilih</span>
            </button>
            <button
              onClick={() => setSelectedStudentIds([])}
              className="px-2.5 py-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Students Table & Card List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-xs text-slate-800">
              Daftar Murid ({filteredStudents.length} Siswa)
            </h3>
            <p className="text-[10px] text-slate-400">Akun Siswa/Ortu aktif otomatis dengan NISN</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold border border-slate-200/80">
              {selectedClass === 'Semua' ? 'Semua Kelas' : `Kelas ${selectedClass}`}
            </span>
            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200/70">
              {sortBy === 'name_asc'
                ? 'Urut: A - Z'
                : sortBy === 'name_desc'
                ? 'Urut: Z - A'
                : sortBy === 'class_asc'
                ? 'Urut: Kelas & A - Z'
                : sortBy === 'points_desc'
                ? 'Urut: Poin Tertinggi'
                : 'Urut: Poin Terendah'}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                {canManageStudents && (
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      title="Pilih semua siswa yang tampil"
                    />
                  </th>
                )}
                <th className="py-2.5 px-2 w-10 text-center">No</th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => setSortBy(prev => (prev === 'name_asc' ? 'name_desc' : 'name_asc'))}
                    className="inline-flex items-center gap-1 hover:text-blue-700 transition-colors cursor-pointer uppercase"
                    title="Urutkan berdasarkan nama A-Z / Z-A"
                  >
                    <span>Murid & NISN</span>
                    {sortBy === 'name_desc' ? (
                      <ArrowDownZA className="w-3.5 h-3.5 text-blue-600" />
                    ) : (
                      <ArrowUpAZ className={`w-3.5 h-3.5 ${sortBy === 'name_asc' ? 'text-blue-600' : 'text-slate-400'}`} />
                    )}
                  </button>
                </th>
                <th className="py-2.5 px-2.5">
                  <button
                    type="button"
                    onClick={() => setSortBy('class_asc')}
                    className="inline-flex items-center gap-1 hover:text-blue-700 transition-colors cursor-pointer uppercase"
                    title="Urutkan berdasarkan kelas & nama A-Z"
                  >
                    <span>Kelas / Gender</span>
                    <ArrowUpDown className={`w-3 h-3 ${sortBy === 'class_asc' ? 'text-blue-600' : 'text-slate-400'}`} />
                  </button>
                </th>
                <th className="py-2.5 px-2.5">Orang Tua / WA</th>
                <th className="py-2.5 px-2 text-center">Poin (+)</th>
                <th className="py-2.5 px-2 text-center">Poin (-)</th>
                <th className="py-2.5 px-2 text-center">
                  <button
                    type="button"
                    onClick={() => setSortBy(prev => (prev === 'points_desc' ? 'points_asc' : 'points_desc'))}
                    className="inline-flex items-center gap-1 hover:text-blue-700 transition-colors cursor-pointer uppercase"
                    title="Urutkan berdasarkan saldo poin"
                  >
                    <span>Saldo</span>
                    <ArrowUpDown className={`w-3 h-3 ${sortBy === 'points_desc' || sortBy === 'points_asc' ? 'text-blue-600' : 'text-slate-400'}`} />
                  </button>
                </th>
                <th className="py-2.5 px-2.5 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={canManageStudents ? 10 : 9} className="py-8 text-center text-slate-400 text-xs">
                    Tidak ada data murid yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st, idx) => {
                  const isSelected = selectedStudentIds.includes(st.id);
                  return (
                  <tr key={st.id} className={`hover:bg-blue-50/40 transition-colors ${isSelected ? 'bg-blue-50/70' : ''}`}>
                    
                    {/* Checkbox */}
                    {canManageStudents && (
                      <td className="py-2 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectStudent(st.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>
                    )}

                    {/* Row Number */}
                    <td className="py-2 px-2 text-center font-semibold text-[11px] text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    
                    {/* Student Info */}
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-md bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0 overflow-hidden text-xs">
                          {st.avatar ? (
                            <img src={st.avatar} alt={st.name} className="w-full h-full object-cover" />
                          ) : (
                            st.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-xs leading-tight">{st.name}</p>
                          <span className="font-mono text-[9px] text-slate-500 bg-slate-100 px-1 py-0.2 rounded">
                            NISN: {st.nisn}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Class & Gender */}
                    <td className="py-2 px-2.5 whitespace-nowrap">
                      <span className="font-bold text-slate-800 text-xs">{st.className}</span>
                      <span className="text-[10px] text-slate-500 ml-1">
                        ({st.gender})
                      </span>
                    </td>

                    {/* Parent Info */}
                    <td className="py-2 px-2.5">
                      <p className="font-medium text-slate-800 text-xs leading-tight">{st.parentName}</p>
                      <a
                        href={`https://wa.me/${st.parentPhone.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-emerald-600 hover:underline flex items-center gap-0.5 mt-0.5"
                      >
                        <Phone className="w-2.5 h-2.5" />
                        <span>{st.parentPhone}</span>
                      </a>
                    </td>

                    {/* Positive Points */}
                    <td className="py-2 px-2 text-center">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 text-xs">
                        +{st.positivePoints}
                      </span>
                    </td>

                    {/* Negative Points */}
                    <td className="py-2 px-2 text-center">
                      <span className="font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200 text-xs">
                        -{st.negativePoints}
                      </span>
                    </td>

                    {/* Total Points */}
                    <td className="py-2 px-2 text-center">
                      <span className={`font-bold text-xs ${st.totalPoints < 0 ? 'text-rose-600' : 'text-blue-700'}`}>
                        {st.totalPoints}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-2 px-2.5 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap ${
                        st.status === 'Sangat Baik'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : st.status === 'Baik'
                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                          : st.status === 'Cukup'
                          ? 'bg-slate-100 text-slate-700 border border-slate-200'
                          : st.status === 'Perlu Pembinaan'
                          ? 'bg-amber-50 text-amber-900 border border-amber-200'
                          : 'bg-rose-50 text-rose-900 border border-rose-200 animate-pulse'
                      }`}>
                        {st.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-2 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        
                        {/* Quick Point Input */}
                        <button
                          onClick={() => handleAddPointForStudent(st)}
                          className="p-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200/60 transition-colors"
                          title="Input Poin Murid"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                        </button>

                        {/* Print Individual PDF Card */}
                        <button
                          onClick={() => handlePrintStudentCard(st)}
                          className="p-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white border border-rose-200/60 transition-colors"
                          title="Cetak Kartu Poin Siswa (PDF)"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>

                        {/* Student ID / QR Code */}
                        <button
                          onClick={() => setQrModalStudent(st)}
                          className="p-1 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200/60 transition-colors"
                          title="Kartu Akses QR & NISN"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>

                        {/* Admin & Guru Actions */}
                        {canManageStudents && (
                          <>
                            <button
                              onClick={() => handleOpenEdit(st)}
                              className="p-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-800 hover:text-white border border-slate-200 transition-colors cursor-pointer"
                              title="Edit Data Murid"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setStudentToDelete(st)}
                              className="p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200/80 transition-colors cursor-pointer"
                              title="Hapus Data Murid"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                      </div>
                    </td>

                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ADD / EDIT STUDENT */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">
                    {editingStudent ? 'Edit Data Murid' : 'Tambah Murid Baru'}
                  </h3>
                  <p className="text-xs text-blue-100">Akun portal siswa akan aktif otomatis</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    NISN (Username & Password)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nisn}
                    onChange={(e) => setFormData({ ...formData, nisn: e.target.value })}
                    placeholder="Contoh: 0081234567"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Kelas
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.className}
                    onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                    placeholder="Contoh: X-A, XI-IPA 1"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Masukkan nama lengkap siswa"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nama Orang Tua / Wali
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="Nama Wali Murid"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  No. WhatsApp Orang Tua (Untuk Notifikasi Real-time)
                </label>
                <input
                  type="text"
                  required
                  value={formData.parentPhone}
                  onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                  placeholder="Contoh: 081234567890"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Catatan / Keterangan Khusus
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Catatan prestasi awal, bakat minat, atau kebutuhan khusus..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20 transition-all"
                >
                  {editingStudent ? 'Simpan Perubahan' : 'Daftarkan Murid'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EXCEL MASS IMPORT (KHUSUS ADMIN) */}
      {currentUser?.role === 'admin' && isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Impor Massal Data Murid dari Excel</h3>
                  <p className="text-xs text-emerald-100">Dukung format .xlsx dan .csv dengan parsing cerdas</p>
                </div>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              
              {/* Template Download Prompt */}
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-emerald-950">Unduh Format Template Excel</h4>
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    Gunakan template resmi agar susunan kolom NISN, Nama, Kelas, dan No WA sesuai otomatis.
                  </p>
                </div>
                <button
                  onClick={downloadStudentTemplate}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Template (.xlsx)</span>
                </button>
              </div>

              {/* Upload Drop Area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50/40 rounded-2xl p-6 text-center cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  {importFileName ? `File Terpilih: ${importFileName}` : 'Klik untuk Pilih File Excel / CSV'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Mendukung format .xlsx, .xls, atau .csv</p>
              </div>

              {importError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {/* Preview Table */}
              {importedPreview.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Pratinjau Data ({importedPreview.length} Siswa Siap Diimpor)
                    </span>
                    <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Validasi Sukses
                    </span>
                  </div>

                  <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-[11px] text-slate-600">
                      <thead className="bg-slate-100 font-bold sticky top-0">
                        <tr>
                          <th className="p-2">NISN</th>
                          <th className="p-2">Nama</th>
                          <th className="p-2">Kelas</th>
                          <th className="p-2">L/P</th>
                          <th className="p-2">Orang Tua</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importedPreview.slice(0, 15).map((p, i) => (
                          <tr key={i}>
                            <td className="p-2 font-mono">{p.nisn}</td>
                            <td className="p-2 font-semibold text-slate-800">{p.name}</td>
                            <td className="p-2">{p.className}</td>
                            <td className="p-2">{p.gender}</td>
                            <td className="p-2">{p.parentName}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={importedPreview.length === 0}
                  onClick={handleConfirmBulkImport}
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-md transition-all"
                >
                  Impor {importedPreview.length} Siswa Sekarang
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* MODAL: QR & PORTAL ACCESS CARD */}
      {qrModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-100 text-center">
            <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 p-6 text-white relative">
              <button
                onClick={() => setQrModalStudent(null)}
                className="absolute top-4 right-4 p-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto border border-white/20">
                <QrCode className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-black text-lg mt-3">Kartu Digital SIKAP</h3>
              <p className="text-xs text-blue-100">{settings.schoolName}</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                {/* SVG Simulated QR Code */}
                <div className="w-36 h-36 mx-auto bg-white p-2.5 rounded-xl border border-slate-300 flex items-center justify-center shadow-inner">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=SIKAP_NISN_${qrModalStudent.nisn}`}
                    alt="QR Code Siswa"
                    className="w-full h-full"
                  />
                </div>
                <h4 className="font-bold text-slate-900 text-sm mt-3">{qrModalStudent.name}</h4>
                <p className="text-xs text-slate-500 font-mono">NISN: {qrModalStudent.nisn}</p>
                <p className="text-xs text-blue-700 font-bold mt-0.5">Kelas: {qrModalStudent.className}</p>
              </div>

              {/* Login Info for Parents */}
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200/80 text-left text-xs">
                <p className="font-bold text-blue-950 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>Kredensial Portal Siswa & Wali Murid:</span>
                </p>
                <div className="mt-1 space-y-0.5 font-mono text-[11px] text-blue-900">
                  <p>Username: <strong>{qrModalStudent.nisn}</strong></p>
                  <p>Password: <strong>{qrModalStudent.nisn}</strong></p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => generateStudentCardPDF(qrModalStudent, pointLogs, settings)}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Kartu PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: KONFIRMASI HAPUS SATU SISWA */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in zoom-in-95">
            <div className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Hapus Data Murid?</h3>
                  <p className="text-xs text-slate-500">Tindakan ini permanen dan menghapus catatan siswa</p>
                </div>
              </div>

              <div className="mt-4 p-3.5 rounded-xl bg-rose-50/70 border border-rose-100 text-xs space-y-2">
                <div className="flex justify-between items-center text-slate-700">
                  <span className="text-slate-500">Nama Siswa:</span>
                  <span className="font-bold text-slate-900">{studentToDelete.name}</span>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span className="text-slate-500">NISN:</span>
                  <span className="font-mono font-semibold">{studentToDelete.nisn}</span>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span className="text-slate-500">Kelas:</span>
                  <span className="font-semibold">{studentToDelete.className}</span>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span className="text-slate-500">Saldo Poin:</span>
                  <span className="font-bold text-blue-700">{studentToDelete.totalPoints} Poin</span>
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                Menghapus siswa ini juga akan membersihkan riwayat log poin dan akun akses portal terkait secara otomatis.
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStudentToDelete(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSingleDelete}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Ya, Hapus Murid</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: KONFIRMASI HAPUS MASAL (BULK DELETE) */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in zoom-in-95">
            <div className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Hapus {selectedStudentIds.length} Data Murid?</h3>
                  <p className="text-xs text-slate-500">Tindakan massal ini tidak dapat dibatalkan</p>
                </div>
              </div>

              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <p className="font-semibold">
                  Anda telah memilih {selectedStudentIds.length} murid untuk dihapus sekaligus dari database.
                </p>
                <p className="mt-1 text-amber-800 text-[11px]">
                  Seluruh data poin dan catatan log dari murid-murid ini akan ikut dibersihkan.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBulkDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBulkDelete}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus {selectedStudentIds.length} Murid</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: KONFIRMASI KOSONGKAN SEMUA DATA MURID */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in zoom-in-95">
            <div className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Kosongkan Semua Data Murid?</h3>
                  <p className="text-xs text-slate-500">Mempersiapkan database untuk data sekolah baru</p>
                </div>
              </div>

              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                <p className="font-bold">
                  PERINGATAN: Seluruh {students.length} data murid akan dihapus dari sistem.
                </p>
                <p className="text-[11px] text-rose-800">
                  Fitur ini sangat cocok jika Anda ingin membersihkan seluruh data murid dan menggantinya dengan data murid asli sekolah Anda via Impor Excel.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsClearAllModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearAll}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Ya, Kosongkan Semua</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
