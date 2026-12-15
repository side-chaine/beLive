#!/bin/bash
# PITCH-BENCH автономный прогон (GO 702): декод Референсов → дампы кадров
# (продакн-детектор через реальные импорты) → compare → summarize.
cd /home/nikit/projects/beLive
REFS="/mnt/c/Users/nikit/Desktop/Референсы"
PCM="team-m/PICHZ-RUN/pcm"
FF="/mnt/c/Users/nikit/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.0.1-full_build/bin/ffmpeg.exe"
mkdir -p "$PCM" team-m/PITCH-BENCH/out

# Убираем TS-каст из .mjs раннера (была моя ошибка расширения)
sed -i 's/ as number) \* 100/) * 100/' team-m/PICHZ-RUN/bench-dump.mjs 2>/dev/null

declare -A MAP=(
  [from-the-inside]="$REFS/10-from-the-inside._bs6stem_mt_0_vocals.mp3"
  [breaking-the-habit]="$REFS/Linkin Park - Breaking the Habit_vocals.mp3"
  [crawling]="$REFS/Linkin Park - Crawling_vocals.mp3"
  [unforgiven-ii]="$REFS/Metallica - The Unforgiven II_vocals.mp3"
  [in-the-end]="$REFS/in-the-end._bs6stem_mt_0_vocals.mp3"
  [one-step-closer]="$REFS/one-step-closer._bs6stem_mt_0_vocals_[mvsep.com].mp3"
  [papercut]="$REFS/papercut._bs6stem_mt_0_vocals_[mvsep.com].mp3"
  [points-of-authority]="$REFS/points-of-authority._bs6stem_mt_0_vocals_[mvsep.com].mp3"
  [with-you]="$REFS/with-you._bs6stem_mt_0_vocals_.mp3"
)

for slug in from-the-inside breaking-the-habit crawling unforgiven-ii in-the-end one-step-closer papercut points-of-authority with-you; do
  f="${MAP[$slug]}"
  echo "== $slug"
  if [ ! -s "$PCM/$slug.pcm" ]; then
    "$FF" -v error -i "$f" -ar 48000 -ac 1 -f f32le "$PCM/$slug.pcm" || { echo "DECODE FAIL $slug"; continue; }
  fi
  npx tsx team-m/PICHZ-RUN/bench-dump.mjs "$PCM/$slug.pcm" "team-m/PITCH-BENCH/out/$slug.json" | tail -1
  npx tsx team-m/PITCH-BENCH/compare.mjs "team-m/PITCH-BENCH/out/$slug.json" "team-m/PITCH-BENCH/refs/$slug.json" "team-m/PITCH-BENCH/out/$slug-result.json" > /dev/null 2>&1 \
    && echo "   compare OK" || echo "   compare FAIL"
done
echo "== SUMMARIZE"
npx tsx team-m/PITCH-BENCH/summarize.mjs
echo "BENCH DONE"
