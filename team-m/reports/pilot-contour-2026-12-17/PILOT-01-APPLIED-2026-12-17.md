# PILOT CONTOUR/PRODUCT v1 (P1, render-only) · ПРИМЕНЕНО ОПЕРАТОРОМ · 2026-12-17

**От:** 007 · **Основание:** 001 `001-PILOT-CONTOUR-V1`; OWNER GO 17.12 ~19:00; MICRO-PACK `OPERATOR-MICRO-PACK-01.md`.
**Статус:** APPLIED (operator) · tsc 0 · targeted vitest 8 files / 86 tests passed · НЕ закоммичено · ожидает ретест OWNER+006.

## Изменения (3 файла; рендер-слой, детектор/контур/параметры/кэш не тронуты)
1) `src/components/pitchviz/core.ts` — новая чистая `unnotedSegments(contour)` (~:303): сегменты без соответствующей ноты (`pointIndexStart` не в `notes`) и с ≥2 voiced-точками (`cents!==null && voiced`); не мутирует вход.
2) `src/components/pitchviz/PitchCanvas.tsx` — импорт `unnotedSegments`; в `paintF1Reference` после цикла нот (~:1353-1375) цикл тонких штрихов для `unnotedSegments(input.contour)`: `rgba(96,165,250,0.35)`, `lineWidth=1.5`, `lineCap='round'`, без fill/плашки/сглаживания/коридора, от первой к последней voiced-точке через `Xv`/`ny`; offscreen skip; существующие циклы/`drawnRef`/диагностика не тронуты.
3) `src/components/pitchviz/__tests__/f1-fragments.test.ts` — новый тест, 5 кейсов (короткий сегмент без ноты → да; с нотой → нет; 1 voiced-точка → нет; пустой → []; границы не мутируются).

## Проверки (007 перепроверил 19:13)
- `npx tsc --noEmit` → **0 ошибок** (exit 0).
- vitest: `f1-fragments` + `voice-render-contract` + `whole-voice-bricks` + `f1-own-view` + `buildContour` + `contract` + `f1-source` + `options-key` → **8 files passed, 86 tests passed** (0 failed).
- `src/components/pitchviz/core.ts`, `PitchCanvas.tsx` — modified; `f1-fragments.test.ts` — new. Новых/лишних изменений от оператора нет (файлы были dirty ранее — voice fix v3+Z5 и др., не от оператора).
- SHA-256 (файлы после применения): `core.ts` `4c6e8dfffa1b3010…`; `PitchCanvas.tsx` `7ccc05be18b427b6…`; `f1-fragments.test.ts` `9c4fb756c8625320…` (префиксы).

## Что ждём от ретеста OWNER+006 (те же 3 трека: FTI/ITE/BTH, FULL Y, dev)
- Ожидаем: короткие/фрагментированные voiced-сегменты без ноты теперь видны тонким голубым штрихом (не плашка, не кривая); ноты/плашки/кривые/коридор/ось — 1:1 как до.
- Окна-кандидаты: BTH 2:25, 2:28 (пропуски нижних нот — штрих появится, если есть короткие voiced-сегменты); ITE 0:54 (по E3/E5 voiced почти нет → вероятно без изменений; факт «не фрагментация»); short-note фрагменты; BTH 0:28 — НЕ трогали (ось/скученность — отдельно).
- Критерий: **fixed** — штрих виден в коротком/фрагментированном окне и соответствует ожиданию; **worsened** — визуальная «пыль»/конфликт с плашками/ломает контракт; **new** — новый дефект; иначе **unchanged**.
- Артефакты ретеста: отдельные скриншоты/ledger (006), старые A-артефакты/`_WINDOWS.md`/cases/registry НЕ переписываются.
