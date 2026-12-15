# MICRO-PACK · ORANGE LINE · REAL TRANSPORT SEEK + CLOCK PROBE · 2026-12-15

**Для:** blind operator-007 · единственный исполнитель этого пакета.
**Режим:** применить ровно описанное, затем прогнать гейты и отчитаться. Не импровизировать.
**Основание (живой прогон OWNER 13:10 и 14:00 UTC):** в логе `PitchVizBridge` после нашей правки снова десятки `event=seek` (gen 1→20) сериями по 5 с каждые ~22 с — при спокойном пении. Наш вывод seek по расхождению `store.currentTime` (HybridClock = performance.now) с `AudioContext.currentTime` даёт ложные срабатывания; каждый ложный seek делает `reanchor` → `generation++` → стирает накопленный voice-хвост (генерация рвётся каждые 0.25–0.75 с). Настоящий seek уже публикует сам транспорт событием `seek` (`TransportV3.seek()` → `dispatchEvent(new CustomEvent('seek', { detail: { time } }))`), а `window.__belive.transport` доступен с boot (`aetherBoot.ts:30`).
**Файл (один):** `src/sandbox702/PitchVizBridge.tsx` (SHA до: `d77b22bbe4e74715b5dd29d8c424350f401d56f453a9f8e7f716e7e78edd6fe9`)

## 1. После блока `lastClock` (перед `const unsubStore`) — хук настоящего seek + probe

OLD:
```ts
    let lastClock: { t: number; ctx: number } | null = null;
    {
      const ac0 = getAudioCtx();
      if (ac0) {lastClock = { t: useAudioStore.getState().currentTime, ctx: ac0.currentTime };}
    }

    const unsubStore = useAudioStore.subscribe((s, prev) => {
```
NEW:
```ts
    let lastClock: { t: number; ctx: number } | null = null;
    {
      const ac0 = getAudioCtx();
      if (ac0) {lastClock = { t: useAudioStore.getState().currentTime, ctx: ac0.currentTime };}
    }

    // Настоящий seek ловим событием транспорта ('seek' из TransportV3.seek).
    // Вывод seek по расхождению тиков стор↔ctx давал ложные срабатывания и рвал generation.
    type SeekTarget = EventTarget & { currentTime?: number };
    const getSeekTarget = (): SeekTarget | null => {
      const w = window as unknown as { __belive?: { transport?: SeekTarget } };
      const tr = w.__belive?.transport;
      return tr && typeof tr.addEventListener === 'function' ? tr : null;
    };
    let seekTarget: SeekTarget | null = null;
    const onTransportSeek = (e: Event): void => {
      const d = (e as CustomEvent<{ time?: number }>).detail;
      const t = typeof d?.time === 'number' ? d.time : useAudioStore.getState().currentTime;
      console.info(`[pviz] seek[transport] t=${t.toFixed(2)}`);
      logS2('seek');
      reanchor(t);
      const acSeek = getAudioCtx();
      if (acSeek) {lastClock = { t: useAudioStore.getState().currentTime, ctx: acSeek.currentTime };}
    };
    const attachTransport = (): SeekTarget | null => {
      const tr = getSeekTarget();
      if (tr !== seekTarget) {
        seekTarget?.removeEventListener('seek', onTransportSeek);
        tr?.addEventListener('seek', onTransportSeek);
        seekTarget = tr;
      }
      return seekTarget;
    };
    attachTransport();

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

    const unsubStore = useAudioStore.subscribe((s, prev) => {
```

## 2. В подписке: при наличии транспорта — только тик-якорь, fallback-вывод оставить для тестов/без транспорта

OLD:
```ts
      const ac = getAudioCtx();
      const ctxNow = ac ? ac.currentTime : null;
      const rate = rateOf(s.playbackRate);
```
NEW:
```ts
      const ac = getAudioCtx();
      const ctxNow = ac ? ac.currentTime : null;
      const rate = rateOf(s.playbackRate);
      const realTransport = attachTransport();
```

OLD:
```ts
      if (s.currentTime !== prev.currentTime) {
        const dt = lastClock ? s.currentTime - lastClock.t : s.currentTime - prev.currentTime;
        const dctx = lastClock && ctxNow !== null ? ctxNow - lastClock.ctx : 0;
        const expected = prev.isPlaying ? dctx * rate : 0;
        // Настоящий seek — скачок, не объяснимый ходом ctx; ступор главного потока
        // даёт dt ≈ dctx и seek'ом не считается (раньше рвал generation на ровном месте).
        if (Math.abs(dt - expected) > 0.25) {
          logS2('seek');
          reanchor(s.currentTime);
        } else {
          anchorClock(s.currentTime);
        }
        if (ctxNow !== null) {lastClock = { t: s.currentTime, ctx: ctxNow };}
      }
```
NEW:
```ts
      if (s.currentTime !== prev.currentTime) {
        if (realTransport) {
          // Реальный seek приходит событием транспорта (onTransportSeek); тик — только свежий якорь.
          anchorClock(s.currentTime);
        } else {
          const dt = lastClock ? s.currentTime - lastClock.t : s.currentTime - prev.currentTime;
          const dctx = lastClock && ctxNow !== null ? ctxNow - lastClock.ctx : 0;
          const expected = prev.isPlaying ? dctx * rate : 0;
          if (Math.abs(dt - expected) > 0.25) {
            console.info(`[pviz] seek[mismatch] ct=${s.currentTime.toFixed(2)} dt=${dt.toFixed(3)} dctx=${dctx.toFixed(3)} playing=${String(prev.isPlaying)} rate=${rate}`);
            logS2('seek');
            reanchor(s.currentTime);
          } else {
            anchorClock(s.currentTime);
          }
        }
        if (ctxNow !== null) {lastClock = { t: s.currentTime, ctx: ctxNow };}
      }
```

## 3. Cleanup в return — снять слушатель seek

OLD:
```ts
      unsubStore();
      for (const u of unsubs) {try {u();} catch { /* noop */ }}
```
NEW:
```ts
      unsubStore();
      seekTarget?.removeEventListener('seek', onTransportSeek);
      for (const u of unsubs) {try {u();} catch { /* noop */ }}
```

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
