import React from 'react';
import {
  LayoutDashboard,
  Users,
  PlusCircle,
  Gift,
  Activity,
  UserCircle2
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const MobileBottomNav: React.FC = () => {
  const { activeTab, setActiveTab, currentUser } = useApp();

  if (!currentUser) return null;

  if (currentUser.role === 'siswa') {
    return (
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200 px-4 py-2 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveTab('portal')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-xs font-semibold ${
            activeTab === 'portal' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <UserCircle2 className="w-5 h-5" />
          <span>Profil Saya</span>
        </button>
        <button
          onClick={() => setActiveTab('rewards')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-xs font-semibold ${
            activeTab === 'rewards' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <Gift className="w-5 h-5" />
          <span>Tukar Hadiah</span>
        </button>
      </div>
    );
  }

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1 flex items-center justify-around shadow-xs">
      <button
        onClick={() => setActiveTab('dashboard')}
        className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-md text-[10px] transition-colors ${
          activeTab === 'dashboard' ? 'text-blue-700 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
        }`}
      >
        <LayoutDashboard className="w-4 h-4" />
        <span>Dashboard</span>
      </button>

      <button
        onClick={() => setActiveTab('students')}
        className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-md text-[10px] transition-colors ${
          activeTab === 'students' ? 'text-blue-700 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Murid</span>
      </button>

      {/* Floating Center Action Button for Quick Input */}
      <button
        onClick={() => setActiveTab('input')}
        className="flex flex-col items-center -mt-3.5"
      >
        <div className="w-9 h-9 rounded-full bg-blue-700 text-white flex items-center justify-center shadow-md hover:bg-blue-800 transition-colors">
          <PlusCircle className="w-5 h-5" />
        </div>
        <span className="text-[9px] font-bold text-blue-700 mt-0.5">Input Poin</span>
      </button>

      <button
        onClick={() => setActiveTab('rewards')}
        className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-md text-[10px] transition-colors ${
          activeTab === 'rewards' ? 'text-blue-700 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
        }`}
      >
        <Gift className="w-4 h-4" />
        <span>Hadiah</span>
      </button>

      {currentUser.role === 'admin' && (
        <button
          onClick={() => setActiveTab('monitoring')}
          className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-md text-[10px] transition-colors ${
            activeTab === 'monitoring' ? 'text-blue-700 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Monitoring</span>
        </button>
      )}
    </div>
  );
};
