import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Layers,
  BookMarked,
  BookOpen,
  Repeat,
  Award,
  ClipboardCheck,
  Target,
  CheckSquare,
  CalendarDays,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { AppBootstrapPayload, RoleCode } from './types';
import {
  apiRequest,
  fetchAuthStatus,
  fetchBootstrap,
  logoutSession,
} from './utils/api';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { HalaqahView, TeachersView } from './components/TeachersHalaqahView';
import { QuranView } from './components/QuranView';
import { ZiyadahView } from './components/ZiyadahView';
import { MurajaahView, TasmiView } from './components/MurajaahTasmiView';
import { ExamsView, TargetsView } from './components/ExamsTargetsView';
import { AttendanceView, ScheduleView } from './components/AttendanceScheduleView';
import { RaporView } from './components/RaporView';
import { ReportsView } from './components/ReportsView';
import { SettingsAdminView } from './components/SettingsAdminView';
import { ParentPortalView } from './components/ParentPortalView';
import {
  SCHOOL_EMBLEM_URL,
  ToastContainer,
  type ToastMessage,
} from './components/ui/Primitives';

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: RoleCode[];
  group: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Utama' },
  { id: 'portal', label: 'Portal Orang Tua', icon: LayoutDashboard, roles: ['ORANG_TUA'], group: 'Utama' },
  { id: 'ziyadah', label: 'Setoran Ziyadah', icon: BookOpen, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Pembelajaran' },
  { id: 'murajaah', label: 'Murajaah', icon: Repeat, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Pembelajaran' },
  { id: 'tasmi', label: "Tasmi' Hafalan", icon: Award, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Pembelajaran' },
  { id: 'exams', label: 'Ujian Hafalan', icon: ClipboardCheck, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA'], group: 'Pembelajaran' },
  { id: 'targets', label: 'Target Hafalan', icon: Target, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA'], group: 'Pembelajaran' },
  { id: 'quran', label: "Database Al-Qur'an", icon: BookMarked, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA'], group: 'Pembelajaran' },
  { id: 'students', label: 'Data Santri', icon: Users, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Master Data' },
  { id: 'teachers', label: 'Pengajar', icon: UserCheck, roles: ['ADMIN', 'KEPALA_SEKOLAH'], group: 'Master Data' },
  { id: 'halaqah', label: 'Halaqah', icon: Layers, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Master Data' },
  { id: 'attendance', label: 'Absensi Halaqah', icon: CheckSquare, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Operasional' },
  { id: 'schedules', label: 'Jadwal & Kalender', icon: CalendarDays, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA'], group: 'Operasional' },
  { id: 'rapor', label: 'Rapor Tahfidz', icon: FileText, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH', 'ORANG_TUA'], group: 'Laporan' },
  { id: 'reports', label: 'Laporan & Statistik', icon: BarChart3, roles: ['ADMIN', 'USTADZ', 'KEPALA_SEKOLAH'], group: 'Laporan' },
  { id: 'settings', label: 'Pengaturan Sistem', icon: Settings, roles: ['ADMIN', 'KEPALA_SEKOLAH'], group: 'Sistem' },
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [academicYearLabel, setAcademicYearLabel] = useState('2027/2028');
  const [data, setData] = useState<AppBootstrapPayload | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const status = await fetchAuthStatus();
        setNeedsAdminSetup(status.needsAdminSetup);
        setAcademicYearLabel(status.academicYearLabel || '2027/2028');
      } catch {
        pushToast('error', 'Gagal terhubung ke server SIMTAHFIDZ.');
      } finally {
        setBooting(false);
      }
    })();
  }, [pushToast]);

  const handleAuthenticated = (payload: AppBootstrapPayload) => {
    setData(payload);
    setNeedsAdminSetup(false);
    setActiveTab(payload.user?.role === 'ORANG_TUA' ? 'portal' : 'dashboard');
    pushToast('success', `Selamat datang, ${payload.user?.fullName ?? 'Pengguna'}.`);
  };

  const refreshData = useCallback(async () => {
    try {
      const fresh = await fetchBootstrap();
      setData(fresh);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal menyegarkan data.');
    }
  }, [pushToast]);

  const handleLoadSampleData = async () => {
    setLoadingSample(true);
    try {
      const payload = await apiRequest<AppBootstrapPayload>('/admin/load-sample-data', {
        method: 'POST',
      });
      setData(payload);
      pushToast('success', 'Data contoh operasional berhasil dimuat untuk peninjauan sistem.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal memuat contoh data.');
    } finally {
      setLoadingSample(false);
    }
  };

  const handleLogout = async () => {
    await logoutSession();
    setData(null);
    setNotifOpen(false);
    const status = await fetchAuthStatus().catch(() => ({ needsAdminSetup: false }));
    setNeedsAdminSetup(status.needsAdminSetup);
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      await refreshData();
    } catch {
      // silent
    }
  };

  const visibleNav = useMemo(() => {
    if (!data?.user) return [];
    return NAV_ITEMS.filter((item) => item.roles.includes(data.user!.role));
  }, [data?.user]);

  const unreadCount = useMemo(
    () => (data?.notifications ?? []).filter((n) => !n.isRead).length,
    [data?.notifications]
  );

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F5F0E6] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <img
            src={SCHOOL_EMBLEM_URL}
            alt="Lambang SD Islam Al Ikhlas"
            className="w-14 h-14 object-contain"
          />
          <p className="font-heading text-sm font-semibold text-[#243B64]">
            Memuat SIMTAHFIDZ SD Islam Al Ikhlas...
          </p>
        </div>
      </div>
    );
  }

  if (!data || !data.user) {
    return (
      <>
        <AuthView
          needsAdminSetup={needsAdminSetup}
          academicYearLabel={academicYearLabel}
          onAuthenticated={handleAuthenticated}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'portal':
        return <ParentPortalView data={data} onOpenRapor={() => setActiveTab('rapor')} />;
      case 'dashboard':
        return (
          <DashboardView
            data={data}
            onNavigate={setActiveTab}
            onLoadSampleData={handleLoadSampleData}
            loadingSample={loadingSample}
          />
        );
      case 'students':
        return <StudentsView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'teachers':
        return <TeachersView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'halaqah':
        return <HalaqahView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'quran':
        return <QuranView />;
      case 'ziyadah':
        return <ZiyadahView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'murajaah':
        return <MurajaahView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'tasmi':
        return <TasmiView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'exams':
        return <ExamsView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'targets':
        return <TargetsView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'attendance':
        return <AttendanceView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'schedules':
        return <ScheduleView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'rapor':
        return <RaporView data={data} onRefresh={refreshData} onToast={pushToast} />;
      case 'reports':
        return <ReportsView data={data} />;
      case 'settings':
        return <SettingsAdminView data={data} onRefresh={refreshData} onToast={pushToast} />;
      default:
        return (
          <DashboardView
            data={data}
            onNavigate={setActiveTab}
            onLoadSampleData={handleLoadSampleData}
            loadingSample={loadingSample}
          />
        );
    }
  };

  const activeNavLabel = visibleNav.find((n) => n.id === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-[#F5F0E6] text-[#30343B] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#243B64] text-white border-r border-[#1C2E4F] transition-[width] duration-200 no-print ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center gap-3 border-b border-white/10">
          <div className="w-9 h-9 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center">
            <img
              src={SCHOOL_EMBLEM_URL}
              alt="SD Islam Al Ikhlas"
              className="w-full h-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-heading text-sm font-semibold tracking-wide text-white truncate">
                SIMTAHFIDZ
              </p>
              <p className="text-[11px] text-[#E8D9B8] truncate">
                SD Islam Al Ikhlas
              </p>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C6A66B] text-[#1E2126]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-white/75 hover:bg-white/10 hover:text-white cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Ringkas Sidebar</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#E8D9B8] hover:bg-white/10 cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#162540]/55"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] bg-[#243B64] text-white flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white p-1">
                  <img src={SCHOOL_EMBLEM_URL} alt="SD Islam Al Ikhlas" className="w-full h-full object-contain" />
                </div>
                <span className="font-heading text-sm font-semibold">SIMTAHFIDZ</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#C6A66B] text-[#1E2126]' : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[#E8D9B8] hover:bg-white/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-[#E5DFD3] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#243B64] hover:bg-[#F5F0E6] cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#7C838F] truncate">
                SIMTAHFIDZ · {data.settings.academicYearLabel}
              </p>
              <p className="font-heading text-sm font-semibold text-[#1E2126] truncate">
                {activeNavLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifikasi"
              className="relative p-2 rounded-lg text-[#243B64] hover:bg-[#F5F0E6] cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#C6A66B] text-[#1E2126] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 max-w-[90vw] bg-white border border-[#E5DFD3] rounded-xl shadow-lg overflow-hidden z-40">
                <div className="px-4 py-3 border-b border-[#EFE9DC] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1E2126]">Notifikasi</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkNotificationsRead}
                      className="text-[11px] font-medium text-[#243B64] hover:text-[#8B6D34] cursor-pointer"
                    >
                      Tandai dibaca
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#F2F3F5]">
                  {data.notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-[#7C838F]">
                      Tidak ada notifikasi.
                    </p>
                  ) : (
                    data.notifications.slice(0, 10).map((n) => (
                      <div key={n.id} className={`px-4 py-3 text-xs ${n.isRead ? 'bg-white' : 'bg-[#FBF7EE]/65'}`}>
                        <p className="font-medium text-[#1E2126]">{n.title}</p>
                        <p className="text-[#555B66] mt-0.5 leading-snug">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#EFE9DC]">
              <div className="text-right">
                <p className="text-xs font-semibold text-[#1E2126] whitespace-nowrap">
                  {data.user.fullName}
                </p>
                <p className="text-[11px] text-[#8B6D34] whitespace-nowrap">
                  {data.user.role.replace('_', ' ')}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-[#243B64] text-[#E8D9B8] font-heading text-xs font-semibold flex items-center justify-center shrink-0">
                {data.user.fullName
                  .split(' ')
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderContent()}
        </main>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
