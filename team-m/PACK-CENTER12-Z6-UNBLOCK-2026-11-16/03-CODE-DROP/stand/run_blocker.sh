#!/bin/bash
# Блокер §5.1 F13: верификация промежуточного вывода Соннета (16.11) + судья октавы v6.
# Требуется Node >= 22 (type stripping) и ../f13-audit/stem_real.raw (int16le 44.1к, из mp3 пакета 902).
set -u
cd "$(dirname "$0")" || exit 1
mkdir -p out
node blocker1_stats.ts   > out/blocker1.txt 2>&1
node blocker2_viterbi.ts > out/blocker2.txt 2>&1
node blocker3_judge.ts   > out/blocker3.txt 2>&1
echo "done: out/blocker1.txt out/blocker2.txt out/blocker3.txt"
