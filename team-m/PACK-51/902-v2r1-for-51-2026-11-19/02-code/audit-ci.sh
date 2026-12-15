#!/usr/bin/env bash
# 902 · CI-гейт контракта pitchviz: три независимые проверки по payload.
#   1) verify-902.py              — наши числа канона
#   2) invariant-audit-902.py     — внешний аудит r1 (Центр_51), независимая реализация
#   3) invariant-audit-902-r2.py  — внешний аудит r2 (I13–I18: maskStats, octaveSigns, cls-enum, хэш-цепь)
# Мутационный тест обязателен внутри аудитов: проверка обязана уметь падать.
# Известные отклонения (KNOWN-DEVIATIONS.md): `I4b 3/498` — граница ≥ 99 %, зафиксирована числом;
# любое ДРУГОЕ нарушение или дрейф этого числа = провал CI.
# Запуск:  bash team-m/BRIEFS-902/tools/audit-ci.sh <папка-с-payload> [both]
set -uo pipefail
DIR="${1:-/mnt/c/Users/nikit/Downloads}"; WHICH="${2:-both}"
KNOWN='I4b: loudNoPitch с depth<0.5: 3/498'
fail=0
echo "── verify-902.py"; python3 team-m/PACK-PITCH-VIZ/v3/verify-902.py >/tmp/ci-verify.txt 2>&1 || { echo "ПРОВАЛ verify"; fail=1; }
tail -3 /tmp/ci-verify.txt
# r1 — ИНФОРМАЦИОННО: его I8 писан до единого гейта (refused ⟺ residue|mix) и на v2r1 даёт
# законную «тревогу». Гейтит CI по r2 (там I8 переписан под точное правило экспортёра).
for a in invariant-audit-902 invariant-audit-902-r2; do
  echo "── $a.py"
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
