import React, { useMemo } from 'react';
import {
  GraduationCap,
  Award,
  AlertTriangle,
  Clock,
  Gift,
  Download,
  Phone,
  Sparkles,
  CheckCircle2,
  Calendar,
  BookOpen
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateStudentCardPDF } from '../utils/exportUtils';

export const ParentStudentPortal: React.FC = () => {
  const {
    currentUser,
    students,
    pointLogs,
    rewards,
    requestRedemption,
    redemptions,
    settings
  } = useApp();

  // Find corresponding student by current user's NISN or ID
  const student = useMemo(() => {
    if (!currentUser) return students[0] || null;
    return students.find(s => s.nisn === currentUser.nisn || s.id === currentUser.id) || students[0] || null;
  }, [students, currentUser]);

  // Student specific logs
  const studentLogs = useMemo(() => {
    if (!student) return [];
    return pointLogs.filter(l => l.studentId === student.id || l.studentNisn === student.nisn);
  }, [pointLogs, student]);

  // Student specific redemptions
  const myRedemptions = useMemo(() => {
    if (!student) return [];
    return redemptions.filter(r => r.studentId === student.id);
  }, [redemptions, student]);

  if (!student) {
    return (
      <div className="p-12 text-center text-slate-500">
        Data siswa tidak ditemukan. Silakan login kembali dengan NISN yang valid.
      </div>
    );
  }

  const handleClaimReward = (rewardId: string) => {
    const res = requestRedemption(student.id, rewardId);
    alert(res.message);
  };

  const handleDownloadPDF = () => {
    generateStudentCardPDF(student, pointLogs, settings);
  };

  return (
    <div className="space-y-4 pb-8">
      
      {/* Top Banner for Student / Parent */}
      <div className="bg-gradient-to-br from-blue-800 via-blue-900 to-indigo-950 rounded-xl p-4 sm:p-5 text-white shadow-sm relative overflow-hidden border border-blue-900">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
              {student.avatar ? (
                <img src={student.avatar} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xl font-bold text-white">{student.name.charAt(0)}</span>
              )}
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-blue-100 border border-white/15 mb-0.5">
                <GraduationCap className="w-3 h-3" />
                <span>Portal Siswa & Orang Tua</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-white leading-tight">{student.name}</h1>
              <p className="text-[11px] text-blue-100 mt-0.5">
                NISN: <span className="font-mono font-bold text-white">{student.nisn}</span> • Kelas: <span className="font-bold text-white">{student.className}</span>
              </p>
              <p className="text-[10px] text-blue-200 mt-0.5 flex items-center gap-1">
                <span>Wali: {student.parentName}</span>
                <span>•</span>
                <span>{settings.schoolName}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              className="px-3 py-1.5 rounded-md bg-white text-blue-950 hover:bg-blue-50 font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-blue-700" />
              <span>Unduh Buku Saku (PDF)</span>
            </button>
          </div>

        </div>

        {/* 3 Point Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-white/15">
          
          <div className="bg-emerald-500/15 backdrop-blur-xs rounded-lg p-2.5 border border-emerald-400/20">
            <p className="text-[10px] font-bold text-emerald-200 uppercase tracking-wider">Poin Prestasi (+)</p>
            <div className="flex items-baseline justify-between mt-0.5">
              <span className="text-xl font-bold text-emerald-300">+{student.positivePoints}</span>
              <Award className="w-4 h-4 text-emerald-300" />
            </div>
            <p className="text-[10px] text-emerald-200 mt-0.5">Budi pekerti & prestasi</p>
          </div>

          <div className="bg-rose-500/15 backdrop-blur-xs rounded-lg p-2.5 border border-rose-400/20">
            <p className="text-[10px] font-bold text-rose-200 uppercase tracking-wider">Poin Pelanggaran (-)</p>
            <div className="flex items-baseline justify-between mt-0.5">
              <span className="text-xl font-bold text-rose-300">-{student.negativePoints}</span>
              <AlertTriangle className="w-4 h-4 text-rose-300" />
            </div>
            <p className="text-[10px] text-rose-200 mt-0.5">Tata tertib sekolah</p>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-lg p-2.5 border border-white/15">
            <p className="text-[10px] font-bold text-blue-200 uppercase tracking-wider">Saldo Poin & Status</p>
            <div className="flex items-baseline justify-between mt-0.5">
              <span className="text-xl font-bold text-white">{student.totalPoints} Poin</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                student.status === 'Sangat Baik'
                  ? 'bg-emerald-400 text-emerald-950'
                  : student.status === 'Baik'
                  ? 'bg-blue-300 text-blue-950'
                  : 'bg-amber-300 text-amber-950'
              }`}>
                {student.status}
              </span>
            </div>
            <p className="text-[10px] text-blue-200 mt-0.5">Dapat ditukar di katalog hadiah</p>
          </div>

        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Col: Point Logs / Timeline Activity (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-slate-900">Riwayat Catatan Karakter & Poin Ananda</h3>
                  <p className="text-[11px] text-slate-500">Transparansi perkembangan murid dari guru sekolah</p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
              {studentLogs.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Belum ada catatan poin untuk siswa ini.
                </div>
              ) : (
                studentLogs.map((log) => {
                  const isPos = log.type === 'positive';
                  return (
                    <div key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2">
                          <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                            isPos ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {isPos ? <Award className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                          </div>

                          <div>
                            <p className="text-xs font-bold text-slate-900 leading-tight">{log.categoryName}</p>
                            {log.notes && (
                              <p className="text-[11px] text-slate-600 mt-0.5 italic bg-slate-50 p-1.5 rounded-md border border-slate-100">
                                "{log.notes}"
                              </p>
                            )}
                            <div className="flex items-center gap-1.5 mt-1 text-[9px] text-slate-400">
                              <span>Guru: <strong className="text-slate-700">{log.teacherName}</strong></span>
                              <span>•</span>
                              <span>{new Date(log.timestamp).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</span>
                            </div>
                          </div>
                        </div>

                        <span className={`shrink-0 text-xs font-bold px-2 py-0.5 rounded ${
                          isPos ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}>
                          {isPos ? `+${log.points}` : `-${log.points}`}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Redemptions History if any */}
          {myRedemptions.length > 0 && (
            <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs">
              <h3 className="font-bold text-xs text-slate-900 mb-2.5 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-purple-600" />
                <span>Riwayat Penukaran Hadiah</span>
              </h3>
              <div className="space-y-1.5">
                {myRedemptions.map((r) => (
                  <div key={r.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{r.rewardTitle}</h4>
                      <p className="text-[10px] text-slate-500">Biaya: {r.pointsCost} Poin • {r.date}</p>
                    </div>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                      r.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : r.status === 'pending'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}>
                      {r.status === 'approved' ? 'Disetujui' : r.status === 'pending' ? 'Menunggu' : 'Ditolak'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Col: Rewards Catalog for Student (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Gift className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-slate-900">Tukarkan Poin Kebaikan</h3>
                  <p className="text-[10px] text-slate-500">Saldo Anda: <strong className="text-blue-700 font-bold">{student.totalPoints} Poin</strong></p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {rewards.map((reward) => {
                const canAfford = student.totalPoints >= reward.pointsCost && reward.stock > 0;

                return (
                  <div
                    key={reward.id}
                    className="p-2.5 rounded-lg bg-slate-50 hover:bg-purple-50/40 border border-slate-200 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 leading-tight">{reward.title}</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">{reward.description}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded">
                            {reward.pointsCost} Poin
                          </span>
                          <span className="text-[9px] text-slate-400">
                            Stok: {reward.stock}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleClaimReward(reward.id)}
                        disabled={!canAfford}
                        className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                          canAfford
                            ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-2xs'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'Tukar' : 'Kurang'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
