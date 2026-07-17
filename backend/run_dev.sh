#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"
exec "$PROJECT_ROOT/venv-mlrec/bin/uvicorn" backend.app.main:app --reload --host 0.0.0.0 --port 8000
