import React, { useState } from 'react';
import {
  Shield,
  Bell,
  Cloud,
  RefreshCw,
  UserCheck,
  LogOut,
  Smartphone,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface NavbarProps {
  onOpenLoginModal: () => void;
  onOpenSyncModal: () => void;
  onOpenBackupModal: () => void;
  onOpenTeachersModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenLoginModal,
  onOpenSyncModal,
  onOpenBackupModal,
  onOpenTeachersModal
}) => {
  const {
    currentUser,
    settings,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead,
    clearNotifications,
    syncWithGoogleSheet,
    isSyncing,
    isCloudConnected,
    isQuotaExceeded,
    lastCloudSync,
    logout,
    activeTab,
    setActiveTab
  } = useApp();

  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  if (!currentUser) return null;

  const handleSyncClick = async () => {
    if ((!settings.appsScriptUrl || !settings.appsScriptUrl.startsWith('http')) && currentUser.role === 'admin') {
      onOpenSyncModal();
      return;
    }
    await syncWithGoogleSheet();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-14">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab(currentUser.role === 'siswa' ? 'portal' : 'dashboard')}
              className="flex items-center gap-2 text-left group"
            >
              {settings.schoolLogo ? (
                <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 overflow-hidden shadow-xs flex items-center justify-center p-0.5">
                  <img
                    src={settings.schoolLogo}
                    alt={settings.schoolName}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs group-hover:bg-blue-700 transition-colors">
                  <Shield className="w-4 h-4 text-white" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight text-slate-900">
                    SIKAP
                  </span>
                  <div
                    title={
                      isQuotaExceeded
                        ? 'Kuota harian Firestore (20.000 sync/hari) tercapai hari ini. Data tersimpan 100% aman di perangkat (LocalStorage) & dapat disinkronkan ke Google Sheets.'
                        : isCloudConnected
                        ? `Firestore Cloud Aktif & Terhubung${lastCloudSync ? ` (Sinkronisasi: ${new Date(lastCloudSync).toLocaleTimeString('id-ID')})` : ''}`
                        : 'Mode Offline / Penyimpanan Lokal'
                    }
                    className={`inline-flex items-center gap-1 text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded border ${
                      isQuotaExceeded
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : isCloudConnected
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      isQuotaExceeded
                        ? 'bg-amber-500'
                        : isCloudConnected
                        ? 'bg-emerald-500 animate-pulse'
                        : 'bg-slate-400'
                    }`} />
                    <span>{isQuotaExceeded ? 'Lokal (Aman)' : isCloudConnected ? 'Cloud Live' : 'Lokal'}</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 font-medium hidden sm:block leading-tight truncate max-w-[170px]" title={settings.schoolName}>
                  {settings.schoolName}
                </p>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-0.5 bg-slate-100/80 p-1 rounded-lg border border-slate-200/60">
            {currentUser.role !== 'siswa' ? (
              <>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    activeTab === 'dashboard'
                      ? 'bg-white text-blue-700 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setActiveTab('students')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    activeTab === 'students'
                      ? 'bg-white text-blue-700 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  Data Murid
                </button>
                <button
                  onClick={() => setActiveTab('input')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    activeTab === 'input'
                      ? 'bg-white text-blue-700 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  Input Poin
                </button>
                <button
                  onClick={() => setActiveTab('rewards')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    activeTab === 'rewards'
                      ? 'bg-white text-blue-700 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  Katalog Hadiah
                </button>
                {currentUser.role === 'admin' && (
                  <button
                    onClick={() => setActiveTab('monitoring')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                      activeTab === 'monitoring'
                        ? 'bg-white text-blue-700 shadow-xs font-bold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                  >
                    Monitoring
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={() => setActiveTab('portal')}
                className="px-3 py-1.5 rounded-md text-xs font-bold bg-white text-blue-700 shadow-xs"
              >
                Portal Siswa & Ortu
              </button>
            )}
          </nav>

          {/* Right Action Tools */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            
            {/* Google Apps Script & Cloud Sync Button */}
            <button
              onClick={handleSyncClick}
              disabled={isSyncing}
              title="Sinkronkan dengan Google Sheets & Apps Script"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
            >
              <Cloud className={`w-3.5 h-3.5 ${isSyncing ? 'animate-bounce' : ''}`} />
              <span className="hidden lg:inline">{isSyncing ? 'Menyinkronkan...' : 'Sync Sheet'}</span>
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifDropdown(!showNotifDropdown);
                  if (unreadNotificationCount > 0) markAllNotificationsRead();
                }}
                className="relative p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/70 transition-colors"
                title="Notifikasi Aktivitas"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {showNotifDropdown && (
                <div className="absolute right-0 mt-1.5 w-80 sm:w-88 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50 animate-in fade-in slide-in-from-top-1">
                  <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-bold text-xs text-slate-800">Notifikasi Real-time</h4>
                      <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 font-bold px-1.5 py-0.2 rounded">
                        {notifications.length}
                      </span>
                    </div>
                    {notifications.length > 0 && (
                      <button
                        onClick={clearNotifications}
                        className="text-[11px] text-slate-500 hover:text-red-600 transition-colors font-medium"
                      >
                        Hapus Semua
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-center text-slate-400 text-xs">
                        Belum ada notifikasi baru.
                      </div>
                    ) : (
                      notifications.slice(0, 15).map((n) => (
                        <div key={n.id} className="p-2.5 hover:bg-slate-50 transition-colors">
                          <div className="flex items-start gap-2">
                            {n.type === 'point_add' ? (
                              <div className="w-6 h-6 rounded-md bg-green-50 text-green-700 border border-green-200 flex items-center justify-center shrink-0 mt-0.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </div>
                            ) : n.type === 'point_deduct' ? (
                              <div className="w-6 h-6 rounded-md bg-red-50 text-red-700 border border-red-200 flex items-center justify-center shrink-0 mt-0.5">
                                <AlertCircle className="w-3.5 h-3.5" />
                              </div>
                            ) : (
                              <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
                                <Cloud className="w-3.5 h-3.5" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-800 leading-tight">{n.title}</p>
                              <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                              <span className="text-[9px] text-slate-400 mt-1 block">
                                {new Date(n.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Account / Role Selector */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1 rounded-md border border-slate-200 hover:border-slate-300 bg-white transition-colors"
              >
                <div className="w-6 h-6 rounded bg-blue-600 text-white font-bold flex items-center justify-center overflow-hidden text-[11px]">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    currentUser.name.charAt(0)
                  )}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-bold text-slate-800 truncate max-w-[110px] leading-tight">{currentUser.name}</p>
                  <span className={`inline-block text-[9px] font-semibold px-1 py-0.2 rounded whitespace-nowrap leading-none ${
                    currentUser.role === 'admin'
                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                      : currentUser.role === 'guru'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}>
                    {currentUser.role === 'admin' ? 'Administrator' : currentUser.role === 'guru' ? 'Guru' : 'Siswa / Ortu'}
                  </span>
                </div>
              </button>

              {/* Profile Menu Dropdown */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50 animate-in fade-in">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Login Sebagai:</p>
                    <p className="text-xs font-bold text-slate-800 truncate mt-0.5">{currentUser.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {currentUser.role === 'siswa' ? `NISN: ${currentUser.nisn}` : `@${currentUser.username}`}
                    </p>
                    <p className="text-[10px] text-blue-600 font-medium mt-0.5">{settings.schoolName}</p>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        onOpenLoginModal();
                      }}
                      className="w-full px-3.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                      Ganti Akun / Peran
                    </button>

                    {currentUser.role === 'admin' && (
                      <>
                        {onOpenTeachersModal && (
                          <button
                            onClick={() => {
                              setShowProfileMenu(false);
                              onOpenTeachersModal();
                            }}
                            className="w-full px-3.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                            Kelola & Klasifikasi Guru
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            onOpenSyncModal();
                          }}
                          className="w-full px-3.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                          Setelan Google Sheets
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            onOpenBackupModal();
                          }}
                          className="w-full px-3.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-purple-600" />
                          Backup & Database
                        </button>
                      </>
                    )}
                  </div>

                  <div className="pt-1 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        logout();
                      }}
                      className="w-full px-3.5 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Keluar / Logout
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </header>
  );
};
