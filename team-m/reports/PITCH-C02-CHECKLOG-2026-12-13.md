# PITCH · C-02 CHECKLOG · 2026-12-13

**Репо:** `/home/nikit/projects/beLive` · **HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`
**OWNER GO:** только C-02. C-03–C-06, T5.2, T3.3, TB.1 не открывались.
**Режим:** commit/push/deploy НЕ выполнялись.

## 1. Задача

| задача | статус | кратко |
|---|---|---|
| C-02 Voice-only Feed и независимость дорожек | **DONE (integration)** | пустая ветка `useLivePitchFeed` больше не обнуляет Voice: `voice: st.voice` вместо `voice: []` |

## 2. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/pitchviz/useLivePitchFeed.ts` | `6e4be0d80860819821eaeb263c37d7b53f92dd63` |
| `src/components/pitchviz/__tests__/use-live-pitch-feed.test.tsx` (new) | `55a30f15ea9ef800c7803b4d04a0ce43f1303f70` |

## 3. Acceptance (интеграционные тесты самого Feed)

| # | критерий | результат |
|---|---|---|
| 1 | Reference-only: ref есть, voice пуст → Reference не теряется | **PASS** |
| 2 | Voice-only: ref пуст, voice есть → voice сохраняется | **PASS** |
| 3 | Обе дорожки передаются в модель | **PASS** |
| 4 | Пусто: обе пустые, без ложного fallback | **PASS** |
| 5 | Voice-only: `data.voice.length>0`, `data.ref.length===0`, `presentationMode==='voice-only'` | **PASS** (через реальный `presentationFromData`) |

**Доказательство чувствительности теста:** при временном откате фикса тест Voice-only падает (`expected 0 to be greater than 0`); после восстановления 4/4.

## 4. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| focused (`use-live-pitch-feed`) | **4/4 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **65 файлов / 472 теста passed** |

## 5. Protected zones

engine-v3 / hit-signal / card-params / config → **0 файлов**. Canvas API не менялся, второй loader/store не создавался, pitch-алгоритмы не менялись.

## 6. HEAD / dirty

HEAD `d4b3ade`; добавлены `M useLivePitchFeed.ts` и `?? use-live-pitch-feed.test.tsx` поверх прежнего грязного набора. Коммитов и push нет.

## 7. Runtime

**Runtime browser path (Voice-only визуально): NOT-RUN.**

## Одна строка

**C-02: пустой Reference сохраняет Voice (`voice: st.voice`), 4 интеграционных теста (Voice-only → presentationMode voice-only), красный тест до фикса; tsc 0, 4/4, broad 65/472, protected 0, runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
