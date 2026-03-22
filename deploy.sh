#!/usr/bin/env bash
# Развёртывание SmartDebt MVP: PostgreSQL, Redis, FastAPI, Vite (Docker Compose).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if ! command -v docker >/dev/null 2>&1; then
  echo "Ошибка: нужен Docker (и плагин Compose: docker compose)." >&2
  exit 1
fi

if [[ ! -f .env ]]; then
  if [[ -f .env.example ]]; then
    cp .env.example .env
    echo "Создан файл .env из .env.example — задайте SECRET_KEY и при необходимости пароли."
  else
    echo "Ошибка: нет .env. Создайте его вручную (см. .env.example в репозитории)." >&2
    exit 1
  fi
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

echo "Сборка и запуск контейнеров..."
docker compose build --pull
docker compose up -d

echo ""
echo "Сервисы подняты."
echo "  API:       http://localhost:${BACKEND_PORT:-8000}"
echo "  Документация: http://localhost:${BACKEND_PORT:-8000}/docs"
echo "  Фронт (Vite): http://localhost:${FRONTEND_PORT:-5173}"
echo ""
echo "Логи: docker compose logs -f"
echo "Стоп: docker compose down"
