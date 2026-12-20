#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-8080}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [ -x "$ROOT_DIR/.venv/bin/python3" ]; then
  exec "$ROOT_DIR/.venv/bin/python3" "$ROOT_DIR/scripts/server.py" "$PORT"
else
  exec python3 "$ROOT_DIR/scripts/server.py" "$PORT"
fi
