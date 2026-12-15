# STEP 1 · REFERENCE STATE FIXTURE · 2026-10-19

## Что сделано

Добавлен dev-only fixture:

```text
http://localhost:5173/?fixture=reference
```

Он показывает reference-state:

- `003_Dock` — `Свободен`;
- одна ReportCard `Аудит MO-release`;
- 4 поля: `Вывод / Проверено / Риск / Следующий шаг`;
- без live step-карточек;
- композер: `Написать 003_Dock...`;
- в production и без query fixture выключен.

## Файлы

```text
src/mock/referenceFixture.ts          NEW
src/panels/CenterStage.tsx            EDIT (fixture-only branches)
```

Fixture gate:

```ts
import.meta.env.DEV && params?.get('fixture') === 'reference'
```

В production bundle строки fixture не найдены (`rg` по `dist/assets/*.js` — пусто).

## Проверки

```text
npm run typecheck   exit 0
npm run build       exit 0
```

DOM на `?fixture=reference`:

```text
.report-card      1
.report-title     Аудит MO-release
.report-row       4
.agent-sub        Свободен
.progress-card    0
status-strip      0
textarea          Написать 003_Dock...
active row        003_Dock
```

Без query:

```text
.report-card      3 (живые отчёты 003_Dock)
.report-title     Готово, БРО. h сдан.
.progress-card    52
active row        003_Dock
```

То есть fixture не подменяет live: чистый URL остаётся боевым. Единственная console-ошибка в обоих прогонах — `404 /favicon.ico`, не связана с фичей.

## Screenshot

```text
team-m/zones/006/artifacts/reference-fixture-1672x941.png
1672×941
```

## Честный baseline

Fixture не улучшил pixel diff — и не должен был. Он **стабилизировал state**, но обнажил grid:

| Метрика | Live step-log | Fixture reference-state |
|---|---:|---:|
| luma >24 | 8.08% | **8.99%** |
| SSIM | 0.6717 | **0.6432** |
| MAE | 12.52 | **13.09** |

Причина: fixture снят в свежем headless-контексте, где AppShell выставил:

```text
left   275   (target 300)
center 293   (target 334)
right  1299  (target 1290)
right width 354 (target 356)
left→center gap 1 (target ~18)
```

Это тот же grid-разрыв, что и в полном отчёте. Старый live-diff был ниже случайно: step-log тёмными зонами меньше задевал reference.

**Вывод:** теперь есть честный, повторяемый baseline для шага 2. Пиксельные проценты до фикса grid сравнивать бессмысленно.

## Следующий шаг

**Шаг 2 — content grid:**

```text
left 300 · gap 16–18 · center 940 · gap 16 · right 356
right edge ~1646
```

Проверка: DOM-боксы, затем повторный fixture-capture и diff. Только после этого — header/roadmap/right rail.
