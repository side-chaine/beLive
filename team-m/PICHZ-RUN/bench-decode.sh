#!/bin/bash
# Декод вокал-стемов для PITCH-BENCH: f32le mono 48000 Гц (паритет с браузерным
# OfflineAudioContext(1,1,48000).decodeAudioData → getChannelData(0)).
FF="C:/Users/nikit/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.0.1-full_build/bin/ffmpeg.exe"
OUT="C:/Users/nikit/Downloads/_702-bth-morning-probe/bench-run/pcm"
LP="C:/Users/nikit/OneDrive/Документы/Linkin Park"
mkdir -p "$OUT"

declare -A MAP=(
  [from-the-inside]="$LP/Linkin Park - From the Inside/10-from-the-inside._bs6stem_mt_0_vocals.mp3"
  [breaking-the-habit]="$LP/Linkin Park - Breaking the Habit/Linkin Park - Breaking the Habit_vocals.mp3"
  [crawling]="$LP/Linkin Park - Crawling_vocals.mp3"
  [one-step-closer]="$LP/2000 - Hybrid Theory/Linkin Park - One Step Closer/Linkin Park - One Step Closer_vocals.mp3"
  [papercut]="$LP/2000 - Hybrid Theory/Linkin Park - Papercut/Linkin Park - Papercut_vocals.mp3"
  [with-you]="$LP/with-you._bs6stem_mt_0_vocals_.mp3"
  [points-of-authority]="$LP/points-of-authority._bs6stem_mt_0_vocals_[mvsep.com].mp3"
  [in-the-end]="$LP/Linkin Park – In The End/20260418182447-a30b405cdf-08-in-the-end._bs6stem_mt_0_vocals_[mvsep.com].mp3"
)

for slug in from-the-inside breaking-the-habit crawling one-step-closer papercut with-you points-of-authority in-the-end; do
  f="${MAP[$slug]}"
  if [ -s "$OUT/$slug.pcm" ]; then echo "[$slug] skip"; continue; fi
  "$FF" -v error -i "$f" -ar 48000 -ac 1 -f f32le "$OUT/$slug.pcm"
  echo "[$slug] decoded $(stat -c%s "$OUT/$slug.pcm") bytes"
done
echo "DECODE DONE"
