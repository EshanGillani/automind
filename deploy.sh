#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
# AutoMind — One-Command Deploy Script
# Usage: bash deploy.sh
# ══════════════════════════════════════════════════════════════════════════════
set -euo pipefail

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env"

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║         AutoMind — Deploy                ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── 1. Ensure .env exists ─────────────────────────────────────────────────────
if [ ! -f .env ]; then
  echo "[1/5] Creating .env from .env.example ..."
  cp .env.example .env
  echo "      ⚠  Edit .env now and fill in your secrets, then re-run this script."
  exit 1
else
  echo "[1/5] .env found."
fi

# ── 2. Pull latest base images ────────────────────────────────────────────────
echo "[2/5] Pulling latest base images ..."
$COMPOSE pull postgres redis --ignore-buildable 2>/dev/null || true

# ── 3. Build application images ───────────────────────────────────────────────
echo "[3/5] Building application images (this may take a few minutes) ..."
$COMPOSE build --no-cache backend frontend

# ── 4. Start all services ─────────────────────────────────────────────────────
echo "[4/5] Starting services ..."
$COMPOSE up -d postgres redis backend frontend

# ── 5. Seed the database (runs once, exits automatically) ─────────────────────
echo "[5/5] Running database seed ..."
$COMPOSE run --rm seeder

echo ""
echo "✅  AutoMind is live!"
echo ""
echo "   Frontend  →  http://$(hostname -I | awk '{print $1}'):3000"
echo "   Backend   →  http://$(hostname -I | awk '{print $1}'):4000"
echo ""
echo "   To view logs:   docker compose -f docker-compose.prod.yml logs -f"
echo "   To stop:        docker compose -f docker-compose.prod.yml down"
echo ""
