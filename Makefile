COMPOSE			= docker compose
ENV_FILE		= .env
LOAD_HOST_ENV	= set -a && . "$(abspath $(ENV_FILE))" && set +a && \
	export DATABASE_URL="postgresql://$${POSTGRES_USER:-transcendence}:$${POSTGRES_PASSWORD:-devpassword}@localhost:$${POSTGRES_PORT:-5432}/$${POSTGRES_DB:-transcendence}"
JUDGE0_LOCAL	?= 1
JUDGE0_MOCK		?= 0

JUDGE_DIR		= judge0
JUDGE_CONF		= $(JUDGE_DIR)/judge0.conf
JUDGE_EXAMPLE	= $(JUDGE_DIR)/judge0.conf.example


COMPOSE_BASE	= docker-compose.base.yml
COMPOSE_DEV		= docker-compose.dev.yml
COMPOSE_PROD	= docker-compose.prod.yml

CMD_DEV_BASE	= $(COMPOSE) -p "dev" --env-file $(ENV_FILE) -f $(COMPOSE_BASE) -f $(COMPOSE_DEV)
CMD_DEV_MOCK	= $(CMD_DEV_BASE) -f docker-compose.dev-mock.yml
CMD_PROD		= $(COMPOSE) -p "prod" --env-file $(ENV_FILE) -f $(COMPOSE_BASE) -f $(COMPOSE_PROD)
CMD_JUDGE		= $(COMPOSE) -p "judge0" --env-file $(ENV_FILE) -f judge0/docker-compose.yml

ifeq ($(JUDGE0_MOCK),1)
CMD_DEV = $(CMD_DEV_MOCK)
else
CMD_DEV = $(CMD_DEV_BASE)
endif

JUDGE_DIR = judge0

