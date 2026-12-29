# API contract mapping (frontend master prompt vs backend specification)

The frontend master prompt lists example endpoints and says not to assume they match the backend. The backend contract
is Technical Specification v1.0 (sections 4, 6, 7). Where the prompt and the specification differ, the frontend follows the
specification. `npm run check:contract` (or Settings > "Check against /openapi.json") compares every route the frontend
calls with the live `/openapi.json` of your backend.

## Backend status at the time of writing

The backend in this repository is a scaffold. It serves `GET /api/health/live` only. Every other route is added by a
backend milestone (spec section 17). Until then those pages show an explanatory state ("Endpoint not available on this
backend yet", with the expected milestone) and no data. **Integration against real routes is therefore not yet verified**:
the mapping below is from the specification, and the first run of `npm run check:contract` after each backend milestone
is the check that closes each row.

## Endpoint mapping

| Master prompt | Backend contract used | Status |
|---|---|---|
| `GET /api/forex/{pair}/live` | same | Mapped (MS-5) |
| `GET /api/forex/{pair}/historical` | same; `order=desc&limit=N`, reversed in the browser | Mapped (MS-5) |
| `GET /api/providers`, `POST /api/data/sync/{provider}`, `GET /api/data/sync/logs`, `GET /api/data/quality` | same, plus `GET /api/data/sync/jobs/{job_id}`, `/quality/summary` | Mapped (MS-4, MS-5) |
| `POST /api/analysis/mtf` | `POST /api/analysis/runs`; the result carries `mtf` | **Differs**: no standalone MTF route |
| `POST /api/analysis/smc` | `POST /api/analysis/runs`; the result carries `smc` per timeframe | **Differs**: no standalone SMC route |
| `POST /api/agents/run` | `POST /api/analysis/runs` then `GET /api/analysis/runs/{id}` and `/result`; WebSocket `analysis:{id}` | **Differs** (MS-9) |
| `POST /api/risk/assess` | none. Risk is evaluated inside an analysis run (`result.risk`); limits at `GET/PUT /api/risk/limits` | **Unresolved**: no standalone assessment route. The page shows backend limits, the run's risk decision, and a clearly labelled local estimate |
| `POST /api/backtest/run`, `GET /api/backtest/results/{id}` | `POST /api/backtests`, `GET /api/backtests/{id}`, `/trades`, `/equity`, `/folds` | **Differs** (MS-10) |
| `GET /api/journal/trades` | none. Built from paper positions, orders and signals | **Unresolved**: no journal route |
| `GET /api/journal/insights` | none | **Unresolved**: the page states that insights are unavailable; nothing is generated |
| `/ws/market/{pair}`, `/ws/signals` | one socket `GET /ws?ticket=...&v=1`; ticket from `POST /api/ws/ticket`; channels `price:`, `candle:`, `signals`, `analysis:` | **Differs** (MS-6); REST polling is the fallback |
| (not in the prompt) `GET /api/strategies`, `GET /api/signals`, `POST /api/signals/{id}/decision`, `/api/paper/*` | as in spec 4.5 | Used by Backtesting, Signals, Risk, Journal |

## Authentication

Every data route needs `X-API-Key` (spec D-12). The key is entered in Settings and kept in the browser's local storage.
For a fresh backend it is the `BOOTSTRAP_ADMIN_API_KEY` from `backend/.env`. Provider keys (Twelve Data, Alpha Vantage,
OANDA) never reach the frontend.

## Field-level unresolved items (confirm against `/openapi.json`)

1. `SignalOut` and `BacktestOut` are only described loosely in the specification. The TypeScript types are tolerant
   (optional fields); `BacktestOut.metrics` is a free-form object, so the metric cards look for several likely key names
   (`pickMetric` in `src/utils/backtest.ts`) and also list every key the backend returns.
2. Decimal fields may arrive as strings; all reads go through `num()`.
3. `POST /api/analysis/runs` has no `execution_timeframe` in the specified body; the backend chooses it.
4. The `resync_required` WebSocket message is assumed to carry a `channel`.
5. Daily change and previous-day high/low are not in `LiveOut`; they are derived from the last closed 1D candle returned by
   `/historical` and labelled as such.
6. Technical indicators (RSI, MACD, EMA, SMA, Bollinger, ATR, support/resistance) are computed in the browser from valid
   candles returned by the backend, as the prompt allows. The backend does not expose indicator endpoints.
7. Pair names in paper positions: `PositionOut` may carry `pair` or only `pair_id`; both are handled.

## CORS

In development the browser talks to the Vite dev server, which proxies `/api`, `/ws` and `/openapi.json` to
`VITE_API_BASE_URL`; no backend change is needed. If you set `VITE_USE_DEV_PROXY=false` (or deploy the frontend on another
origin) the backend must allow that origin. The backend scaffold reads `CORS_ORIGINS` from its settings but does not apply a
CORS middleware yet; adding it is a backend change and was not made without your approval.
