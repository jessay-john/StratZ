export interface ContractEndpoint { method: string; path: string; feature: string; milestone: string; required: boolean; used_by: string }
export interface ContractRow extends ContractEndpoint { present: boolean }

const norm = (p: string) => p.replace(/\{[^}]+\}/g, '{}');

/** Compares the endpoints the frontend uses with an OpenAPI document. Parameter names are ignored. */
export function compareContract(endpoints: ContractEndpoint[], spec: { paths?: Record<string, Record<string, unknown>> }): ContractRow[] {
  const have = new Set<string>();
  for (const [path, ops] of Object.entries(spec.paths ?? {})) for (const m of Object.keys(ops)) have.add(`${m.toUpperCase()} ${norm(path)}`);
  return endpoints.map((e) => ({ ...e, present: have.has(`${e.method.toUpperCase()} ${norm(e.path)}`) }));
}
