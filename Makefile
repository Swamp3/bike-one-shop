SHELL := /bin/bash
COMPOSE := docker compose -f docker-compose.yml
DEV_HOST ?= bee5
# website/, design-system/ and business-data/ need Node 22.23.4 (.nvmrc); a default Node 24.19 fails their build. Uses nvm when it is installed.
NVM := . "$$HOME/.nvm/nvm.sh" >/dev/null 2>&1 && nvm use >/dev/null 2>&1 || true;

.PHONY: help setup install up down stop dev start backend storefront build migrate logs status reset-db clean deploy-dev \
	web-dev web-build web-serve web-stop web-verify web-release web-test web-gates design-install design-build design-check design-sync design-test design shop-design data-build data-check data-test data-sync data sync-locations

help: ## Show this help
	@echo "bike-one-shop — common commands:"
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*## "}; {printf "  \033[1;36m%-15s\033[0m %s\n", $$1, $$2}'

setup: ## One-time dev setup: infra, deps, env files, DB migrate/seed, admin user
	@bash scripts/setup.sh

install: ## Install npm workspace dependencies
	cd backend && npm install

up: ## Start Postgres + Redis in the background
	$(COMPOSE) up -d postgres redis

down: ## Stop Postgres + Redis (keeps data)
	$(COMPOSE) down

stop: ## Stop the dev servers (:8000, :9000, :3001), then Postgres + Redis (keeps data)
	@pids=$$(lsof -nP -t -sTCP:LISTEN -iTCP:8000 -iTCP:9000 -iTCP:3001 | sort -u); \
	if [ -n "$$pids" ]; then kill $$pids && echo "stopped dev servers (pids" $$pids")"; else echo "no dev server running"; fi
	@$(MAKE) --no-print-directory down

dev: up ## Start infra, then run backend (:9000) + storefront (:8000) together
	cd backend && npm run dev

start: dev ## Alias for 'make dev'

backend: up ## Run only the Medusa backend (:9000)
	cd backend && npm run backend:dev

storefront: up ## Run only the Next.js storefront (:8000)
	cd backend && npm run storefront:dev

build: ## Production build of backend + storefront
	cd backend && npm run build

migrate: ## Run pending Medusa DB migrations
	cd backend/apps/backend && npx medusa db:migrate

sync-locations: ## Update the two stock locations (address, phone, e-mail) from business-data; never creates or deletes
	cd backend/apps/backend && npx medusa exec ./src/scripts/sync-locations.ts

logs: ## Tail Postgres/Redis container logs
	$(COMPOSE) logs -f

status: ## Show container status
	$(COMPOSE) ps

reset-db: ## Wipe local Postgres/Redis data and re-run setup (DESTRUCTIVE)
	$(COMPOSE) down -v
	rm -f backend/apps/storefront/.env.local
	@$(MAKE) setup

clean: down ## Stop infra and remove node_modules
	rm -rf backend/node_modules backend/apps/backend/node_modules backend/apps/storefront/node_modules

deploy-dev: ## Deploy origin/dev on the dev server (push dev first; see scripts/deploy.sh)
	ssh $(DEV_HOST) 'cd ~/bike-one-shop && scripts/deploy.sh dev'

# --- website/ (static Astro site, bike-one.org) -------------------------------------------------------------------------

web-dev: ## Website: Astro dev server (:4321)
	@cd website && $(NVM) npm run dev

web-build: ## Website: build to website/dist (dev build, noindex)
	@cd website && $(NVM) npm run build

web-serve: ## Website: serve website/dist on :4321 in the background (the browser checks need it)
	@cd website && $(NVM) node scripts/review-serve.mjs --background

web-stop: ## Website: stop the review server on :4321
	@pkill -f review-serve || echo "no review server running"

web-verify: web-build ## Website: all 12 checks against a fresh dev build (starts and stops the review server)
	@cd website && $(NVM) node scripts/review-serve.mjs --background >/dev/null; st=0; npm run verify || st=$$?; pkill -f review-serve; exit $$st

web-release: ## Website: release build (indexable) + verify:release, then a dev build again
	@cd website && $(NVM) PUBLIC_INDEXABLE=true npm run build && node scripts/review-serve.mjs --background >/dev/null; st=0; PUBLIC_INDEXABLE=true npm run verify:release || st=$$?; pkill -f review-serve; npm run build >/dev/null; exit $$st

web-test: ## Website: unit tests
	@cd website && $(NVM) npm test

web-gates: web-verify web-test ## Website: the gates of every commit (build, verify, test)

# --- design-system/ (tokens, brand fonts, guidelines; copied into each app) -----------------------------------------------

design-install: ## Design system: install its dev dependencies (the font packages)
	@cd design-system && $(NVM) npm install

design-build: ## Design system: generate design-system/dist from tokens/tokens.json (needs design-install once)
	@cd design-system && $(NVM) npm run build

design-check: ## Design system: dist is up to date, every contrast pair passes in light and dark
	@cd design-system && $(NVM) npm run check

design-test: ## Design system: unit tests
	@cd design-system && $(NVM) npm test

design-sync: design-build ## Design system: copy the generated tokens into the website and the shop
	@cd website && $(NVM) npm run design:sync
	@cd backend/apps/storefront && $(NVM) npm run design:sync

shop-design: ## Shop: synced design-system copies unchanged, no Google fonts, hard-coded colours within design-baseline.json
	@cd backend/apps/storefront && $(NVM) npm run design

design: design-check design-test ## Design system: check + tests (run design-sync after a token change)

# --- business-data/ (company, store and opening-hours facts; copied into the apps) ----------------------------------------

data-build: ## Business data: generate business-data/dist from data/*.json
	@cd business-data && $(NVM) npm run build

data-check: ## Business data: the data files are valid and dist is up to date
	@cd business-data && $(NVM) npm run check

data-test: ## Business data: unit tests
	@cd business-data && $(NVM) npm test

data-sync: data-build ## Business data: build and copy into the website, the shop and the backend
	@cd business-data && $(NVM) npm run sync

data: data-check data-test ## Business data: check + tests (run data-sync after changing a data file)
