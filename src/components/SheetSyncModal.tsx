import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  X,
  Code2,
  DownloadCloud,
  UploadCloud,
  Wifi
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GOOGLE_APPS_SCRIPT_CODE } from '../utils/appsScriptCode';

interface SheetSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SheetSyncModal: React.FC<SheetSyncModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    updateSettings,
    syncWithGoogleSheet,
    pullFromGoogleSheet,
    testAppsScriptConnection,
    isSyncing,
    students,
    pointLogs
  } = useApp();

  const [appsScriptUrl, setAppsScriptUrl] = useState(settings.appsScriptUrl || '');
  const [sheetId, setSheetId] = useState(settings.sheetId || '');
  const [autoSync, setAutoSync] = useState(Boolean(settings.autoSync));
  const [pullMode, setPullMode] = useState<'merge' | 'replace'>('merge');
  const [copiedCode, setCopiedCode] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [showCodePreview, setShowCodePreview] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAppsScriptUrl(settings.appsScriptUrl || '');
      setSheetId(settings.sheetId || '');
      setAutoSync(Boolean(settings.autoSync));
      setStatusFeedback(null);
    }
  }, [isOpen, settings.appsScriptUrl, settings.sheetId, settings.autoSync]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      appsScriptUrl: appsScriptUrl.trim(),
      sheetId: sheetId.trim(),
      autoSync,
    });
    setStatusFeedback({
      success: true,
      message: 'Konfigurasi Google Apps Script berhasil disimpan.'
    });
  };

  const handleTestConnection = async () => {
    setStatusFeedback(null);
    const res = await testAppsScriptConnection({
      appsScriptUrl: appsScriptUrl.trim(),
      sheetId: sheetId.trim()
    });
    setStatusFeedback({ success: res.success, message: res.message });
  };

  const handlePushSync = async () => {
    setStatusFeedback(null);
    const res = await syncWithGoogleSheet({
      appsScriptUrl: appsScriptUrl.trim(),
      sheetId: sheetId.trim()
    });
    setStatusFeedback({ success: res.success, message: res.message });
  };

  const handlePullData = async () => {
    setStatusFeedback(null);
    const res = await pullFromGoogleSheet({
      appsScriptUrl: appsScriptUrl.trim(),
      sheetId: sheetId.trim(),
      mode: pullMode
    });
    setStatusFeedback({ success: res.success, message: res.message });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-700 via-teal-800 to-emerald-900 p-3.5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-1 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">Integrasi Google Apps Script & Sheet Online</h3>
              <p className="text-emerald-100 text-[11px]">
                Sinkronisasi dua arah: kirim data ke Google Sheet dan tarik data dari Apps Script.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-4">
          
          {/* Status Alert */}
          {statusFeedback && (
            <div
              className={`p-2.5 rounded-lg border text-xs font-semibold flex items-start gap-2 ${
                statusFeedback.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {statusFeedback.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{statusFeedback.message}</span>
            </div>
          )}

          {/* Setup Instructions Card */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Langkah Pemasangan Google Apps Script (Code.gs)</span>
              </h4>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode ? 'Tersalin!' : 'Salin Kode (Code.gs)'}</span>
              </button>
            </div>

            <ol className="text-xs text-slate-600 space-y-1 list-decimal list-inside leading-relaxed">
              <li>Buka <a href="https://sheets.new" target="_blank" rel="noreferrer" className="text-emerald-700 font-bold underline inline-flex items-center gap-0.5">Google Spreadsheet Baru <ExternalLink className="w-3 h-3 inline" /></a> (atau sheet sekolah Anda).</li>
              <li>Klik menu <strong>Ekstensi (Extensions)</strong> &gt; <strong>Apps Script</strong>.</li>
              <li>Hapus kode bawaan, lalu paste kode <strong>Code.gs</strong> yang sudah disalin di atas.</li>
              <li>Klik <strong>Terapkan (Deploy)</strong> &gt; <strong>Penerapan baru (New deployment)</strong>.</li>
              <li>Pilih <strong>Aplikasi Web (Web App)</strong> &gt; Jalankan sebagai: <strong>Saya (Me)</strong> &gt; Akses: <strong>Siapa Saja (Anyone)</strong>.</li>
              <li>Salin <strong>URL Aplikasi Web</strong>, tempelkan di bawah, lalu klik <strong>Uji Koneksi</strong>.</li>
            </ol>

            <button
              type="button"
              onClick={() => setShowCodePreview(!showCodePreview)}
              className="text-[11px] text-emerald-700 font-bold hover:underline inline-block pt-1 cursor-pointer"
            >
              {showCodePreview ? 'Sembunyikan Cuplikan Kode' : 'Lihat Cuplikan Kode Apps Script'}
            </button>

            {showCodePreview && (
              <pre className="p-2.5 bg-slate-900 text-emerald-300 font-mono text-[10px] rounded-md overflow-x-auto max-h-44">
                {GOOGLE_APPS_SCRIPT_CODE}
              </pre>
            )}
          </div>

          {/* Config Form */}
          <form onSubmit={handleSaveSettings} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                URL Google Apps Script Web App (Endpoint)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={appsScriptUrl}
                  onChange={(e) => setAppsScriptUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono"
                />
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isSyncing}
                  className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  title="Uji koneksi ke Web App URL"
                >
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Uji Koneksi</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Google Spreadsheet ID (Opsional)
                </label>
                <input
                  type="text"
                  value={sheetId}
                  onChange={(e) => setSheetId(e.target.value)}
                  placeholder="Kosongkan jika script di dalam sheet"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-600 font-mono"
                />
              </div>

              <div className="flex items-end">
                <label className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 cursor-pointer select-none">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block leading-tight">Sinkronisasi Otomatis</span>
                    <span className="text-[10px] text-slate-500">Kirim perubahan otomatis ke Sheet</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoSync}
                    onChange={(e) => setAutoSync(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Two-Way Sync & Pull Action Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {/* Push Card */}
              <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 space-y-2">
                <div>
                  <h5 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-emerald-600" />
                    <span>Kirim / Sinkronkan ke Sheet</span>
                  </h5>
                  <p className="text-[10px] text-emerald-800 mt-0.5 leading-snug">
                    Menyimpan {students.length} murid, {pointLogs.length} log poin, kategori, hadiah & guru ke Google Sheet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePushSync}
                  disabled={isSyncing}
                  className="w-full py-1.5 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Memproses...' : 'Sinkronkan ke Sheet'}</span>
                </button>
              </div>

              {/* Pull Card */}
              <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/50 space-y-2">
                <div>
                  <h5 className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                    <DownloadCloud className="w-4 h-4 text-blue-600" />
                    <span>Tarik Data dari Apps Script</span>
                  </h5>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[10px] text-blue-800 font-semibold">Mode:</span>
                    <select
                      value={pullMode}
                      onChange={(e) => setPullMode(e.target.value as 'merge' | 'replace')}
                      className="text-[11px] font-semibold bg-white border border-blue-200 rounded px-1.5 py-0.5 text-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                    >
                      <option value="merge">Gabung Data (Aman)</option>
                      <option value="replace">Timpa Data Lokal</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handlePullData}
                  disabled={isSyncing}
                  className="w-full py-1.5 px-3 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <DownloadCloud className={`w-3.5 h-3.5 ${isSyncing ? 'animate-bounce' : ''}`} />
                  <span>{isSyncing ? 'Menarik Data...' : 'Tarik Data dari Sheet'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
              <div className="text-[11px] text-slate-500">
                Terakhir Sinkron: <strong>{settings.lastSyncedAt ? new Date(settings.lastSyncedAt).toLocaleString('id-ID') : 'Belum pernah'}</strong>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-bold rounded-md bg-slate-800 hover:bg-slate-900 text-white shadow-xs transition-colors cursor-pointer"
                >
                  Simpan Konfigurasi
                </button>
              </div>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
};
