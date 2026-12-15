# PITCH · C-03a WIRING SUPPLEMENT · CHECKLOG · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `b2c77fc` (после `_h`-снимка)
**OWNER GO:** C-03a wiring supplement. **C-03b RUNTIME = OUT OF SCOPE / NOT-RUN** (не PASS).
**Режим:** commit/push/deploy НЕ выполнялись. C-04–C-06, T5.2, T3.3, TB.1 не открывались.

## 1. Что закрывалось

CEO (GPT_11) дал C-03a **PARTIAL · CHANGES REQUIRED**: unit-хелперы приняты, но критерии 5 и 7 остались TARGET — не доказано, что реальный `PitchVizBridge` бампит generation, атомарно чистит дорожки и публикует актуальные отфильтрованные кадры.

## 2. Файлы и blob SHA (проверено 007 командой `git hash-object`)

| файл | blob |
|---|---|
| `src/sandbox702/PitchVizBridge.tsx` | `093793bbca851fa6c908df5200b4de1b60060cdb` |
| `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx` (новый) | `600038e2a9b37e77bbfb7805fb7497d15303bd1f` |

## 3. Что именно извлечено/доказано

- Новая чистая production-функция `bridgePublication()` (`PitchVizBridge.tsx:158`) — единая сборка identity + фильтра поколения; `publish` использует её (`:269`), а не дублирует логику.
- Mount-тест (`@testing-library/react`, 155 строк) монтирует **реальный** `<PitchVizBridge />`; мокаются только `createPitchEngine` и `createPitchV2Context` (граница с аудио). Движковые callbacks, store, window-обработчики и таймер публикации — настоящие.
- Тест 5 получает немонотонный voice через реальный путь публикации (`0.3` → `0.1`) и проверяет отказ `voice не монотонен по tContent`.

## 4. Таблица 7 критериев C-03a (обновлена после supplement)

| # | критерий | статус |
|---|---|---|
| 1 | `VoiceFrame` несёт `generation?` | **PASS unit** |
| 2 | `sessionIdentity` без `trackId` → `null` (нет `'track'`-fallback) | **PASS unit + PASS wiring** |
| 3 | `sessionId` различает `mountId` и `generation`; `stemSha = live:<trackId>` | **PASS unit + PASS wiring** (identity `live:T:`; seek → generation вырос) |
| 4 | `filterByGeneration` отсекает чужое поколение | **PASS unit + PASS wiring** |
| 5 | Смена tap бампит `generation` + атомарный `clearTracks` | **PASS unit + PASS wiring** (ref/voice `[]` сразу после события; generation вырос) |
| 6 | `publish` отклоняет немонотонный `voice` ОТДЕЛЬНО от `ref` | **PASS unit + PASS wiring** |
| 7 | `publish` в бридже: ранний выход без трека, meta из identity, отфильтрованные буферы | **PASS wiring** (было TARGET) |

## 5. C-03b RUNTIME

**NOT-RUN.** Не отмечен PASS. Требует отдельного OWNER GO и живого mic/seek в браузере.

## 6. Гейты (сам прогнал 007 после оператора)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| `pitch-viz-bridge-wiring.test.tsx` | **5/5 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **65 файлов / 477 тестов passed** — этот набор НЕ включал новый wiring-тест (он лежит в `src/sandbox702/__tests__/`, а из неё в команду входили только `r2.test.ts` и `pitch-p1-bench.test.ts`) |
| broad + `pitch-viz-bridge-wiring.test.tsx` | **66 файлов / 482 теста passed** (477 + 5) — контрольный прогон 007 после вопроса CEO |
| protected zones (engine-v3, hit-signal, card-params, config) | **0 файлов** |

## 7. HEAD / DIRTY / TARGET_ONLY

- HEAD `b2c77fc` не двигался; коммитов и push нет.
- Dirty: **447** записей (было 446; +1 новый untracked тест).
- TARGET_ONLY: ` M src/sandbox702/PitchVizBridge.tsx` · `?? src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx`.

## Одна строка

**C-03a wiring доказан mount-тестом реального Bridge (5/5): identity из track-store, generation на seek и tap, атомарная очистка ref+voice, фильтр поколения, отказ немонотонного voice; tsc 0, broad 65/477, protected 0; C-03b runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
