# Forex AI Platform (backend scaffold + frontend)

Scaffold generated from the Technical Specification v1.0. It contains configuration, folders and empty module stubs;
no feature code. Each stub's docstring names its module ID (MOD-xx), responsibility, spec section and milestone.

## Frontend

`frontend/` is the FOREX AI TERMINAL (React 19, Vite, Tailwind). It calls the backend API only; see `frontend/README.md` and
`docs/API_CONTRACT_MAPPING.md`. Quick start: `make up`, then `make fe-install && make fe-dev`, open http://localhost:5173,
enter the API key in Settings. The backend scaffold currently serves only `/api/health/live`, so the data pages show
"endpoint not available yet" states until the backend milestones add their routes; `make fe-contract` shows the gap.

## Layout

```
forex-ai-platform/
  backend/            everything runnable (Dockerfile, docker-compose.yml, Makefile, .env.example live here)
    app/              application packages (spec 1.3)
    tests/            unit / integration / contract / e2e / fixtures
    scripts/          verify_instruments.py, replay_run.py, export_openapi.py
    datasets/         CSV dataset folders per pair
    ops/              prometheus.yml, alerts.yml, dashboards/
    contracts/        openapi.json is exported here (MS-7)
  frontend/           React terminal (npm run dev), proxied to the backend in development
  docs/               API_CONTRACT_MAPPING.md; put the exported SPEC.md here
  .vscode/            settings, launch configurations, recommended extensions
  .github/workflows/  CI (lint, types, architecture rules, unit tests)
```

Differences from the spec's tree: `ops/` and `contracts/` sit inside `backend/` so one folder holds everything that
Docker mounts; `docker-compose.yml` is in `backend/` as in your original prompt.

## Quick start (MS-0)

```bash
cd backend
make init                      # copies .env.example to .env  (then edit passwords)
make up                        # db, redis, migrate (no revisions yet), api
curl localhost:8000/api/health/live

python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
make test lint typecheck arch  # unit tests run with the network blocked
```

Debugging in VS Code: open the repository root, `make up-deps && make env-host`, then use the launch configuration
"API (host)". Workers and the scheduler are Compose profiles: `docker compose --profile workers up` (from MS-4),
`--profile streaming` (from MS-6), `--profile observability` for Prometheus and Grafana.

## Milestone to stub map (spec section 17)

| Milestone | Modules | Where |
|---|---|---|
| MS-0 Scaffold | MOD-01, MOD-15 | `app/config.py`, `app/utils/`, `app/observability/` |
| MS-1 Database | MOD-02 | `app/database/`, `migrations/` |
| MS-2 Domain core | MOD-04, MOD-05 | `app/services/data_validation.py`, `data_normalization.py`, `timeframe_service.py`, `market_calendar.py` |
| MS-3 Connectors | MOD-03 | `app/providers/` |
| MS-4 Ingestion, datasets | MOD-06, MOD-07 | `app/services/sync_service.py`, `dataset_service.py`, `app/workers/` |
| MS-5 Data API, auth | MOD-08, MOD-16 | `app/api/`, `app/services/forex_data_service.py` |
| MS-6 Live, WebSocket | MOD-09 | `app/streaming/` |
| MS-7 Frontend contract | MOD-17 | `scripts/export_openapi.py`, `contracts/` |
| MS-8 Analysis library | MOD-10 | `app/analysis/` |
| MS-9 Strategy, risk, agents | MOD-12, MOD-11 | `app/strategy/`, `app/risk/`, `app/agents/` |
| MS-10 Backtesting | MOD-13 | `app/backtest/` |
| MS-11 Paper trading | MOD-14 | `app/paper/` |
| MS-12 LLM review, observability | MOD-11, MOD-15 | `app/agents/llm/`, `app/observability/` |

Architecture rules (import-linter, `make arch`): the analysis library is pure; providers never import the database;
agents reach data only through services; layering api > services > database.

Safety: v1 never places real orders. `FEATURE_LIVE_TRADING` must stay false.
