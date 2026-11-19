import type { WorkletMessage } from '../../audio/pitch/types';
import { PITCH_V2_CONFIG, WINDOW_V2_CONFIG } from './config';
import { gateBlindSource, gateRefSource } from './source-gate';
import { LatencyModel } from './LatencyModel';
import { PitchEngineV2 } from './pitch-core-v2';
import { computeCmnd } from './yin-core';
import { pickWindowV2 } from './window-v2';
import type { PitchEngineLike, PitchFrameV3, PitchV2Context, RefState } from './types';
import { pushPitchFrame } from './metrics';


interface BeliveWindow {
  audioEngine?: { audioContext?: AudioContext };
  __belive?: {
    micSource?: { acquire(): Promise<MediaStream>; release(): void };
  };
}

type Role = 'vocal' | 'mic';

/**
 * Адаптер «новый движок → старый контракт».
 * Старая PianoKeyboard в Доке НЕ меняется: она получает те же WorkletMessage,
 * что и от PitchEngine. Разница лишь в том, откуда взялся f0 и какой у кадра source.
 *
 * Роль vocal  = эталон (публикует f0 в общий refTrack, t_ref = playhead − Δ).
 * Роль mic    = певец (применяет «окно v2», слепой V2 — арбитр / free-sing).
 *
 * S1-wiring (MAP-2 Центр_12/Sonnet, аудит ЗЕЛЁНЫЙ):
 *  - N0a: processFrame получает РЕАЛЬНЫЙ шаг (buf.length = 2048), а не 512 ⇒
 *    maxSemis = 12 (было 5) — точность без регресса задержки.
 *  - N1 : метка эталона = ЦЕНТР СОДЕРЖИМОГО кадра (now − (lag+0.5)·шаг), а не «now».
 *  - N2 : Δ пишет ЕДИНСТВЕННЫЙ владелец — mic-адаптер через LatencyModel.
 *  - N4 : RefTrack вместо refHistory[] + refHzAt ⇒ refState, а не «что нашёл».
 *  - N5 : pause() глушит и mic-ворклет (флаг _paused); addModule кешируется.
 */
export class PitchEngineV2Adapter implements PitchEngineLike {
  private _listeners = new Set<(msg: WorkletMessage) => void>();
  private _ctx: AudioContext | null = null;
  private _micCtx: AudioContext | null = null;
  private _analyser: AnalyserNode | null = null;
  private _source: AudioNode | null = null;
  private _stream: MediaStream | null = null;
  private _ownStream = false;
  private _refNeeded = false;
  private _timer: number | null = null;
  private _buf: Float32Array<ArrayBuffer> | null = null;
  private _worklet: AudioWorkletNode | null = null;
  private _workletModuleReady = false;
  private _hp: BiquadFilterNode | null = null;
  private _lp: BiquadFilterNode | null = null;
  private _core = new PitchEngineV2({
    binCents: PITCH_V2_CONFIG.binCents,
    lag: PITCH_V2_CONFIG.lag,
    absGate: PITCH_V2_CONFIG.absGate,
  });
  private _status: 'idle' | 'starting' | 'running' | 'error' = 'idle';
  private _vocalLogged = false;
  /** N2: единственный писатель Δ (используется только mic-ролью). */
  private _latency = new LatencyModel();
  /** N5: глушит обработку и по analyser-, и по worklet-пути. */
  private _paused = false;

  constructor(
    private readonly _ref: PitchV2Context,
    private readonly _role: Role,
  ) {}

  private _getContext(): AudioContext {
    const w = window as unknown as BeliveWindow;
    const ctx = w.audioEngine?.audioContext ?? null;
    if (!ctx) {throw new Error('[s702:v2] audioEngine.audioContext not found');}
    this._ctx = ctx;
    return ctx;
  }

