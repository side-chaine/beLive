#!/bin/bash
cd /home/nikit/projects/beLive
for slug in from-the-inside breaking-the-habit crawling one-step-closer papercut with-you points-of-authority in-the-end; do
  echo "== $slug"
  npx tsx team-m/PICHZ-RUN/bench-dump.mjs "team-m/PICHZ-RUN/pcm/$slug.pcm" "team-m/PITCH-BENCH/out/$slug.json" 2>&1 | tail -1
done
echo "DUMPS DONE"
