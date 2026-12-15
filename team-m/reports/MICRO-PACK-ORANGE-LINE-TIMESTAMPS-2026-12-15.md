# MICRO-PACK · ORANGE LINE · ЕДИНЫЙ ШТАМП ВРЕМЕНИ ДЛЯ UNVOICED/ANALYSER КАДРОВ · 2026-12-15

**Для:** blind operator-007 · единственный исполнитель этого пакета.
**Режим:** применить ровно описанное, затем прогнать гейты и отчитаться. Не импровизировать.
**Основание (диагноз 006, подтверждён кодом):** unvoiced-кадры (`no_pitch`/`silence`) адаптер эмитит **без `timestamp`/`tAudible`** → бридж (`PitchVizBridge.tsx:366`) штампует их `ac.currentTime` (ctx-«сейчас»), а voiced — content-center (`ctx − 149.3 мс`) у mic и `performance.now()/1000` у vocal (analyser fallback, `PitchEngineV2Adapter.ts:279`, другой домен!). В `voiceBuf`/`refBuf` любая смена voiced↔unvoiced даёт инверсию `tContent` (−106.6 мс / −смещение perf↔ctx) → `pitchVizPublish.publish` навсегда отклоняет публикации (`ref не монотонен` / `voice не монотонен`), store замирает пустым/старым → `voiceReady=false` → `presentationMode='reference-only'` → оранжевый слой не рисуется; после `seek` (`generation++`) старые кадры отфильтровываются → оранжевый на время появляется, до следующей паузы в голосе.
**Файл (один):** `src/sandbox702/pitch/PitchEngineV2Adapter.ts` (SHA до: `7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5`)

## 1. Fallback-штамп analyser-пути — в часах AudioContext (один домен с mic/worklet)

OLD:
```ts
    const tContentSec = center
      ? center.sec
      : performance.now() / 1000 - (lag + 0.5) * hop / sr;
```
NEW:
```ts
    const tContentSec = center
      ? center.sec
      : ctx.currentTime - (lag + 0.5) * hop / sr;
```

## 2. Vоcal-путь: unvoiced-кадрам — тот же `tContentSec` (через `tAudible`)

OLD:
```ts
      } else if (frameRms > PITCH_V2_CONFIG.absGate) {
        this._emit({ type: 'no_pitch', rms: frameRms });
      } else {
        this._emit({ type: 'silence', rms: frameRms });
      }
```
NEW:
```ts
      } else if (frameRms > PITCH_V2_CONFIG.absGate) {
        this._emit({ type: 'no_pitch', rms: frameRms, tAudible: tContentSec });
      } else {
        this._emit({ type: 'silence', rms: frameRms, tAudible: tContentSec });
      }
```

## 3. Mic-путь: `f0 <= 0` unvoiced-кадру — тот же `tContentSec`

OLD:
```ts
      this._recordR1Dump({
        ctx, sr, hop, lag, stamp, center,
        tContentSec, f0: 0, source, refHz, core: coreFrame, win,
      });
      this._emit({ type: 'no_pitch', rms: frameRms });
      return;
```
NEW:
```ts
      this._recordR1Dump({
        ctx, sr, hop, lag, stamp, center,
        tContentSec, f0: 0, source, refHz, core: coreFrame, win,
      });
      this._emit({ type: 'no_pitch', rms: frameRms, tAudible: tContentSec });
      return;
```

## 4. Гейты

```text
npx tsc --noEmit
npx vitest run src/sandbox702/pitch/__tests__ src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx src/components/pitchviz/__tests__
npx vitest run src/stores/__tests__
```
Красный → STOP, не скипать/не удалять тесты. Не коммитить, не пушить, не запускать runtime, не трогать другие файлы.

## 5. Отчёт

```text
TRUNCATED: YES/NO
FILES: path · SHA до · SHA после
DIFF: точные хунки
TSC: exit
ADAPTER: passed/total
BRIDGE_PITCHVIZ: passed/total
STORES: passed/total
NOT-DONE: (если что-то не удалось)
```
