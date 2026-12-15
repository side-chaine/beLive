# 006-PITCHLINE-EVIDENCE-SCHEMA-v0.1

**Дата:** 2026-12-14 · **Версия:** v0.1 · **Статус:** documentation only

Одна запись evidence = один тестовый шаг одной стороны (006-SIDE) или присланный OWNER-артефакт (OWNER-SIDE).

---

## 1. Обязательные поля

| Поле | Тип | Правило |
|---|---|---|
| `testId` | string | из матрицы (`T01`, `T03-PLAY`, `T07-COMPACT`, …) |
| `side` | `OWNER` \| `006` | какая сторона произвела артефакт |
| `runtime` | object | `{ head, dirty, standUrl, browser }` — версия объекта теста |
| `treeId` | object | `{ start: {file: sha256…}, end: {file: sha256…} }` |
| `url` | string | фактический URL шага |
| `flags` | string[] | только реально существующие query-флаги |
| `expectedCriterion` | string | что должно быть подтверждено |
| `observedResult` | string | что фактически наблюдалось, без интерпретации |
| `evidence` | array | `[{ path, sha256, kind: screenshot\|dom\|console\|network\|probe }]` |
| `verdict` | enum | `PASS \| PARTIAL \| FAIL \| INCONCLUSIVE \| NOT-REACHABLE` |
| `limitations` | string[] | почему критерий неполон |
| `consoleErrors` | array | ошибки консоли **отдельно** от поведения приложения |
| `networkErrors` | array | сетевые ошибки **отдельно** |
| `appBehaviorNotes` | string[] | что приложение делало, отдельно от ошибок |
| `timestamp` | ISO string | время снятия |

---

## 2. Пример

```json
{
  "testId": "T03-PLAY",
  "side": "006",
  "runtime": { "head": "b2c77fc", "dirty": 454, "standUrl": "http://localhost:3000/beLive/", "browser": "chromium headless isolated" },
  "treeId": {
    "start": { "PitchCanvas.tsx": "e3e10f7cd963…", "RehearsalRail.tsx": "7ffb56690dd4…" },
    "end":   { "PitchCanvas.tsx": "e3e10f7cd963…", "RehearsalRail.tsx": "7ffb56690dd4…" }
  },
  "url": "http://localhost:3000/beLive/",
  "flags": [],
  "expectedCriterion": "play: Δpos ≈ Δwall (±10%); pause: Δpos = 0; resume: растёт",
  "observedResult": "t0=1.885 s → t1=3.388 s за 1.5 s; пауза 3.427→3.427 за 1 s; resume 4.616 s",
  "evidence": [
    { "path": "team-m/reports/006/CR-01-REPLAY/006-SIDE/T03-PLAY/after.png", "sha256": "…", "kind": "screenshot" },
    { "path": "team-m/reports/006/CR-01-REPLAY/006-SIDE/T03-PLAY/after.json", "sha256": "…", "kind": "probe" }
  ],
  "verdict": "PASS",
  "limitations": ["headless; один трек"],
  "consoleErrors": ["401 auth.mybelive.com/auth/refresh"],
  "networkErrors": ["403 ws.audioscrobbler.com"],
  "appBehaviorNotes": ["транспорт работал штатно"],
  "timestamp": "2026-12-14T20:30:00Z"
}
```

---

## 3. Правила валидации

1. `verdict=PASS` только если критерий прямо продемонстрирован.
2. Отсутствие console-ошибок **не** повышает вердикт.
3. Наличие console-ошибки **не** понижает вердикт автоматически: она идёт в свои поля.
4. Каждый `evidence.path` существует и его SHA совпадает с `sha256`.
5. `treeId.start` и `treeId.end` обязательны при replay; расхождение = STOP.
6. `NOT-REACHABLE` требует причины в `limitations`.
7. `INCONCLUSIVE` используется, когда evidence недостаточно или противоречиво.
8. Никаких `?test=TNN` в `flags`: только существующие флаги.

---

## 4. Что запрещено писать в evidence

```text
- вывод о «победителе» или архитектуре
- утверждение, что 006 наблюдал браузер OWNER
- F0-числа, которых не было в измерении
- Reference visible/absent без разделения structural/visual слоя
- PASS по отсутствию ошибки
```
