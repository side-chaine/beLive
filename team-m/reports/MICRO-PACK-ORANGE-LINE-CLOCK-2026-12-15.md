# MICRO-PACK · ORANGE LINE · CLOCK ANCHOR + PAUSE HISTORY · 2026-12-15

**Для:** blind operator-007 · единственный исполнитель этого пакета.
**Режим:** применить ровно описанное, затем прогнать гейты и отчитаться. Не импровизировать.
**Основание (живой прогон OWNER 13:10–13:11 UTC, лог + скриншоты):**
1. Оранжевой нет ~40 с от старта воспроизведения, потом появилась ровно после серии `event=seek` (reanchor) — якорь клока `liveMap` ставился до старта транспорта и не ехал за тиками; голос уезжал в будущее на весь разрыв.
2. После `Space` (pause) оранжевая мгновенно пропала: pause-ветка делала `reanchor` → `generation++` → старые voice-кадры отфильтрованы, а кадры паузы штампуются в будущее (F-06) и скрыты фильтром `<= now + 0.05`.
**Файл (один):** `src/sandbox702/PitchVizBridge.tsx` (SHA до: `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b`)

## 1. Helpers после `const liveMap = buildLiveClockMap({...});`

OLD:
```ts
    const ctx = createPitchV2Context();
    const liveMap = buildLiveClockMap({
      ctxAnchor: getAudioCtx()?.currentTime ?? 0,
      transportAnchor: useAudioStore.getState().currentTime,
      latencySec: 0,
      measured: false,
      generation,
    });
```
NEW:
```ts
    const ctx = createPitchV2Context();
    const liveMap = buildLiveClockMap({
      ctxAnchor: getAudioCtx()?.currentTime ?? 0,
      transportAnchor: useAudioStore.getState().currentTime,
      latencySec: 0,
      measured: false,
      generation,
    });

    /** OWNER 2026-12-15: якорь клока едет за каждым тиком транспорта (без смены generation).
     *  Раньше якорь ставился один раз на старте бриджа — до старта воспроизведения — и
     *  голос уезжал в будущее на весь этот разрыв (не виден, пока seek не переякорит). */
    const anchorClock = (t: number): void => {
      liveMap.ctxAnchor = getAudioCtx()?.currentTime ?? liveMap.ctxAnchor;
      liveMap.transportAnchor = t;
      liveMap.generation = generation;
    };

    /** Глушим/будим движки на паузе транспорта: иначе кадры паузы штампуются в будущее
     *  и ломают монотонность (F-06). Моки в тестах могут не иметь pause/resume. */
    const engineCall = (eng: PitchEngineLike | null, method: 'pause' | 'resume'): void => {
      const e = eng as unknown as Record<string, unknown> | null;
      const fn = e ? e[method] : null;
      if (typeof fn === 'function') { (fn as () => void).call(eng); }
    };

    const rateOf = (v: number | undefined): number =>
      Number.isFinite(v) && (v as number) > 0 ? (v as number) : 1;
```

## 2. tryStartVocal — retarget и initFromNode: пауза, если транспорт стоит

OLD:
```ts
        void vocalEngine.retarget(tap).then(() => {
          if (stopped) {return;}
          setState(micEngine ? 'both' : 'waiting-tap', 'эталон перецепен на новый тап стема');
        }).catch((e: unknown) => {
```
NEW:
```ts
        void vocalEngine.retarget(tap).then(() => {
          if (stopped) {return;}
          setState(micEngine ? 'both' : 'waiting-tap', 'эталон перецепен на новый тап стема');
          if (!useAudioStore.getState().isPlaying) {engineCall(vocalEngine, 'pause');}
        }).catch((e: unknown) => {
```