  private _attachAnalyser(source: AudioNode): void {
    const ctx = this._ctx;
    if (!ctx) {return;}
    this._analyser?.disconnect();
    this._analyser = ctx.createAnalyser();
    this._analyser.fftSize = PITCH_V2_CONFIG.frameSize;
    this._analyser.smoothingTimeConstant = 0;
    source.connect(this._analyser);
    this._source = source;
    this._buf = new Float32Array(PITCH_V2_CONFIG.frameSize);
  }

  private _start(): void {
    if (this._timer !== null) {return;}
    this._timer = window.setInterval(() => this._tick(), PITCH_V2_CONFIG.tickMs);
  }

  private _emit(msg: WorkletMessage): void {
    this._listeners.forEach(fn => fn(msg));
  }

  private _tick(fromWorklet?: Float32Array<ArrayBuffer>): void {
    if (this._paused) {return;}
    const ctx = this._ctx;
    if (!ctx) {return;}
    const buf = fromWorklet ?? this._buf;
    const analyser = this._analyser;
    if (!buf) {return;}
    if (!fromWorklet) {
      if (!analyser) {return;}
      analyser.getFloatTimeDomainData(buf);
    }
    const sr = ctx.sampleRate;
    const hop = buf.length; // N0a: реальный каденс кадра (2048), а не PITCH_V2_CONFIG.hop (512)
    const stepSec = hop / sr;
    const lag = PITCH_V2_CONFIG.lag;
    const now = performance.now() / 1000;
    // N1: метка ЦЕНТРА СОДЕРЖИМОГО закоммиченного кадра (Viterbi lag кадров назад).
    const tContentSec = now - (lag + 0.5) * stepSec;

    const frameRms = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
    const { cmnd } = computeCmnd(buf, Math.floor(sr / PITCH_V2_CONFIG.fmin), 1);
    const coreFrame = this._core.processFrame(buf, sr, hop);

    if (this._role === 'vocal') {
      if (coreFrame.voiced && coreFrame.f0 > 0) {
        // N1: пушим с меткой центра содержимого (а не «сейчас»).
        this._ref.refTrack.push(tContentSec, coreFrame.f0, coreFrame.conf);
        if (!this._vocalLogged) { this._vocalLogged = true; console.log('[s702:v2] vocal first voiced f0=', coreFrame.f0.toFixed(1)); }
      }
      if (coreFrame.voiced) {
        this._emit({
          type: 'pitch',
          frequency: coreFrame.f0,
          confidence: coreFrame.conf,
          rms: coreFrame.rms,
          midi: coreFrame.midi,
          timestamp: ctx.currentTime,
        });
      } else if (frameRms > PITCH_V2_CONFIG.absGate) {
        this._emit({ type: 'no_pitch', rms: frameRms });
      } else {
        this._emit({ type: 'silence', rms: frameRms });
      }
      return;
    }

    // ── mic: окно v2 ────────────────────────────────────────────────
    // N2: Δ — только из LatencyModel (единственный писатель, см. initFromMic).
    const delta = this._ref.deltaSec;
    const snap = this._latency.snapshot;
    // t_ref = tContent(mic) − Δ; ищем эталон по центру содержимого певца.
    const look = tContentSec - delta;
    // Второй аргумент — КОНТЕНТ-время микрофона (а не wall-clock now), т.к.
    // метки RefTrack хранятся в контент-времени (N1).
    const ref = this._ref.refTrack.lookup(look, tContentSec);
    // N4: эталон годится только пока вокальный трек жив (live/hold);
    // при silent/absent (трек замолчал/нет тапа) — отдаём null ⇒ слепой V2.
    const refHz: number | null =
      ref.state === 'live' || ref.state === 'hold' ? ref.hz : null;
    const refState: RefState = ref.state;
    const win = pickWindowV2(cmnd, refHz, sr, WINDOW_V2_CONFIG);
    const blindF0 = coreFrame.voiced ? coreFrame.f0 : 0;

    // 902 · 17.11: ВЕТО на `ref`. Окно ищет минимум CMND только вокруг refHz,
    // поэтому в тишине/шуме «находит» неглубокий провал (winDepth 0.5–0.8 < θ)
    // и объявляет попадание при conf = 0. Замер: 260 из 260 ref-кадров были при
    // rms ≤ 0.0024. `ref` разрешаем только для реально озвученного кадра.
    const gate = gateRefSource({
      windowSource: win.source,
      coreVoiced: coreFrame.voiced,
      coreConf: coreFrame.conf,
      rms: frameRms,
      absGate: PITCH_V2_CONFIG.absGate,
      confFloor: PITCH_V2_CONFIG.octConfFloor,
    });

    let f0 = win.f0;
    let source = gate.source;
    let unconfirmed = win.unconfirmed || gate.vetoed;
    // Слепой V2 допускается ТОЛЬКО как source='blind' + unconfirmed=true.
    if (source !== 'ref' && blindF0 > 0) {
      f0 = blindF0;
      source = 'blind';
      unconfirmed = true;
    }
    // Р4: октавный скачок доверяем только при уверенности ядра выше порога.
    // conf:0 / вырожденный кадр (vmass≈0) ⇒ откат к независимой оценке ядра
    // (blindF0), иначе помечаем unconfirmed (не идёт в скоринг T-9).
    let octUp = win.octUp;
    if (octUp && coreFrame.conf < PITCH_V2_CONFIG.octConfFloor) {
      if (blindF0 > 0) {
        f0 = blindF0;
        source = 'blind';
        unconfirmed = true;
      } else {
        unconfirmed = true;
      }
      octUp = false;
    }

    // 902 · 17.11: финальный проход по `blind` — ПОСЛЕ октавного отката, иначе
    // откат снова ставил blind на кадрах без голоса (замер: 17 и 26 кадров).
    let blindReason: 'below-abs-gate' | 'blind-low-conf' | null = null;
    if (source === 'blind') {
      const bg = gateBlindSource({
        coreVoiced: coreFrame.voiced,
        coreConf: coreFrame.conf,
        rms: frameRms,
        absGate: PITCH_V2_CONFIG.absGate,
        confFloor: PITCH_V2_CONFIG.octConfFloor,
      });
      if (bg.vetoed) {
        f0 = 0;
        source = 'none';
        unconfirmed = true;
        blindReason = bg.reason;
      }
    }

    if (f0 <= 0) {
      // 902 · 17.11: кадр «не знаю» ОБЯЗАН попасть в лог, иначе отказа не видно
      // в отчёте и он снова станет невидимым (A22: «нет пути провала»).
      if (source === 'none') {
        pushPitchFrame({
          f0: 0, midi: 0, cents: 0,
          conf: coreFrame.conf,
          rms: frameRms,
          source: 'none',
          octUp: false,
          winDepth: win.winDepth,
          unconfirmed: true,
          topK: [], entropy: 0,
          tContentMs: tContentSec * 1000,
          deltaUsedMs: snap.deltaUsedMs,
          deltaPhysMs: snap.deltaPhysMs,
          deltaEstMs: snap.deltaEstMs,
          deltaConf: snap.deltaConf,
          refState,
          hopSamples: hop,
          sr, frameSamples: PITCH_V2_CONFIG.frameSize, tickMs: PITCH_V2_CONFIG.tickMs, lagFrames: lag,
          refHzNum: Number.isFinite(refHz as number) ? (refHz as number) : null,
          refAgeMs: ref.ageMs,
          vadPassed: gate.vetoed ? false : coreFrame.voiced,
          vetoReason: gate.reason ?? blindReason,
        });
      }
      this._emit({ type: 'no_pitch', rms: frameRms });
      return;
    }

    const midi = 69 + 12 * Math.log2(f0 / 440);
    const v3: PitchFrameV3 = {
      f0,
      midi,
      cents: (midi - Math.round(midi)) * 100,
      conf: coreFrame.conf,
      rms: frameRms,
      source,
      octUp,
      winDepth: win.winDepth,
      unconfirmed,
      topK: [],
      entropy: 0,
      tContentMs: tContentSec * 1000,
      deltaUsedMs: snap.deltaUsedMs,
      deltaPhysMs: snap.deltaPhysMs,
      deltaEstMs: snap.deltaEstMs,
      deltaConf: snap.deltaConf,
      refState,
      hopSamples: hop,
      sr, frameSamples: PITCH_V2_CONFIG.frameSize, tickMs: PITCH_V2_CONFIG.tickMs, lagFrames: lag,
      refHzNum: Number.isFinite(refHz as number) ? (refHz as number) : null,
      refAgeMs: ref.ageMs,
      vadPassed: coreFrame.voiced && frameRms >= PITCH_V2_CONFIG.absGate,
      vetoReason: gate.reason ?? blindReason,
    };

    // Р3: каждый V3-кадр mic-роли — в буфер для живых долей source + экспорта лога.
    pushPitchFrame(v3);

    // ~5 Гц в консоль, чтобы лог можно было скопировать без лавины.
    if (this._ref.frame++ % 4 === 0) {
      console.log('[s702:v2] ' + JSON.stringify({
        role: 'mic',
        source: v3.source,
        f0: +v3.f0.toFixed(1),
        midi: +v3.midi.toFixed(2),
        cents: +v3.cents.toFixed(1),
        conf: +v3.conf.toFixed(3),
        winDepth: Number.isFinite(v3.winDepth) ? +v3.winDepth.toFixed(3) : null,
        theta: this._ref.thetaWin,
        octUp: v3.octUp,
        unconfirmed: v3.unconfirmed,
        refHz: refHz === null ? null : +refHz.toFixed(1),
        refState: v3.refState,
        refAgeMs: +ref.ageMs.toFixed(1),
        vadPassed: v3.vadPassed,
        veto: v3.vetoReason,
        deltaMs: +(delta * 1000).toFixed(1),
        deltaPhysMs: +snap.deltaPhysMs.toFixed(1),
        tContentMs: +v3.tContentMs.toFixed(1),
        hop: hop,
        frame: this._ref.frame,
      }));
    }

    this._emit({
      type: 'pitch',
      frequency: f0,
      confidence: coreFrame.conf,
      rms: frameRms,
      midi,
      timestamp: ctx.currentTime,
    });
  }

