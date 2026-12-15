#!/usr/bin/env bash
# Re-open the portable ZIP as a player would, check its bytes and drive it.
set -euo pipefail
cd "$(dirname "$0")/.."
zip=$(ls out/*.zip | head -1)
hash=$(shasum -a 256 "$zip" | cut -d' ' -f1)
grep -qx "$hash  $(basename "$zip")" "$zip.sha256"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
unzip -q "$zip" -d "$dir"
node desktop/check.mjs "$dir" "$(git rev-parse HEAD)"
mkdir -p evidence
if [ "$(uname -s)" = Darwin ]; then
  exe="$dir/Quisqueya.app/Contents/MacOS/Quisqueya"
  node desktop/drive.mjs "$exe"
else
  exe="$dir/Quisqueya"
  xvfb-run -a node desktop/drive.mjs "$exe" --no-sandbox
fi