OLD:
```ts
      void eng.initFromNode(tap).then(() => {
        if (stopped) {eng.destroy(); return;}
        setState(micEngine ? 'both' : 'waiting-tap', 'эталон подключён (живой тап стема)');
      }).catch((e: unknown) => {
```
NEW:
```ts
      void eng.initFromNode(tap).then(() => {
        if (stopped) {eng.destroy(); return;}
        setState(micEngine ? 'both' : 'waiting-tap', 'эталон подключён (живой тап стема)');
        if (!useAudioStore.getState().isPlaying) {engineCall(eng, 'pause');}
      }).catch((e: unknown) => {
```

## 3. mic init — пауза, если транспорт стоит

OLD:
```ts
        setState('mic-only', 'микрофон подключён · эталона ещё нет');
        logS2('mic-init');
```
NEW:
```ts
        setState('mic-only', 'микрофон подключён · эталона ещё нет');
        if (!useAudioStore.getState().isPlaying) {engineCall(mic, 'pause');}
        logS2('mic-init');
```

## 4. Подписка на стор: свежий якорь + пауза без стирания истории + seek по расхождению

OLD (весь блок):
```ts
    const unsubStore = useAudioStore.subscribe((s, prev) => {
      if (s.currentTime !== prev.currentTime && Math.abs(s.currentTime - prev.currentTime) > 0.35) {
        logS2('seek');
        reanchor(s.currentTime);
      }
      if (s.playbackRate !== prev.playbackRate) {
        logS2('seek');
        reanchor(s.currentTime);
      }
      // 51 CORRECTIONS №2: пауза/возобновление тоже меняют якорь, иначе tContent уезжает на длину паузы.
      // logS2('pause'|'resume') уже пишется слушателем playback-state-changed — не дублируем.
      if (s.isPlaying !== prev.isPlaying && state !== 'error') {
        reanchor(s.currentTime);
        setState(s.isPlaying ? (micEngine ? 'both' : 'mic-only') : 'paused',
          s.isPlaying ? 'воспроизведение продолжено' : 'пауза');
      }
    });
```
NEW:
```ts
    // Последнее наблюдение тика стора: по нему отличаем настоящий seek от ступора
    // главного потока (rAF-тик редеет, но транспорт и ctx идут 1:1) и держим якорь свежим.
    let lastClock: { t: number; ctx: number } | null = null;
    {
      const ac0 = getAudioCtx();
      if (ac0) {lastClock = { t: useAudioStore.getState().currentTime, ctx: ac0.currentTime };}
    }

    const unsubStore = useAudioStore.subscribe((s, prev) => {
      const ac = getAudioCtx();
      const ctxNow = ac ? ac.currentTime : null;
      const rate = rateOf(s.playbackRate);

      // Пауза/возобновление: БЕЗ смены generation — история голоса остаётся на полотне.
      // Движки глушим/будим, чтобы кадры паузы не уезжали в будущее (F-06).
      // logS2('pause'|'resume') уже пишется слушателем playback-state-changed — не дублируем.
      if (s.isPlaying !== prev.isPlaying && state !== 'error') {
        if (s.isPlaying) {
          anchorClock(s.currentTime);
          engineCall(micEngine, 'resume');
          engineCall(vocalEngine, 'resume');
        } else {
          engineCall(micEngine, 'pause');
          engineCall(vocalEngine, 'pause');
        }
        if (ctxNow !== null) {lastClock = { t: s.currentTime, ctx: ctxNow };}
        setState(s.isPlaying ? (micEngine ? 'both' : 'mic-only') : 'paused',
          s.isPlaying ? 'воспроизведение продолжено' : 'пауза');
        return;
      }

      if (s.playbackRate !== prev.playbackRate) {
        logS2('seek');
        reanchor(s.currentTime);
        if (ctxNow !== null) {lastClock = { t: s.currentTime, ctx: ctxNow };}
        return;
      }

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
    });
```

## 5. Гейты

```text
npx tsc --noEmit
npx vitest run src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx src/components/pitchviz/__tests__ src/stores/__tests__
npx vitest run src/sandbox702/pitch/__tests__ src/sandbox702/__tests__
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
SANDBOX702: passed/total
NOT-DONE: (если что-то не удалось)
```
