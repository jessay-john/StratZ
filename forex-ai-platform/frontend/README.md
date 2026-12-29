# FOREX AI TERMINAL (frontend)

React 19, TypeScript, Vite, Tailwind CSS 3, shadcn-style components (Radix), Zustand, TanStack Query, Axios,
Lightweight Charts, React Router, Recharts, React Hook Form + Zod, native WebSocket, Vitest + Testing Library.

Every market-data view reads from the backend API. There are no hardcoded prices, no sample candles and no generated
signals; an empty or failing API produces an empty or error state.

## Run

```bash
cd backend && make init && make up      # backend on http://localhost:8000 (see the root README)
cd ../frontend
cp .env.example .env
npm install
npm run dev                             # http://localhost:5173
```

1. Open **Settings**, paste your backend API key (for a fresh backend: `BOOTSTRAP_ADMIN_API_KEY` in `backend/.env`), press
   Save, then **Test connection**.
2. Press **Check against /openapi.json** (or run `npm run check:contract`) to see which routes your backend already has.
   Pages whose routes are missing show "Endpoint not available on this backend yet" and name the backend milestone.

`.env`: `VITE_API_BASE_URL=http://localhost:8000`; `VITE_USE_DEV_PROXY=true` (Vite forwards `/api` and `/ws`, so no CORS
setup is needed); `VITE_ENABLE_PAPER_TRADING=false` (shows approve/reject buttons on signals when `true`; paper only).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with the backend proxy |
| `npm run build` | Type check, then production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (unit, component, API, WebSocket, integration with a mocked HTTP adapter) |
| `BACKEND_URL=http://localhost:8000 npm test` | Also runs the connection test against the real backend |
| `npm run check:contract` | Compares the routes the app calls with `/openapi.json`; exit code 1 if a required route is missing, 2 if the backend is unreachable |

## Structure

```
src/
  components/ui/         shadcn-style primitives (Button, Card, Table, Dialog, Tabs, ...)
  components/layout/     Sidebar, TopBar, connection status, notifications, banners
  components/charts/     CandlestickChart (Lightweight Charts), indicator and equity charts (Recharts)
  components/{dashboard,forex,analysis,signals,risk,backtest,providers,journal}/
  components/common/     ErrorState, EmptyState, QueryBoundary, badges, StatCard
  pages/                 the 11 pages
  services/              api.ts (Axios: interceptors, retry, cancellation) + one service per area + socketService.ts
  hooks/                 data hooks (live quotes, candles, analysis runs), WebSocket bridge
  store/                 Zustand: settings (persisted), live data, notifications, last runs
  types/                 TypeScript mirror of the backend contract
  utils/                 indicators, SMC overlays, formatting, error mapping, helpers (all unit tested)
  contract/endpoints.json  routes used by the app, consumed by the contract checker
```

## How the integration behaves

* **Axios client** (`services/api.ts`): `X-API-Key` and `X-Request-ID` request interceptors; response interceptor maps
  every failure to one `ApiError` (backend envelope, FastAPI default bodies, network, timeout, cancelled); retries only
  transient GET failures (network, 408, 429, 502, 503, 504) with backoff and `Retry-After`; TanStack Query passes an
  `AbortSignal` so outdated requests are cancelled.
* **Live data**: one REST snapshot per pair, upgraded by WebSocket ticks. The socket follows the backend protocol
  (ticket, subscribe by channel, sequence numbers, resume, heartbeat, exponential backoff with jitter). If the socket is
  not open the quotes are polled every 5 s.
* **Providers**: choosing a provider sends `fallback=false`, so one provider is never silently replaced by another, and
  USD/CNY and USD/CNH are never substituted for each other. The provider that served a value is always shown.
* **Errors**: `utils/errors.ts` maps backend error codes to the messages in spec section 16.4.

See `../docs/API_CONTRACT_MAPPING.md` for the master-prompt-to-backend mapping and the unresolved integration points.
