import React, { useState, useMemo, useRef } from 'react';
import {
  Gift,
  PlusCircle,
  Award,
  CheckCircle2,
  XCircle,
  Coffee,
  PenTool,
  BookOpen,
  Trash2,
  Edit2,
  Clock,
  UserCheck,
  Upload,
  FileSpreadsheet,
  Download,
  Search,
  X,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Reward } from '../types';
import {
  exportRewardsToExcel,
  downloadRewardTemplate,
  parseRewardsExcelFile
} from '../utils/exportUtils';

export const RewardsView: React.FC = () => {
  const {
    rewards,
    redemptions,
    settings,
    addReward,
    editReward,
    deleteReward,
    bulkImportRewards,
    approveRedemption,
    currentUser,
    students,
    requestRedemption
  } = useApp();

  const canManageRewards = currentUser?.role === 'admin' || currentUser?.role === 'guru';

  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'claims'>('catalog');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal Add / Edit Reward
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<Reward | null>(null);
  const [rewardForm, setRewardForm] = useState({
    title: '',
    description: '',
    pointsCost: 50,
    stock: 20,
    category: 'Alat Tulis' as Reward['category'],
    icon: 'PenTool',
  });

  // Modal Student manual claim
  const [isManualClaimOpen, setIsManualClaimOpen] = useState(false);
  const [claimStudentId, setClaimStudentId] = useState('');
  const [claimRewardId, setClaimRewardId] = useState('');
  const [rewardToDelete, setRewardToDelete] = useState<Reward | null>(null);
  const [claimFeedback, setClaimFeedback] = useState<{ message: string; success: boolean } | null>(null);

  // Modal Excel Import
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState('');
  const [importedPreview, setImportedPreview] = useState<Partial<Reward>[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Categories
  const categoriesList = ['Semua', 'Alat Tulis', 'Apresiasi & Piagam', 'Fasilitas Khusus', 'Voucher', 'Lainnya'];

  const filteredRewards = useMemo(() => {
    return rewards.filter(r => {
      const matchCat = selectedCategory === 'Semua' || r.category === selectedCategory;
      const matchSearch =
        !searchTerm.trim() ||
        r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [rewards, selectedCategory, searchTerm]);

  const pendingClaimsCount = useMemo(() => {
    return redemptions.filter(r => r.status === 'pending').length;
  }, [redemptions]);

  const handleOpenAdd = () => {
    setEditingReward(null);
    setRewardForm({
      title: '',
      description: '',
      pointsCost: 50,
      stock: 20,
      category: 'Alat Tulis',
      icon: 'PenTool',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (rew: Reward) => {
    setEditingReward(rew);
    setRewardForm({
      title: rew.title,
      description: rew.description,
      pointsCost: rew.pointsCost,
      stock: rew.stock,
      category: rew.category,
      icon: rew.icon,
    });
    setIsModalOpen(true);
  };

  const handleSaveReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardForm.title) return;

    if (editingReward) {
      editReward(editingReward.id, rewardForm);
    } else {
      addReward(rewardForm);
    }
    setIsModalOpen(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    setImportError('');

    try {
      const parsed = await parseRewardsExcelFile(file);
      if (parsed.length === 0) {
        setImportError('File Excel tidak memiliki data hadiah atau format kolom tidak cocok.');
      } else {
        setImportedPreview(parsed);
      }
    } catch {
      setImportError('Gagal membaca file Excel. Pastikan format file valid (.xlsx / .xls / .csv).');
    }
  };

  const handleConfirmBulkImport = () => {
    if (importedPreview.length > 0) {
      bulkImportRewards(importedPreview);
      setIsImportModalOpen(false);
      setImportedPreview([]);
      setImportFileName('');
      setImportError('');
    }
  };

  const handleExportExcel = () => {
    exportRewardsToExcel(filteredRewards, settings.schoolName, 'xlsx');
  };

  const handleManualClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimStudentId || !claimRewardId) return;

    const res = requestRedemption(claimStudentId, claimRewardId);
    setClaimFeedback({ message: res.message, success: res.success });
    if (res.success) {
      setTimeout(() => {
        setIsManualClaimOpen(false);
        setClaimFeedback(null);
        setClaimStudentId('');
        setClaimRewardId('');
      }, 1500);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      
      {/* Header */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shadow-xs">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">Katalog Hadiah & Apresiasi</h2>
            <p className="text-[11px] text-slate-500">
              Penukaran poin positif siswa dengan piagam prestasi, voucher, dan hadiah motivasi.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {currentUser?.role !== 'siswa' && (
            <button
              onClick={() => setIsManualClaimOpen(true)}
              className="px-2.5 py-1.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs border border-purple-200 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Klaim Siswa</span>
            </button>
          )}

          {canManageRewards && (
            <>
              <button
                onClick={handleOpenAdd}
                className="px-2.5 py-1.5 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Tambah Hadiah</span>
              </button>

              {currentUser?.role === 'admin' && (
                <button
                  onClick={() => {
                    setImportFileName('');
                    setImportedPreview([]);
                    setImportError('');
                    setIsImportModalOpen(true);
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Impor Excel</span>
                </button>
              )}
            </>
          )}

          <button
            onClick={handleExportExcel}
            className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
            title="Ekspor Katalog Hadiah ke File Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ekspor Excel</span>
          </button>
        </div>
      </div>

      {/* Sub Tabs: Katalog vs Klaim Penukaran */}
      <div className="flex items-center justify-between border-b border-slate-200">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveSubTab('catalog')}
            className={`pb-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
              activeSubTab === 'catalog'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Katalog Hadiah ({rewards.length})
          </button>

          {currentUser?.role !== 'siswa' && (
            <button
              onClick={() => setActiveSubTab('claims')}
              className={`pb-2 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'claims'
                  ? 'border-purple-600 text-purple-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>Klaim Penukaran</span>
              {pendingClaimsCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] flex items-center justify-center font-bold">
                  {pendingClaimsCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Search & Category Filter */}
      {activeSubTab === 'catalog' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama hadiah, piagam, voucher, atau kategori..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-purple-500 shadow-2xs"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex gap-1 overflow-x-auto pb-1 items-center">
            {categoriesList.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-purple-600 text-white shadow-xs font-bold'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/70'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: REWARDS CATALOG */}
      {activeSubTab === 'catalog' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredRewards.map((reward) => (
            <div
              key={reward.id}
              className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-2xs flex flex-col justify-between hover:border-purple-300 transition-colors group"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                    {reward.category === 'Alat Tulis' ? (
                      <PenTool className="w-4 h-4" />
                    ) : reward.category === 'Voucher' ? (
                      <Coffee className="w-4 h-4" />
                    ) : reward.category === 'Apresiasi & Piagam' ? (
                      <Award className="w-4 h-4" />
                    ) : (
                      <BookOpen className="w-4 h-4" />
                    )}
                  </div>

                  <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    {reward.pointsCost} Poin
                  </span>
                </div>

                <div className="mt-2.5">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    {reward.category}
                  </span>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-purple-700 transition-colors mt-0.5">
                    {reward.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                    {reward.description}
                  </p>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-500">
                  Stok: <strong className="text-slate-800">{reward.stock} Pcs</strong>
                </span>

                {currentUser?.role === 'admin' ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(reward)}
                      className="p-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200 transition-colors"
                      title="Edit Hadiah"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setRewardToDelete(reward)}
                      className="p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                      title="Hapus Hadiah"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-purple-600 font-bold">Katalog Resmi SIKAP</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: CLAIMS APPROVAL WORKFLOW */}
      {activeSubTab === 'claims' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-3 border-b border-slate-100">
            <h3 className="font-bold text-xs text-slate-800">
              Daftar Permintaan Penukaran Hadiah Murid ({redemptions.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Waktu</th>
                  <th className="py-2.5 px-3">Siswa & Kelas</th>
                  <th className="py-2.5 px-3">Hadiah yang Diklaim</th>
                  <th className="py-2.5 px-2 text-center">Biaya Poin</th>
                  <th className="py-2.5 px-2.5 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {redemptions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                      Belum ada siswa yang mengajukan klaim penukaran hadiah.
                    </td>
                  </tr>
                ) : (
                  redemptions.map((rdm) => (
                    <tr key={rdm.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2 px-3 whitespace-nowrap text-slate-500 text-[10px] font-mono">
                        {new Date(rdm.timestamp).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                      </td>
                      <td className="py-2 px-3">
                        <p className="font-bold text-slate-900 text-xs leading-tight">{rdm.studentName}</p>
                        <p className="text-[9px] text-slate-400">Kelas: {rdm.studentClass}</p>
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-800 text-xs">
                        {rdm.rewardTitle}
                      </td>
                      <td className="py-2 px-2 text-center">
                        <span className="font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded text-xs">
                          {rdm.pointsCost} Poin
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-center">
                        <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          rdm.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : rdm.status === 'pending'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200 animate-pulse'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}>
                          {rdm.status === 'approved' ? 'Disetujui' : rdm.status === 'pending' ? 'Menunggu' : 'Ditolak'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right">
                        {rdm.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => approveRedemption(rdm.id, true)}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs flex items-center gap-0.5"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Setujui</span>
                            </button>
                            <button
                              onClick={() => approveRedemption(rdm.id, false)}
                              className="px-2 py-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-[11px] border border-rose-200"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Tolak</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400">Diproses: {rdm.approvedBy || 'Admin'}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT REWARD */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 p-3.5 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editingReward ? 'Edit Data Hadiah' : 'Tambah Hadiah Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveReward} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama / Judul Hadiah
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Tumbler SIKAP Eksklusif"
                  value={rewardForm.title}
                  onChange={(e) => setRewardForm({ ...rewardForm, title: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600 font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Kategori
                </label>
                <select
                  value={rewardForm.category}
                  onChange={(e) => setRewardForm({ ...rewardForm, category: e.target.value as Reward['category'] })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600 font-semibold"
                >
                  <option value="Alat Tulis">Alat Tulis</option>
                  <option value="Apresiasi & Piagam">Apresiasi & Piagam</option>
                  <option value="Fasilitas Khusus">Fasilitas Khusus</option>
                  <option value="Voucher">Voucher</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Biaya Poin
                  </label>
                  <input
                    type="number"
                    min={5}
                    required
                    value={rewardForm.pointsCost}
                    onChange={(e) => setRewardForm({ ...rewardForm, pointsCost: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600 font-bold text-purple-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Jumlah Stok
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={rewardForm.stock}
                    onChange={(e) => setRewardForm({ ...rewardForm, stock: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Deskripsi / Keterangan
                </label>
                <textarea
                  rows={2}
                  value={rewardForm.description}
                  onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
                  placeholder="Detail isi paket hadiah atau masa berlaku kupon..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600"
                />
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-md"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-md shadow-xs"
                >
                  Simpan Hadiah
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANUAL STUDENT REWARD CLAIM */}
      {isManualClaimOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 p-3.5 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Proses Penukaran Hadiah Siswa</h3>
              <button
                onClick={() => setIsManualClaimOpen(false)}
                className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualClaimSubmit} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Pilih Siswa
                </label>
                <select
                  required
                  value={claimStudentId}
                  onChange={(e) => setClaimStudentId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600 font-semibold"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.className}) - Saldo: {s.totalPoints} Poin
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Pilih Hadiah
                </label>
                <select
                  required
                  value={claimRewardId}
                  onChange={(e) => setClaimRewardId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600 font-semibold"
                >
                  <option value="">-- Pilih Hadiah --</option>
                  {rewards.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.pointsCost} Poin - Stok: {r.stock})
                    </option>
                  ))}
                </select>
              </div>

              {claimFeedback && (
                <div
                  className={`p-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                    claimFeedback.success
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-700'
                  }`}
                >
                  {claimFeedback.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  )}
                  <span>{claimFeedback.message}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-1.5 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsManualClaimOpen(false);
                    setClaimFeedback(null);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-md shadow-xs cursor-pointer"
                >
                  Ajukan Penukaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: KONFIRMASI HAPUS HADIAH */}
      {rewardToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200 animate-in zoom-in-95 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Hapus Hadiah?</h3>
                <p className="text-xs text-slate-500">Katalog hadiah akan dihapus</p>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-600">
              Apakah Anda yakin ingin menghapus katalog hadiah <strong>"{rewardToDelete.title}"</strong> ({rewardToDelete.pointsCost} Poin)?
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRewardToDelete(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteReward(rewardToDelete.id);
                  setRewardToDelete(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Hapus Hadiah</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: IMPOR EXCEL KATALOG HADIAH (KHUSUS ADMIN) */}
      {currentUser?.role === 'admin' && isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 animate-in zoom-in-95">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-700 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Impor Massal Katalog Hadiah dari Excel</h3>
                  <p className="text-xs text-purple-100">Mendukung file .xlsx, .xls, dan .csv dengan format otomatis</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportedPreview([]);
                  setImportFileName('');
                  setImportError('');
                }}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Template Download Prompt */}
              <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-purple-950">Unduh Format Template Excel Hadiah</h4>
                  <p className="text-[11px] text-purple-800 mt-0.5">
                    Gunakan template resmi agar kolom Judul Hadiah, Kategori, Biaya Poin, Stok, dan Deskripsi terpetakan tepat.
                  </p>
                </div>
                <button
                  onClick={downloadRewardTemplate}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Template (.xlsx)</span>
                </button>
              </div>

              {/* Upload Drop Area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-purple-500 bg-slate-50 hover:bg-purple-50/40 rounded-2xl p-6 text-center cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto mb-2">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  {importFileName ? `File Terpilih: ${importFileName}` : 'Klik untuk Pilih File Excel / CSV Katalog Hadiah'}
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
                      Pratinjau Data ({importedPreview.length} Hadiah Siap Diimpor)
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
                          <th className="p-2">Judul Hadiah</th>
                          <th className="p-2">Kategori</th>
                          <th className="p-2">Biaya Poin</th>
                          <th className="p-2">Stok</th>
                          <th className="p-2">Deskripsi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importedPreview.slice(0, 15).map((p, i) => (
                          <tr key={i}>
                            <td className="p-2 font-semibold text-slate-800">{p.title}</td>
                            <td className="p-2">{p.category}</td>
                            <td className="p-2 font-bold text-purple-700">{p.pointsCost} Poin</td>
                            <td className="p-2 font-semibold">{p.stock}</td>
                            <td className="p-2 truncate max-w-xs">{p.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {importedPreview.length > 15 && (
                    <p className="text-[10px] text-slate-400 italic text-right">
                      * Menampilkan 15 dari total {importedPreview.length} item hadiah
                    </p>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsImportModalOpen(false);
                    setImportedPreview([]);
                    setImportFileName('');
                    setImportError('');
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBulkImport}
                  disabled={importedPreview.length === 0}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Impor {importedPreview.length} Hadiah ke Katalog</span>
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};
