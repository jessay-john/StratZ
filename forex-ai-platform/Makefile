.PHONY: up down fe-install fe-dev fe-test fe-typecheck fe-build fe-contract

up:
	$(MAKE) -C backend up

down:
	$(MAKE) -C backend down

fe-install:
	cd frontend && npm install

fe-dev:
	cd frontend && npm run dev

fe-test:
	cd frontend && npm test

fe-typecheck:
	cd frontend && npm run typecheck

fe-build:
	cd frontend && npm run build

fe-contract:
	cd frontend && npm run check:contract
