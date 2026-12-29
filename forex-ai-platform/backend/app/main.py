"""FastAPI entry point (MOD-08)."""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Forex AI Platform", version="0.0.0")

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health/live")
def health_live() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/health/ready")
def health_ready() -> dict[str, object]:
    return {
        "status": "degraded",
        "live": True,
        "database": "not_configured",
        "market_data": "not_configured",
    }


@app.get("/api/system/status")
def system_status() -> dict[str, object]:
    return {
        "status": "scaffold",
        "version": app.version,
        "live_trading": False,
        "paper_trading": False,
        "implemented_milestones": ["MS-0"],
    }
