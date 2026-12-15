#!/bin/bash
# Шаг 2 (WSL): дампы кадров (продакн-детектор) → compare → summarize.
cd /home/nikit/projects/beLive
PCM="team-m/PICHZ-RUN/pcm"
mkdir -p team-m/PITCH-BENCH/out

sed -i 's/ as number) \* 100/) * 100/' team-m/PICHZ-RUN/bench-dump.mjs 2>/dev/null

for slug in from-the-inside breaking-the-habit crawling unforgiven-ii in-the-end one-step-closer papercut points-of-authority with-you; do
  echo "== dump $slug"
  npx tsx team-m/PICHZ-RUN/bench-dump.mjs "$PCM/$slug.pcm" "team-m/PITCH-BENCH/out/$slug.json" 2>&1 | tail -1
  echo "== compare $slug"
  npx tsx team-m/PITCH-BENCH/compare.mjs "team-m/PITCH-BENCH/out/$slug.json" "team-m/PITCH-BENCH/refs/$slug.json" "team-m/PITCH-BENCH/out/$slug-result.json" > /dev/null 2>&1 && echo "   compare OK" || echo "   compare FAIL"
done
echo "== SUMMARIZE"
npx tsx team-m/PITCH-BENCH/summarize.mjs
echo "BENCH DONE"
