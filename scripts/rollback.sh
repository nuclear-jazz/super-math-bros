#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: ./scripts/rollback.sh <tag>   (e.g. ./scripts/rollback.sh v0.1.0)"
  echo "Available tags:"
  git tag -l
  exit 1
fi

TAG="$1"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

if ! git rev-parse "$TAG" >/dev/null 2>&1; then
  echo "Error: Release tag '$TAG' not found."
  echo "Available tags:"
  git tag -l
  exit 1
fi

BACKUP_BRANCH="backup-before-rollback-$(date +%Y%m%d-%H%M%S)"
git branch "$BACKUP_BRANCH"
git checkout "$TAG" -- index.html styles.css version.json src
git commit -m "Rollback working game files to $TAG (backup branch: $BACKUP_BRANCH)"

echo "Rolled back to $TAG. Previous state preserved on branch '$BACKUP_BRANCH'."
