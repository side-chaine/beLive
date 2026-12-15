# COMMIT-HANDOFF-003 · 2026-10-18 · для 007

**Зачем:** у 003 `bash:deny` — коммит-снимок накопленного делает 007 (кирпич W0-COMMIT из `team-m/ROADMAP-003.json`).

## Что взять в коммит (git-репо `team-m + docs`, мост НЕ в git)

### 1. Доки эра-конвоя (10 файлов, только текст)
- `docs/architecture/transport-v3.md` — :84 двойная ложь закрыта (V2 снесён D-1 + V2Adapter B) + В1-механика (watchdog, фасад-адаптеры)
- `docs/architecture/track-loading-pipeline.md` — :126 V2-эра + живой носитель; :166/:212 — если уже поправлены 003, включить
- `docs/architecture/dock-standard.md` — 🏭 эра-пометка (Waves 1–7 = V2)
- `docs/architecture/takes-system.md` — 🏭 эра-пометка
- `docs/architecture/character-layer.md` — 🏭 эра-пометка
- `docs/architecture/central-bridge.md` — 🏭 эра-пометка (:33/:56 → wrapper-слой)
- `docs/architecture/monitor-mix-v2.md` — 🏭 эра-пометка + отсылка на W-2 (`monitor-mix.js:206`)
- `docs/architecture/init-registry.md` — 🏭 эра-пометка
- `docs/architecture/avatar-visual-engine.md` — 🏭 эра-пометка
- `docs/architecture/README.md` — индекс-пометка эра-классов

### 2. Доки движка В1 (CEO_1 16:48)
- `docs/architecture/n-stem-architecture.md` — §16 `OPEN GAP` → `✅ ЗАКРЫТО В1` (фасад `loadAdditionalStems:119`), шапка-дыра снята

### 3. Планы и реестры (team-m)
- `team-m/ROADMAP-003.json` — новый файл (24 кирпича, Ф0–Ф5) ← **главный артефакт**
- `team-m/SHARED-REGISTRY.md` — LOG-блоки 12.09 (эра-конвой, В1) и 18.09/18.10 (блок 201, ROADMAP-003, метки `[[PULSE]]`/`[[beLive]]`)

## Рекомендуемое сообщение коммита
```
docs: era convoy closed (10 docs), engine V1 reflected (n-stem §16 closed),
PULSE docs block 201 done, add ROADMAP-003 (24 bricks, phases F0-F5)
```

## Гейты перед коммитом (007)
```
npm run typecheck          # ожидание: 181 (базовый снимок; не регресс)
npx vitest run             # ожидание: полный зелёный (824+)
npm run verify:parity      # PARITY PASS
npm run verify:docvis      # 0 утечек на затронутых доках (приёмка CEO_1)
npm run verify:junction    # violations=3 (базовый снимок, не регресс)
```

## Что НЕ в git (мост, коммит не нужен)
`SPEC-HARNESS-V2-AGM-12.09.md`, `SPEC-HARNESS-V2-DRAFT.md`, `SPEC-AGRAM-v1.md`, `DOCS-INDEX-PULSE-2026-09-18.md` — блочные доки ПУЛЬСа на мосту, правки 003 от 18.09.

---
— 003 · 2026-10-18
