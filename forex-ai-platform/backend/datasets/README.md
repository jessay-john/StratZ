# Datasets (spec sections 4.4 and 8)

```
datasets/{EURUSD|USDJPY|USDCNY}/historical/{provider}_{timeframe}_{price_side}_{start}_{end}.csv
datasets/{EURUSD|USDJPY|USDCNY}/ticks/{provider}_{YYYYMMDD}.csv
datasets/_raw/   raw provider payloads (only when STORE_RAW_PAYLOADS=true)
```

Every CSV has a sidecar `*.meta.json`: provider, provider symbol, instrument class, retrieved_at, row count, sha256,
and the provider's licence or terms note. CSV headers:

- historical: `timestamp,open,high,low,close,volume,volume_type,price_side`
- ticks: `timestamp,bid,ask,bid_volume,ask_volume`
- spread: `timestamp,bid,ask`

Timestamps are ISO-8601 UTC. Data files are git-ignored; only folders and metadata conventions are versioned.
USDCNY and USDCNH are different instruments and must never share a folder.
