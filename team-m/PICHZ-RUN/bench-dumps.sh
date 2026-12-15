#!/bin/bash
cd /home/nikit/projects/beLive
for f in team-m/PICHZ-RUN/pcm/*.pcm; do
  slug=$(basename "$f" .pcm)
  echo "== dump $slug"
  npx tsx team-m/PICHZ-RUN/bench-dump.mjs "$f" "team-m/PITCH-BENCH/out/$slug.json" 2>&1 | tail -1
done
echo "== COMPARE"
for f in team-m/PITCH-BENCH/out/*.json; do
  slug=$(basename "$f" .json)
  case "$slug" in *-result) continue ;; esac
  echo "== compare $slug"
  npx tsx team-m/PITCH-BENCH/compare.mjs "$f" "team-m/PITCH-BENCH/refs/$slug.json" "team-m/PITCH-BENCH/out/$slug-result.json" 2>&1 | tail -1
done
echo "== SUMMARIZE"
npx tsx team-m/PITCH-BENCH/summarize.mjs
echo "BENCH DUMPS DONE"
