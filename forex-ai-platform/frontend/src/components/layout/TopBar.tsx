import { Menu, Moon, Sun, User } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Select } from '@/components/ui/input';
import { useLiveQuote, usePairs } from '@/hooks/useMarketData';
import { useNow } from '@/hooks/useNow';
import { useProviders } from '@/hooks/useMarketData';
import { useSettingsStore } from '@/store/settingsStore';
import type { ProviderName } from '@/types/api';
import { formatUtc, timeAgo } from '@/utils/format';
import { displaySymbol, providerLabel } from '@/utils/pairs';
import { ConnectionStatus } from './ConnectionStatus';
import { NotificationsMenu } from './NotificationsMenu';

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { pair, provider, theme, apiKey } = useSettingsStore();
  const setPair = useSettingsStore((s) => s.setPair);
  const setProvider = useSettingsStore((s) => s.setProvider);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setApiKey = useSettingsStore((s) => s.setApiKey);
  const pairs = usePairs();
  const providers = useProviders();
  const { quote } = useLiveQuote(pair, provider);
  const now = useNow(1000);
  const [profileOpen, setProfileOpen] = useState(false);
  const options = pairs.data?.length ? pairs.data.map((p) => p.symbol) : [pair];
  const providerOptions: ProviderName[] = providers.data?.length ? providers.data.map((p) => p.name) : ['dukascopy', 'twelve_data', 'alpha_vantage', 'oanda'];

  return (
    <header className="flex h-14 items-center gap-3 border-b border-line bg-panel px-3 lg:px-6">
      <button className="rounded p-2 text-muted hover:bg-fg/10 lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
      <div className="flex items-center gap-2">
        <Select aria-label="Currency pair" value={pair} onChange={(e) => setPair(e.target.value)} className="w-28 font-semibold">
          {options.map((s) => <option key={s} value={s}>{displaySymbol(s)}</option>)}
        </Select>
        <Select aria-label="Data provider" value={provider} onChange={(e) => setProvider(e.target.value as ProviderName | 'auto')} className="hidden w-36 sm:block">
          <option value="auto">Provider: auto</option>
          {providerOptions.map((p) => <option key={p} value={p}>{providerLabel(p)}</option>)}
        </Select>
      </div>
      <div className="hidden text-xs text-muted md:block" title={quote ? formatUtc(quote.timestamp) : undefined}>
        Active: <span className="text-fg">{quote ? providerLabel(quote.served_by) : providerLabel(provider === 'auto' ? undefined : provider)}</span>
        {' · '}Updated: <span className="text-fg">{quote ? timeAgo(quote.timestamp, now) : '—'}</span>
      </div>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <ConnectionStatus />
        <NotificationsMenu />
        <button className="rounded p-2 text-muted hover:bg-fg/10 hover:text-fg" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <div className="relative">
          <button className="rounded-full border border-line bg-card p-2 text-muted hover:text-fg" onClick={() => setProfileOpen((o) => !o)} aria-label="Profile"><User className="h-4 w-4" /></button>
          {profileOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} aria-hidden />
              <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-line bg-card p-3 text-sm shadow-xl">
                <p className="text-xs text-muted">API key</p>
                <p className="num">{apiKey ? `•••• ${apiKey.slice(-4)}` : 'not set'}</p>
                <div className="mt-3 flex gap-2">
                  <Link to="/settings" onClick={() => setProfileOpen(false)} className="text-xs text-accent hover:underline">Settings</Link>
                  {apiKey && <button className="text-xs text-bear hover:underline" onClick={() => { setApiKey(''); setProfileOpen(false); }}>Remove key</button>}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
