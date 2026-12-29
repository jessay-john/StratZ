from app.main import health_live, health_ready, system_status


def test_health_routes_and_status() -> None:
    assert health_live() == {"status": "ok"}
    assert health_ready()["live"] is True
    assert system_status()["live_trading"] is False
