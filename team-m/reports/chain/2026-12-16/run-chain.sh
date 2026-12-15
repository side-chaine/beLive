#!/usr/bin/env bash
set -u
cd /home/nikit/projects/beLive || exit 1
OUT=team-m/reports/chain/2026-12-16
mkdir -p "$OUT"
BRIEF="$OUT/CHAIN-BRIEF-NEXT-STEPS.md"

parse_json_to_md() {
  local raw="$1" md="$2"
  python3 - "$raw" "$md" <<'PY'
import sys, json
raw, md = sys.argv[1], sys.argv[2]
texts = []
bad = 0
with open(raw, 'r', encoding='utf-8', errors='replace') as f:
    for line in f:
        line = line.strip()
        if not line:
            continue
        try:
            o = json.loads(line)
        except Exception:
            bad += 1
            continue
        if o.get('type') == 'text':
            part = o.get('part') or {}
            t = part.get('text')
            if t:
                texts.append(t)
open(md, 'w', encoding='utf-8').write('\n\n'.join(texts).strip() + '\n')
print(f"text_parts={len(texts)} bad_lines={bad} chars={sum(len(x) for x in texts)}")
PY
}

run_stage() {
  local name="$1" agent="$2" prompt="$3"
  local raw="$OUT/$name.raw.jsonl" err="$OUT/$name.err" md="$OUT/$name.md"
  echo "=== STAGE $name · agent=$agent · $(date '+%H:%M:%S') ==="
  opencode run --agent "$agent" --title "CHAIN-2026-12-16-$name" --format json "$prompt" > "$raw" 2> "$err"
  local rc=$?
  echo "opencode exit=$rc raw_bytes=$(wc -c < "$raw") err_bytes=$(wc -c < "$err")"
  parse_json_to_md "$raw" "$md" || true
  if [ ! -s "$md" ]; then
    echo "EMPTY stage output — saving raw tail to $md"
    { echo "(no text parts; raw tail)"; tail -c 4000 "$raw"; echo; echo "--- stderr ---"; tail -c 2000 "$err"; } >> "$md"
  fi
  echo "stage $name done, md_bytes=$(wc -c < "$md")"
}

echo "CHAIN START $(date '+%F %T %Z')"

# STAGE 1 — 001 primary analyst
run_stage "STAGE1-001" "001" "Ты 001 (первичный аналитик) в цепочке 001→002→001→009 на DeepSeek V4.1 Flash. Прочитай брифинг: team-m/reports/chain/2026-12-16/CHAIN-BRIEF-NEXT-STEPS.md. Выполни TASK-01…TASK-06 строго по нему, READ-ONLY, по реальным исходникам в /home/nikit/projects/beLive (файлы читай, не выдумывай). Верни отчёт с отдельными секциями TASK-01…TASK-06, каждая ≤40 строк, плотно: вывод, file:line, уверенность, что не удалось подтвердить (NOT-VERIFIABLE). Не меняй файлы, не запускай bash/runtime/браузер. Это первый этап; 002 атакует, 001 reconciler и 009 суд будут после тебя."

# STAGE 2 — 002 adversarial
run_stage "STAGE2-002" "002" "Ты 002 (Адвокат Дьявола) в цепочке 001→002→001→009. Прочитай брифинг team-m/reports/chain/2026-12-16/CHAIN-BRIEF-NEXT-STEPS.md и отчёт 001: team-m/reports/chain/2026-12-16/STAGE1-001.md. Прочитай ключевые исходники сам, где нужно для проверки утверждений 001. Атакуй выводы 001 по каждому TASK-01…TASK-06: минимум 3 удара по убыванию тяжести (конкретный сценарий отказа, проверь по коду), минимум 1 усиление, вердикт по каждому TASK: ДЕРЖИТ / ТРЕБУЕТ ПАТЧА / ПАДАЕТ + 1 строка. Не переписывай решение целиком, не атакуй цель OWNER/CEO, не меняй файлы, не запускай bash/runtime."

# STAGE 3 — 001 reconciler
run_stage "STAGE3-001-RECONCILE" "001" "Ты 001 (reconciler) в цепочке 001→002→001→009. Прочитай брифинг team-m/reports/chain/2026-12-16/CHAIN-BRIEF-NEXT-STEPS.md, свой отчёт team-m/reports/chain/2026-12-16/STAGE1-001.md и атаку 002: team-m/reports/chain/2026-12-16/STAGE2-002.md. По каждому TASK-01…TASK-06: прими или отклони каждое замечание 002 (с причиной/файлом; при необходимости перечитай исходник), дай обновлённый итоговый вывод, и отдельно список того, что осталось NOT-VERIFIABLE и какое минимальное измерение/файл это закроет. Формат: секции TASK-01…TASK-06 ≤40 строк каждая. READ-ONLY, ничего не менять, bash/runtime не запускать."

# STAGE 4 — 009 verdict
run_stage "STAGE4-009" "009" "Ты 009 (независимый суд) в цепочке 001→002→001→009. Прочитай брифинг team-m/reports/chain/2026-12-16/CHAIN-BRIEF-NEXT-STEPS.md и отчёты: STAGE1-001.md, STAGE2-002.md, STAGE3-001-RECONCILE.md (все в team-m/reports/chain/2026-12-16/). При необходимости перечитай исходники сам. По каждому TASK-01…TASK-06 вынеси вердикт по своей процедуре: ВОПРОС / ЗА / ПРОТИВ / ДОКАЗАТЕЛЬСТВА (пути/строки/факты) / ВЕРДИКТ: PASS | PARTIAL | FAIL | NOT-VERIFIABLE + 1 строка почему. Обязательно рассмотри вариант, который НЕ предложила ни одна сторона. Для TASK-06 отдельно вердикт по roadmap/рискам и порядку исполнения. READ-ONLY, без правок кода/Git, без bash/runtime. Каждый TASK ≤30 строк."

echo "CHAIN DONE $(date '+%F %T %Z')"
ls -l "$OUT"/STAGE*.md 2>/dev/null
