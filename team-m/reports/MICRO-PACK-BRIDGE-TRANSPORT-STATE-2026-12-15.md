# MICRO-PACK · ORANGE LINE · TRANSPORT STATE FOR ENGINE GATE + PAUSE/RESUME · 2026-12-15

**Для:** blind operator-007 · единственный исполнитель этого пакета.
**Режим:** применить ровно описанное, затем прогнать гейты и отчитаться. Не импровизировать.
**Основание (живой прогон OWNER 14:25–14:27 UTC, лог):** старт с нуля 76 с играл без единого кадра `[s702:v2]`; после Space-резюма в 14:26:59 кадры пошли и оранжевая появилась. Причина: в `PitchVizBridge` после `initFromMic`/`initFromNode` мы глушим движок при `!useAudioStore.getState().isPlaying`, а в этой сессии `store.isPlaying` был `false` на всём autoplay (statechange `playing` ушёл до подписки бриджа / сброшен обёрткой), и у Space-pause ветка `isPlaying !== prev.isPlaying` не сработала (false→false) — движки mic+vocal были на паузе с init, поэтому voice/ref не генерировались вовсе. Надёжный источник — **`window.__belive.transport.state === 'playing'`** и событие транспорта **`statechange`**.
**Файл (один):** `src/sandbox702/PitchVizBridge.tsx` (SHA до: `d2875ea6bcc1a56dbc3349f491467a271f8d77418b4511e52b1f57e9e76cbb97`)

## 1. Helper `isTransportPlaying()` рядом с `rateOf`

OLD:
```ts
    const rateOf = (v: number | undefined): number =>
      Number.isFinite(v) && (v as number) > 0 ? (v as number) : 1;
```
NEW:
```ts
    const rateOf = (v: number | undefined): number =>
      Number.isFinite(v) && (v as number) > 0 ? (v as number) : 1;

    /** Правда о воспроизведении — у транспорта, а не у store.isPlaying (в autoplay он бывает false).
     *  Без транспорта (unit-тесты) — fallback на store. */
    const isTransportPlaying = (): boolean => {
      const w = window as unknown as { __belive?: { transport?: { state?: string } } };
      const st = w.__belive?.transport?.state;
      return typeof st === 'string' ? st === 'playing' : useAudioStore.getState().isPlaying;
    };
```

## 2. Три init-pause проверки — по транспорту

OLD 1:
```ts
          if (!useAudioStore.getState().isPlaying) {engineCall(vocalEngine, 'pause');}
```
NEW 1:
```ts
          if (!isTransportPlaying()) {engineCall(vocalEngine, 'pause');}
```

OLD 2:
```ts
        if (!useAudioStore.getState().isPlaying) {engineCall(eng, 'pause');}
```
NEW 2:
```ts
        if (!isTransportPlaying()) {engineCall(eng, 'pause');}
```

OLD 3:
```ts
        if (!useAudioStore.getState().isPlaying) {engineCall(mic, 'pause');}
```
NEW 3:
```ts
        if (!isTransportPlaying()) {engineCall(mic, 'pause');}
```

## 3. Транспорт: слушать `statechange` рядом с `seek`

OLD:
```ts
    const attachTransport = (): SeekTarget | null => {
      const tr = getSeekTarget();
      if (tr !== seekTarget) {
        seekTarget?.removeEventListener('seek', onTransportSeek);
        tr?.addEventListener('seek', onTransportSeek);
        seekTarget = tr;
      }
      return seekTarget;
    };
```
NEW:
```ts
    const onTransportState = (e: Event): void => {
      const detail = (e as CustomEvent<{ state?: string }>).detail;
      const playing = detail?.state === 'playing';
      if (playing) {
        anchorClock(useAudioStore.getState().currentTime);
        engineCall(micEngine, 'resume');
        engineCall(vocalEngine, 'resume');
      } else {
        engineCall(micEngine, 'pause');
        engineCall(vocalEngine, 'pause');
      }
    };
    const attachTransport = (): SeekTarget | null => {
      const tr = getSeekTarget();
      if (tr !== seekTarget) {
        seekTarget?.removeEventListener('seek', onTransportSeek);
        seekTarget?.removeEventListener('statechange', onTransportState);
        tr?.addEventListener('seek', onTransportSeek);
        tr?.addEventListener('statechange', onTransportState);
        seekTarget = tr;
      }
      return seekTarget;
    };
```

## 4. Cleanup — снять и statechange

OLD:
```ts
      seekTarget?.removeEventListener('seek', onTransportSeek);
```
NEW:
```ts
      seekTarget?.removeEventListener('seek', onTransportSeek);
      seekTarget?.removeEventListener('statechange', onTransportState);
```

## 5. Гейты

```text
npx tsc --noEmit
npx vitest run src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx src/components/pitchviz/__tests__ src/stores/__tests__
npx vitest run src/sandbox702/pitch/__tests__
```
Красный → STOP, не скипать/не удалять тесты. Не коммитить, не пушить, не запускать runtime, не трогать другие файлы.

## 6. Отчёт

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
