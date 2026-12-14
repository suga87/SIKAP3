import React, { useState, useRef } from 'react';
import {
  Settings,
  Download,
  Upload,
  RefreshCcw,
  Building,
  Save,
  CheckCircle2,
  AlertTriangle,
  X,
  Image as ImageIcon,
  Phone,
  Mail,
  Globe,
  Award,
  Trash2,
  HelpCircle,
  Sparkles,
  Cloud,
  Check,
  Database,
  RefreshCw,
  FileCode2
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface BackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Preset school logos for quick pick
const PRESET_LOGOS = [
  {
    name: 'Logo Prestasi & Karakter (Default)',
    url: 'https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=150&auto=format&fit=crop&q=80',
  },
  {
    name: 'Emblem Pendidikan Biru Emas',
    url: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150&auto=format&fit=crop&q=80',
  },
  {
    name: 'Lencana Obor & Buku Karakter',
    url: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=150&auto=format&fit=crop&q=80',
  },
  {
    name: 'Perisai Garuda & Bintang Prestasi',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
  }
];

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    students,
    pointLogs,
    pointCategories,
    rewards,
    updateSettings,
    backupData,
    restoreData,
    resetToDefaultData,
    forceSyncToCloud,
    isSyncing,
    isCloudConnected,
    lastCloudSync
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'scoring' | 'backup'>('profile');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const [schoolSettings, setSchoolSettings] = useState({
    schoolName: settings.schoolName || '',
    schoolLogo: settings.schoolLogo || '',
    npsn: settings.npsn || '',
    schoolPhone: settings.schoolPhone || '',
    schoolEmail: settings.schoolEmail || '',
    schoolWebsite: settings.schoolWebsite || '',
    academicYear: settings.academicYear || '',
    schoolAddress: settings.schoolAddress || '',
    principalName: settings.principalName || '',
    principalNip: settings.principalNip || '',
    counselorName: settings.counselorName || '',
    counselorNip: settings.counselorNip || '',
    warningThreshold: settings.warningThreshold || 30,
    praiseThreshold: settings.praiseThreshold || 100,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  // Handle Logo Upload via File (Resized Base64 so Firestore doc stays lightweight)
  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedbackMsg({ type: 'error', text: 'File harus berupa gambar (PNG, JPG, SVG, atau WebP).' });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFeedbackMsg({ type: 'error', text: 'Ukuran file gambar maksimal 2 MB agar performa tetap ringan.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.85);
          setSchoolSettings((prev) => ({ ...prev, schoolLogo: compressed }));
        } else {
          setSchoolSettings((prev) => ({ ...prev, schoolLogo: dataUrl }));
        }
        setFeedbackMsg({ type: 'success', text: 'Logo baru berhasil dimuat. Klik "Simpan Data Sekolah" untuk menerapkan.' });
      };
      img.onerror = () => {
        setSchoolSettings((prev) => ({ ...prev, schoolLogo: dataUrl }));
        setFeedbackMsg({ type: 'success', text: 'Logo baru berhasil dimuat. Klik "Simpan Data Sekolah" untuk menerapkan.' });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Handle Force Cloud Sync (Permanent Hosting Persistence)
  const handleForceCloudSync = async () => {
    setFeedbackMsg(null);
    const res = await forceSyncToCloud();
    setFeedbackMsg({
      type: res.success ? 'success' : 'error',
      text: res.message,
    });
  };

  // Handle Download Backup JSON
  const handleDownloadBackup = () => {
    const jsonStr = backupData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_SIKAP_${settings.schoolName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedbackMsg({ type: 'success', text: 'File backup JSON berhasil diunduh ke perangkat Anda!' });
  };

  // Handle Download Default Seed Bundle (defaultData.json)
  const handleDownloadDefaultSeed = () => {
    const raw = JSON.parse(backupData());
    const seedBundle = {
      enabled: true,
      ...raw,
    };
    const blob = new Blob([JSON.stringify(seedBundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'defaultData.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedbackMsg({
      type: 'success',
      text: `File defaultData.json (${students.length} siswa) berhasil diunduh. Data siap ditanamkan permanen ke aplikasi.`,
    });
  };

  // Handle Restore File Upload
  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = restoreData(content);
      if (res.success) {
        setFeedbackMsg({ type: 'success', text: res.message });
      } else {
        setFeedbackMsg({ type: 'error', text: res.message });
      }
    };
    reader.readAsText(file);
  };

  // Handle Save School Settings
  const handleSaveSchoolSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(schoolSettings);
    setFeedbackMsg({ type: 'success', text: 'Pengaturan identitas sekolah & logo berhasil disimpan dan diperbarui di seluruh sistem!' });
  };

  const handleReset = () => {
    resetToDefaultData();
    setShowResetConfirm(false);
    setFeedbackMsg({ type: 'success', text: 'Database berhasil di-reset ke data default bawaan.' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden">
        
        {/* Header Modal */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-950 p-4 text-white relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pengaturan"
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shrink-0">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight">Pengaturan Sekolah & Database</h3>
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-400/20 text-blue-200 border border-blue-300/30">
                  Admin Only
                </span>
              </div>
              <p className="text-blue-100 text-xs mt-0.5">
                Kelola identitas resmi instansi, logo sekolah, kop laporan PDF, dan backup database.
              </p>
            </div>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-white/15">
            <button
              type="button"
              onClick={() => setActiveSubTab('profile')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                activeSubTab === 'profile'
                  ? 'bg-white text-blue-950 shadow-xs'
                  : 'text-blue-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              <span>Identitas & Logo Sekolah</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('scoring')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                activeSubTab === 'scoring'
                  ? 'bg-white text-blue-950 shadow-xs'
                  : 'text-blue-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Batas Poin & Pejabat</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('backup')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                activeSubTab === 'backup'
                  ? 'bg-white text-blue-950 shadow-xs'
                  : 'text-blue-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup & Restore</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          
          {feedbackMsg && (
            <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}>
              {feedbackMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="flex-1 leading-snug">{feedbackMsg.text}</span>
            </div>
          )}

          {/* TAB 1: IDENTITAS & LOGO SEKOLAH */}
          {activeSubTab === 'profile' && (
            <form onSubmit={handleSaveSchoolSettings} className="space-y-4">
              
              {/* Logo Manager Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Logo Resmi Sekolah
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Tampil di Navbar, Header Laporan PDF & Login
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Logo Preview */}
                  <div className="relative group shrink-0">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border-2 border-slate-200 shadow-xs flex items-center justify-center overflow-hidden p-1.5">
                      {schoolSettings.schoolLogo ? (
                        <img
                          src={schoolSettings.schoolLogo}
                          alt="Logo Sekolah"
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Building className="w-10 h-10 text-slate-400" />
                      )}
                    </div>

                    {schoolSettings.schoolLogo && (
                      <button
                        type="button"
                        onClick={() => setSchoolSettings({ ...schoolSettings, schoolLogo: '' })}
                        title="Hapus Logo"
                        className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-rose-600 text-white shadow-md hover:bg-rose-700 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Logo Upload & URL Options */}
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Unggah Logo Baru (File)</span>
                      </button>
                      <input
                        type="file"
                        ref={logoInputRef}
                        onChange={handleLogoFileUpload}
                        accept="image/*"
                        className="hidden"
                      />
                      <span className="text-[11px] text-slate-500">PNG / JPG / WebP (Maks 2MB)</span>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        Atau Gunakan Tautan URL Gambar Logo:
                      </label>
                      <input
                        type="url"
                        placeholder="https://example.com/logo-sekolah.png"
                        value={schoolSettings.schoolLogo}
                        onChange={(e) => setSchoolSettings({ ...schoolSettings, schoolLogo: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                      />
                    </div>

                    {/* Preset Logo Suggestions */}
                    <div className="pt-1">
                      <p className="text-[10px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        <span>Pilihan Contoh Logo Cepat:</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_LOGOS.map((p, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSchoolSettings({ ...schoolSettings, schoolLogo: p.url })}
                            className="px-2 py-0.5 rounded-md bg-white hover:bg-blue-50 border border-slate-200 text-[10px] font-medium text-slate-700 hover:text-blue-700 hover:border-blue-300 transition-colors"
                          >
                            {p.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* School Profile Fields */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Resmi Sekolah / Lembaga <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: SMA Negeri 1 Prestasi Bangsa"
                      value={schoolSettings.schoolName}
                      onChange={(e) => setSchoolSettings({ ...schoolSettings, schoolName: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      NPSN Sekolah
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: 20108990"
                      value={schoolSettings.npsn}
                      onChange={(e) => setSchoolSettings({ ...schoolSettings, npsn: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tahun Pelajaran & Semester Aktif <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: 2024/2025 - Semester Ganjil"
                      value={schoolSettings.academicYear}
                      onChange={(e) => setSchoolSettings({ ...schoolSettings, academicYear: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. Telepon / WhatsApp Sekolah
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        placeholder="(021) 7890123 / 08123456789"
                        value={schoolSettings.schoolPhone}
                        onChange={(e) => setSchoolSettings({ ...schoolSettings, schoolPhone: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Lengkap Sekolah (Tercetak di KOP Surat & Kartu Siswa) <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Jl. Pendidikan Karakter No. 88, Kelurahan Kebayoran, Jakarta Selatan"
                    value={schoolSettings.schoolAddress}
                    onChange={(e) => setSchoolSettings({ ...schoolSettings, schoolAddress: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Resmi Sekolah
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="email"
                        placeholder="info@sman1prestasibangsa.sch.id"
                        value={schoolSettings.schoolEmail}
                        onChange={(e) => setSchoolSettings({ ...schoolSettings, schoolEmail: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Website Sekolah
                    </label>
                    <div className="relative">
                      <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        placeholder="www.sman1prestasibangsa.sch.id"
                        value={schoolSettings.schoolWebsite}
                        onChange={(e) => setSchoolSettings({ ...schoolSettings, schoolWebsite: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Data Sekolah</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: AMBANG BATAS & PEJABAT PENANDATANGAN */}
          {activeSubTab === 'scoring' && (
            <form onSubmit={handleSaveSchoolSettings} className="space-y-4">
              
              {/* Pejabat Penandatangan */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-purple-600" />
                  <span>Pejabat Penandatangan Laporan (KOP PDF & Piagam)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Kepala Sekolah <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Drs. H. Mulyadi, M.Pd."
                      value={schoolSettings.principalName}
                      onChange={(e) => setSchoolSettings({ ...schoolSettings, principalName: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      NIP Kepala Sekolah
                    </label>
                    <input
                      type="text"
                      placeholder="19680512 199303 1 005"
                      value={schoolSettings.principalNip}
                      onChange={(e) => setSchoolSettings({ ...schoolSettings, principalNip: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Koordinator Guru BK / Kesiswaan <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ibu Ratna Dewi, S.Psi."
                      value={schoolSettings.counselorName}
                      onChange={(e) => setSchoolSettings({ ...schoolSettings, counselorName: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      NIP Guru BK / Kesiswaan
                    </label>
                    <input
                      type="text"
                      placeholder="19840210 200801 2 012"
                      value={schoolSettings.counselorNip}
                      onChange={(e) => setSchoolSettings({ ...schoolSettings, counselorNip: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Ambang Batas Penilaian */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Aturan Ambang Batas Karakter Murid</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Batas Poin Peringatan Pembinaan (-)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={5}
                        max={300}
                        required
                        value={schoolSettings.warningThreshold}
                        onChange={(e) => setSchoolSettings({ ...schoolSettings, warningThreshold: Number(e.target.value) })}
                        className="w-28 px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold bg-white"
                      />
                      <span className="text-[11px] text-slate-500">Poin Pelanggaran</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Siswa dengan total pelanggaran ≥ batas ini akan ditandai berstatus <strong>Perlu Pembinaan</strong>.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Batas Bintang Karakter Prestasi (+)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={20}
                        max={500}
                        required
                        value={schoolSettings.praiseThreshold}
                        onChange={(e) => setSchoolSettings({ ...schoolSettings, praiseThreshold: Number(e.target.value) })}
                        className="w-28 px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold bg-white"
                      />
                      <span className="text-[11px] text-slate-500">Poin Kebaikan</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Siswa dengan total kebaikan ≥ batas ini berhak mendapatkan predikat <strong>Sangat Baik / Teladan</strong>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Aturan Penilaian</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: BACKUP & RESTORE DATA */}
          {activeSubTab === 'backup' && (
            <div className="space-y-4">
              {/* Live Data Summary & Permanent Hosting Sync */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isCloudConnected
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                        : 'bg-amber-100 border-amber-300 text-amber-700'
                    }`}>
                      <Cloud className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-xs font-bold text-slate-900">
                          Google Cloud Firestore (Data Permanen Hosting)
                        </h4>
                        <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                          isCloudConnected
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isCloudConnected ? 'bg-emerald-600 animate-pulse' : 'bg-amber-600'}`} />
                          {isCloudConnected ? 'Tersambung Real-time' : 'Offline'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        Data aktif saat ini: <strong>{students.length} Murid</strong>,{' '}
                        <strong>{pointLogs.length} Log Poin</strong>,{' '}
                        <strong>{pointCategories.length} Kategori</strong>,{' '}
                        <strong>{rewards.length} Hadiah</strong>.
                      </p>
                      {lastCloudSync && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Sinkronisasi cloud terakhir: {new Date(lastCloudSync).toLocaleString('id-ID')}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleForceCloudSync}
                    disabled={isSyncing}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Menyimpan...' : 'Simpan Permanen ke Cloud'}</span>
                  </button>
                </div>

                <div className="p-2.5 rounded-lg bg-white/80 border border-blue-200/70 text-[11px] text-slate-700 flex items-start gap-2">
                  <Database className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    Klik <strong>Simpan Permanen ke Cloud</strong> untuk mengunci seluruh {students.length} data murid ke database Cloud Firestore secara terpecah (mendukung ribuan siswa) agar saat aplikasi di-hosting atau dibuka dari perangkat lain, datanya tetap sama.
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-100 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                    Cadangkan & Pulihkan Database Sistem SIKAP
                  </h4>
                  <p className="text-[11px] text-purple-800/80 mt-0.5">
                    Gunakan fitur ini secara berkala untuk mengamankan data seluruh siswa, histori poin karakter, katalog hadiah, dan akun guru.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Backup Button */}
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="p-3.5 rounded-xl bg-white border border-purple-200 hover:border-purple-500 hover:shadow-sm transition-all text-left flex items-center justify-between group"
                  >
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                        Unduh Backup Database (.json)
                      </h5>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Simpan seluruh data sekolah & murid ke file JSON lokal.
                      </p>
                    </div>
                    <Download className="w-5 h-5 text-purple-600 shrink-0 ml-2" />
                  </button>

                  {/* Restore Button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3.5 rounded-xl bg-white border border-purple-200 hover:border-purple-500 hover:shadow-sm transition-all text-left flex items-center justify-between cursor-pointer group"
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleRestoreFile}
                      accept=".json"
                      className="hidden"
                    />
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                        Pulihkan / Restore Database
                      </h5>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Unggah file backup JSON untuk memulihkan seluruh data.
                      </p>
                    </div>
                    <Upload className="w-5 h-5 text-purple-600 shrink-0 ml-2" />
                  </button>
                </div>

                {/* Export as Built-in Default Seed */}
                <button
                  type="button"
                  onClick={handleDownloadDefaultSeed}
                  className="w-full p-3 rounded-xl bg-white border border-indigo-200 hover:border-indigo-500 hover:shadow-sm transition-all text-left flex items-center justify-between cursor-pointer group"
                >
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      Ekspor Data Bawaan Aplikasi (defaultData.json)
                    </h5>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Unduh snapshot {students.length} siswa dalam format data bawaan statis untuk ditanamkan ke kode sumber aplikasi.
                    </p>
                  </div>
                  <FileCode2 className="w-5 h-5 text-indigo-600 shrink-0 ml-2" />
                </button>
              </div>

              {/* Reset Default Data */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                {!showResetConfirm ? (
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">Reset ke Data Awal Bawaan</h5>
                      <p className="text-[11px] text-slate-500">
                        Kembalikan semua pengaturan dan data simulasi murid ke standar bawaan aplikasi SIKAP.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm(true)}
                      className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RefreshCcw className="w-3.5 h-3.5" />
                      <span>Reset Data Awal</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-3 bg-rose-50 rounded-lg border border-rose-200 text-xs text-rose-900 animate-in fade-in">
                    <p className="font-bold">Konfirmasi Reset Database:</p>
                    <p className="text-[11px] text-rose-800 mt-1">
                      Apakah Anda yakin ingin mengembalikan seluruh data murid dan riwayat ke kondisi demo awal?
                    </p>
                    <div className="mt-3 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowResetConfirm(false)}
                        className="px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-white rounded border border-slate-300"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="px-3 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded shadow-xs flex items-center gap-1"
                      >
                        <RefreshCcw className="w-3 h-3" />
                        <span>Ya, Reset Database</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
            <span>Perubahan data sekolah akan langsung berlaku pada Kartu Siswa, KOP PDF, dan Portal Ortu.</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition-colors"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};

