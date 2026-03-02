# ─── Settings ───────────────────────────────────────────────────────────────
# Load .env from project root (used by prod compose, deploy, etc.)
set dotenv-load

# ─── Variables ──────────────────────────────────────────────────────────────
# Override via env: SSH_HOST, DEPLOY_PATH
ssh_host := env_var_or_default("SSH_HOST", "web")
deploy_path := env_var_or_default("DEPLOY_PATH", "~/c/hemsida-hjacke")
compose_dev := "docker-compose.dev.yml"
compose_prod := "compose.yml"

# ─── Default ───────────────────────────────────────────────────────────────
[default]
list:
	@just --list

# Open GitLab project in helium-browser (reuses existing window)
repo:
	@helium-browser "https://gitlab.com/j4ck3-group/hjackedotcom"

jobs:
	@helium-browser "https://gitlab.com/j4ck3-group/hjackedotcom/-/jobs?kind=BUILD"

# ─── Development ───────────────────────────────────────────────────────────
# Run dev server locally (Vite + Convex)
dev:
	npx astro dev

# Run dev in Docker (source mounted, no local Node needed)
dev-docker:
	docker compose -f {{compose_prod}} up

# Run dev in Docker (detached)
dev-docker-bg:
	docker compose -f {{compose_prod}} up -d

# Build for production
build:
	npx astro build

# Type-check only
check:
	bun run build

# Lint
lint:
	npx astro lint

# Format code
format:
	npx astro format

# List files with uncommitted changes
changed:
	git status -s
    
# Stage, commit, lint+build, then push if all pass (shows changes, prompts for message)
ship:
	#!/usr/bin/env bash
	set -e
	echo "Changed files:"
	git status -s
	echo ""
	read -p "Commit message: " msg
	git add -A
	git commit -m "$msg"
	git push

# ─── Deployment (VPS via SSH alias `web`) ───────────────────────────────────
# Deploy: SSH to web, pull latest image, restart compose
deploy:
	ssh {{ssh_host}} "cd {{deploy_path}} && docker compose -f {{compose_prod}} pull && docker compose -f {{compose_prod}} up -d"

# Pull and restart (shorter alias)
up: deploy

# Show logs on VPS
logs:
	ssh {{ssh_host}} "cd {{deploy_path}} && docker compose -f {{compose_prod}} logs -f"

# SSH into VPS project directory
shell:
	ssh -t {{ssh_host}} "cd {{deploy_path}} && exec $SHELL"

# Run arbitrary command on VPS (e.g. just run docker ps)
run +cmd:
	ssh {{ssh_host}} "cd {{deploy_path}} && {{cmd}}"