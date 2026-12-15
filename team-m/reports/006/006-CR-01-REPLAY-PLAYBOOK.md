# 006-CR-01-REPLAY-PLAYBOOK

**Дата:** 2026-12-14 · **Версия:** v0.1 · **Статус:** documentation only
**Назначение:** повторить CR-01 без изменения кода, честно и воспроизводимо.
**Важно:** живые прогоны требуют отдельного OWNER GO. Этот документ ничего не запускает.

---

## 1. Что повторяем

CR-01 = `CONTROLLED RUNTIME SMOKE TEST`, не доказательство точности PitchLine.
Базовый отчёт: `team-m/reports/controlled-run-2026-12-14/CONTROLLED-RUN-01-REPORT-2026-12-14.md`
SHA-256: `744f3ad447b9eb87c906dc00200b69e41ce517301a7a69f12a2f16444ed3c59a` · 77 строк.

Сценарии: T01 launch · T03 play/pause/resume · T03 rate · T07 compact · T07 Fullscreen · T08 explicit-error.

---

## 2. Preflight (до шага 1)

```text
[ ] стенд отвечает: curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/beLive/  → 200
[ ] isolated-профиль (свежий на каждую сессию; состояние НЕ durable)
[ ] запрещённые флаги не используются: ?r3=1 · ?s702PitchV2=1 · ?pvizRaw
[ ] микрофон/PCM-запись не выполняются
[ ] папка сессии создана: team-m/reports/006/<runId>/
[ ] OWNER GO на прогон получен
```

Если стенд не отвечает → `NOT-REACHABLE`, STOP.

---

## 3. TREE-ID START gate

TREE-ID = `{HEAD, DIRTY, SHA-256 ключевых файлов}`. Зафиксировать ДО первого шага:

```text
HEAD   b2c77fc
DIRTY  454
PitchCanvas.tsx    e3e10f7cd9637ad048c3984eeef4a346cd63da31e0b7fd060e3161bff4f142d8
RehearsalRail.tsx  7ffb56690dd4a890a5ee2df22e1aa9dca3e42289c1928ef22ebfc6c805406a90
pitchviz.ts        60143857cffc…
config.ts          2723a912466d…
```

Если HEAD/DIRTY/хотя бы один файл отличается:
→ **STOP**. Записать old/new. НЕ продолжать под именем `CR-01 replay`. НЕ смешивать результаты разных версий. Нужен новый baseline от 702_1/OWNER.

TREE-ID END снимается после последнего шага и сравнивается со START (`MATCH` / `CHANGED`).

---

## 4. Правила браузерного профиля

- Каждая сессия = новый isolated-профиль; IndexedDB не переживает рестарт (наблюдено 3+ раза).
- Состояние готовится с нуля: приложение → «Пропустить» → (если нужен трек) импорт через file chooser.
- Никакого Chrome real profile, никаких аккаунтов.

---

## 5. Порядок шагов и имена скриншотов

```text
006-SIDE/
  T01-launch/          before.png · after.png · state.json · console.log
  T03-transport/       play-before.png · play-after.png · pause.png · resume.png · probe.json
  T03-rate/            before.png · after-label.png · probe.json
  T07-compact/         before.png · structural.json
  T07-fullscreen/      before.png · after.png · structural.json
  T08-explicit-error/  valid.png · broken.png · state-after.json
```

Имя = `<stepId>-<phase>.png`. Файл не перезаписывается: при повторе новый `runId`.

---

## 6. STOP-условия

```text
- TREE-ID START ≠ baseline
- стенд мёртв
- для шага нужен микрофон/vocals/T3.3/запрещённый флаг
- артефакт не снялся (screenshot/console/state)
- unhandled app error
- страница потеряна (about:blank) и не восстанавливается
- получен иной runtime (другой DEV/IDE, другой URL)
```

При STOP: `stop_reason` в JSON, evidence сохраняется, failed-артефакты не удаляются, продолжение только по новому GO.

---

## 7. Если TREE-ID изменился

1. STOP.
2. Записать старый и новый SHA по каждому файлу + новый HEAD/DIRTY.
3. Пометить сессию `INVALID FOR CR-01 REPLAY`.
4. Запросить у 702_1/OWNER новый baseline.
5. Нельзя «примерно» списать расхождение на шум.

---

## 8. Критерии результата

```text
PASS           критерий шага прямо продемонстрирован
PARTIAL        часть критерия
FAIL           критерий нарушен
INCONCLUSIVE   evidence недостаточно/противоречиво
NOT-REACHABLE  шаг невыполним в текущих условиях
```

Console/network ошибки фиксируются отдельно и не меняют вердикт автоматически.