RESET	= \033[0m
BOLD	= \033[1m
GREEN	= \033[32m
YELLOW	= \033[33m
CYAN	= \033[36m
MAGENTA	= \033[35m

.PHONY: help dev dev-d dev-mock judge-mock-status build-dev down-dev restart-dev logs-dev \
	backend backend-d build-backend restart-backend \
        prod prod-d prod-ready build-prod down-prod restart-prod logs-prod \
	judge-up judge-down judge-net cgroup-check \
	down clean fclean docker-clean init-env test test-e2e lint build-local \
	db-up check-prisma migrate-dev migrate-deploy migrate-status migrate-reset generate host-backend psql

init-env:
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Created .env from .env.example"; \
	fi
	@if ! grep -Eq '^BETTER_AUTH_SECRET=.+$$' .env || grep -q '^BETTER_AUTH_SECRET=generate-a-long-random-value$$' .env; then \
		secret=$$(openssl rand -base64 32); \
		if grep -q '^BETTER_AUTH_SECRET=' .env; then \
			sed -i "s|^BETTER_AUTH_SECRET=.*$$|BETTER_AUTH_SECRET=$$secret|" .env; \
		else \
			printf '\nBETTER_AUTH_SECRET=%s\n' "$$secret" >> .env; \
		fi; \
		echo "Generated BETTER_AUTH_SECRET in .env"; \
	fi
	@if ! grep -q '^BETTER_AUTH_URL=' .env; then \
		printf 'BETTER_AUTH_URL=http://localhost:3000\n' >> .env; \
	fi
	@if ! grep -q '^FRONTEND_URL=' .env; then \
		printf 'FRONTEND_URL=http://localhost:5173\n' >> .env; \
	fi
# TODO: remove init-env target and add a pre-check for
# .env file in all targets that require it. This will ensure that the
# .env file is always present and up-to-date
# before running any commands that depend on it.

# database
db-up: init-env
	$(CMD_DEV) up -d --wait postgres

check-prisma:
	@test -x backend/node_modules/.bin/prisma || { \
		echo 'Install the backend dependencies with npm --prefix backend ci --include=dev.' >&2; \
		exit 1; \
	}

migrate-dev migrate-deploy migrate-status: check-prisma db-up

migrate-dev:
	$(LOAD_HOST_ENV) && cd backend && npm run prisma:migrate

migrate-deploy:
	$(LOAD_HOST_ENV) && cd backend && npm run prisma:migrate:deploy

migrate-status:
	$(LOAD_HOST_ENV) && cd backend && npm run prisma:migrate:status

migrate-reset: db-up
	$(CMD_DEV) run --rm --no-deps --build backend-migrate ./node_modules/.bin/prisma migrate reset

# Prisma loads its config during generation and expects DATABASE_URL to be set.
generate: check-prisma
	cd backend && DATABASE_URL=postgresql://unused:unused@localhost:5432/unused npm run prisma:generate

restart-backend:
	$(CMD_DEV) up -d --no-deps --force-recreate backend

host-backend: migrate-deploy
	$(LOAD_HOST_ENV) && cd backend && npm run prisma:generate && npm run seed && npm run start:dev

psql:
	$(CMD_DEV) exec postgres sh -c 'psql -U "$$POSTGRES_USER" "$$POSTGRES_DB"'

ifeq ($(JUDGE0_LOCAL),0)
JUDGE0_TARGET = judge-net
else
JUDGE0_TARGET = judge-up
endif

prod prod-d prod-ready: $(JUDGE0_TARGET)

ifeq ($(JUDGE0_MOCK),1)
dev dev-d backend backend-d: judge-net
else
dev dev-d backend backend-d: $(JUDGE0_TARGET)
endif

# dev
dev: build-dev
	@echo "$(GREEN)Starting development environment (hot-reload enabled)…$(RESET)"
	$(CMD_DEV) up -V postgres adminer backend frontend frontend-nginx

dev-d: build-dev
	@echo "$(GREEN)Starting development environment in detached mode…$(RESET)"
	$(CMD_DEV) up -d -V postgres adminer backend frontend frontend-nginx

dev-mock:
	@$(MAKE) dev-d JUDGE0_MOCK=1

judge-mock-status:
	@$(CMD_DEV_MOCK) exec -T judge-mock python /app/mock_server.py --status="$$JUDGE0_MOCK_STATUS"

build-dev: init-env
	@echo "$(CYAN)Building dev images (target: dev)…$(RESET)"
	$(CMD_DEV) build

down-dev:
	@echo "$(YELLOW)Stopping development environment…$(RESET)"
	$(CMD_DEV) down

restart-dev: down-dev dev

logs-dev:
	$(CMD_DEV) logs -f $(filter-out $@,$(MAKECMDGOALS))

# postgres and backend and dependencies
backend: build-backend
	@echo "$(GREEN)Starting backend and dependency services…$(RESET)"
	$(CMD_DEV) up backend

backend-d: build-backend
	@echo "$(GREEN)Starting backend and dependency services in background…$(RESET)"
	$(CMD_DEV) up -d backend

build-backend: init-env
	@echo "$(CYAN)Building backend images…$(RESET)"
	$(CMD_DEV) build backend backend-migrate

postgres: init-env
	@echo "$(GREEN)Starting postgres…$(RESET)"
	$(CMD_DEV) up postgres

postgres-d: init-env
	@echo "$(GREEN)Starting postgres in detached mode…$(RESET)"
	$(CMD_DEV) up -d postgres

judge-up: init-env judge-net
	@if [ -n "$$($(CMD_JUDGE) ps --status running -q server)" ] && \
		[ -n "$$($(CMD_JUDGE) ps --status running -q workers)" ]; then \
		echo "$(CYAN)Judge0 is already running…$(RESET)"; \
	else \
		$(CMD_JUDGE) up -d db redis server workers; \
	fi

cgroup-check:
	./scripts/check-cgroup-v1.sh

judge-net:
	@docker network inspect judge_net >/dev/null 2>&1 || \
		docker network create judge_net >/dev/null || docker network inspect judge_net >/dev/null

judge-down:
	$(CMD_JUDGE) down

judge-conf:
	@if [ -f $(JUDGE_CONF) ]; then \
		echo "$(YELLOW)$(JUDGE_CONF) already exists, skipping$(RESET)"; \
	else \
		cp $(JUDGE_EXAMPLE) $(JUDGE_CONF); \
		redis_pw=$$(openssl rand -hex 32); \
		pg_pw=$$(openssl rand -hex 32); \
		token=$$(openssl rand -hex 32); \
		sed -i "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$$redis_pw|" $(JUDGE_CONF); \
		sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$$pg_pw|" $(JUDGE_CONF); \
		sed -i "s|^AUTHN_TOKEN=.*|AUTHN_TOKEN=$$token|" $(JUDGE_CONF); \
		echo "$(GREEN)Generated $(JUDGE_CONF)$(RESET)"; \
	fi
	@$(MAKE) --no-print-directory judge-sync-env

judge-sync-env:
	@token=$$(grep '^AUTHN_TOKEN=' $(JUDGE_CONF) | cut -d= -f2-); \
	if grep -q '^JUDGE0_AUTH_TOKEN=' .env; then \
		sed -i "s|^JUDGE0_AUTH_TOKEN=.*|JUDGE0_AUTH_TOKEN=$$token|" .env; \
	else \
		echo "JUDGE0_AUTH_TOKEN=$$token" >> .env; \
	fi
	@echo "$(GREEN)JUDGE0_AUTH_TOKEN synced in .env$(RESET)"

judge-conf-reset:
	rm -f $(JUDGE_CONF)
	@$(MAKE) --no-print-directory judge-conf

backend-full: backend-d

# prod
prod: build-prod
	@echo "$(MAGENTA)Starting production environment…$(RESET)"
	$(CMD_PROD) up backend frontend-nginx

prod-d: build-prod
	@echo "$(MAGENTA)Starting production environment in detached mode…$(RESET)"
	$(CMD_PROD) up -d backend frontend-nginx

prod-ready: build-prod
	@echo "$(CYAN)Waiting for a Judge0 worker verdict…$(RESET)"
	$(CMD_PROD) run --rm --no-deps -T backend node dist/judge/check-readiness.js

build-prod: init-env
	@echo "$(CYAN)Building production images…$(RESET)"
	$(CMD_PROD) build

down-prod:
	@echo "$(YELLOW)Stopping production environment…$(RESET)"
	$(CMD_PROD) down

restart-prod: down-prod prod

logs-prod:
	$(CMD_PROD) logs -f $(filter-out $@,$(MAKECMDGOALS))


# cleanup
down:
	@echo "$(YELLOW)Stopping all application project containers…$(RESET)"
	$(CMD_DEV) down
	$(CMD_PROD) down

clean:
	@echo "$(YELLOW)Stopping application containers and removing volumes…$(RESET)"
	$(CMD_DEV) down -v
	$(CMD_PROD) down -v

fclean: clean
	@echo "$(YELLOW)Removing application images and orphans…$(RESET)"
	$(CMD_DEV) down -v --rmi local
	$(CMD_PROD) down -v --rmi local

docker-clean:
	@echo "$(YELLOW)Removing application Compose resources…$(RESET)"
	$(CMD_DEV) down --volumes --rmi all --remove-orphans
	$(CMD_PROD) down --volumes --rmi all --remove-orphans

# tests
test: init-env
	@echo "$(CYAN)Running backend unit tests…$(RESET)"
	cd backend && npm test

test-e2e: init-env db-up
	@echo "$(CYAN)Running backend e2e tests…$(RESET)"
	$(LOAD_HOST_ENV) && cd backend && npm run test:e2e

lint:
	@echo "$(CYAN)Linting backend…$(RESET)"
	cd backend && npm run lint
	@echo "$(CYAN)Linting frontend…$(RESET)"
	cd frontend && npm run lint

build-local:
	@echo "$(CYAN)Building backend locally…$(RESET)"
	cd backend && npm run build
	@echo "$(CYAN)Building frontend locally…$(RESET)"
	cd frontend && npm run build

help:
	@echo ""
	@echo "$(BOLD)$(CYAN)ft_transcendence$(RESET) – Management Commands:"
	@echo ""
	@echo "  $(BOLD)$(GREEN)[Development Environment]$(RESET)"
	@echo "    $(BOLD)make dev$(RESET)          Start dev containers with live reload and HTTPS (attached logs)"
	@echo "    $(BOLD)make dev-d$(RESET)        Start dev containers in detached mode with HTTPS"
	@echo "    $(BOLD)make dev-mock$(RESET)     Start dev containers with the mock Judge0"
	@echo "    $(BOLD)make dev-d DEV_SKIP_OTP=1$(RESET)  Start dev with email OTP disabled"
	@echo "    $(BOLD)make judge-mock-status JUDGE0_MOCK_STATUS=…$(RESET)  Change the mock verdict live"
	@echo "    $(BOLD)make logs-dev$(RESET)     Follow dev container logs"
	@echo "    $(BOLD)make backend$(RESET)       Build and run backend with dependencies"
	@echo "    $(BOLD)make backend-d$(RESET)     Run backend with dependencies in background"
	@echo "    $(BOLD)make build-backend$(RESET) Build backend and dependency images"
	@echo ""
	@echo "    $(BOLD)make build-dev$(RESET)    Build development images (target: dev)"
	@echo "    $(BOLD)make down-dev$(RESET)     Stop dev containers"
	@echo "    $(BOLD)make restart-dev$(RESET)  Restart dev containers"
	@echo "  $(BOLD)$(MAGENTA)[Production Environment]$(RESET)"
	@echo "    $(BOLD)make prod$(RESET)         Start production containers (attached logs)"
	@echo "    $(BOLD)make prod-d$(RESET)       Start production containers in detached mode"
	@echo "    $(BOLD)make build-prod$(RESET)   Build production multi-stage images (target: prod)"
	@echo "    $(BOLD)make down-prod$(RESET)    Stop prod containers"
	@echo "    $(BOLD)make restart-prod$(RESET) Restart prod containers"
	@echo "    $(BOLD)make logs-prod$(RESET)    Follow prod container logs"
	@echo ""
	@echo "  $(BOLD)$(YELLOW)[Cleanup]$(RESET)"
	@echo "    $(BOLD)make down$(RESET)         Stop all running project containers"
	@echo "    $(BOLD)make clean$(RESET)        Stop containers and remove volumes (pgdata)"
	@echo "    $(BOLD)make fclean$(RESET)       clean + remove project images and orphans"
	@echo "    $(BOLD)make docker-clean$(RESET) Remove all Compose resources (asks for sudo)"
	@echo ""
	@echo "  $(BOLD)$(CYAN)[Local Quality & Tests]$(RESET)"
	@echo "    $(BOLD)make test$(RESET)         Run backend unit tests locally"
	@echo "    $(BOLD)make test-e2e$(RESET)     Run backend end-to-end tests locally"
	@echo "    $(BOLD)make lint$(RESET)         Lint both frontend and backend"
	@echo "    $(BOLD)make build-local$(RESET)  Build both frontend and backend locally"
	@echo ""
