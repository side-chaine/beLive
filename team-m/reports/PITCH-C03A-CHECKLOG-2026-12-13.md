# PITCH · C-03a CHECKLOG · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`
**OWNER GO:** только C-03a. **C-03b RUNTIME = OUT OF SCOPE / NOT-RUN** (не PASS). C-04–C-06, T5.2, T3.3, TB.1 не открывались.
**Режим:** commit/push/deploy НЕ выполнялись.

## 1. Задача

| задача | статус | кратко |
|---|---|---|
| C-03a Bridge identity / generation / seek (unit/static) | **DONE (unit)** | реальный trackId, уникальная session identity, generation на смене источника и seek, атомарная очистка, фильтр поколения, раздельная монотонность |

## 2. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/pitchviz/contract.ts` | `6ca13df0f457751f18c6e1862643f56da5c4977d` |
| `src/stores/pitchViz.store.ts` | `04e0d3963deaa25364f67008252afc691d85d253` |
| `src/sandbox702/PitchVizBridge.tsx` | `8d98dd6078efcae779e53f7d54259f95c0eff7c1` |
| `src/stores/__tests__/pitchViz.store.test.ts` | `accd93ca2f4258d5add45f3b50343df99322eae3` |

## 3. Таблица критериев C-03a

| # | критерий | статус |
|---|---|---|
| 1 | `VoiceFrame` несёт `generation?` | **PASS unit** |
| 2 | `sessionIdentity` без `trackId` → `null` (нет `'track'`-fallback) | **PASS unit** |
| 3 | `sessionId` различает `mountId` и `generation`; `stemSha = live:<trackId>` | **PASS unit** |
| 4 | `filterByGeneration` отсекает чужое поколение; кадры без `generation` проходят | **PASS unit** |
| 5 | Смена tap бампит `generation` + атомарный `clearTracks` | **PASS unit** (clearTracks) · **TARGET** (бамп в бридже — только код) |
| 6 | `publish` отклоняет немонотонный `voice` ОТДЕЛЬНО от `ref` | **PASS unit** |
| 7 | `publish` в бридже: ранний выход без трека, meta из identity, отфильтрованные буферы | **TARGET** (реализовано, unit-покрытия нет) |

## 4. C-03b RUNTIME

**NOT-RUN.** Не отмечен PASS. Требует отдельного OWNER GO (живой mic/seek в браузере).

## 5. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| `pitchViz.store.test.ts` | **10/10 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **65 файлов / 477 тестов passed** |

## 6. Protected zones

engine-v3 / hit-signal / card-params / config → **0 файлов**. F1/R2 thresholds и pitch algorithm не менялись. `package.json` не тронут.

## 7. HEAD / DIRTY delta

HEAD `d4b3ade`; новые dirty: `contract.ts` M, `pitchViz.store.ts` M (был чист), `PitchVizBridge.tsx` M, `pitchViz.store.test.ts` ?? (untracked). Коммитов и push нет.

## Одна строка

**C-03a: identity из track-store без fallback, generation на tap/seek, атомарная очистка, фильтр поколения, раздельная монотонность; tsc 0, store 10/10, broad 65/477, protected 0; C-03b runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
