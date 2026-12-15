# 006-BRIDGE-REPORT-FORMAT-v0.1

**Дата:** 2026-12-14 · **Версия:** v0.1 · **Статус:** documentation only

---

## 1. Куда пишется

```text
РЕПОЗИТОРИЙ (durable):  team-m/reports/006/<runId>/
МОСТ (витрина):        /mnt/c/Users/nikit/beLive-bridge/board/006/<runId>/
```

Правило моста: зеркало не durable; истина — в репозитории. Каждый файл зеркала имеет SHA и запись в индексе.

---

## 2. Именование

```text
<runId> = CR01-REPLAY-<NNN>        пример: CR01-REPLAY-001

team-m/reports/006/CR01-REPLAY-001/
  OUTBOX-006-CR01-REPLAY-001.md     человекочитаемый отчёт (REPORT-формат 006)
  CR01-REPLAY-001.json             машинный результат
  INDEX.md                         шаги: OWNER-SIDE / 006-SIDE / verdict
  SHA256SUMS.txt                   SHA всех файлов
  006-SIDE/<STEP>/…                скриншоты, DOM, console, probe JSON
  OWNER-SIDE/<STEP>/…              присланные OWNER артефакты (как есть)
```

---

## 3. Pointer format

В шапке OUTBOX и в INDEX одна строка-указатель:

```text
POINTER: runId=CR01-REPLAY-001 · report=team-m/reports/006/CR01-REPLAY-001/OUTBOX-006-CR01-REPLAY-001.md · json=…/CR01-REPLAY-001.json · sha256=<hash отчёта>
```

Указатель не дублирует содержимое; он говорит, где лежит истина и чем она проверяется.

---

## 4. OUTBOX (Markdown) — обязательная структура

```markdown
## REPORT-<NNN> · <runId> · <status: DONE|PARTIAL|BLOCKED>

TASK:
STATUS:
POINTER:
RUNTIME:   head / dirty / standUrl / browser
TREE-ID:   START / END / MATCH|CHANGED
CAPABILITIES: <VERIFIED / UNVERIFIED / PROPOSED, из Charter>
ARTIFACTS:
  - <path> · sha256:<hash>
RESULTS:
  - <testId> · <verdict> · <one line>
CONSOLE/NETWORK (отдельно от поведения):
UNRESOLVED:
NEXT AVAILABLE ACTION:

Вывод:
Проверено:
Риск:
Следующий шаг:
```

---

## 5. JSON (машинный) — минимальная форма

```json
{
  "run_id": "CR01-REPLAY-001",
  "runtime": { "head": "b2c77fc", "dirty": 454 },
  "tree_id": { "start": {}, "end": {} },
  "results": [
    { "test_id": "T03-PLAY", "verdict": "PASS", "evidence": [], "limitations": [] }
  ],
  "stop_reason": null
}
```

Требования:
- `results[].evidence[]` = `{ "path": "...", "sha256": "..." }`;
- `verdict` только из пяти;
- `stop_reason` заполняется при STOP и объясняет причину;
- никаких полей «победитель»/«рекомендация архитектуры».

---

## 6. Как потребляют 007 и 702_1

```text
007:   читает OUTBOX + INDEX + json; координирует очередь, не переписывает evidence.
702_1: проверяет SHA, полноту шагов, соответствие критериям; возвращает DIGEST.
CEO:   получает только через 702_1/007; 006 напрямую не пингует.
OWNER: решает, продолжать ли.
```

Правило: если файла нет в SHA256SUMS.txt или SHA не совпадает — результат не принимается.

---

## 7. Запрещено

```text
- прямой ping CEO;
- запись в мост без копии в репо;
- отчёт без SHA;
- смешивание console/network ошибок с поведением приложения;
- переписывание прошлых OUTBOX (append-only).
```
