import { describe, expect, it } from 'vitest';
import endpointList from '@/contract/endpoints.json';
import { compareContract, type ContractEndpoint } from '@/utils/contract';

/**
 * Backend connection test against a REAL running backend. Skipped unless BACKEND_URL is set:
 *   BACKEND_URL=http://localhost:8000 npm test
 * It fails only if the backend is unreachable or health is not OK. Routes that the backend has not implemented yet
 * are printed so integration gaps are visible, not hidden.
 */
const base = (process.env.BACKEND_URL ?? '').replace(/\/$/, '');

describe.skipIf(!base)('real backend connection', () => {
  it('answers /api/health/live', async () => {
    const res = await fetch(`${base}/api/health/live`);
    expect(res.status).toBe(200);
  });
  it('publishes an OpenAPI document and reports which required routes exist', async () => {
    const res = await fetch(`${base}/openapi.json`);
    expect(res.status).toBe(200);
    const rows = compareContract(endpointList as ContractEndpoint[], (await res.json()) as { paths?: Record<string, Record<string, unknown>> });
    const missing = rows.filter((r) => r.required && !r.present);
    // eslint-disable-next-line no-console
    console.log(`Required routes missing on the backend: ${missing.length}\n${missing.map((r) => `  ${r.method} ${r.path} [${r.milestone}]`).join('\n')}`);
    expect(rows.length).toBeGreaterThan(0);
  });
});
