# 702_1 · PITCHLINE TIMELINE + OCTAVE-BOUNCE ANALYZER (SANDBOX) · 2026-12-18

**От:** 702_1 (автор кода, sandbox) · **Кому:** OWNER, 007, 006 · **Основание:** OWNER GO 2026-12-18 18:32 («сначала реализовать внизу Пичлайна таймлайн по мс + любые анализаторы, песочница»).
**Статус:** реализовано в sandbox; unit-тесты и smoke зелёные; независимая браузерная проверка — за 006 (автор ≠ верификатор). `src/` изменён только в разрешённых файлах; commit/push нет; FROZEN/A/held-out/golden/rev3.4/§4 не трогались.

## 1. Что добавлено

| файл | SHA-256 | роль |
|---|---|---|
| `src/sandbox702/pitchline/octave-bounce-analyzer.ts` | `47f68ff1d73628787afccc124d5ff0bd727bddd8b5c15d510fc8e8db993325ed` | чистый анализатор: канон VJ-core по frame + contour notes/segments (Lmax 8, G 1, C 3, agree 2, jump 11–13, pc≤1, ctx median), дедуп, серии (gap ≤2 с), экспорт; ref не используется |
| `src/components/pitchviz/PitchTimeline.tsx` | `2cafa8ec9526880b984d3c55a35162121033105d17d967fb2c933e0052d81e4b` | нижний таймлайн: адаптивная линейка с мс-подписями, minor-тики, маркеры событий (направление, мс, серия), скобки серий `S1 ×2`, плейхед `t = … s (mm:ss.mmm)`, курсор-время, клик — фокус |
| `src/components/pitchviz/PitchTimeline.module.css` | `1d34719f28ae300ebfaa6fbf20fb69ac0b79e5e68f7eede0095a43029c9f5eac` | стили таймлайна (тёмная полоса под полотном) |
| `src/components/pitchviz/PitchFullscreen.tsx` | `8eac81e4445c7f115b7b9a6f2faf7ad28c42f05bff6b3e7ce09ae2d4e4c71021` | встроен таймлайн; в шапке `F1-контур: … · отскоков: N (серий: M)`; кнопка `⤓ JSON`; hook `window.__pitchlineAnalyzer`; футер |
| `src/components/pitchviz/PitchFullscreen.module.css` | `39a8e0760c397ef0843c7af56d1c312b27beb27410b424f0eae110eb2ed1b477` | стиль кнопки экспорта |
| `src/sandbox702/pitchline/__tests__/octave-bounce-analyzer.test.ts` | `625292c9e66dd9c4b0eeb61040e59c13414d0a43fb8383be3a2c48761a5d2668` | 5 тестов: детект 6-кадрового bounce, серии, длинный прогон, малый провал, экспорт |
| `src/components/pitchviz/__tests__/pitch-fullscreen-timeline.test.tsx` | `750ad324df9a1359bd6c50f9db50284f26db18ebff5f7d54c3590f3a608b3db4` | wiring-тест: таймлайн + счётчик в PitchFullscreen |

`src/` porcelain: 88 строк (было 82; +2 modified, +5 untracked — наши файлы). HEAD `b3d125d8…`.

## 2. Что видно в UI

- Под полотном полноэкранного «Пич · вся партия» — таймлайн на всю ширину.
- Линейка: адаптивный шаг (`0.05…120 с`), подписи с миллисекундами: в окне ≤20 с — `111.500`, в «вся партия» — `00:30.000`; minor-тики; в статусе — `окно 19.0–27.0 s · шаг 1 с`.
- События: оранжевые/жёлтые полосы на линейке + подписи `142.485 ↓ 128мс·S6` (для каждого события: старт, направление, длительность в мс, серия); серии — скобка `S6 ×2`.
- Плейхед: синяя линия + `t = 22.320 s (00:22.320)`; при наведении — `курсор = … s`.
- Клик по таймлайну — фокус на времени (как клик по полотну).
- Шапка: `F1-контур: 4415 озвученных из 10150 кадров · 218 сегм. · 151 нот · отскоков: 9 (серий: 6)`; кнопка `⤓ JSON`.
- `window.__pitchlineAnalyzer` = `{ algorithmVersion, optionsKey, trackId, contentHash, counts, events, series, exportJSON() }` — 006 может забрать события без IDB-дампа.

