COMPOSE = docker compose

.PHONY: init env-host up up-deps down logs migrate migration seed db-reset test test-int lint fmt typecheck arch verify-instruments openapi shell

init:
	cp -n .env.example .env || true

env-host: init
	sed 's/@db:/@localhost:/; s#redis://redis#redis://localhost#; s/^POSTGRES_HOST=db/POSTGRES_HOST=localhost/' .env > .env.host

up: init
	$(COMPOSE) up -d --build

up-deps: init
	$(COMPOSE) up -d db redis

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f --tail=100

migrate:
	$(COMPOSE) run --rm migrate

migration:
	$(COMPOSE) run --rm api alembic revision --autogenerate -m "$(m)"

seed:
	$(COMPOSE) run --rm api python -m app.database.seed

db-reset:
	$(COMPOSE) down -v
	$(COMPOSE) up -d db redis
	$(COMPOSE) run --rm migrate
	$(MAKE) seed

test:
	python -m pytest tests/unit -q

test-int:
	python -m pytest tests/integration -q -m integration

lint:
	ruff check .
	ruff format --check .

fmt:
	ruff format .
	ruff check --fix .

typecheck:
	mypy app

arch:
	lint-imports

verify-instruments:
	$(COMPOSE) run --rm api python scripts/verify_instruments.py

openapi:
	$(COMPOSE) run --rm api python scripts/export_openapi.py

shell:
	$(COMPOSE) run --rm api bash
