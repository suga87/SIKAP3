import React, { useState, useMemo, useEffect } from 'react';
import {
  PlusCircle,
  Award,
  AlertTriangle,
  Search,
  CheckCircle2,
  Users,
  MessageSquare,
  Sparkles,
  Zap,
  ArrowRight,
  HelpCircle,
  Plus,
  Sliders,
  ArrowUpAZ
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PointCategory, PointType, Student } from '../types';
import { createWhatsAppNotificationUrl } from '../utils/exportUtils';
import { ManageCategoriesModal } from './ManageCategoriesModal';

export const PointInputView: React.FC = () => {
  const {
    students,
    pointCategories,
    addPointLog,
    addCategory,
    selectedStudentForAction,
    setSelectedStudentForAction,
    settings,
    currentUser
  } = useApp();

  // Mode: Single vs Batch
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [selectedSingleStudentId, setSelectedSingleStudentId] = useState<string>('');

  // Search, Filter & Sort
  const [studentSearch, setStudentSearch] = useState('');
  const [classFilter, setClassFilter] = useState('Semua');
  const [studentSort, setStudentSort] = useState<'name_asc' | 'class_asc'>('name_asc');

  // Point Details
  const [pointType, setPointType] = useState<PointType>('positive');
  const [selectedCategory, setSelectedCategory] = useState<PointCategory | null>(null);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [customPoints, setCustomPoints] = useState<number>(10);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [notes, setNotes] = useState('');

  // Result state
  const [lastLoggedStudent, setLastLoggedStudent] = useState<Student | null>(null);
  const [lastLoggedMessage, setLastLoggedMessage] = useState<string>('');
  const [lastLoggedWaUrl, setLastLoggedWaUrl] = useState<string>('');

  // Class options sorted naturally (e.g. 7A, 7B, 8A, 9A, X-A, XI-A)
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

  const classList = useMemo(() => {
    return ['Semua', ...classStats.sortedClasses];
  }, [classStats]);

  // Filtered Categories based on positive/negative
  const filteredCategories = useMemo(() => {
    return pointCategories.filter(c => c.type === pointType);
  }, [pointCategories, pointType]);

  // Set default category on type switch
  useEffect(() => {
    if (filteredCategories.length > 0 && !isCustomMode) {
      setSelectedCategory(filteredCategories[0]);
    }
  }, [filteredCategories, isCustomMode]);

  // Filtered & Sorted Students List for Selection
  const filteredStudents = useMemo(() => {
    const filtered = students.filter(s => {
      const matchSearch =
        s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.nisn.includes(studentSearch);
      const normalizedClass = (s.className || '').trim() || 'Tanpa Kelas';
      const matchClass = classFilter === 'Semua' || normalizedClass === classFilter;
      return matchSearch && matchClass;
    });

    return [...filtered].sort((a, b) => {
      if (studentSort === 'class_asc') {
        const classCmp = a.className.localeCompare(b.className, 'id', { numeric: true, sensitivity: 'base' });
        if (classCmp !== 0) return classCmp;
      }
      const nameCmp = a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      if (nameCmp !== 0) return nameCmp;
      return a.className.localeCompare(b.className, 'id', { numeric: true, sensitivity: 'base' });
    });
  }, [students, studentSearch, classFilter, studentSort]);

  // Preselect if navigated from another screen
  useEffect(() => {
    if (selectedStudentForAction) {
      setSelectedSingleStudentId(selectedStudentForAction.id);
      setSelectedStudentIds([selectedStudentForAction.id]);
    } else if (filteredStudents.length > 0 && !selectedSingleStudentId) {
      setSelectedSingleStudentId(filteredStudents[0].id);
    }
  }, [selectedStudentForAction, filteredStudents, selectedSingleStudentId]);

  // Currently selected student object
  const activeStudent = useMemo(() => {
    return students.find(s => s.id === selectedSingleStudentId);
  }, [students, selectedSingleStudentId]);

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const categoryName = isCustomMode ? customCategoryName : selectedCategory?.name || 'Pencatatan Poin';
    const pointsValue = isCustomMode ? Number(customPoints) : selectedCategory?.points || 10;

    if (!categoryName) return;

    if (isBatchMode) {
      if (selectedStudentIds.length === 0) {
        alert('Silakan pilih minimal satu siswa untuk input poin massal.');
        return;
      }

      selectedStudentIds.forEach(stId => {
        addPointLog({
          studentId: stId,
          categoryId: selectedCategory?.id,
          categoryName,
          points: pointsValue,
          type: pointType,
          notes: notes || (pointType === 'positive' ? 'Apresiasi Karakter' : 'Pencatatan Pelanggaran'),
        });
      });

      setLastLoggedMessage(`Berhasil mencatat ${pointType === 'positive' ? '+' : '-'}${pointsValue} poin untuk ${selectedStudentIds.length} siswa terpilih!`);
      setLastLoggedStudent(null);
      setLastLoggedWaUrl('');
      setSelectedStudentIds([]);
      setNotes('');
    } else {
      if (!selectedSingleStudentId) return;

      const res = addPointLog({
        studentId: selectedSingleStudentId,
        categoryId: selectedCategory?.id,
        categoryName,
        points: pointsValue,
        type: pointType,
        notes: notes || (pointType === 'positive' ? 'Apresiasi Karakter' : 'Pencatatan Pelanggaran'),
      });

      if (res.success) {
        setLastLoggedStudent(res.student);
        setLastLoggedMessage(`Poin berhasil dicatat untuk ${res.student.name}! Saldo total sekarang: ${res.student.totalPoints} poin.`);
        if (res.student.parentPhone) {
          const waUrl = createWhatsAppNotificationUrl(res.student, res.log, settings.schoolName);
          setLastLoggedWaUrl(waUrl);
        }
        setNotes('');
      }
    }
  };

  const handleToggleStudentBatch = (id: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAllInClass = () => {
    const ids = filteredStudents.map(s => s.id);
    setSelectedStudentIds(ids);
  };

  return (
    <div className="space-y-4 pb-8">
      
      {/* Header */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">Pencatatan Poin Otomatis</h2>
            <p className="text-[11px] text-slate-500">
              Input poin kebaikan atau pelanggaran siswa dengan notifikasi real-time ke orang tua.
            </p>
          </div>
        </div>

        {/* Actions & Mode Toggle */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsManageModalOpen(true)}
            className="px-2.5 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 shadow-2xs flex items-center gap-1 transition-colors cursor-pointer"
            title="Kelola, ganti bobot poin, dan hapus kriteria penilaian"
          >
            <Sliders className="w-3.5 h-3.5 text-blue-600" />
            <span>Kelola & Ganti Penilaian</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBatchMode(false)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              !isBatchMode
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Perorangan
          </button>
          <button
            type="button"
            onClick={() => setIsBatchMode(true)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              isBatchMode
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Kelompok / Masal ({selectedStudentIds.length})
          </button>
        </div>
      </div>

      {/* Success Notification Alert Bar */}
      {lastLoggedMessage && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-950">{lastLoggedMessage}</p>
              <p className="text-[10px] text-emerald-700">Tersimpan dan tersinkronisasi ke Google Sheets!</p>
            </div>
          </div>

          {lastLoggedWaUrl && lastLoggedStudent && (
            <a
              href={lastLoggedWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Kirim Notifikasi WA ({lastLoggedStudent.parentName})</span>
            </a>
          )}
        </div>
      )}

      {/* Main Two-Column Input Panel */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Col: Student Selector (5 cols) */}
        <div className="lg:col-span-5 space-y-3 bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              <span>{isBatchMode ? 'Pilih Daftar Siswa' : 'Pilih Murid'}</span>
              <span className="text-[10px] font-semibold normal-case px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 tabular-nums">
                {filteredStudents.length}
              </span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStudentSort(prev => (prev === 'name_asc' ? 'class_asc' : 'name_asc'))}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold transition-colors cursor-pointer"
                title="Ubah urutan daftar murid"
              >
                <ArrowUpAZ className="w-3 h-3 text-blue-600" />
                <span>{studentSort === 'name_asc' ? 'Nama A-Z' : 'Per Kelas'}</span>
              </button>
              {isBatchMode && (
                <button
                  type="button"
                  onClick={handleSelectAllInClass}
                  className="text-[11px] text-blue-600 font-bold hover:underline cursor-pointer"
                >
                  Pilih Semua ({filteredStudents.length})
                </button>
              )}
            </div>
          </div>

          {/* Search and Sorted Class Filter */}
          <div className="grid grid-cols-12 gap-1.5">
            <div className="col-span-7 relative">
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Cari nama atau NISN..."
                className="w-full pl-7 pr-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            <div className="col-span-5">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full py-1.5 px-2 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer"
                aria-label="Filter Kelas Murid"
              >
                {classList.map(c => (
                  <option key={c} value={c}>
                    {c === 'Semua'
                      ? `Semua Kelas (${students.length})`
                      : `Kelas ${c} (${classStats.counts[c] || 0})`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Student List selection */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {filteredStudents.length === 0 ? (
              <div className="p-4 text-center text-slate-400 text-xs">
                Tidak ada murid ditemukan.
              </div>
            ) : (
              filteredStudents.map((st, idx) => {
                const isSelected = isBatchMode
                  ? selectedStudentIds.includes(st.id)
                  : selectedSingleStudentId === st.id;

                return (
                  <div
                    key={st.id}
                    onClick={() => {
                      if (isBatchMode) {
                        handleToggleStudentBatch(st.id);
                      } else {
                        setSelectedSingleStudentId(st.id);
                        setSelectedStudentForAction(st);
                      }
                    }}
                    className={`p-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50 border-l-3 border-blue-600'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-semibold text-slate-400 w-5 text-right tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      <div className="w-6 h-6 rounded-md bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs overflow-hidden shrink-0">
                        {st.avatar ? (
                          <img src={st.avatar} alt={st.name} className="w-full h-full object-cover" />
                        ) : (
                          st.name.charAt(0)
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 leading-tight truncate">{st.name}</p>
                        <p className="text-[9px] text-slate-500 font-mono truncate">
                          NISN: {st.nisn} • <span className="font-semibold text-slate-700">{st.className}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-[11px] font-bold tabular-nums ${st.totalPoints < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {st.totalPoints} Poin
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Active Selected Card Preview (Single mode) */}
          {!isBatchMode && activeStudent && (
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold text-slate-400 uppercase">Murid Terpilih:</p>
                <p className="text-xs font-bold text-slate-800">{activeStudent.name}</p>
                <p className="text-[10px] text-slate-500">
                  {activeStudent.className} • Wali: {activeStudent.parentName} ({activeStudent.parentPhone})
                </p>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                  {activeStudent.status}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Point Type, Category, Points & Notes (7 cols) */}
        <div className="lg:col-span-7 space-y-3 bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs">
          
          {/* Point Type Switcher (Positive / Negative) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Jenis Penilaian Poin
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setPointType('positive');
                  setIsCustomMode(false);
                }}
                className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
                  pointType === 'positive'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Award className="w-4 h-4 text-emerald-600" />
                <div className="text-left">
                  <p className="text-xs font-bold">Prestasi / Positif (+)</p>
                  <p className="text-[9px] font-normal text-emerald-700">Kebaikan & budi pekerti</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPointType('negative');
                  setIsCustomMode(false);
                }}
                className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
                  pointType === 'negative'
                    ? 'border-rose-500 bg-rose-50 text-rose-950 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <div className="text-left">
                  <p className="text-xs font-bold">Pelanggaran / Negatif (-)</p>
                  <p className="text-[9px] font-normal text-rose-700">Ketertiban & tata tertib</p>
                </div>
              </button>
            </div>
          </div>

          {/* Categories Grid */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Pilih Kategori Perilaku
              </label>
              {currentUser?.role === 'admin' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsManageModalOpen(true)}
                    className="text-[11px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 flex items-center gap-1 transition-colors cursor-pointer"
                    title="Kelola, ubah poin, atau hapus kriteria penilaian (Khusus Admin)"
                  >
                    <Sliders className="w-3 h-3 text-blue-600" />
                    <span>Kelola / Ganti Poin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCustomMode(!isCustomMode)}
                    className="text-[11px] font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isCustomMode ? 'Master Kategori' : 'Kategori Khusus'}</span>
                  </button>
                </div>
              )}
            </div>

            {!isCustomMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                {filteredCategories.map((cat) => {
                  const isSelected = selectedCategory?.id === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`p-2 rounded-lg text-left border transition-all flex items-start justify-between gap-1.5 ${
                        isSelected
                          ? pointType === 'positive'
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold shadow-xs'
                            : 'bg-rose-50 border-rose-500 text-rose-950 font-bold shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold leading-tight">{cat.name}</p>
                        <p className="text-[9px] text-slate-500 mt-0.5 line-clamp-1">{cat.description}</p>
                      </div>
                      <span className={`shrink-0 px-1.5 py-0.2 rounded text-[11px] font-bold ${
                        pointType === 'positive' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}>
                        {pointType === 'positive' ? `+${cat.points}` : `-${cat.points}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Custom Category Mode */
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Kategori / Kasus Khusus
                  </label>
                  <input
                    type="text"
                    required
                    value={customCategoryName}
                    onChange={(e) => setCustomCategoryName(e.target.value)}
                    placeholder="Contoh: Mewakili Pidato Hari Guru"
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Besaran Poin ({pointType === 'positive' ? '+' : '-'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={customPoints}
                    onChange={(e) => setCustomPoints(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 bg-white font-bold focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Incident Notes Field */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Catatan Keterangan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tuliskan detail kronologi, waktu kejadian, atau apresiasi guru..."
              className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {/* Teacher Identity Stamp */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1.5 border-t border-slate-100">
            <span>
              Guru Pencatat: <strong className="text-slate-800">{currentUser?.name || 'Guru SIKAP'}</strong>
            </span>
            <span className="font-mono text-[10px]">
              {new Date().toLocaleDateString('id-ID', { dateStyle: 'medium' })}
            </span>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className={`w-full py-2.5 px-4 rounded-md font-bold text-xs text-white shadow-xs flex items-center justify-center gap-1.5 transition-colors ${
              pointType === 'positive'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            <span>
              {isBatchMode
                ? `Simpan & Terbitkan Poin untuk ${selectedStudentIds.length} Siswa`
                : `Simpan & Terbitkan Poin (${pointType === 'positive' ? '+' : '-'}${isCustomMode ? customPoints : selectedCategory?.points || 0} Poin)`}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

        </div>

      </form>

      {/* MODAL KELOLA & GANTI RUBRIK PENILAIAN POIN (KHUSUS ADMIN) */}
      {currentUser?.role === 'admin' && (
        <ManageCategoriesModal
          isOpen={isManageModalOpen}
          onClose={() => setIsManageModalOpen(false)}
        />
      )}

    </div>
  );
};
