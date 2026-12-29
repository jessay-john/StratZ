import importlib
import pkgutil

import app


def test_every_module_imports() -> None:
    """Scaffold smoke test: every stub module under app/ imports cleanly."""
    names = [m.name for m in pkgutil.walk_packages(app.__path__, prefix="app.")]
    assert len(names) > 80
    for name in names:
        importlib.import_module(name)
