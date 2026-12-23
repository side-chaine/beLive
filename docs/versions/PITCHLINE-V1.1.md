# PitchLine V1.1

**Дата:** 2026-12-22 (PR-1 @ `b2fac10`)
**Состав:** F1-машина + предрасчёт + UI (PitchLine)
**Основание:** OWNER (22.12.2026): «ставим релиз PitchLine под версией 1.1 в прод»; CEO REPLY-16/17 (путь A, два поезда, Q-C.1, P5-формулировка, гейты); координация 702_1 / 006 / 007.

## Что это
Интеграция стека PitchLine (UI `src/components/pitchviz/**` + F1-машина/предрасчёт `src/sandbox702/**` + `RehearsalRail`) в `main`. UI без работающей F1 не считается релизом, поэтому стек переносится целиком.

## Контракт релиза 1.1
- Интеграция в `main` от `55b812601859c80dd483f31477aab5eb318dcaf9` (merge-base `ec48ea1`), ветка `release/pitchline-1.1`; не merge feature-ветки.
- Коммиты PR-1: `5ab6480` (интеграция стека) · `d0b3d09` (Q-C.1) · `c5e88fa` (PR1-FIX-2: убран недостижимый хвост 35 модулей + 23 теста, lint-фиксы, lint-baseline OWNER OVERRIDE) · `b2fac10` (a8InterpRef в module scope для tsc).
- Учёт манифеста (сводка 006/702_1): **transfer 161 · conflict 10 · exclude 80 · skip 41 · D 49**.
- Git-факт ветки относительно `main`: **153 добавленных + 12 изменённых** файлов (включая `scripts/lint-baseline.json`). Две системы учёта (манифест и итоговый diff) не смешиваются.
- Перенос разрешён только по пофайловому манифесту (`transfer / conflict / skip / exclude`); `main` wins для не-стековых файлов.

## Q-C.1 · выход из Full
- Клик по canvas в Full — **no-op** (не закрывает, не ставит pin).
- Таймлайн в Full — **read-only** (без `onSeek`).
- Выход — кнопка **✕ сверху** и **Esc** (window-listener).
- Hint отражает реальное поведение: «Esc или ✕ — закрыть».
- UI больше не вызывает `focusAt` и не показывает `⨯`/`pinned`.

## Known limitations
- **Факт релиза 1.1:** текущая маршрутизация входа F1 и экспорта использует `lead` (P5). Целевая политика C — `orig` — остаётся отдельным решением OWNER.
- `SessionViewport.focusAt` API остаётся (ставит pin), но UI его не вызывает; seek с таймлайна в Full вернётся в 1.1.1 через non-pinning API или transport-seek.
- Дрожание playhead не исправлено: гипотеза не подтверждена зондом; замер и фикс — 1.1.1.
- Зонды `p0-*` / `perf` / `latency` остаются в бандле, активны только под `?s702`.
- SyncWord 1.2 и Холл 1.2 — отдельные PR; LRCLIB в 1.1 не входит.
- `lint-baseline` обновлён по OWNER OVERRIDE: **1190 → 1285 warn (+95)**, 50 новых файлов стека, 0 errors; выжигание warn — 1.1.1/1.2.

## Гейты PR-1
- `tsc` 0 · `reach` 0 · lint ✓ (baseline 1285 warn) · full vitest 228 файлов / 2352 теста · `vite build` OK.
- `effectiveVocals` diff = 0; forbidden-зоны 0; `package.json` не изменён.

## Не тронуто
F1/R2/engine-v3, FROZEN-пороги, painter, DPR, `optionsKey`, `effectiveVocals`, P7, EXP-03R sealed/annotation; Original не удаляется; MVSep не вызывается.

## История
- **1.1 · 2026-12-22** · первый релиз PitchLine в `main` (PR-1): интеграция стека, Q-C.1, ограничения выше.
- **1.1 · HF1 · 2026-12-23** · `track-urls-ready` публикуется из `aetherBoot` (generation guard), AI Coach открыт по умолчанию, кнопка AI Coach убрана из Header.
- **1.1 · HF2 · 2026-12-23** · AI Coach и Billy Dock только на `surface === 'app'` (комната пользователя без чата/Билли); Esc в AI Coach больше не сворачивает панель; Esc в Full перехватывается в capture-фазе (приоритет над панелью).