## 3. Проверки (702_1)

- `npx vitest run src/sandbox702/pitchline/__tests__/octave-bounce-analyzer.test.ts` — 5/5.
- `npx vitest run src/components/pitchviz/__tests__` — 24 файла, 167/167 (включая wiring-тест таймлайна).
- `npx tsc --noEmit -p tsconfig.json` — чисто.
- Smoke (Playwright, свежий профиль, ZIP `Johnny Cash-Hurt.zip`):
  - practice-fullscreen (кнопка ⛶ `Fullscreen PitchLine`): таймлайн есть, `counts 10150/4415/218/151`, **9 событий / 6 серий**.
  - whole-track (чип «весь трек»): таймлайн есть, линейка `00:00.000 … 03:30.000`, 9 подписей, серии `S1×2 S2×2 S6×2`.
  - События: E1 `21.461 ↑ 149мс S1` (frame), E2 `21.611 ↓ 64мс S1` (frame), E3 `36.480 ↓ 64мс S2`, E4 `37.525 ↓ 107мс S2`, E5 `42.731 ↓ 107мс S3`, E6 `48.107 ↓ 64мс S4`, E7 `63.872 ↓ 64мс S5` (segment), E8 `141.525 ↓ 85мс S6`, E9 `142.485 ↓ 128мс S6` (note). Совпадает с каноническим Python-пересчётом (`vj_newtrack_check.py`, `88ce3a69…`).
  - Скриншоты: `C:\Users\nikit\Desktop\Референсы\_inbox\2026-12-18\702_1-smoke\04_fullscreen.png` (8 с окно) и `05_whole_track.png` (весь трек).

## 4. Замечания

- В режиме песочницы `data-s702='on'` скрывает `.head` рейла (существующее поведение), поэтому чип «весь трек» в рейле невидим; в smoke он вызван через DOM. Полноэкранная кнопка ⛶ (`Fullscreen PitchLine`) видима всегда и открывает practice-fullscreen с таймлайном. Если OWNER нужен whole-track по кнопке — добавим отдельную кнопку в шапку fullscreen (сейчас доступно через чип/DOM).
- Длительность события = `frames × hop` (6 кадров = 128 мс), как в отчёте 006; `tEnd` — центр последнего кадра.
- Анализатор не заменяет `vj_metric_v2.py`: это sandbox-визуализация канона; канонический пересчёт для отчётов — по-прежнему `vj_metric_v2.py`/`vj_newtrack_check.py`.
- `window.__pitchlineAnalyzer` живёт только пока открыт fullscreen; экспорт JSON — `pitchline-bounces-v1`.

## 5. Что нужно от 006 (верификация)

1. Открыть Hurt (ZIP), дождаться «карта вокала готова», нажать ⛶ `Fullscreen PitchLine` → скриншот: таймлайн с линейкой и подписями; проверить `window.__pitchlineAnalyzer.counts` = `{points:10150, voiced:4415, segments:218, notes:151, events:9, series:6}`.
2. Нажать `⤓ JSON` → сохранить файл, сверить `events`/`series` с `raw/vj-check-JohnnyCash-Hurt-2026-12-18.json` (E9 `142.485–142.592`, 128 мс; серии S1/S2/S6 по 2).
3. Проверить whole-track (чип/DOM) — линейка `00:00.000…03:30.000`, подписи не перекрываются.
4. Проверить на одном новом треке (например, Dua Lipa — Levitating): таймлайн появляется после готовности контура; события не пустые/пустые — зафиксировать.
5. Отчёт 007 ≤15 строк + скриншоты; `src/` не менять; commit/push нет.

*702_1, 2026-12-18. Sandbox only; OWNER GO 18:32.*
