#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: ./scripts/release.sh vX.Y.Z [message]"
  exit 1
fi

TAG="$1"
MSG="${2:-Release $TAG}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SNAP_DIR="$ROOT_DIR/releases/$TAG"

cd "$ROOT_DIR"

mkdir -p "$SNAP_DIR"
rm -rf "$SNAP_DIR/src" "$SNAP_DIR/assets"
cp "$ROOT_DIR/index.html" "$SNAP_DIR/"
cp "$ROOT_DIR/styles.css" "$SNAP_DIR/"
cp "$ROOT_DIR/version.json" "$SNAP_DIR/"
cp -R "$ROOT_DIR/src" "$SNAP_DIR/src"
if [ -d "$ROOT_DIR/assets/voice/clips" ]; then
  mkdir -p "$SNAP_DIR/assets/voice"
  cp "$ROOT_DIR/assets/voice/manifest.json" "$SNAP_DIR/assets/voice/"
  cp -R "$ROOT_DIR/assets/voice/clips" "$SNAP_DIR/assets/voice/clips"
fi

git add -A
if ! git diff --cached --quiet; then
  git commit -m "$MSG"
fi

if git rev-parse "$TAG" >/dev/null 2>&1; then
  echo "Tag $TAG already exists."
else
  git tag -a "$TAG" -m "$MSG"
fi

echo "Release $TAG packaged at $SNAP_DIR and tagged in Git."
