#!/usr/bin/env bash
# Regenerate extension PNGs from scriptfox-icon.svg (transparent, no white matte).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SVG="$ROOT/public/icons/scriptfox-icon.svg"
OUT="$ROOT/public/icons"

if ! command -v rsvg-convert >/dev/null 2>&1; then
  echo "rsvg-convert not found. Install: brew install librsvg" >&2
  exit 1
fi

for size in 16 48 128 512; do
  rsvg-convert -w "$size" -h "$size" --background-color=none "$SVG" -o "$OUT/icon-${size}.png"
  echo "wrote icon-${size}.png"
done

# Chrome manifest uses 16 / 48 / 128 only; 512 for store promo assets
if [[ -f "$OUT/icon-512.png" ]]; then
  cp "$OUT/icon-512.png" "$OUT/scriptfox-icon-512.png"
fi

echo "Done. Reload extension at chrome://extensions"
