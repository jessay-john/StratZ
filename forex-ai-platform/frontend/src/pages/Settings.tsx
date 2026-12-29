import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, MinusCircle, XCircle } from 'lucide-react';
import { useState } from 'react';
import endpointList from '@/contract/endpoints.json';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { TimeframeSelector } from '@/components/dashboard/TimeframeSelector';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { usePairs } from '@/hooks/useMarketData';
import { providerService } from '@/services/providerService';
import { systemService } from '@/services/systemService';
import { useSettingsStore } from '@/store/settingsStore';
import type { ProviderName } from '@/types/api';
import { compareContract, type ContractEndpoint } from '@/utils/contract';
import { displaySymbol, providerLabel } from '@/utils/pairs';
import { PROVIDER_ORDER } from '@/utils/providers';

export default function Settings() {
  const s = useSettingsStore();
  const pairs = usePairs();
  const [keyDraft, setKeyDraft] = useState(s.apiKey);
  const test = useMutation({
    mutationFn: async () => {
      await systemService.live();
      return providerService.list();
    },
  });
  const contract = useMutation({ mutationFn: ({ signal }: { signal?: AbortSignal } = {}) => systemService.openapi(signal) });
  const rows = contract.data ? compareContract(endpointList as ContractEndpoint[], contract.data) : [];
  const missingRequired = rows.filter((r) => r.required && !r.present).length;
  const ready = useQuery({ queryKey: ['system', 'ready'], enabled: false, queryFn: ({ signal }) => systemService.ready(signal), retry: false });
  const status = useQuery({ queryKey: ['system', 'status'], enabled: false, queryFn: ({ signal }) => systemService.status(signal), retry: false });

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" description="Connection, preferences and a live check of the backend API contract." />
      <Card>
        <CardHeader><CardTitle>Backend connection</CardTitle><Badge tone="accent">{import.meta.env.DEV && import.meta.env.VITE_USE_DEV_PROXY !== 'false' ? 'dev proxy' : 'direct'}</Badge></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted">API base: <span className="num text-fg">{systemService.baseUrl() || '(same origin, proxied to VITE_API_BASE_URL)'}</span></p>
          <div className="max-w-xl">
            <Label htmlFor="api-key">Backend API key (X-API-Key)</Label>
            <div className="flex gap-2">
              <Input id="api-key" type="password" autoComplete="off" placeholder="Paste the key created by the backend" value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} />
              <Button onClick={() => s.setApiKey(keyDraft)} disabled={keyDraft.trim() === s.apiKey}>Save</Button>
            </div>
            <p className="mt-1 text-xs text-muted">This is the key of your own backend (for a fresh install, the BOOTSTRAP_ADMIN_API_KEY from backend/.env). It is kept in this browser only. Data-provider keys never come here.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => test.mutate()} disabled={test.isPending}>{test.isPending ? 'Testing…' : 'Test connection'}</Button>
            {test.isSuccess && <span className="text-sm text-bull">Backend reachable and the API key was accepted ({test.data.data.length} providers listed).</span>}
          </div>
          {test.isError && <ErrorState error={test.error} compact />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Preferences</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><Label htmlFor="pref-pair">Default pair</Label><Select id="pref-pair" value={s.pair} onChange={(e) => s.setPair(e.target.value)}>{(pairs.data?.map((p) => p.symbol) ?? [s.pair]).map((x) => <option key={x} value={x}>{displaySymbol(x)}</option>)}</Select></div>
          <div><Label htmlFor="pref-provider">Data provider</Label><Select id="pref-provider" value={s.provider} onChange={(e) => s.setProvider(e.target.value as ProviderName | 'auto')}><option value="auto">auto (backend policy)</option>{PROVIDER_ORDER.map((p) => <option key={p} value={p}>{providerLabel(p)}</option>)}</Select></div>
          <div><Label>Default timeframe</Label><TimeframeSelector value={s.timeframe} onChange={s.setTimeframe} /></div>
          <div><Label htmlFor="pref-theme">Theme</Label><Select id="pref-theme" value={s.theme} onChange={(e) => s.setTheme(e.target.value as 'dark' | 'light')}><option value="dark">Dark (default)</option><option value="light">Light</option></Select></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Backend API contract check</CardTitle>
          <Button size="sm" variant="secondary" onClick={() => contract.mutate({})} disabled={contract.isPending}>{contract.isPending ? 'Reading…' : 'Check against /openapi.json'}</Button></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted">Compares the routes this frontend calls with the live OpenAPI document of your backend. A route marked absent is not implemented yet (the backend scaffold fills routes in by milestone), and its page shows an explanatory state instead of fake data.</p>
          {contract.isError && <ErrorState error={contract.error} compact />}
          {rows.length > 0 && (
            <>
              <p className="text-sm">{rows.filter((r) => r.present).length} of {rows.length} routes present · <span className={missingRequired ? 'text-warn' : 'text-bull'}>{missingRequired} required missing</span></p>
              <Table>
                <THead><TR><TH>Status</TH><TH>Method</TH><TH>Path</TH><TH>Feature</TH><TH>Backend milestone</TH></TR></THead>
                <TBody>{rows.map((r) => (
                  <TR key={`${r.method} ${r.path}`}>
                    <TD>{r.present ? <CheckCircle2 className="h-4 w-4 text-bull" aria-label="present" /> : r.required ? <XCircle className="h-4 w-4 text-bear" aria-label="missing" /> : <MinusCircle className="h-4 w-4 text-muted" aria-label="optional, absent" />}</TD>
                    <TD className="num text-xs">{r.method}</TD><TD className="num text-xs">{r.path}</TD><TD className="text-xs">{r.feature}</TD><TD className="text-xs">{r.milestone}</TD>
                  </TR>
                ))}</TBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Backend system status</CardTitle>
          <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => void ready.refetch()}>Readiness</Button><Button size="sm" variant="secondary" onClick={() => void status.refetch()}>System status</Button></div></CardHeader>
        <CardContent className="space-y-2">
          {ready.isError && <ErrorState error={ready.error} compact />}
          {status.isError && <ErrorState error={status.error} compact />}
          {ready.data && <pre className="num overflow-x-auto rounded bg-panel p-3 text-xs">{JSON.stringify(ready.data.data, null, 2)}</pre>}
          {status.data && <pre className="num overflow-x-auto rounded bg-panel p-3 text-xs">{JSON.stringify(status.data.data, null, 2)}</pre>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Local data</CardTitle></CardHeader>
        <CardContent><Button variant="destructive" size="sm" onClick={() => { s.reset(); setKeyDraft(''); }}>Reset local settings and remove API key</Button></CardContent>
      </Card>
    </div>
  );
}
