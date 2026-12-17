#!/usr/bin/env bash
# 006 · ночной автотест-стенд (read-only диагностика; НЕ внедрение).
# Запуск: bash team-m/reports/auto-tests/nightly.sh [--date YYYY-MM-DD] [--dry-run] [--no-browser]
# Выходы: только team-m/reports/auto-tests/<date>/ (+ копия дайджеста в мост делает 006 утром).
# Ограничения: не трогает подписанные артефакты/golden/срезы/src; не пушит; stop-on-failure; лимит 90 мин.
# held-out треки (CRA/OSC/PAP/POA/WYU) ЗАПРЕЩЕНЫ до экзамена (hard guard).
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
DATE="$(date +%F)"; DRY=0; NOBROWSER=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --date) DATE="$2"; shift 2;;
    --dry-run) DRY=1; shift;;
    --no-browser) NOBROWSER=1; shift;;
    *) echo "unknown arg: $1"; exit 2;;
  esac
done
OUT="$ROOT/team-m/reports/auto-tests/$DATE"
mkdir -p "$OUT"
LOG="$OUT/nightly.log"
echo "[nightly] start $(date -Is) date=$DATE dry=$DRY nobrowser=$NOBROWSER" | tee -a "$LOG"
FAIL=0
run() { # run <name> <cmd...>
  local name="$1"; shift
  echo "[nightly] == $name: $*" | tee -a "$LOG"
  if [[ "$DRY" == "1" ]]; then echo "[nightly] (dry) skip" | tee -a "$LOG"; return 0; fi
  if timeout 5400 "$@" >>"$LOG" 2>&1; then
    echo "[nightly] OK $name" | tee -a "$LOG"
  else
    echo "[nightly] FAIL $name (stop-on-failure)" | tee -a "$LOG"; FAIL=1; return 1
  fi
}
# Block 0: guards (no held-out, tree snapshot, signed artifacts untouched by construction)
run guards python3 "$ROOT/team-m/reports/auto-tests/guard.py" --date "$DATE" --out "$OUT" || exit 1
# Block A: regression validators over signed outputs (pure python, read-only; writes only into $OUT)
run regression python3 "$ROOT/team-m/reports/auto-tests/regression_readonly.py" --out "$OUT" || true
# Block B: A-corpus window diagnostics (browser, read-only; one browser per track, context per window)
if [[ "$NOBROWSER" == "0" ]]; then
  run a-corpus node "$ROOT/team-m/reports/auto-tests/acorpus_probe.mjs" --out "$OUT" || true
else
  echo "[nightly] skip a-corpus (--no-browser)" | tee -a "$LOG"
fi
# Block C: MIDI reference parse + metrics (pure python)
run midi-metrics python3 "$ROOT/team-m/reports/auto-tests/midi_metrics.py" --out "$OUT" || true
# Block D: digest
run digest python3 "$ROOT/team-m/reports/auto-tests/make_digest.py" --date "$DATE" --out "$OUT" || true
echo "[nightly] done $(date -Is) fail=$FAIL" | tee -a "$LOG"
exit "$FAIL"
