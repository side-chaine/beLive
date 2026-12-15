#!/usr/bin/env bash
# 902 · приёмка по настоящей записи: стем + MIDI-истина → цифры движка.
#   bash team-m/BRIEFS-902/tools/score-song.sh <вокал.mp3|wav> <истина.mid> [-v]
# Внутри: ffmpeg декодирует стем в mono 44.1k → прод-аналайзер окнами 8 с → score-vs-midi --align
set -euo pipefail
STEM="${1:?нужен файл вокала}"; MIDI="${2:?нужен .mid истины}"
OUT="${S902_OUT:-.tmp-song}"; mkdir -p "$OUT"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"

echo "· декодирую стем: $STEM"
ffmpeg -v error -y -i "$STEM" -vn -ac 1 -ar 44100 -f s16le -acodec pcm_s16le "$OUT/pcm.raw"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$STEM")
echo "· длительность: ${DUR} с · сырых сэмплов: $(( $(stat -c%s "$OUT/pcm.raw") / 2 ))"

echo "· разбираю стем прод-аналайзером (окна 8 с)"
cd "$ROOT"
npx esbuild "$HERE/stem-to-notes.ts" --bundle --platform=node --format=esm \
  --outfile="$ROOT/$OUT/an.mjs" --log-level=warning
node "$ROOT/$OUT/an.mjs" < "$OUT/pcm.raw" > "$OUT/notes.json" 2> "$OUT/stats.json"
cat "$OUT/stats.json"

echo "· сравниваю с истиной"
node "$HERE/score-vs-midi.mjs" --midi "$MIDI" --notes "$OUT/notes.json" --align --json "$OUT/score.json"
if [ "${3:-}" = "-v" ]; then echo "· json: $OUT/score.json"; fi
