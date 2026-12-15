/**
 * 702 · песок: зонд латентности МОНИТОРИНГА (НЕ трогает FROZEN engine-v3).
 *
 * Задержка отображения питча уже убрана (S1). Осталась задержка САМОКОНТРОЛЯ.
 * Приложение её НЕ меряет: `deltaPhysMs` = только `outputLatency` контекста.
 *
 * Два рычага, оба подтверждены живым тестом Никиты:
 *  1) `setLowLatencyMonitor(true)` — `_micDelay = 0` (убрать PDC-компенсацию 40 мс).
 *  2) `setDirectMonitor(true)`    — монитор в ОТДЕЛЬНОМ лёгком контексте
 *     (`outputLatency ~10 мс` против ~40 мс у тяжёлого stem-контекста) ⇒ «вообще
 *     без задержки». При включении ГЛУШИТ все прочие mic-пути (роутерный
 *     `_monitorGain` + VMix `vmixMicIn`), иначе слышно наложение (два монитора).
 *
 * Публичный API: `window.__s702.log() / lowLatency() / directMonitor() / monitorVolume()`.
 */

interface BeliveLike {
  pipeline?: { ctx?: AudioContext };
  monitorRouter?: {
    setMicMonitor?: (on: boolean, volume?: number) => void;
    _micDelay?: DelayNode;
    _mainDelay?: DelayNode;
    _micCompensationMs?: number;
    _mainCompensationMs?: number;
    _monitorGain?: GainNode;
    vmixMicIn?: GainNode;
    monitorLevel?: number;
  };
  micSource?: { acquire(): Promise<MediaStream>; release(): void };
  __micMonitorNode?: MediaStreamAudioSourceNode | null;
}

export interface LatencyReport {
  ctxState?: string;
  sampleRate?: number;
  baseLatencyMs?: number;
  outputLatencyMs?: number;
  micDelayMs?: number;
  mainDelayMs?: number;
  micCompMs?: number;
  mainCompMs?: number;
  micTrackSettings?: Record<string, unknown>;
  stretchLatencyMs: number;
  note: string;
}

function belive(): BeliveLike | undefined {
  return (window as unknown as { __belive?: BeliveLike }).__belive;
}

/** Снимок структурной латентности. Синхронный, ничего не меняет. */
export function probeLatency(): LatencyReport {
  const b = belive();
  const ctx = b?.pipeline?.ctx;
  const r = b?.monitorRouter;
  let micTrackSettings: Record<string, unknown> | undefined;
  try {
    const node = b?.__micMonitorNode;
    const track = node?.mediaStream?.getAudioTracks?.()[0];
    const s = track?.getSettings?.() as Record<string, unknown> | undefined;
    if (s) {micTrackSettings = s;}
  } catch { /* settings не критичны */ }
  return {
    ctxState: ctx?.state,
    sampleRate: ctx?.sampleRate,
    baseLatencyMs: ctx ? +(ctx.baseLatency * 1000).toFixed(2) : undefined,
    outputLatencyMs: ctx ? +((ctx.outputLatency || 0) * 1000).toFixed(2) : undefined,
    micDelayMs: r?._micDelay ? +(r._micDelay.delayTime.value * 1000).toFixed(2) : undefined,
    mainDelayMs: r?._mainDelay ? +(r._mainDelay.delayTime.value * 1000).toFixed(2) : undefined,
    micCompMs: r?._micCompensationMs,
    mainCompMs: r?._mainCompensationMs,
    micTrackSettings,
    stretchLatencyMs: 60,
    note: 'round-trip = wireless-lav + getUserMedia input + micDelay + output buffer; base/outputLatency НЕ покрывают вход.',
  };
}

// ── Рантайм-патч setMicMonitor (один раз): держит наши инварианты ──
let _lowLatencyOn = false;
let _directOn = false;
let _patched = false;

function patchSetMicMonitor(r: NonNullable<BeliveLike['monitorRouter']>): void {
  if (_patched || !r.setMicMonitor) {return;}
  const orig = r.setMicMonitor.bind(r);
  r.setMicMonitor = (o: boolean, v?: number) => {
    orig(o, v);
    if (_lowLatencyOn) { try { if (r._micDelay) {r._micDelay.delayTime.value = 0;} } catch { /* noop */ } }
    if (_directOn) { try { if (r._monitorGain) {r._monitorGain.gain.value = 0;} } catch { /* noop */ } }
  };
  _patched = true;
}

/** LOW-LATENCY: `_micDelay = 0` (снять PDC-компенсацию ~40 мс). */
export function setLowLatencyMonitor(on: boolean): { on: boolean; micDelayMs: number } {
  const b = belive();
  const r = b?.monitorRouter;
  if (!r || !r._micDelay) {throw new Error('[s702] monitorRouter._micDelay недоступен');}
  patchSetMicMonitor(r);
  _lowLatencyOn = on;
  if (on) {
    try { r._micDelay.delayTime.value = 0; } catch { /* noop */ }
  } else {
    const ctx = b?.pipeline?.ctx;
    const comp = ctx ? (ctx.outputLatency || 0) : 0;
    try { r._micDelay.delayTime.value = comp; } catch { /* noop */ }
  }
  return { on, micDelayMs: +(r._micDelay.delayTime.value * 1000).toFixed(2) };
}

