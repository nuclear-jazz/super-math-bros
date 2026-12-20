#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-8080}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
echo "Serving Super Mathe Bros at http://localhost:$PORT"
exec python3 -m http.server "$PORT" --directory "$ROOT_DIR"
