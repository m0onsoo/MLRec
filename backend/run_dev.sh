#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

# Reuse the TMDB key already configured for the frontend poster proxy.
if [[ -z "${TMDB_API_KEY:-}" && -f "$PROJECT_ROOT/frontend/.env.local" ]]; then
  set -a
  source "$PROJECT_ROOT/frontend/.env.local"
  set +a
fi

exec "$PROJECT_ROOT/venv-mlrec/bin/uvicorn" backend.app.main:app --reload --host 0.0.0.0 --port 8000
