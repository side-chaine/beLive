# CEO VIEW · ceo-view · 2026-12-16 01:14 MSK

**Назначение:** единая точка входа CEO. Ветка `ceo-view` зеркалит текущее рабочее состояние проекта beLive; обновляется 007Git по сигналу CEO-MIRROR после каждого изменения (standing GO OWNER, пока работаем с CEO). CEO-MIRROR — read-only: он сигналит, коммит/пуш делает 007Git по push-гейту.

## Состояние

| Поле | Значение |
|---|---|
| Ветка | `ceo-view` (единственная каноническая; seed от `pitchline-baseline-2026-12-14` `0a5570a`) |
| Дата снапшота | 2026-12-16 01:14 MSK |
| Канон | `/home/nikit/projects/beLive` · `pitch-solutions-2026-12-10` · `origin/main` `2206273caf3a` |
| stateSha | `429902963037788b753634877a9b5757e40243f72e2f4fcc233fa2df8ffda195` |
| Пакет CEO v3 | `cff8a8db417269bee1ffbeca06bd862a239f3d9b9508ede87d891ec30ff35c4c` (4 471 379 B, 1003 файла) |
| Дельта | `5ab7134308d125eb153569a96d7adb30778355ed8f0ccfd055231814cc408e2a` |
| Состояние CEO-MIRROR | `team-m/ceo/` в этой ветке: `MANIFEST.json`, `CEO-VIEW.md`, `DECISIONS.md`, `EVIDENCE.md`, `PHASES.md`, `OPEN-QUESTIONS.md`, `ONBOARDING-MAP.md`, `PACKAGES-REGISTRY.md`, `PACK-CEO-MIRROR-TO-CEO-2026-12-16/` |

```text
TREE-ID:
  path: /home/nikit/projects/beLive
  HEAD: e0476d6
  dirty: 459
  branch: pitch-solutions-2026-12-10
  origin/main: 2206273caf3aea8e10beb864e008b6c29aecf48f
```

## Порядок чтения

1. `CEO-VIEW.md` (этот файл)
2. `MANIFEST.md` — SHA и состав артефактов
3. `team-m/ceo/CEO-VIEW.md` + `team-m/ceo/MANIFEST.json` — состояние CEO-MIRROR
4. `team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/` — пакет v3 (1003 файла; zip-артефакт не зеркалируется, содержимое есть каталогом)
5. `docs/ceo-view/screenshots/` 01 → 02 → 03

## Ограничения

- `ceo-view` — **витрина-зеркало**, не источник истины и **не для merge в `main`**. `main` (`2206273c`) — единственный источник истины для прода.
- Снапшот может содержать WIP: тесты/сборка на этой ветке могут быть красными; это состояние на момент снимка, а не релиз.
- Секреты, медиа-мусор, `.tmp-*`, `node_modules`, stems не зеркалируются.
