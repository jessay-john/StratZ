import { AlertTriangle, KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { systemService } from '@/services/systemService';
import { useSettingsStore } from '@/store/settingsStore';

export function StatusBanners() {
  const apiKey = useSettingsStore((s) => s.apiKey);
  const authError = useSettingsStore((s) => s.authError);
  const { state } = useBackendHealth();
  const base = systemService.baseUrl() || 'the Vite dev proxy (/api)';
  return (
    <div className="space-y-2 empty:hidden">
      {state === 'down' && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-bear/40 bg-bear/10 p-3 text-sm text-bear">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Backend unreachable via {base}. Start it with <code className="num">cd backend &amp;&amp; make up</code>, then check <code className="num">VITE_API_BASE_URL</code>. No market data is shown until the API answers.</span>
        </div>
      )}
      {(!apiKey || authError) && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3 text-sm text-warn">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{authError ? 'The backend rejected your API key.' : 'No API key set.'} Data routes need an <code className="num">X-API-Key</code>. <Link to="/settings" className="underline">Open Settings</Link></span>
        </div>
      )}
    </div>
  );
}
