#!/usr/bin/env bash
# Stage the portable desktop build from the pinned Electron runtime.
# Mirrors desktop/build.ps1: same runtime version, same staging script,
# same output folder. Run from anywhere; paths are relative to the repo root.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p "require('./desktop/package.json').version")
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64)  runtime=electron-v45.7.0-darwin-arm64.zip; sha=6ccded869a1211225ae94258a0988429fe02aedbdafd979e09fb91c9445a01b3; name=macos-arm64 ;;
  Darwin-x86_64) runtime=electron-v45.7.0-darwin-x64.zip;   sha=1c1610dd4f2176690ad8b89a4db62f1beef155c05db372bd5c5c4493f5bc3091; name=macos-x64 ;;
  Linux-x86_64)  runtime=electron-v45.7.0-linux-x64.zip;   sha=12d485d751fd7b301898d7186704f8826e639d9d246be12edc7f3bb0090e768d; name=linux-x64 ;;
  *) echo "unsupported platform: $(uname -s)-$(uname -m)" >&2; exit 1 ;;
esac
zip="Quisqueya-$version-$name.zip"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
curl -fsSL -o "$temp/electron.zip" "https://github.com/electron/electron/releases/download/v45.7.0/$runtime"
echo "$sha  $temp/electron.zip" | shasum -a 256 -c -
unzip -q "$temp/electron.zip" -d "$temp"
rm "$temp/electron.zip"
node desktop/stage.mjs "$temp" "$(git rev-parse HEAD)"
mkdir -p out
if [ "$(uname -s)" = Darwin ]; then
  ditto -c -k --sequesterRsrc --zlibCompressionLevel 9 "$temp" "out/$zip"
else
  (cd "$temp" && zip -qry "$OLDPWD/out/$zip" .)
fi
hash=$(shasum -a 256 "out/$zip" | cut -d' ' -f1)
printf '%s  %s\n' "$hash" "$zip" > "out/$zip.sha256"
echo "$hash  $zip"
