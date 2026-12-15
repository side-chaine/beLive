# MICRO-PACK · ORANGE LINE · MONOTONIC GUARD В БРИДЖЕ (ref/voice) + INV-PROBE · 2026-12-15

**Для:** blind operator-007 · единственный исполнитель этого пакета.
**Режим:** применить ровно описанное, затем прогнать гейты и отчитаться. Не импровизировать.
**Основание (живой прогон OWNER 19:55–19:57 UTC, ?s702=1):** `JSON.stringify({e:__pvizStore.getState().errors,n:...voice.length,r:...ref.length,g:...})` →
```
{"e":["ref не монотонен по tContent"],"n":49,"r":45,"g":1}
```
При этом бриджевый буфер здоров: `windowedVoice {frames:1313, voiced:583, minSec:0.37, maxSec:56.25}` при `ct=56.46`; `windowedRef {frames:834, ... maxSec:56.26}`; `clock {mode:'transport', ctxAnchor:95.192/ctxNow:95.24, transportAnchor:56.4632, generation:1}`. То есть **одна инверсия в `refBuf`** (кадр «назад» из-за сдвига якоря между тиками) навсегда валит `pitchVizPublish.publish` (`validatePublish` требует строгой монотонности `ref`), стор замирает на раннем срезе (r=45/n=49) → `voiceReady=false` → `reference-only` → оранжевой нет; после seek `generation++` фильтрует старые кадры → оранжевая на время появляется. Чиним в бридже: не пускаем инверсию в буфер (в пределах одной генерации) + probe `inv()`.

**Файлы (ровно два):**
1. `src/sandbox702/PitchVizBridge.tsx` (SHA до: `7b830790406e23b111f0082e4eaaf032f082e244062cd2c98016340ea31edd2a`)
2. `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx` (SHA до: `19043292f2da9103bf154b435c301fc00beed7b2281d3683902dff9770715322`)

## 1. PitchVizBridge.tsx · onMsg: монотонный guard

OLD:
```ts
      if (!f) {return;}
      // K3: поколение едет в каждом кадре; T1.3: экземпляр источника — только для voice.
      pushWindowed(buf, src === 'blind' ? { ...f, generation, sourceInstance: voiceSourceInstance } : { ...f, generation });
```
NEW:
```ts
      if (!f) {return;}
      // K3: поколение едет в каждом кадре; T1.3: экземпляр источника — только для voice.
      const frame: VoiceBufFrame = src === 'blind'
        ? { ...f, generation, sourceInstance: voiceSourceInstance }
        : { ...f, generation };
      // Контракт публикации требует строгой монотонности tContent (validatePublish/isMonotonic).
      // Смена якоря между тиками может дать кадр «назад»; одна такая пара валила publish
      // навсегда до seek. Кадр назад в пределах той же генерации отбрасываем.
      const last = buf[buf.length - 1];
      if (last && last.generation === frame.generation && frame.tContent <= last.tContent) {return;}
      pushWindowed(buf, frame);
```

## 2. PitchVizBridge.tsx · probe `inv()` рядом с `clock`

OLD:
```ts
    (wRaw.__pvizBridgeRaw as Record<string, unknown>).clock = () => ({
      mode: seekTarget ? 'transport' : 'fallback',
      playing: useAudioStore.getState().isPlaying,
      ct: useAudioStore.getState().currentTime,
      ctxNow: getAudioCtx()?.currentTime ?? null,
      ctxAnchor: liveMap.ctxAnchor,
      transportAnchor: liveMap.transportAnchor,
      latencySec: liveMap.latencySec,
      generation,
    });
```
NEW:
```ts
    (wRaw.__pvizBridgeRaw as Record<string, unknown>).clock = () => ({
      mode: seekTarget ? 'transport' : 'fallback',
      playing: useAudioStore.getState().isPlaying,
      ct: useAudioStore.getState().currentTime,
      ctxNow: getAudioCtx()?.currentTime ?? null,
      ctxAnchor: liveMap.ctxAnchor,
      transportAnchor: liveMap.transportAnchor,
      latencySec: liveMap.latencySec,
      generation,
    });
    (wRaw.__pvizBridgeRaw as Record<string, unknown>).inv = () => {
      const scan = (b: readonly RefFrame[]) => {
        for (let i = 1; i < b.length; i++) {
          if (!(b[i].tContent > b[i - 1].tContent)) {
            return {
              i, dMs: b[i].tContent - b[i - 1].tContent,
              prev: b[i - 1].tContent, cur: b[i].tContent,
              prevGen: b[i - 1].generation ?? null, curGen: b[i].generation ?? null,
            };
          }
        }
        return null;
      };
      return { ref: scan(refBuf), voice: scan(voiceBuf), refN: refBuf.length, voiceN: voiceBuf.length };
    };
```

## 3. pitch-viz-bridge-wiring.test.tsx · обновить последний тест под новый контракт моста

OLD:
```ts
  it('non-monotonic voice is rejected by the real publish path', async () => {
    await sendMic(micFrame(0.3))
    await sendMic(micFrame(0.1))
    expect(usePitchVizStore.getState().errors).toContain('voice не монотонен по tContent')
  })
```
NEW:
```ts
  it('non-monotonic voice is rejected by the real publish path', async () => {
    await sendMic(micFrame(0.3))
    // Мост не пускает инверсию в буфер (монотонный guard в onMsg): кадр «назад» отбрасывается.
    await sendMic(micFrame(0.1))
    expect(usePitchVizStore.getState().errors).toEqual([])
    expect(usePitchVizStore.getState().voice.length).toBe(1)
    // Сам стор по-прежнему отклоняет немонотонный voice (isMonotonic).
    const errs = pitchVizPublish.publish({
      meta: usePitchVizStore.getState().meta as never,
      ref: [],
      voice: [
        { tContent: 2000, f0Cents: 7000, conf: 0.9, octUp: false, kStar: null, vetoReason: null, rms: 0.2 },
        { tContent: 1000, f0Cents: 7000, conf: 0.9, octUp: false, kStar: null, vetoReason: null, rms: 0.2 },
      ],
    } as never)
    expect(errs.length).toBeGreaterThan(0)
    expect(usePitchVizStore.getState().errors).toContain('voice не монотонен по tContent')
  })
```
(Если TS ругается на форму voice/meta — разрешено добавить `as never` к массиву voice/полю meta, но не менять смысл проверок.)

## 4. Гейты

```text
npx tsc --noEmit
npx vitest run src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx src/components/pitchviz/__tests__ src/stores/__tests__
npx vitest run src/sandbox702/pitch/__tests__
```
Красный → STOP, не скипать/не удалять тесты. Не коммитить, не пушить, не запускать runtime, не трогать другие файлы.

## 5. Отчёт

```text
TRUNCATED: YES/NO
FILES: path · SHA до · SHA после
DIFF: точные хунки
TSC: exit
BRIDGE: passed/total
PITCHVIZ_STORES: passed/total
PITCH: passed/total
NOT-DONE: (если что-то не удалось)
```