  async initFromNode(node: AudioNode): Promise<void> {
    if (this._status === 'running' || this._status === 'starting') {return;}
    this._status = 'starting';
    try {
      const ctx = this._getContext();
      if (ctx.state === 'suspended') {await ctx.resume();}
      // N2: Δ НЕ трогаем — единственный владелец Δ это mic-адаптер.
      this._attachAnalyser(node);
      this._start();
      this._status = 'running';
    } catch (err) {
      this._status = 'error';
      console.error('[s702:v2] initFromNode failed:', err);
      this.destroy();
      throw err;
    }
  }

  async initFromMic(): Promise<void> {
    if (this._status === 'running' || this._status === 'starting') {return;}
    this._status = 'starting';
    try {
      // 702 · песок: отдельный AudioContext с latencyHint:'interactive' под
      // захват микрофона — снижает входную задержку getUserMedia (общий контекст
      // приложения может держать больший буфер). Фолбэк на общий контекст.
      this._getContext(); // гарантируем, что audioEngine.ctx жив
      let micCtx: AudioContext;
      try {
        micCtx = new AudioContext({ latencyHint: 'interactive' });
      } catch {
        micCtx = this._ctx as AudioContext;
      }
      if (micCtx.state === 'suspended') { await micCtx.resume(); }
      this._micCtx = micCtx;
      this._ctx = micCtx;

      const host = window as unknown as BeliveWindow;
      const micSource = host.__belive?.micSource;
      if (micSource) {
        this._stream = await micSource.acquire();
        this._refNeeded = true;
      } else {
        this._stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        this._ownStream = true;
      }

      // N2: единственный писатель Δ — через LatencyModel.
      // Физика: out (outputLatency) + in (track.getSettings().latency) + τ_react.
      // inputLatency у AudioContext — НЕ стандарт; берём из track.getSettings().latency.
      const w = micCtx as AudioContext & { outputLatency?: number };
      const outLat = Number.isFinite(w.outputLatency as number) ? (w.outputLatency as number) : 0;
      let inLat = 0;
      const track = this._stream?.getAudioTracks?.()[0];
      const settings = track?.getSettings?.() as { latency?: number } | undefined;
      if (settings && typeof settings.latency === 'number') {
        inLat = settings.latency;
      }
      // τ_react входит в физику Δ (певец реагирует после эталона).
      this._latency.setPhysics(outLat, inLat + this._ref.tauReactSec);
      this._ref.deltaSec = this._latency.deltaUsedSec;

      const src = micCtx.createMediaStreamSource(this._stream);

      // 702 · песок: low-latency mic capture via AudioWorklet (как в старом
      // PitchEngine). AnalyserNode+setInterval давал ~1с задержки; ворклет
      // берёт сэмплы на аудио-потоке. Без подключения к destination => нет фидбэка.
      this._hp = micCtx.createBiquadFilter();
      this._hp.type = 'highpass';
      this._hp.frequency.value = 80;
      this._lp = micCtx.createBiquadFilter();
      this._lp.type = 'lowpass';
      this._lp.frequency.value = 2000;
      // N5: addModule кешируется на контексте (идемпотентен, но дешевле 1 раз).
      if (!this._workletModuleReady) {
        await micCtx.audioWorklet.addModule(new URL('./pcm-capture.processor.js', import.meta.url));
        this._workletModuleReady = true;
      }
      this._worklet = new AudioWorkletNode(micCtx, 'pcm-capture');
      src.connect(this._hp);
      this._hp.connect(this._lp);
      this._lp.connect(this._worklet);
      this._source = src;
      this._worklet.port.onmessage = (e: MessageEvent) => this._tick(e.data as Float32Array<ArrayBuffer>);

      this._paused = false;
      this._status = 'running';
    } catch (err) {
      this._status = 'error';
      console.error('[s702:v2] initFromMic failed:', err);
      this.destroy();
      throw err;
    }
  }

