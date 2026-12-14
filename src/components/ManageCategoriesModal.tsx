import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  Sliders,
  Plus,
  Pencil,
  Trash2,
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Search,
  Award,
  AlertTriangle,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PointCategory, PointType } from '../types';
import {
  exportCategoriesToExcel,
  downloadCategoryTemplate,
  parseCategoriesExcelFile
} from '../utils/exportUtils';

interface ManageCategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_FIELDS: PointCategory['category'][] = [
  'Kedisiplinan',
  'Akademik',
  'Karakter & Budi Pekerti',
  'Keagamaan',
  'Sosial & Lingkungan',
  'Ketertiban',
  'Prestasi',
  'Lainnya'
];

export const ManageCategoriesModal: React.FC<ManageCategoriesModalProps> = ({ isOpen, onClose }) => {
  const {
    pointCategories,
    addCategory,
    editCategory,
    deleteCategory,
    bulkImportCategories,
    resetDefaultCategories,
    settings
  } = useApp();

  // Tab & search filters
  const [filterType, setFilterType] = useState<'all' | 'positive' | 'negative'>('all');
  const [filterField, setFilterField] = useState<string>('Semua');
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // Editing state
  const [editingCategory, setEditingCategory] = useState<PointCategory | null>(null);
  const [isAddFormOpen, setIsAddFormOpen] = useState<boolean>(false);

  // Form input state
  const [formData, setFormData] = useState({
    name: '',
    type: 'positive' as PointType,
    points: 10,
    category: 'Kedisiplinan' as PointCategory['category'],
    description: ''
  });

  // Delete confirmation
  const [categoryToDelete, setCategoryToDelete] = useState<PointCategory | null>(null);

  // Excel Import state
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [importFileName, setImportFileName] = useState<string>('');
  const [importedPreview, setImportedPreview] = useState<Partial<PointCategory>[]>([]);
  const [importError, setImportError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filtered categories
  const filteredList = useMemo(() => {
    return pointCategories.filter(cat => {
      const matchType = filterType === 'all' || cat.type === filterType;
      const matchField = filterField === 'Semua' || cat.category === filterField;
      const matchSearch =
        cat.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (cat.description || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
        cat.category.toLowerCase().includes(searchKeyword.toLowerCase());

      return matchType && matchField && matchSearch;
    });
  }, [pointCategories, filterType, filterField, searchKeyword]);

  // Open Edit Form
  const handleStartEdit = (cat: PointCategory) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      type: cat.type,
      points: cat.points,
      category: cat.category,
      description: cat.description || ''
    });
    setIsAddFormOpen(false);
  };

  // Open Add Form
  const handleStartAdd = () => {
    setEditingCategory(null);
    setFormData({
      name: '',
      type: filterType === 'negative' ? 'negative' : 'positive',
      points: 10,
      category: 'Kedisiplinan',
      description: ''
    });
    setIsAddFormOpen(true);
  };

  // Save Add or Edit
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingCategory) {
      editCategory(editingCategory.id, {
        name: formData.name.trim(),
        type: formData.type,
        points: Math.max(1, Number(formData.points) || 1),
        category: formData.category,
        description: formData.description.trim()
      });
      setEditingCategory(null);
    } else {
      addCategory({
        name: formData.name.trim(),
        type: formData.type,
        points: Math.max(1, Number(formData.points) || 1),
        category: formData.category,
        description: formData.description.trim()
      });
      setIsAddFormOpen(false);
    }
  };

  // Excel File Upload for Categories
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportError('');

    try {
      const result = await parseCategoriesExcelFile(file);
      if (result.length === 0) {
        setImportError('Tidak ditemukan kriteria penilaian yang valid dalam file ini. Periksa kembali format kolom.');
        setImportedPreview([]);
      } else {
        setImportedPreview(result);
      }
    } catch (err: unknown) {
      const error = err as Error;
      setImportError(`Gagal membaca file Excel: ${error.message || 'Format data tidak sesuai'}`);
      setImportedPreview([]);
    }
  };

  const handleConfirmImport = () => {
    if (importedPreview.length === 0) return;
    bulkImportCategories(importedPreview);
    setIsImportModalOpen(false);
    setImportedPreview([]);
    setImportFileName('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-800 p-4 sm:p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Sliders className="w-5 h-5 text-blue-100" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg">Kelola & Ganti Rubrik Penilaian Poin</h3>
              <p className="text-[11px] text-blue-100">
                Atur bobot poin, ganti kriteria, hapus pelanggaran/prestasi, atau impor aturan baru dari Excel
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          
          {/* Filter Type Pills */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                filterType === 'all'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Semua ({pointCategories.length})
            </button>
            <button
              onClick={() => setFilterType('positive')}
              className={`px-2.5 py-1 text-xs font-bold rounded-md flex items-center gap-1 transition-colors cursor-pointer ${
                filterType === 'positive'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Award className="w-3 h-3" />
              <span>Positif (+)</span>
            </button>
            <button
              onClick={() => setFilterType('negative')}
              className={`px-2.5 py-1 text-xs font-bold rounded-md flex items-center gap-1 transition-colors cursor-pointer ${
                filterType === 'negative'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Negatif (-)</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handleStartAdd}
              className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Kriteria Baru</span>
            </button>

            <button
              onClick={() => {
                setImportFileName('');
                setImportedPreview([]);
                setImportError('');
                setIsImportModalOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Impor Excel</span>
            </button>

            <button
              onClick={() => exportCategoriesToExcel(pointCategories, settings.schoolName)}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 shadow-2xs flex items-center gap-1 transition-colors cursor-pointer"
              title="Unduh seluruh rubrik kriteria ke Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ekspor Excel</span>
            </button>

            <button
              onClick={() => {
                if (window.confirm('Apakah Anda yakin ingin mereset seluruh kriteria rubrik poin ke bawaan standar tata tertib sekolah?')) {
                  resetDefaultCategories();
                }
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-medium text-xs border border-slate-200 shadow-2xs flex items-center gap-1 transition-colors cursor-pointer"
              title="Kembalikan ke standar bawaan tata tertib"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Standar</span>
            </button>
          </div>

        </div>

        {/* Sub-toolbar: Search & Field Filter */}
        <div className="px-4 py-2 bg-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama kriteria, poin, atau keterangan..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full pl-8 pr-7 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {searchKeyword && (
              <button
                onClick={() => setSearchKeyword('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 font-semibold shrink-0">Bidang:</span>
            <select
              value={filterField}
              onChange={(e) => setFilterField(e.target.value)}
              className="px-2 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="Semua">Semua Bidang</option>
              {CATEGORY_FIELDS.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          
          {/* ADD / EDIT INLINE FORM */}
          {(isAddFormOpen || editingCategory) && (
            <form
              onSubmit={handleSaveForm}
              className="p-4 rounded-xl bg-blue-50/70 border-2 border-blue-300 space-y-3 animate-in fade-in"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5 text-blue-600" />
                  <span>{editingCategory ? 'Ganti / Edit Kriteria Penilaian Poin' : 'Tambah Kriteria Penilaian Baru'}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setIsAddFormOpen(false);
                  }}
                  className="text-slate-400 hover:text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Tutup Form
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nama / Judul Kriteria Penilaian *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contoh: Terlambat Masuk Sekolah / Juara Olimpiade"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tipe Penilaian
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as PointType })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="positive">Positif (+) Prestasi / Kebaikan</option>
                    <option value="negative">Negatif (-) Pelanggaran / Tata Tertib</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Bobot Poin ({formData.type === 'positive' ? '+' : '-'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={formData.points}
                    onChange={(e) => setFormData({ ...formData, points: Math.max(1, Number(e.target.value)) })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Kategori Bidang
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as PointCategory['category'] })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {CATEGORY_FIELDS.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-8">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Keterangan / Deskripsi Singkat
                  </label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Contoh: Berlaku jika melewati batas waktu pukul 07.00 WIB"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-blue-200">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setIsAddFormOpen(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  {editingCategory ? 'Simpan Perubahan' : 'Tambahkan ke Rubrik'}
                </button>
              </div>
            </form>
          )}

          {/* CRITERIA LIST TABLE / CARDS */}
          {filteredList.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">Tidak ada kriteria penilaian yang cocok</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Coba ubah kata kunci pencarian atau filter tipe penilaian.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredList.map((cat) => (
                <div
                  key={cat.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                    cat.type === 'positive'
                      ? 'bg-emerald-50/30 border-emerald-200/80 hover:border-emerald-300'
                      : 'bg-rose-50/30 border-rose-200/80 hover:border-rose-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            cat.type === 'positive'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {cat.type === 'positive' ? `+${cat.points}` : `-${cat.points}`} Poin
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold">
                          {cat.category}
                        </span>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleStartEdit(cat)}
                          className="p-1 rounded-md bg-white hover:bg-blue-50 text-blue-600 border border-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
                          title="Ganti / Edit Kriteria Ini"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setCategoryToDelete(cat)}
                          className="p-1 rounded-md bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-300 transition-colors cursor-pointer"
                          title="Hapus Kriteria Ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h5 className="font-bold text-xs text-slate-900 mt-1.5 leading-snug">
                      {cat.name}
                    </h5>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {cat.description || 'Tidak ada keterangan tambahan.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Total {pointCategories.length} kriteria aktif di sistem SIKAP</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Selesai
          </button>
        </div>

      </div>

      {/* CONFIRMATION MODAL: DELETE CATEGORY */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-2xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-4 border border-slate-100 space-y-3">
            <div className="flex items-center gap-2.5 text-rose-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h4 className="font-bold text-sm text-slate-800">Hapus Kriteria Penilaian?</h4>
            </div>
            <p className="text-xs text-slate-600">
              Kriteria <strong className="text-slate-800">"{categoryToDelete.name}"</strong> ({categoryToDelete.type === 'positive' ? '+' : '-'}{categoryToDelete.points} Poin) akan dihapus dari pilihan Input Poin. Catatan poin siswa yang sudah tersimpan sebelumnya tidak akan hilang.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCategory(categoryToDelete.id);
                  setCategoryToDelete(null);
                }}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs cursor-pointer"
              >
                Hapus Kriteria
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: IMPOR EXCEL RUBRIK PENILAIAN */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-2xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100">
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-100" />
                <h4 className="font-bold text-sm">Impor Kriteria Penilaian Poin dari Excel</h4>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Template Download Prompt */}
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <h5 className="text-xs font-bold text-blue-950">Unduh Format Template Rubrik Excel</h5>
                  <p className="text-[11px] text-blue-800 mt-0.5">
                    Gunakan format template agar nama penilaian, tipe (positif/negatif), bobot poin, dan bidang terbaca otomatis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadCategoryTemplate}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Template (.xlsx)</span>
                </button>
              </div>

              {/* Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/40 rounded-xl p-5 text-center cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />
                <FileSpreadsheet className="w-8 h-8 text-blue-600 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-slate-800">
                  {importFileName ? `File Terpilih: ${importFileName}` : 'Klik untuk Memilih File Excel Rubrik Penilaian'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">Mendukung format .xlsx, .xls, atau .csv</p>
              </div>

              {importError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {/* Preview Table */}
              {importedPreview.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Pratinjau ({importedPreview.length} Kriteria Terdeteksi)
                    </span>
                    <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Siap Diimpor
                    </span>
                  </div>

                  <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-[11px] text-slate-600">
                      <thead className="bg-slate-100 font-bold sticky top-0">
                        <tr>
                          <th className="p-2">Nama Penilaian</th>
                          <th className="p-2">Tipe</th>
                          <th className="p-2">Poin</th>
                          <th className="p-2">Bidang</th>
                          <th className="p-2">Deskripsi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importedPreview.slice(0, 10).map((p, i) => (
                          <tr key={i}>
                            <td className="p-2 font-semibold text-slate-800">{p.name}</td>
                            <td className="p-2 font-bold">{p.type === 'positive' ? '+ Positif' : '- Negatif'}</td>
                            <td className="p-2 font-bold">{p.points}</td>
                            <td className="p-2">{p.category}</td>
                            <td className="p-2 truncate max-w-xs">{p.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={importedPreview.length === 0}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Impor {importedPreview.length} Kriteria ke Master Rubrik</span>
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};
