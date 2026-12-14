import React, { useState, useMemo } from 'react';
import {
  Users,
  PlusCircle,
  AlertTriangle,
  Trophy,
  Award,
  Calendar,
  MessageSquare,
  FileSpreadsheet,
  Download,
  Filter,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  ArrowUpRight,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createWhatsAppNotificationUrl, generateClassReportPDF } from '../utils/exportUtils';

interface DashboardViewProps {
  onOpenInputPoin: () => void;
  onOpenPdfReport: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenInputPoin,
}) => {
  const {
    students,
    pointLogs,
    settings,
    setActiveTab,
    setSelectedStudentForAction,
    currentUser
  } = useApp();

  const [selectedClass, setSelectedClass] = useState<string>('Semua');
  const [timeFilter, setTimeFilter] = useState<'all' | 'today' | 'month'>('all');

  // Available classes sorted naturally with counts
  const classStats = useMemo(() => {
    const counts: Record<string, number> = {};
    students.forEach(s => {
      const cls = (s.className || '').trim();
      if (cls) {
        counts[cls] = (counts[cls] || 0) + 1;
      }
    });
    const sorted = Object.keys(counts).sort((a, b) =>
      a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' })
    );
    return { counts, sorted };
  }, [students]);

  const classesList = useMemo(() => {
    return ['Semua', ...classStats.sorted];
  }, [classStats]);

  // Filtered students by class
  const filteredStudents = useMemo(() => {
    if (selectedClass === 'Semua') return students;
    return students.filter(s => (s.className || '').trim() === selectedClass);
  }, [students, selectedClass]);

  // Overall Statistics
  const stats = useMemo(() => {
    const totalStudents = filteredStudents.length;
    const totalPos = filteredStudents.reduce((acc, s) => acc + s.positivePoints, 0);
    const totalNeg = filteredStudents.reduce((acc, s) => acc + s.negativePoints, 0);
    const needGuidance = filteredStudents.filter(s => s.status === 'Perlu Pembinaan' || s.status === 'Peringatan Keras');
    const topStudents = [...filteredStudents].sort((a, b) => b.totalPoints - a.totalPoints);
    const warningStudents = [...needGuidance].sort((a, b) => b.negativePoints - a.negativePoints);

    return {
      totalStudents,
      totalPos,
      totalNeg,
      needGuidanceCount: needGuidance.length,
      topStudents: topStudents.slice(0, 5),
      warningStudents: warningStudents.slice(0, 5)
    };
  }, [filteredStudents]);

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    let logs = [...pointLogs];
    if (selectedClass !== 'Semua') {
      logs = logs.filter(l => l.studentClass === selectedClass);
    }
    if (timeFilter === 'today') {
      const todayStr = new Date().toISOString().split('T')[0];
      logs = logs.filter(l => l.date === todayStr);
    } else if (timeFilter === 'month') {
      const currentMonth = new Date().toISOString().slice(0, 7);
      logs = logs.filter(l => l.date.startsWith(currentMonth));
    }
    return logs.slice(0, 10);
  }, [pointLogs, selectedClass, timeFilter]);

  const handleQuickAddPointForStudent = (studentId: string) => {
    const std = students.find(s => s.id === studentId);
    if (std) {
      setSelectedStudentForAction(std);
      setActiveTab('input');
    }
  };

  const handlePrintPDF = () => {
    generateClassReportPDF(filteredStudents, settings, selectedClass);
  };

  return (
    <div className="space-y-4 pb-8">
      
      {/* Top Banner Card - High Density Layout */}
      <div className="bg-slate-900 rounded-xl p-4 sm:p-5 text-white border border-slate-800 shadow-xs relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/10 text-[11px] font-medium text-slate-200 border border-white/10 mb-1.5">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>{settings.schoolName}</span>
                <span className="opacity-40">•</span>
                <span>TA {settings.academicYear}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                SIKAP Dashboard
              </h1>
              <p className="text-slate-300 text-xs mt-0.5 max-w-xl">
                Sistem Informasi Karakter dan Poin Murid online terhubung Google Sheets & Apps Script.
              </p>
            </div>

            {/* Quick Actions in Banner */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 lg:pt-0">
              <button
                onClick={onOpenInputPoin}
                className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Input Poin</span>
              </button>

              <button
                onClick={() => setActiveTab('students')}
                className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/10 flex items-center gap-1.5 transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Data Murid</span>
              </button>

              <button
                onClick={handlePrintPDF}
                className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/10 flex items-center gap-1.5 transition-colors"
                title="Unduh Rekap Laporan PDF"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Laporan PDF</span>
              </button>
            </div>
          </div>

          {/* Key Stat Cards inside Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mt-4 pt-4 border-t border-slate-800">
            
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Murid</p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl sm:text-2xl font-bold text-white">{stats.totalStudents}</span>
                <Users className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Siswa aktif terdaftar</p>
            </div>

            <div className="bg-emerald-950/40 rounded-lg p-3 border border-emerald-500/20">
              <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Poin Prestasi (+)</p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl sm:text-2xl font-bold text-emerald-400">+{stats.totalPos}</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-[10px] text-emerald-400/80 mt-0.5">Karakter & kebaikan</p>
            </div>

            <div className="bg-rose-950/40 rounded-lg p-3 border border-rose-500/20">
              <p className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">Poin Pelanggaran (-)</p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl sm:text-2xl font-bold text-rose-400">-{stats.totalNeg}</span>
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              </div>
              <p className="text-[10px] text-rose-400/80 mt-0.5">Ketertiban & disiplin</p>
            </div>

            <div className="bg-amber-950/40 rounded-lg p-3 border border-amber-500/20">
              <p className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Perlu Pembinaan</p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl sm:text-2xl font-bold text-amber-400">{stats.needGuidanceCount}</span>
                <ShieldAlert className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-[10px] text-amber-400/80 mt-0.5">Perhatian Guru BK</p>
            </div>

          </div>
        </div>
      </div>

      {/* Class Filter Bar & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white p-2.5 sm:px-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <label htmlFor="dashboard-class-filter" className="text-xs font-bold text-slate-700 whitespace-nowrap">
              Filter Kelas:
            </label>
            <select
              id="dashboard-class-filter"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer"
            >
              {classesList.map(cls => (
                <option key={cls} value={cls}>
                  {cls === 'Semua'
                    ? `Semua Kelas (${students.length})`
                    : `Kelas ${cls} (${classStats.counts[cls] || 0})`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <label htmlFor="dashboard-time-filter" className="text-xs font-bold text-slate-700 whitespace-nowrap">
              Periode:
            </label>
            <select
              id="dashboard-time-filter"
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as 'all' | 'today' | 'month')}
              className="text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer"
            >
              <option value="all">Semua Waktu</option>
              <option value="today">Hari Ini</option>
              <option value="month">Bulan Ini</option>
            </select>
          </div>
        </div>

        {(selectedClass !== 'Semua' || timeFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSelectedClass('Semua');
              setTimeFilter('all');
            }}
            className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline px-2 py-1 cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Guidance Alert Callout (If any student requires special counseling) */}
      {stats.needGuidanceCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-rose-950">
                {stats.needGuidanceCount} Murid Memerlukan Pembinaan Khusus
              </h4>
              <p className="text-[11px] text-rose-800 mt-0.5">
                Poin pelanggaran melampaui batas toleransi sekolah ({settings.warningThreshold} poin). Mohon tindak lanjut dari Guru BK.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('students')}
            className="shrink-0 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1"
          >
            <span>Tinjau</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Main Grid: Student Rankings & Real-time Live Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Col: Leaderboard & Perlu Pembinaan (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Top 5 Siswa Berprestasi */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
                  <Trophy className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-xs">Peringkat Siswa Berkarakter</h3>
                  <p className="text-[11px] text-slate-500">Top 5 murid dengan saldo poin positif tertinggi</p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('students')}
                className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-0.5"
              >
                <span>Lihat Semua</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-1.5">
              {stats.topStudents.map((st, index) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-blue-50/50 border border-slate-100 transition-colors group"
                >
                  <div className="flex items-center gap-2.5">
                    {/* Rank Badge */}
                    <div className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      index === 0
                        ? 'bg-amber-400 text-amber-950 font-black'
                        : index === 1
                        ? 'bg-slate-300 text-slate-800'
                        : index === 2
                        ? 'bg-amber-700/60 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}>
                      {index + 1}
                    </div>

                    <div className="w-7 h-7 rounded-md bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden shrink-0 text-xs">
                      {st.avatar ? (
                        <img src={st.avatar} alt={st.name} className="w-full h-full object-cover" />
                      ) : (
                        st.name.charAt(0)
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-800 group-hover:text-blue-700 transition-colors">
                        {st.name}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-medium">
                        NISN: {st.nisn} • <span className="font-semibold text-slate-700">{st.className}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <span className="inline-block text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                        +{st.positivePoints}
                      </span>
                      <p className="text-[9px] text-slate-400">Saldo: {st.totalPoints}</p>
                    </div>

                    <button
                      onClick={() => handleQuickAddPointForStudent(st.id)}
                      className="p-1 rounded bg-white border border-slate-200 hover:bg-blue-600 hover:text-white text-slate-600 transition-colors shadow-2xs"
                      title="Tambah Poin Siswa"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Siswa Memerlukan Perhatian Khusus */}
          {stats.warningStudents.length > 0 && (
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center">
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs">Siswa Perlu Bimbingan & Pembinaan</h3>
                    <p className="text-[11px] text-slate-500">Poin pelanggaran tercatat tertinggi</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {stats.warningStudents.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-rose-50/40 border border-rose-100 hover:bg-rose-50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-rose-100 text-rose-700 font-bold flex items-center justify-center overflow-hidden shrink-0 text-xs">
                        {st.avatar ? (
                          <img src={st.avatar} alt={st.name} className="w-full h-full object-cover" />
                        ) : (
                          st.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{st.name}</h4>
                        <p className="text-[10px] text-slate-500">
                          {st.className} • Status: <span className="font-bold text-rose-600">{st.status}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-rose-700 bg-rose-100/80 px-1.5 py-0.2 rounded border border-rose-200">
                        -{st.negativePoints}
                      </span>
                      <button
                        onClick={() => handleQuickAddPointForStudent(st.id)}
                        className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-700 transition-colors"
                      >
                        Bina
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Col: Live Activity Stream (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-xs">Aktivitas Penilaian Real-time</h3>
                  <p className="text-[11px] text-slate-500">Pencatatan poin oleh guru & admin</p>
                </div>
              </div>
              {currentUser?.role === 'admin' && (
                <button
                  onClick={() => setActiveTab('monitoring')}
                  className="text-xs text-blue-600 font-bold hover:underline"
                >
                  Audit Log
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
              {filteredLogs.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs">
                  Belum ada riwayat aktivitas poin tercatat.
                </div>
              ) : (
                filteredLogs.map((log) => {
                  const studentObj = students.find(s => s.id === log.studentId || s.nisn === log.studentNisn);
                  const isPos = log.type === 'positive';
                  const waUrl = studentObj ? createWhatsAppNotificationUrl(studentObj, log, settings.schoolName) : '#';

                  return (
                    <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 hover:bg-slate-50/80 px-1.5 rounded transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                            isPos ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {isPos ? <Award className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                          </div>

                          <div>
                            <p className="text-xs font-bold text-slate-800">
                              {log.studentName} <span className="text-slate-500 font-normal">({log.studentClass})</span>
                            </p>
                            <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                              {log.categoryName}
                            </p>
                            {log.notes && (
                              <p className="text-[10px] text-slate-400 italic mt-0.5">
                                "{log.notes}"
                              </p>
                            )}
                            <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-slate-400">
                              <span>Oleh: <strong className="text-slate-600">{log.teacherName.split('(')[0]}</strong></span>
                              <span>•</span>
                              <span>{new Date(log.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`text-[11px] font-bold px-1.5 py-0.2 rounded ${
                            isPos
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}>
                            {isPos ? `+${log.points}` : `-${log.points}`}
                          </span>

                          {studentObj && studentObj.parentPhone && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200/60 transition-colors"
                              title="Kirim Notifikasi WhatsApp ke Orang Tua"
                            >
                              <MessageSquare className="w-2.5 h-2.5" />
                              <span>WA</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Google Sheets Integration Card */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-emerald-950">Terhubung Google Sheets & Apps Script</h4>
                <p className="text-[10px] text-emerald-800 mt-0.5">
                  Sinkronisasi 2 arah otomatis. Data aman dan dapat diekspor kapan saja.
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
