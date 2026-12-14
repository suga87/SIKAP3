import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { PointInputView } from './components/PointInputView';
import { MonitoringView } from './components/MonitoringView';
import { RewardsView } from './components/RewardsView';
import { ParentStudentPortal } from './components/ParentStudentPortal';
import { LoginModal } from './components/LoginModal';
import { LoginView } from './components/LoginView';
import { SheetSyncModal } from './components/SheetSyncModal';
import { BackupRestoreModal } from './components/BackupRestoreModal';
import { ManageTeachersModal } from './components/ManageTeachersModal';
import { ErrorBoundary } from './components/ErrorBoundary';

const AppContent: React.FC = () => {
  const { activeTab, currentUser, setActiveTab } = useApp();
  
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isTeachersModalOpen, setIsTeachersModalOpen] = useState(false);

  // If user is logged out, render the Login Screen
  if (!currentUser) {
    return <LoginView />;
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans selection:bg-blue-600 selection:text-white text-slate-800">
      
      {/* Top Navigation Bar */}
      <Navbar
        onOpenLoginModal={() => setIsLoginOpen(true)}
        onOpenSyncModal={() => setIsSyncOpen(true)}
        onOpenBackupModal={() => setIsBackupOpen(true)}
        onOpenTeachersModal={() => setIsTeachersModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 lg:px-6 pt-4 pb-20 md:pb-10">
        {/* Render View Based on Active Tab & Role */}
        {currentUser.role === 'siswa' ? (
          /* Student / Parent Role Portal */
          activeTab === 'rewards' ? <RewardsView /> : <ParentStudentPortal />
        ) : (
          /* Admin / Teacher Views */
          <>
            {activeTab === 'dashboard' && <DashboardView onOpenInputPoin={() => setActiveTab('input')} onOpenPdfReport={() => {}} />}
            {activeTab === 'students' && <StudentsView />}
            {activeTab === 'input' && <PointInputView />}
            {activeTab === 'monitoring' && <MonitoringView />}
            {activeTab === 'rewards' && <RewardsView />}
          </>
        )}
      </main>

      {/* Mobile Navigation for Android & Handheld Screen */}
      <MobileBottomNav />

      {/* Floating Action Modals */}
      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      <SheetSyncModal isOpen={isSyncOpen} onClose={() => setIsSyncOpen(false)} />
      <BackupRestoreModal isOpen={isBackupOpen} onClose={() => setIsBackupOpen(false)} />
      <ManageTeachersModal isOpen={isTeachersModalOpen} onClose={() => setIsTeachersModalOpen(false)} />

    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
