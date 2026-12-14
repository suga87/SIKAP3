import React, { useState, useMemo } from 'react';
import {
  Activity,
  UserCheck,
  Calendar,
  FileSpreadsheet,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Award,
  PlusCircle,
  Clock,
  MessageSquare,
  Shield,
  Trash2,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PointLog, TeacherType } from '../types';
import { exportPointLogsToExcel, createWhatsAppNotificationUrl } from '../utils/exportUtils';
import { ManageTeachersModal } from './ManageTeachersModal';

export const MonitoringView: React.FC = () => {
  const {
    pointLogs,
    users,
    students,
    settings,
    deletePointLog,
    currentUser,
  } = useApp();

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('Semua');
  const [selectedType, setSelectedType] = useState('Semua');
  const [selectedClass, setSelectedClass] = useState('Semua');

  // Point log delete modal
  const [logToDelete, setLogToDelete] = useState<PointLog | null>(null);

  // Teacher management modal
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);

  // Statistics calculation
  const stats = useMemo(() => {
    const totalLogs = pointLogs.length;
    const posLogs = pointLogs.filter(l => l.type === 'positive');
    const negLogs = pointLogs.filter(l => l.type === 'negative');
    const totalPosPoints = posLogs.reduce((acc, l) => acc + l.points, 0);
    const totalNegPoints = negLogs.reduce((acc, l) => acc + l.points, 0);

    // Logs per teacher
    const teacherCounts: Record<string, { name: string; count: number; posCount: number; negCount: number }> = {};
    pointLogs.forEach(l => {
      if (!teacherCounts[l.teacherName]) {
        teacherCounts[l.teacherName] = { name: l.teacherName, count: 0, posCount: 0, negCount: 0 };
      }
      teacherCounts[l.teacherName].count += 1;
      if (l.type === 'positive') teacherCounts[l.teacherName].posCount += 1;
      else teacherCounts[l.teacherName].negCount += 1;
    });

    return {
      totalLogs,
      posCount: posLogs.length,
      negCount: negLogs.length,
      totalPosPoints,
      totalNegPoints,
      teacherCounts: Object.values(teacherCounts).sort((a, b) => b.count - a.count),
    };
  }, [pointLogs]);

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return pointLogs.filter(l => {
      const matchSearch =
        l.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.studentNisn.includes(searchTerm) ||
        l.categoryName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.notes.toLowerCase().includes(searchTerm.toLowerCase());

      const matchTeacher = selectedTeacher === 'Semua' || l.teacherName === selectedTeacher;
      const matchType = selectedType === 'Semua' || l.type === selectedType;
      const matchClass = selectedClass === 'Semua' || l.studentClass === selectedClass;

      return matchSearch && matchTeacher && matchType && matchClass;
    });
  }, [pointLogs, searchTerm, selectedTeacher, selectedType, selectedClass]);

  const handleExportLogs = () => {
    exportPointLogsToExcel(filteredLogs, settings.schoolName, 'xlsx');
  };

  return (
    <div className="space-y-4 pb-8">
      
      {/* Header */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shadow-xs">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Monitoring Aktivitas Penilaian & Audit Guru
            </h2>
            <p className="text-[11px] text-slate-500">
              Dasbor pengawasan riwayat input poin, audit log, dan manajemen akun guru.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => setIsAddTeacherOpen(true)}
              className="px-2.5 py-1.5 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Kelola Guru</span>
            </button>
          )}

          <button
            onClick={handleExportLogs}
            className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 flex items-center gap-1 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ekspor Log</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Penilaian</p>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-bold text-slate-900">{stats.totalLogs}</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Total pencatatan log</p>
        </div>

        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Poin Prestasi</p>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-bold text-emerald-600">+{stats.totalPosPoints}</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">{stats.posCount} kejadian positif</p>
        </div>

        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Poin Pelanggaran</p>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-bold text-rose-600">-{stats.totalNegPoints}</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">{stats.negCount} kasus ketertiban</p>
        </div>

        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Guru Aktif</p>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className="text-xl font-bold text-purple-600">
              {users.filter(u => u.role === 'guru').length}
            </span>
            <UserCheck className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Pendidik terdaftar</p>
        </div>

      </div>

      {/* Teacher Activity Leaderboard */}
      <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs">
        <h3 className="font-bold text-slate-900 text-xs mb-3">
          Statistik Keaktifan Guru dalam Menilai Siswa
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {stats.teacherCounts.map((t, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-xs">
                  {idx + 1}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 truncate max-w-[130px]">{t.name}</h4>
                  <p className="text-[10px] text-slate-500">
                    <span className="text-emerald-600 font-semibold">+{t.posCount}</span> •{' '}
                    <span className="text-rose-600 font-semibold">-{t.negCount}</span>
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded">
                  {t.count} Input
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter and Search Logs */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="sm:col-span-4 relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari murid, NISN, atau kategori..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-purple-600"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </div>

        <div className="sm:col-span-3">
          <select
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
            className="w-full py-1.5 px-2.5 text-xs font-semibold rounded-md border border-slate-300 bg-white"
          >
            <option value="Semua">Semua Guru</option>
            {users.filter(u => u.role === 'guru' || u.role === 'admin').map(u => (
              <option key={u.id} value={u.name}>{u.name.split('(')[0]}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full py-1.5 px-2 text-xs font-semibold rounded-md border border-slate-300 bg-white"
          >
            <option value="Semua">Semua Tipe</option>
            <option value="positive">Prestasi (+)</option>
            <option value="negative">Pelanggaran (-)</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full py-1.5 px-2.5 text-xs font-semibold rounded-md border border-slate-300 bg-white"
          >
            <option value="Semua">Semua Kelas</option>
            {Array.from(new Set<string>(students.map(s => (s.className || '').trim()).filter(Boolean)))
              .sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }))
              .map(c => (
              <option key={c} value={c}>Kelas {c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-xs text-slate-800">
            Daftar Log Penilaian ({filteredLogs.length} Entri)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Waktu</th>
                <th className="py-2.5 px-3">Siswa & Kelas</th>
                <th className="py-2.5 px-3">Kategori & Keterangan</th>
                <th className="py-2.5 px-2 text-center">Poin</th>
                <th className="py-2.5 px-3">Guru Pencatat</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    Tidak ada catatan penilaian sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const studentObj = students.find(s => s.id === log.studentId || s.nisn === log.studentNisn);
                  const isPos = log.type === 'positive';
                  const waUrl = studentObj ? createWhatsAppNotificationUrl(studentObj, log, settings.schoolName) : '#';

                  return (
                    <tr key={log.id} className="hover:bg-purple-50/30 transition-colors">
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{new Date(log.timestamp).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</span>
                        </div>
                      </td>

                      <td className="py-2 px-3">
                        <p className="font-bold text-slate-900 text-xs leading-tight">{log.studentName}</p>
                        <p className="text-[9px] text-slate-400 font-mono">
                          NISN: {log.studentNisn} • Kelas: {log.studentClass}
                        </p>
                      </td>

                      <td className="py-2 px-3 max-w-xs">
                        <p className="font-semibold text-slate-800 text-xs leading-tight">{log.categoryName}</p>
                        {log.notes && (
                          <p className="text-[10px] text-slate-500 italic line-clamp-1 mt-0.5">
                            "{log.notes}"
                          </p>
                        )}
                      </td>

                      <td className="py-2 px-2 text-center">
                        <span className={`inline-block font-bold px-1.5 py-0.2 rounded text-xs ${
                          isPos ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}>
                          {isPos ? `+${log.points}` : `-${log.points}`}
                        </span>
                      </td>

                      <td className="py-2 px-3">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 text-xs">{log.teacherName}</span>
                          {(() => {
                            const teacherUser = users.find(u => u.name === log.teacherName || u.id === log.teacherId);
                            if (!teacherUser) return null;
                            const tType: TeacherType = teacherUser.teacherType || (
                              teacherUser.name.toLowerCase().includes('bk') || (teacherUser.className && teacherUser.className.toLowerCase().includes('bk'))
                                ? 'bk'
                                : teacherUser.className && teacherUser.className !== 'Semua Kelas'
                                ? 'wali_kelas'
                                : 'mapel'
                            );
                            if (tType === 'bk') {
                              return <span className="text-[9px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200 w-fit mt-0.5">Guru BK</span>;
                            }
                            if (tType === 'wali_kelas') {
                              return <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 w-fit mt-0.5">Wali {teacherUser.className}</span>;
                            }
                            return <span className="text-[9px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200 w-fit mt-0.5">{teacherUser.subject || 'Guru Mapel'}</span>;
                          })()}
                        </div>
                      </td>

                      <td className="py-2 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {studentObj && studentObj.parentPhone && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 hover:bg-emerald-100 transition-colors"
                              title="Kirim Notifikasi WhatsApp"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>Kirim WA</span>
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => setLogToDelete(log)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Batalkan & Hapus Catatan Poin Ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* MODAL: MANAGE & CLASSIFY TEACHER ACCOUNTS (KHUSUS ADMIN) */}
      <ManageTeachersModal
        isOpen={isAddTeacherOpen}
        onClose={() => setIsAddTeacherOpen(false)}
      />

      {/* CONFIRMATION MODAL: DELETE POINT RECORD */}
      {logToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-2xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-4 border border-slate-100 space-y-3">
            <div className="flex items-center gap-2.5 text-rose-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h4 className="font-bold text-sm text-slate-800">Batalkan Catatan Poin?</h4>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Catatan untuk siswa <strong className="text-slate-800">{logToDelete.studentName}</strong> sebesar{' '}
              <strong className={logToDelete.type === 'positive' ? 'text-emerald-700' : 'text-rose-700'}>
                {logToDelete.type === 'positive' ? '+' : '-'}{logToDelete.points} Poin
              </strong>{' '}
              ("{logToDelete.categoryName}") akan dihapus dari sistem. Akumulasi total poin siswa akan otomatis dihitung ulang kembali ke semula.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setLogToDelete(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePointLog(logToDelete.id);
                  setLogToDelete(null);
                }}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs cursor-pointer"
              >
                Batalkan & Hapus Poin
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
