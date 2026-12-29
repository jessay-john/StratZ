import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useSocketBridge } from '@/hooks/useSocketBridge';
import { useSettingsStore } from '@/store/settingsStore';
import { Sidebar } from './Sidebar';
import { StatusBanners } from './StatusBanners';
import { TopBar } from './TopBar';

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useSettingsStore((s) => s.theme);
  useSocketBridge();
  useEffect(() => { document.documentElement.classList.toggle('light', theme === 'light'); }, [theme]);
  return (
    <div className="flex h-full bg-bg text-fg">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
          <div className="mb-3 empty:hidden"><StatusBanners /></div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
