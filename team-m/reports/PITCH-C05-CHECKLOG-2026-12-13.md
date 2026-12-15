# PITCH · C-05 · VIEWPORT / CLOSE / PIN / PAYLOAD · CHECKLOG · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `b2c77fc`
**OWNER GO:** только C-05. C-03b runtime, C-06, T5.2, T3.3, TB.1 не открывались.
**Режим:** commit/push/deploy НЕ выполнялись.

## 1. Задача

| задача | статус | кратко |
|---|---|---|
| C-05 Viewport geometry / close / pin / payload | **DONE (static/unit)** · runtime NOT-RUN | union вертикали с F1, режим окна от владельца, pin снимается Play/кнопкой/треком, очистка payload |

## 2. Файлы и blob SHA (проверено 007)

| файл | blob |
|---|---|
| `src/components/pitchviz/session-viewport.ts` | `c9f3b9e988da53d3ee9406b4cd1d9210a2c3e439` |
| `src/components/pitchviz/PitchCanvas.tsx` | `510238d1cd6daaee9db128d2dbcedfc8666c0ca5` |
| `src/components/RehearsalRail.tsx` | `f281136278107e25bb0bd78278d5749fff1e67d5` |
| `src/components/pitchviz/PitchFullscreen.tsx` | `f66cc9059bab243b739deca314ce4beaa7d85525` |
| `src/components/pitchviz/__tests__/session-viewport.test.ts` | `e1a7b0aa7a35384d6d6dc421502eabebe6733cef` |
| `src/components/pitchviz/__tests__/viewport-owner-wiring.test.tsx` (новый) | `9e5e66c4bf38436d2897beb6f5c180835ed8c2bd` |
| `src/components/pitchviz/__tests__/canvas-payload-clear.test.tsx` (новый) | `9fc7c4eb7ad2e058958e9e862d2bfb35502892d0` |

## 3. Что сделано

1. **`unionRanges(...)`** в `session-viewport.ts`; Canvas в viewport-ветке передаёт `referenceRange = union(ref, F1, shared ? voice : null)`, `voiceRange` отдельно. В split оси Reference и Voice не смешиваются; shared (только VERIFIED) может.
2. **Режим окна ставит владелец сессии:** `openSurface` → whole/practice, `closeSurface` → practice. Самостоятельный `requestMode` удалён из `PitchFullscreen` (grep: в файле 0 вызовов).
3. **Pin-контракт (решение OWNER):** pin снимается Play, кнопкой `⨯` «снять пин» и сменой трека. Кнопка видна только при активном pin.
4. **Payload clear:** при исчезновении `data` Canvas ставит `payload = null` и форсирует перерисовку — старый live payload не остаётся.

## 4. Критерии C-05

| # | критерий | статус | доказательство |
|---|---|---|---|
| 1 | union вертикали + F1 | **PASS** | `unionRanges` unit; Canvas передаёт F1-диапазон |
| 2 | split не смешивает оси ref/voice | **PASS** | voice в reference только при `sharedAxes` |
| 3 | mode restore владельцем | **PASS wiring** | whole width 10.6 → close → practice width 8 |
| 4 | pin: Play / кнопка / трек | **PASS wiring** | три отдельных теста на реальном `RehearsalRail` |
| 5 | payload clear | **PASS** | после исчезновения данных: `clearRect` есть, `#FFB020` нет |
| 6 | визуальный runtime | **NOT-RUN** | браузер/живой стенд не запускался |

## 5. Гейты (прогнал 007 после оператора)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| focused (3 файла) | **19/19 passed** |
| broad (+ bridge wiring): `pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`, `pitch-viz-bridge-wiring` | **69 файлов / 495 тестов passed** |

## 6. Protected zones

`engine-v3` / `hit-signal` / `card-params` / `config` → **0 файлов**. R2/FROZEN, pitch thresholds/algorithm, `package.json` и посторонние dirty-файлы не тронуты. Новый Store/Provider/ClockMap не создавался.

## 7. HEAD / DIRTY / TARGET_ONLY

- HEAD `b2c77fc` не двигался; коммитов и push нет.
- Dirty: **450** записей (было 448; +2 новых untracked теста).
- TARGET_ONLY: 7 файлов (4 production M + 3 теста, из них 2 новых).

## Одна строка

**C-05: вертикаль через union с F1, split не смешивает оси, режим окна ставит владелец сессии, pin снимается Play/кнопкой/треком, исчезнувшие данные очищают payload; tsc 0, focused 19/19, broad 69 файлов/495 тестов; визуальный runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