  async retarget(newSource: AudioNode): Promise<void> {
    if (this._status !== 'running' || !this._ctx) {return;}
    if (this._timer !== null) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this._attachAnalyser(newSource);
    this._start();
  }

  pause(): void {
    this._paused = true; // N5: глушит и worklet-, и analyser-путь в _tick
    if (this._timer !== null && this._status === 'running') {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  resume(): void {
    this._paused = false;
    if (this._timer === null && this._analyser && this._status === 'running') {
      this._start();
    }
  }

  subscribe(fn: (msg: WorkletMessage) => void): () => void {
    this._listeners.add(fn);
    return () => { this._listeners.delete(fn); };
  }

  destroy(): void {
    if (this._timer !== null) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this._analyser?.disconnect();
    this._hp?.disconnect();
    this._lp?.disconnect();
    if (this._worklet) {
      this._worklet.port.onmessage = null;
      this._worklet.disconnect();
      this._worklet = null;
    }
    if (this._ownStream && this._source) {
      this._source.disconnect();
      this._stream?.getTracks().forEach(t => t.stop());
    }
    if (this._refNeeded) {
      try {
        (window as unknown as BeliveWindow).__belive?.micSource?.release();
      } catch { /* silent cleanup */ }
      this._refNeeded = false;
    }
    this._core.reset();
    this._listeners.clear();
    this._analyser = null;
    this._source = null;
    this._stream = null;
    this._buf = null;
    if (this._micCtx) {
      try { void this._micCtx.close(); } catch { /* ignore */ }
      this._micCtx = null;
    }
    this._latency.reset();
    this._paused = false;
    this._ctx = null;
    this._ownStream = false;
    this._status = 'idle';
  }
}
