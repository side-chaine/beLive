#!/usr/bin/env bash
# 902 · CI-гейт контракта pitchviz: три независимые проверки по payload.
#   1) verify-902.py              — наши числа канона
#   2) invariant-audit-902.py     — внешний аудит r1 (Центр_51), независимая реализация
#   3) invariant-audit-902-r2.py  — внешний аудит r2 (I13–I18: maskStats, octaveSigns, cls-enum, хэш-цепь)
# Мутационный тест обязателен внутри аудитов: проверка обязана уметь падать.
# Известные отклонения (KNOWN-DEVIATIONS.md): `I4b 3/498` — граница ≥ 99 %, зафиксирована числом;
# любое ДРУГОЕ нарушение или дрейф этого числа = провал CI.
# ВАЖНО (правка 51): имена данных матчатся glob'ом `{n}-pitchviz-*.json`, а не `*-v1.json` — иначе
# гейт на папке с `*-v2r1.json` «врёт пустотой» (нет файла = нет проверки).
# И (правка 51, r2.1): в папке канона лежат ТРИ состояния цепи (`*-v1` · `*-gateoff` · `*-v2r1`), а
# папочный режим аудита берёт hits[-1] — gateoff ускользал. Поэтому r2 гоняется ФАЙЛОМ по каждому
# матчингу, а не по папке: одна папка = все файлы проверены.
# Запуск:  bash team-m/BRIEFS-902/tools/audit-ci.sh <папка-с-payload> [both]
set -uo pipefail
DIR="${1:-/mnt/c/Users/nikit/Downloads}"; WHICH="${2:-both}"
KNOWN='I4b: loudNoPitch с depth<0.5: 3/498'
fail=0
echo "── verify-902.py"; python3 team-m/PACK-PITCH-VIZ/v3/verify-902.py >/tmp/ci-verify.txt 2>&1 || { echo "ПРОВАЛ verify"; fail=1; }
tail -3 /tmp/ci-verify.txt
# r1 — ИНФОРМАЦИОННО: его I8 писан до единого гейта (refused ⟺ residue|mix) и на v2r1 даёт
# законную «тревогу». Гейтит CI по r2 (там I8 переписан под точное правило экспортёра).
# каждый payload-файл гоняется отдельно (r2.1 файловый режим) — так CI видит gateoff-пару
FILES=$(ls "$DIR"/*-pitchviz-*.json 2>/dev/null | grep -v contour)
if [ -z "$FILES" ]; then echo "ПРОВАЛ: в $DIR нет ни одного *-pitchviz-*.json (гейт не должен молчать)"; exit 1; fi
for f in $FILES; do
  echo "── r2.1 файлом: $(basename "$f")"
  python3 team-m/BRIEFS-902/tools/invariant-audit-902-r2.py "$f" >/tmp/ci-r2-one.txt 2>&1 || true
  grep -E "revision|нарушения|ПОЙМАЛ|I4b|I[0-9]+[:]" /tmp/ci-r2-one.txt | sed 's/^/  /' | head -6
  # только строка «нарушения: [...]», не строка мутационного теста (там подложенная ложь — это норма)
  bad=$(grep -E '^ *нарушения:' /tmp/ci-r2-one.txt | grep -o "I[0-9][0-9a-z]*[:][^]']*" | grep -v "$KNOWN" || true)
  if [ -n "$bad" ]; then echo "  ПРОВАЛ ($(basename "$f")): $bad"; fail=1; fi
  grep -q "ПОЙМАЛ" /tmp/ci-r2-one.txt || { echo "  ПРОВАЛ: мутационный тест не поймал ложь"; fail=1; }
done
for a in invariant-audit-902; do
  echo "── $a.py (сводно по папке)"
  out=$(python3 "team-m/BRIEFS-902/tools/$a.py" "$DIR" "$WHICH" 2>&1); rc=$?
  viol=$(printf '%s\n' "$out" | grep -o "нарушения: \[.*\]" | sed 's/нарушения: //')
  mut=$(printf '%s\n' "$out" | grep -c "ПОЙМАЛ ✅")
  echo "  нарушений: $(printf '%s\n' "$viol" | grep -c "I[0-9]") · мутационный поймал: $mut"
  bad=$(printf '%s\n' "$viol" | tr ',' '\n' | grep -o "I[0-9][0-9a-z]*[:][^]]*" | grep -v "$KNOWN" || true)
  if [ -n "$bad" ]; then
    if [ "$a" = "invariant-audit-902" ]; then echo "  (информационно) $bad — r1, старый I8"
    else echo "  ПРОВАЛ: $bad"; fail=1; fi
  fi
  if [ "$mut" -eq 0 ] && [ "$a" = "invariant-audit-902-r2" ]; then echo "  ПРОВАЛ: мутационный тест r2 не поймал ложь"; fail=1; fi
done
if [ "$fail" -ne 0 ]; then echo "РЕЗУЛЬТАТ: НАРУШЕНИЯ"; exit 1; fi
echo "РЕЗУЛЬТАТ: чисто (единственное известное отклонение: I4b 3/498 — граница, записана в KNOWN-DEVIATIONS.md)"
