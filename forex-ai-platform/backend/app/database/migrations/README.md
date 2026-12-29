# Migrations (spec section 3)

Planned revisions (create them in MS-1, one concern each, Timescale objects as raw SQL):

| Revision | Content |
|---|---|
| 0001_extensions | CREATE EXTENSION timescaledb |
| 0002_reference_tables | data_providers, currency_pairs, pair_provider_instruments, provider_policies |
| 0003_platform_tables | api_keys, ui_settings, audit_events |
| 0004_market_tables | historical_prices, live_prices, forex_ticks, bid_ask_spread |
| 0005_hypertables | create_hypertable for the three time-series tables |
| 0006_ts_policies | compression settings, compression and retention policies |
| 0007_ops_tables | data_sync_logs, data_quality_logs, import_jobs, data_coverage |
| 0008_agent_tables | analysis_runs, agent_runs, trade_signals, paper_*, risk_* |
| 0009_backtest_tables | backtests, backtest_folds, backtest_trades, backtest_equity_points |

Commands: `make migrate`, `make migration m=short_name`, `make db-reset`.