// ── DIRECT: монитор в отдельном лёгком контексте (нулевая задержка) ──
let _directCtx: AudioContext | null = null;
let _directSrc: MediaStreamAudioSourceNode | null = null;
let _directGain: GainNode | null = null;
let _autoWired = false;
let _handling = false;

async function teardownDirect(restoreRouter: boolean): Promise<void> {
  try { _directSrc?.disconnect(); } catch { /* noop */ }
  try { _directGain?.disconnect(); } catch { /* noop */ }
  if (_directCtx) { try { await _directCtx.close(); } catch { /* noop */ } }
  _directCtx = null; _directSrc = null; _directGain = null;
  _directOn = false;
  if (restoreRouter) {
    const r = belive()?.monitorRouter;
    if (r) {
      try { if (r.vmixMicIn) {r.vmixMicIn.gain.value = 1;} } catch { /* noop */ }
      // Guard: ручной откат не должен снова триггерить авто-включение прямого монитора.
      _handling = true;
      try { r.setMicMonitor?.(true, 1); } catch { /* noop */ }
      _handling = false;
      try { if (r._monitorGain) {r._monitorGain.gain.value = 1;} } catch { /* noop */ }
    }
  }
}

export async function setDirectMonitor(on: boolean): Promise<{ on: boolean; ctxLatencyMs?: number }> {
  if (!on) { await teardownDirect(true); return { on: false }; }
  const b = belive();
  const r = b?.monitorRouter;
  const src = b?.micSource;
  if (!src) {throw new Error('[s702] micSource недоступен (включи 🎤 Mic)');}
  const stream = await src.acquire();
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  await ctx.resume().catch(() => { /* noop */ });
  const node = ctx.createMediaStreamSource(stream);
  const g = ctx.createGain();
  g.gain.value = 1;
  node.connect(g);
  g.connect(ctx.destination);

  _directOn = true;
  if (r) {
    patchSetMicMonitor(r);
    // Глушим прочие mic-пути НАПРЯМУЮ (без setMicMonitor(false) — тот шлёт
    // ложное 'microphone-state-changed {enabled:false}', что ломает PitchTab).
    try { if (r._monitorGain) {r._monitorGain.gain.value = 0;} } catch { /* noop */ }
    try { if (r.vmixMicIn) {r.vmixMicIn.gain.value = 0;} } catch { /* noop */ }
  }
  _directCtx = ctx; _directSrc = node; _directGain = g;
  return { on: true, ctxLatencyMs: +((ctx.outputLatency || 0) * 1000).toFixed(2) };
}

// ── Авто-переключение: включил 🎤 → сразу прямой low-latency монитор ──
export function wireAutoDirectMonitor(): void {
  if (_autoWired) {return;}
  _autoWired = true;
  document.addEventListener('microphone-state-changed', (ev: Event) => {
    const enabled = !!((ev as CustomEvent<{ enabled?: boolean }>).detail?.enabled);
    if (_handling) {return;}
    if (enabled && !_directOn) {
      _handling = true;
      void setDirectMonitor(true)
        .catch(e => console.warn('[s702] auto directMonitor ON failed', e))
        .finally(() => { _handling = false; });
    } else if (!enabled && _directOn) {
      _handling = true;
      void teardownDirect(false).finally(() => { _handling = false; });
    }
  });
  console.log('[s702] auto-direct wired: 🎤 ON → low-latency monitor');
}


/** Громкость прямого монитора (0..1). */
export function setMonitorVolume(v: number): number {
  const val = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1));
  if (_directGain) {try { _directGain.gain.value = val; } catch { /* noop */ }}
  return val;
}

/** Публикует `window.__s702` (идемпотентно). Авто-включает low-latency (micDelay=0). */
export function installLatencyProbe(): void {
  const w = window as unknown as { __s702?: Record<string, unknown> };
  w.__s702 = {
    probe: probeLatency,
    directMonitor: setDirectMonitor,
    lowLatency: setLowLatencyMonitor,
    monitorVolume: setMonitorVolume,
    autoDirect: wireAutoDirectMonitor,
    log(): LatencyReport {
      const r = probeLatency();
      console.log('[LAT-PROBE]', r);
      return r;
    },
  };
  wireAutoDirectMonitor();
  try {
    const res = setLowLatencyMonitor(true);
    console.log('[s702] low-latency monitor ON · micDelayMs=', res.micDelayMs);
  } catch (e) {
    console.warn('[s702] low-latency: не удалось авто-включить (включи 🎤 и вызови __s702.lowLatency(true))', e);
  }
  console.log('[s702] probe ready → __s702.log() · lowLatency() · directMonitor() · monitorVolume()');
}
