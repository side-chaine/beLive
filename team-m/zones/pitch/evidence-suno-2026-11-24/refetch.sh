#!/usr/bin/env bash
# Повторный сбор клиента Suno (2026-11-24). Артефакты не хранятся в репо — качаются заново.
set -euo pipefail
D=${1:-/tmp/opencode/suno-client}
mkdir -p "$D/js" "$D/media" && cd "$D"
curl -sS https://suno.com/ -o home.html
grep -ho '/_next/static/[a-zA-Z0-9_/-]*\.\(js\|css\)' home.html | sort -u > chunks.txt
while read -r u; do b=${u##*/}; [ -f "js/$b" ] || curl -sS --max-time 90 -o "js/$b" "https://suno.com$u"; done < chunks.txt
grep -ho '/_next/static/immutable/media/[a-zA-Z0-9_.-]*' js/*.js | sort -u > media.txt
while read -r u; do b=${u##*/}; [ -f "media/$b" ] || curl -sS --max-time 120 -o "media/$b" "https://suno.com$u"; done < media.txt
sha256sum media/dsp-engine.*.wasm
