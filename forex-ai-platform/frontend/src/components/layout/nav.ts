import { BookOpen, CandlestickChart, Crosshair, Database, FlaskConical, Layers, LayoutDashboard, LineChart, Settings, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react';

export interface NavItem { to: string; label: string; icon: LucideIcon }
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/markets', label: 'Forex Markets', icon: CandlestickChart },
  { to: '/analysis', label: 'Market Analysis', icon: LineChart },
  { to: '/mtf', label: 'Multi-Timeframe Analysis', icon: Layers },
  { to: '/smc', label: 'SMC Analysis', icon: Crosshair },
  { to: '/signals', label: 'AI Trading Signals', icon: Sparkles },
  { to: '/risk', label: 'Risk Management', icon: ShieldCheck },
  { to: '/backtesting', label: 'Backtesting', icon: FlaskConical },
  { to: '/journal', label: 'Trading Journal', icon: BookOpen },
  { to: '/providers', label: 'Data Providers', icon: Database },
  { to: '/settings', label: 'Settings', icon: Settings },
];
