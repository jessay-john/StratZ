import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ProviderName, Timeframe } from '@/types/api';

export type ThemeName = 'dark' | 'light';
export interface SettingsState {
  /** Backend API key (sent as X-API-Key). Provider credentials never reach the frontend. */
  apiKey: string;
  pair: string;
  timeframe: Timeframe;
  provider: ProviderName | 'auto';
  theme: ThemeName;
  sidebarCollapsed: boolean;
  paperAccountId: string | null;
  authError: boolean;
  setApiKey: (k: string) => void;
  setPair: (p: string) => void;
  setTimeframe: (t: Timeframe) => void;
  setProvider: (p: ProviderName | 'auto') => void;
  setTheme: (t: ThemeName) => void;
  toggleSidebar: () => void;
  setPaperAccountId: (id: string | null) => void;
  setAuthError: (v: boolean) => void;
  reset: () => void;
}

const defaults = { apiKey: '', pair: 'EURUSD', timeframe: '1h' as Timeframe, provider: 'auto' as const, theme: 'dark' as ThemeName, sidebarCollapsed: false, paperAccountId: null, authError: false };

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults,
      setApiKey: (apiKey) => set({ apiKey: apiKey.trim(), authError: false }),
      setPair: (pair) => set({ pair }),
      setTimeframe: (timeframe) => set({ timeframe }),
      setProvider: (provider) => set({ provider }),
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setPaperAccountId: (paperAccountId) => set({ paperAccountId }),
      setAuthError: (authError) => set({ authError }),
      reset: () => set({ ...defaults }),
    }),
    {
      name: 'forex-ai-settings',
      partialize: (s) => ({ apiKey: s.apiKey, pair: s.pair, timeframe: s.timeframe, provider: s.provider, theme: s.theme, sidebarCollapsed: s.sidebarCollapsed, paperAccountId: s.paperAccountId }),
    },
  ),
);
