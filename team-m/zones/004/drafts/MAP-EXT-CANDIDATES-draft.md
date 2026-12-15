# MAP-EXT-CANDIDATES-draft · очередь расширения MAP (волна-2) · 004 · 2026-09-10 12:5x · DRAFT

> Источники: предложения зонных/инст-агентов после валидации 004 (правило HANDOFF-004 §ГЛАВНЫЙ ПРИНЦИП: строки из проверенных фактов + предложений после валидации). Включение в генератор — по директиве CEO_1 (class-5 уже согласован 09:3x④, очередь — при маркере Z2+cron или раньше по слову).

## Кандидаты (валидированы 004, 12:5x)

| # | ядро | класс-источник | строка-паспорт (черновик) | кто предложил |
|---|---|---|---|---|
| 1 | `src/js/monitor-mix.js` | js-слой (вне УЗ-4) | fallback-фасад MonitorEngine V3; consumers: MonitorEngine, monitor.store:174, AutoMixController (9); замещается V3 MonitorEngine:43-47; грузится всегда | 003_2 PB-4 §A |
| 2 | `src/js/track-catalog.js` | js-слой | до-React каталог; TextAppDB v9 co-owner с idb.service (двойное хранение — риск схем); 36 хвостов | 003_2 PB-4 §A |
| 3 | `src/js/lyrics-display.js` + `src/js/marker-manager.js` | js-слой | карликовые оболочки text-app (58+28 хвостов) | 003_2 PB-4 §A |
| 4 | aiHub EventTarget-канал | эвент-канал (4-й, вне шины/document/window) | 2 эвента: modelChanged (registry.ts:27/:51/:61, слушатели main.tsx:740, ai-chat-ui:177, model-dropdown-ui:31) + assistant.response.completed:115 | 003_2 PB-4 §B |

## Родственные очереди (не строки — заметки)

- **SB-only файлы event-bus** (reconcile-находка 09:3x③): wrappers/index.ts · mode-switch-events.ts · rehearsal-trigger-writer.ts — в union main∪SB при маркере.
- **stemTypes.ts** (521 строка, src/stem вне доменов УЗ-4) — reconcile-доклад MO-stem 10:5x; кандидат в class-5/домен-расширение.
- **31 вне-шинный эвент** (OFFSHOOT-EVENTS-MAP 003_2 PB-2): 11 сирот (судьба за 003/Owner) — не MAP-строки, но synapses-поправки к существующим строкам после решения Owner.
- **UI-атлас 003 PA-1..PA-5** (50 файлов components, 12 579 строк) — class-5 components: единицы MAP после директивы CEO_1 (согласовано 09:3x④, включение в генератор волны-2).

— 004 · 12:5x · очередь к генератору волны-2; ничего не рисуется руками — только через генератор (канон вердикта CEO_1 23:50)
