# INDEX · SESSION-01 · OWNER-GUIDED RUNTIME TESTING

**Дата:** 2026-12-14 · **006-side URL:** `http://localhost:3000/beLive/` · **OWNER-side URL:** не утверждается 006
**URL-ARCHITECTURE (007):** PENDING
**Правило:** «параллельное воспроизведение шага», не одна сессия. Никаких claims о браузере OWNER.

| Step | OWNER-SIDE artifact | 006-SIDE artifact | Verdict | Notes |
|---|---|---|---|---|
| S01 | — | — | NOT-COMPARABLE | шаг не начат: жду инструкцию OWNER |
| S02 | — | — | NOT-COMPARABLE | жду |
| S03 | — | — | NOT-COMPARABLE | жду |
| S04 | — | — | NOT-COMPARABLE | жду |
| S05 | — | — | NOT-COMPARABLE | жду |
| S06 | — | — | NOT-COMPARABLE | жду |
| S07 | — | — | NOT-COMPARABLE | жду |
| S08 | — | — | NOT-COMPARABLE | жду |

## Легенда вердиктов

- `MATCH` — обе стороны сняты, наблюдения совпадают в объявленном допуске.
- `DIVERGENCE` — обе сняты, есть различимое расхождение.
- `NOT-COMPARABLE` — одной стороны нет / шаг не воспроизводим / артефакты не сравнимы.

## Пути артефактов

```text
OWNER-SIDE/<STEP>/  ← то, что прислал OWNER (сохраняется как есть)
006-SIDE/<STEP>/    ← screenshot, DOM/state, console, probe JSON, SHA от 006
```

## Статус

```text
STEPS RUN: 0
STOP: протокол подготовлен, жду первую инструкцию S01 и URL-ARCHITECTURE MATCH от 007.
```
