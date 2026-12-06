#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

VERSION="$(python3 -c "import json; print(json.load(open('manifest.json'))['version'])")"
OUT_DIR="$ROOT_DIR/dist"
OUT_ZIP="$OUT_DIR/humble-bundle-steam-helper-v${VERSION}.zip"

mkdir -p "$OUT_DIR"
rm -f "$OUT_ZIP"

zip -r "$OUT_ZIP" manifest.json icons src \
  -x "*.DS_Store" \
  -x "*/.DS_Store" \
  -x "__MACOSX/*"

echo ""
echo "Built Chrome Web Store package:"
echo "  $OUT_ZIP"
ls -lh "$OUT_ZIP"
