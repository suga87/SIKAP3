import React, { useState, useMemo } from 'react';
import {
  X,
  UserCheck,
  GraduationCap,
  BookOpen,
  HeartHandshake,
  ShieldCheck,
  Trash2,
  Edit2,
  Plus,
  Search,
  KeyRound,
  Phone,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { User, TeacherType } from '../types';

interface ManageTeachersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const COMMON_SUBJECTS = [
  'Matematika',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Pendidikan Agama Islam (PAI)',
  'Ilmu Pengetahuan Alam (IPA)',
  'Ilmu Pengetahuan Sosial (IPS)',
  'Pendidikan Pancasila & Kewarganegaraan (PKn)',
  'Pendidikan Jasmani & Olahraga (PJOK)',
  'Seni Budaya',
  'Prakarya & Kewirausahaan',
  'Informatika / TIK',
  'Bahasa Daerah / Muatan Lokal',
  'Lainnya / Khusus'
];

export const ManageTeachersModal: React.FC<ManageTeachersModalProps> = ({ isOpen, onClose }) => {
  const {
    users,
    students,
    currentUser,
    addTeacherUser,
    editTeacherUser,
    deleteTeacherUser,
    restoreDefaultAdmin
  } = useApp();

  // Active view: 'list' or 'form'
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);

  // Filter & Search in list
  const [filterType, setFilterType] = useState<'all' | TeacherType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [teacherType, setTeacherType] = useState<TeacherType>('mapel');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('guru123');
  const [showPassword, setShowPassword] = useState(false);
  const [subject, setSubject] = useState('Matematika');
  const [customSubject, setCustomSubject] = useState('');
  const [waliClass, setWaliClass] = useState('X-A');
  const [customClass, setCustomClass] = useState('');
  const [phone, setPhone] = useState('0812');
  const [nip, setNip] = useState('');

  // Delete confirmation
  const [teacherToDelete, setTeacherToDelete] = useState<User | null>(null);
  const [adminRestoreMessage, setAdminRestoreMessage] = useState<string | null>(null);

  // Available classes in school from students data (sorted naturally)
  const schoolClasses = useMemo(() => {
    const list = Array.from(new Set<string>(students.map(s => (s.className || '').trim())))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));
    return list.length > 0 ? list : ['X-A', 'X-B', 'XI-IPA', 'XI-IPS', 'XII-IPA', 'XII-IPS'];
  }, [students]);

  // All teachers list
  const teachersList = useMemo(() => {
    return users.filter(u => u.role === 'guru');
  }, [users]);

  // Filtered teachers list
  const filteredTeachers = useMemo(() => {
    return teachersList.filter(t => {
      // Type classification match
      const currentClassification: TeacherType = t.teacherType || (
        t.name.toLowerCase().includes('bk') || (t.className && t.className.toLowerCase().includes('bk'))
          ? 'bk'
          : t.className && t.className !== 'Semua Kelas'
          ? 'wali_kelas'
          : 'mapel'
      );

      const matchesType = filterType === 'all' || currentClassification === filterType;

      // Search match
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        t.name.toLowerCase().includes(q) ||
        t.username.toLowerCase().includes(q) ||
        (t.subject && t.subject.toLowerCase().includes(q)) ||
        (t.className && t.className.toLowerCase().includes(q)) ||
        (t.phone && t.phone.includes(q))
      );

      return matchesType && matchesSearch;
    });
  }, [teachersList, filterType, searchQuery]);

  // Statistics
  const classificationStats = useMemo(() => {
    let mapelCount = 0;
    let waliCount = 0;
    let bkCount = 0;

    teachersList.forEach(t => {
      const type = t.teacherType || (
        t.name.toLowerCase().includes('bk') || (t.className && t.className.toLowerCase().includes('bk'))
          ? 'bk'
          : t.className && t.className !== 'Semua Kelas'
          ? 'wali_kelas'
          : 'mapel'
      );
      if (type === 'mapel') mapelCount++;
      else if (type === 'wali_kelas') waliCount++;
      else if (type === 'bk') bkCount++;
    });

    return {
      total: teachersList.length,
      mapel: mapelCount,
      wali: waliCount,
      bk: bkCount
    };
  }, [teachersList]);

  if (!isOpen) return null;

  // Reset form
  const resetForm = () => {
    setEditingTeacherId(null);
    setTeacherType('mapel');
    setName('');
    setUsername('');
    setPassword('guru123');
    setShowPassword(false);
    setSubject('Matematika');
    setCustomSubject('');
    setWaliClass(schoolClasses[0] || 'X-A');
    setCustomClass('');
    setPhone('0812');
    setNip('');
  };

  // Open edit mode
  const handleStartEdit = (teacher: User) => {
    setEditingTeacherId(teacher.id);
    const resolvedType: TeacherType = teacher.teacherType || (
      teacher.name.toLowerCase().includes('bk') || (teacher.className && teacher.className.toLowerCase().includes('bk'))
        ? 'bk'
        : teacher.className && teacher.className !== 'Semua Kelas'
        ? 'wali_kelas'
        : 'mapel'
    );
    setTeacherType(resolvedType);
    setName(teacher.name);
    setUsername(teacher.username);
    setPassword(teacher.password || 'guru123');
    setPhone(teacher.phone || '0812');
    setNip(teacher.nip || '');

    if (resolvedType === 'mapel') {
      if (teacher.subject && COMMON_SUBJECTS.includes(teacher.subject)) {
        setSubject(teacher.subject);
        setCustomSubject('');
      } else {
        setSubject('Lainnya / Khusus');
        setCustomSubject(teacher.subject || '');
      }
    } else if (resolvedType === 'wali_kelas') {
      if (teacher.className && schoolClasses.includes(teacher.className)) {
        setWaliClass(teacher.className);
        setCustomClass('');
      } else {
        setWaliClass('Lainnya');
        setCustomClass(teacher.className || '');
      }
      setSubject(teacher.subject || '');
    }

    setActiveTab('create');
  };

  // Handle Form Submit (Add or Edit)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;

    // Determine final subject and className based on classification
    let finalSubject = '';
    let finalClass = 'Semua Kelas';

    if (teacherType === 'mapel') {
      finalSubject = subject === 'Lainnya / Khusus' ? (customSubject.trim() || 'Mata Pelajaran') : subject;
      finalClass = 'Semua Kelas';
    } else if (teacherType === 'wali_kelas') {
      finalClass = waliClass === 'Lainnya' ? (customClass.trim() || 'X-A') : waliClass;
      finalSubject = subject.trim() || 'Wali Kelas';
    } else if (teacherType === 'bk') {
      finalSubject = 'Bimbingan & Konseling';
      finalClass = 'Semua Kelas';
    }

    if (editingTeacherId) {
      // Update existing
      editTeacherUser(editingTeacherId, {
        name: name.trim(),
        username: username.trim().toLowerCase(),
        password: password.trim() || 'guru123',
        teacherType,
        subject: finalSubject,
        className: finalClass,
        phone: phone.trim(),
        nip: nip.trim() || undefined
      });
    } else {
      // Create new
      addTeacherUser({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        password: password.trim() || 'guru123',
        role: 'guru',
        teacherType,
        subject: finalSubject,
        className: finalClass,
        phone: phone.trim(),
        nip: nip.trim() || undefined
      });
    }

    resetForm();
    setActiveTab('list');
  };

  // Handle delete
  const handleConfirmDelete = () => {
    if (teacherToDelete) {
      deleteTeacherUser(teacherToDelete.id);
      setTeacherToDelete(null);
    }
  };

  // Handle admin recovery action
  const handleRestoreAdminClick = () => {
    const res = restoreDefaultAdmin();
    setAdminRestoreMessage(res.message);
    setTimeout(() => setAdminRestoreMessage(null), 5000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in zoom-in-95">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 p-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
              <UserCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight">Kelola Akun Guru & Pengajar</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/20 uppercase tracking-wider">
                  Khusus Admin
                </span>
              </div>
              <p className="text-blue-100 text-xs mt-0.5">
                Klasifikasi Guru Mata Pelajaran, Wali Kelas, dan Guru BK (Bimbingan Konseling)
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Tutup Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Classification Counter Summary */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 grid grid-cols-4 gap-2 text-center text-xs shrink-0">
          <button
            type="button"
            onClick={() => { setFilterType('all'); setActiveTab('list'); }}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              filterType === 'all' && activeTab === 'list'
                ? 'bg-white border-blue-400 shadow-xs ring-1 ring-blue-400'
                : 'bg-white/60 border-slate-200 hover:bg-white'
            }`}
          >
            <p className="text-[10px] uppercase font-bold text-slate-500">Semua Guru</p>
            <p className="text-base font-extrabold text-slate-800">{classificationStats.total}</p>
          </button>

          <button
            type="button"
            onClick={() => { setFilterType('mapel'); setActiveTab('list'); }}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              filterType === 'mapel' && activeTab === 'list'
                ? 'bg-blue-50 border-blue-400 shadow-xs ring-1 ring-blue-400'
                : 'bg-white/60 border-slate-200 hover:bg-blue-50/50'
            }`}
          >
            <p className="text-[10px] uppercase font-bold text-blue-600 flex items-center justify-center gap-1">
              <BookOpen className="w-3 h-3" />
              <span>Guru Mapel</span>
            </p>
            <p className="text-base font-extrabold text-blue-700">{classificationStats.mapel}</p>
          </button>

          <button
            type="button"
            onClick={() => { setFilterType('wali_kelas'); setActiveTab('list'); }}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              filterType === 'wali_kelas' && activeTab === 'list'
                ? 'bg-emerald-50 border-emerald-400 shadow-xs ring-1 ring-emerald-400'
                : 'bg-white/60 border-slate-200 hover:bg-emerald-50/50'
            }`}
          >
            <p className="text-[10px] uppercase font-bold text-emerald-600 flex items-center justify-center gap-1">
              <GraduationCap className="w-3 h-3" />
              <span>Wali Kelas</span>
            </p>
            <p className="text-base font-extrabold text-emerald-700">{classificationStats.wali}</p>
          </button>

          <button
            type="button"
            onClick={() => { setFilterType('bk'); setActiveTab('list'); }}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              filterType === 'bk' && activeTab === 'list'
                ? 'bg-purple-50 border-purple-400 shadow-xs ring-1 ring-purple-400'
                : 'bg-white/60 border-slate-200 hover:bg-purple-50/50'
            }`}
          >
            <p className="text-[10px] uppercase font-bold text-purple-600 flex items-center justify-center gap-1">
              <HeartHandshake className="w-3 h-3" />
              <span>Guru BK</span>
            </p>
            <p className="text-base font-extrabold text-purple-700">{classificationStats.bk}</p>
          </button>
        </div>

        {/* Action Tabs Header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 bg-white shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => { resetForm(); setActiveTab('list'); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Daftar Guru Terdaftar ({teachersList.length})
            </button>
            <button
              onClick={() => { resetForm(); setActiveTab('create'); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'create'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-blue-600 hover:bg-blue-50'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingTeacherId ? 'Edit Akun Guru' : 'Tambah Guru Baru'}</span>
            </button>
          </div>

          {activeTab === 'list' && (
            <div className="relative w-48 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari guru / mapel / kelas..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        {/* Modal Body: Content Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {/* TAB 1: LIST GURU */}
          {activeTab === 'list' && (
            <div className="space-y-3">
              
              {/* Filter pills */}
              <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
                <span>Menampilkan: <strong>{filteredTeachers.length}</strong> guru</span>
                <div className="flex items-center gap-1">
                  <span className="text-[11px]">Klasifikasi:</span>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="text-xs font-semibold px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="all">Semua Klasifikasi</option>
                    <option value="mapel">📘 Guru Mata Pelajaran</option>
                    <option value="wali_kelas">📗 Wali Kelas</option>
                    <option value="bk">💜 Guru BK</option>
                  </select>
                </div>
              </div>

              {filteredTeachers.length === 0 ? (
                <div className="text-center py-10 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
                  <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Tidak ada data guru yang cocok</p>
                  <p className="text-[11px] text-slate-500">
                    Coba sesuaikan kata kunci pencarian atau tambah akun guru baru.
                  </p>
                  <button
                    onClick={() => { resetForm(); setActiveTab('create'); }}
                    className="mt-2 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Akun Guru Sekarang</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredTeachers.map((teacher) => {
                    const resolvedType: TeacherType = teacher.teacherType || (
                      teacher.name.toLowerCase().includes('bk') || (teacher.className && teacher.className.toLowerCase().includes('bk'))
                        ? 'bk'
                        : teacher.className && teacher.className !== 'Semua Kelas'
                        ? 'wali_kelas'
                        : 'mapel'
                    );

                    return (
                      <div
                        key={teacher.id}
                        className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                          resolvedType === 'bk'
                            ? 'bg-purple-50/40 border-purple-200 hover:border-purple-300'
                            : resolvedType === 'wali_kelas'
                            ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
                            : 'bg-blue-50/40 border-blue-200 hover:border-blue-300'
                        }`}
                      >
                        {/* Top: Header Info */}
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-slate-900 truncate" title={teacher.name}>
                                {teacher.name}
                              </h4>
                              <p className="text-[11px] text-slate-500 font-mono">
                                @{teacher.username}
                              </p>
                            </div>

                            {/* Classification Badge */}
                            {resolvedType === 'mapel' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 border border-blue-200 shrink-0">
                                <BookOpen className="w-3 h-3" />
                                <span>Guru Mapel</span>
                              </span>
                            )}
                            {resolvedType === 'wali_kelas' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                                <GraduationCap className="w-3 h-3" />
                                <span>Wali Kelas</span>
                              </span>
                            )}
                            {resolvedType === 'bk' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 border border-purple-200 shrink-0">
                                <HeartHandshake className="w-3 h-3" />
                                <span>Guru BK</span>
                              </span>
                            )}
                          </div>

                          {/* Specific Assignment Details */}
                          <div className="text-[11px] space-y-0.5 bg-white/70 p-2 rounded-lg border border-slate-200/60">
                            {resolvedType === 'mapel' && (
                              <p className="text-slate-700">
                                <strong>Mapel:</strong> {teacher.subject || 'Mata Pelajaran Umum'}
                              </p>
                            )}
                            {resolvedType === 'wali_kelas' && (
                              <p className="text-slate-700">
                                <strong>Wali Kelas:</strong> <span className="font-bold text-emerald-700">{teacher.className || 'X-A'}</span>
                                {teacher.subject ? ` (${teacher.subject})` : ''}
                              </p>
                            )}
                            {resolvedType === 'bk' && (
                              <p className="text-purple-900 font-medium">
                                <strong>Tugas:</strong> Bimbingan Konseling (Semua Kelas)
                              </p>
                            )}
                            {teacher.nip && (
                              <p className="text-slate-500 text-[10px]">
                                <strong>NIP:</strong> {teacher.nip}
                              </p>
                            )}
                            {teacher.phone && (
                              <p className="text-slate-600 text-[10px] flex items-center gap-1">
                                <Phone className="w-2.5 h-2.5 text-emerald-600" />
                                <span>WA: {teacher.phone}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Bottom Actions: Edit & Delete */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                          <span className="text-[10px] text-slate-400 font-mono">
                            Pass: ••••••••
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(teacher)}
                              className="px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100/70 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                              title="Edit Data Guru"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setTeacherToDelete(teacher)}
                              className="px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100/70 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                              title="Hapus Akun Guru"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Admin Protection & Recovery Card */}
              <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  <div className="text-[11px]">
                    <span className="font-bold text-slate-800">Akun Administrator Sistem Terproteksi</span>
                    <p className="text-slate-500">
                      Akun admin utama dilindungi dari penghapusan tidak sengaja. Kredensial default: <strong>admin</strong> / <strong>admin123</strong>.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRestoreAdminClick}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 shadow-2xs flex items-center gap-1 shrink-0 cursor-pointer"
                  title="Pastikan Akun Admin Default Tersedia"
                >
                  <RotateCcw className="w-3 h-3 text-blue-600" />
                  <span>Cek / Pulihkan Admin</span>
                </button>
              </div>

              {adminRestoreMessage && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{adminRestoreMessage}</span>
                </div>
              )}

            </div>
          )}

          {/* TAB 2: FORM TAMBAH / EDIT GURU */}
          {activeTab === 'create' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Classification Selector (Dropdown / Radios) */}
              <div className="bg-gradient-to-br from-blue-50/60 to-purple-50/60 p-3.5 rounded-xl border border-blue-200/80 space-y-2">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Pilih Klasifikasi Tugas Guru</span>
                  <span className="text-rose-500">*</span>
                </label>
                
                {/* Dropdown Select for Classification */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setTeacherType('mapel')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      teacherType === 'mapel'
                        ? 'bg-white border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                        : 'bg-white/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        teacherType === 'mapel' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Guru Mapel</p>
                        <p className="text-[10px] text-slate-500">Mata Pelajaran</p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTeacherType('wali_kelas')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      teacherType === 'wali_kelas'
                        ? 'bg-white border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'bg-white/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        teacherType === 'wali_kelas' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Wali Kelas</p>
                        <p className="text-[10px] text-slate-500">Pembina Kelas</p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTeacherType('bk')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      teacherType === 'bk'
                        ? 'bg-white border-purple-500 ring-2 ring-purple-500/20 shadow-xs'
                        : 'bg-white/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        teacherType === 'bk' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        <HeartHandshake className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Guru BK</p>
                        <p className="text-[10px] text-slate-500">Bimbingan Konseling</p>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Dropdown Alternative */}
                <div className="pt-1">
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Atau gunakan Dropdown Klasifikasi:
                  </label>
                  <select
                    value={teacherType}
                    onChange={(e) => setTeacherType(e.target.value as TeacherType)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="mapel">📘 Guru Mata Pelajaran (Pengajar Mapel Spesifik)</option>
                    <option value="wali_kelas">📗 Wali Kelas (Bertanggung Jawab atas 1 Rombel Kelas)</option>
                    <option value="bk">💜 Guru BK / Bimbingan Konseling (Layanan Bimbingan & Konseling Sekolah)</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Inputs based on Teacher Type */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Rincian Tugas & Bidang Guru</span>
                </h4>

                {/* IF GURU MAPEL */}
                {teacherType === 'mapel' && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Pilih Mata Pelajaran yang Diampu
                      </label>
                      <select
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                      >
                        {COMMON_SUBJECTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {subject === 'Lainnya / Khusus' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nama Mata Pelajaran Khusus
                        </label>
                        <input
                          type="text"
                          required
                          value={customSubject}
                          onChange={(e) => setCustomSubject(e.target.value)}
                          placeholder="Contoh: Robotika, Bahasa Jepang, dsb"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* IF WALI KELAS */}
                {teacherType === 'wali_kelas' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Wali Kelas untuk Rombel:
                      </label>
                      <select
                        value={waliClass}
                        onChange={(e) => setWaliClass(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-emerald-800"
                      >
                        {schoolClasses.map((c) => (
                          <option key={c} value={c}>Kelas {c}</option>
                        ))}
                        <option value="Lainnya">+ Tambah Kelas Lainnya</option>
                      </select>
                    </div>

                    {waliClass === 'Lainnya' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nama Kelas Baru
                        </label>
                        <input
                          type="text"
                          required
                          value={customClass}
                          onChange={(e) => setCustomClass(e.target.value)}
                          placeholder="Contoh: X-C, XI-MIPA-1"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mata Pelajaran yang Diampu (Opsional)
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Contoh: Matematika / Wali Kelas X-A"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                )}

                {/* IF GURU BK */}
                {teacherType === 'bk' && (
                  <div className="p-3 bg-purple-100/60 rounded-xl border border-purple-200 text-purple-900 text-xs space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <HeartHandshake className="w-4 h-4 text-purple-700" />
                      <span>Guru Bimbingan dan Konseling (BK)</span>
                    </p>
                    <p className="text-[11px] text-purple-800 leading-relaxed">
                      Memiliki akses pembinaan menyeluruh ke <strong>semua kelas</strong>, audit kedisiplinan, pemanggilan orang tua, dan penanganan siswa berstatus 'Perlu Pembinaan' & 'Peringatan Keras'.
                    </p>
                  </div>
                )}
              </div>

              {/* General Account Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Informasi Biodata & Akun Login
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Bpk. Budi Santoso, S.Pd"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      NIP (Nomor Induk Pegawai - Opsional)
                    </label>
                    <input
                      type="text"
                      value={nip}
                      onChange={(e) => setNip(e.target.value)}
                      placeholder="198503152010011002"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Username Login <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                      placeholder="guru_budi"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Password Akun</span>
                      <span className="text-[10px] text-slate-400">Default: guru123</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="guru123"
                        className="w-full pl-3 pr-8 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. WhatsApp / HP
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="08123456789"
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                      />
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => { resetForm(); setActiveTab('list'); }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{editingTeacherId ? 'Simpan Perubahan Guru' : 'Tambah Akun Guru'}</span>
                </button>
              </div>

            </form>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <p className="text-[11px]">
            Login guru menggunakan <strong>Username</strong> dan <strong>Password</strong> masing-masing.
          </p>
          <button
            onClick={onClose}
            className="px-3 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Tutup
          </button>
        </div>

      </div>

      {/* CONFIRMATION MODAL: DELETE TEACHER */}
      {teacherToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-2xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-4 border border-slate-100 space-y-3">
            <div className="flex items-center gap-2.5 text-rose-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h4 className="font-bold text-sm text-slate-800">Hapus Akun Guru?</h4>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Anda yakin ingin menghapus akun pengajar <strong>"{teacherToDelete.name}"</strong> (@{teacherToDelete.username})? Guru ini tidak akan bisa login lagi ke aplikasi.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setTeacherToDelete(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs cursor-pointer"
              >
                Ya, Hapus Akun
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
