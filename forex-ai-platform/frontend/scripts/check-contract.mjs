// Compares the endpoints the frontend uses (src/contract/endpoints.json) with the live OpenAPI document.
// Usage: npm run check:contract   (backend must be running; override with VITE_API_BASE_URL)
import { readFileSync } from 'node:fs';

const base = (process.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');
const endpoints = JSON.parse(readFileSync(new URL('../src/contract/endpoints.json', import.meta.url), 'utf8'));
const normalize = (p) => p.replace(/\{[^}]+\}/g, '{}');

let spec;
try {
  const res = await fetch(`${base}/openapi.json`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  spec = await res.json();
} catch (e) {
  console.error(`Cannot read ${base}/openapi.json (${e.message}). Start the backend and retry.`);
  console.error('Integration status: UNVERIFIED. No endpoint was checked.');
  process.exit(2);
}
const available = new Map();
for (const [path, ops] of Object.entries(spec.paths ?? {})) {
  for (const method of Object.keys(ops)) available.set(`${method.toUpperCase()} ${normalize(path)}`, path);
}
let missingRequired = 0;
for (const e of endpoints) {
  const ok = available.has(`${e.method} ${normalize(e.path)}`);
  if (!ok && e.required) missingRequired++;
  console.log(`${ok ? 'OK     ' : e.required ? 'MISSING' : 'absent '} ${e.method.padEnd(4)} ${e.path}  [${e.milestone}] ${e.feature}`);
}
console.log(`\n${endpoints.length - missingRequired} of ${endpoints.length} listed (required missing: ${missingRequired})`);
process.exit(missingRequired > 0 ? 1 : 0);
