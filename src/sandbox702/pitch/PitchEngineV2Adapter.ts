import type { WorkletMessage } from '../../audio/pitch/types';
import { PITCH_V2_CONFIG, WINDOW_V2_CONFIG } from './config';
import { gateBlindSource, gateRefSource } from './source-gate';
import {
  admissibleForGate,
  anchorFromSamples,
  clockRank,
  contentCenterOfBlock,
  contentCenterPlaybackOffset,
  splitLatency,
  type CadenceConfig,
  type ClockVerdict,
  type ContentCenter,
  type LatencySplit,
} from './clock-domain';
import {
  installR1Dump,
  pushR1LiveDump,
} from './r1-live-dump';
import { PitchEngineV2, type PitchFrameV2 } from './pitch-core-v2';
import { computeCmnd } from './yin-core';
import { pickWindowV2 } from './window-v2';
import type {
  PitchEngineLike,
  PitchFrameV3,
  PitchV2Context,
  RefState,
  WindowV2Result,
} from './types';
import { pushPitchFrame } from './metrics';
import { DEV_DIAGNOSTICS, diagnosticParam } from '../pitchline/dev-diagnostics';


interface BeliveWindow {
  audioEngine?: { audioContext?: AudioContext };
  __belive?: {
    micSource?: { acquire(): Promise<MediaStream>; release(): void };
  };
}

type Role = 'vocal' | 'mic';

interface WorkletBlockMessage {
  pcm: Float32Array<ArrayBuffer>;
  blockStartFrame: number;
  currentFrameAtPost: number;
  blockIndex: number;
  sr: number;
}

type TickInput = Float32Array<ArrayBuffer> | WorkletBlockMessage;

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
 *  - R1b: метка эталона = blockStartFrame + F/2 − lag·H в часах mainCtx;
 *         performance.now() и момент приёма сообщения НЕ участвуют.
 *  - R1b: Δ = commit + output + input; performerSec лежит рядом, не вычитается.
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
    // R1c: `?r1dip=1` включает допуск к depthMin в ядре; без флага байт-в-байт legacy.
    dipSelectMode: diagnosticParam(
      DEV_DIAGNOSTICS,
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null,
      'r1dip',
    )
      ? 'admissible'
      : 'legacy',
    tolerance: PITCH_V2_CONFIG.tolerance,
  });
  private _status: 'idle' | 'starting' | 'running' | 'error' = 'idle';
  private _vocalLogged = false;
  /** R1b: machine/performer split. Δ пишет только mic-роль. */
  private _split: LatencySplit | null = null;
  private _verdict: ClockVerdict | null = null;
  private _cadence: CadenceConfig | null = null;
  private _inputLatencySec: number | null = null;
  /** Один общий AudioContext: никогда его не закрываем в destroy(). */
  private _ownsAudioContext = false;
  /** N5: глушит обработку и по analyser-, и по worklet-пути. */
  private _paused = false;

  constructor(
    private readonly _ref: PitchV2Context,
    private readonly _role: Role,
  ) {
    installR1Dump();
  }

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

  /** Legacy-формат для логов: R1b machine total, performer в него не входит. */
  private _latencySnapshot(): {
    deltaUsedMs: number;
    deltaPhysMs: number;
    deltaEstMs: number;
    deltaConf: number;
    mode: string;
  } {
    const s = this._split;
    if (!s) {
      return {
        deltaUsedMs: 0, deltaPhysMs: 0, deltaEstMs: 0, deltaConf: 0, mode: 'unset',
      };
    }
    return {
      deltaUsedMs: s.machineTotalSec * 1000,
      deltaPhysMs: s.machineTotalSec * 1000,
      deltaEstMs: 0,
      deltaConf: s.inputKnown ? 1 : 0,
      mode: s.inputKnown ? 'machine' : 'machine-unknown-input',
    };
  }

  /** R1b §7: строка на КАЖДЫЙ блок, включая no_pitch / none. */
  private _recordR1Dump(args: {
    ctx: AudioContext;
    sr: number;
    hop: number;
    lag: number;
    stamp: WorkletBlockMessage | null;
    center: ContentCenter | null;
    tContentSec: number;
    f0: number;
    source: string;
    refHz: number | null;
    core: PitchFrameV2;
    win: WindowV2Result;
  }): void {
    const dw = window as unknown as { __s702R1OfflineHzAt?: (sec: number) => number | null };
    const offlineHz = typeof dw.__s702R1OfflineHzAt === 'function'
      ? dw.__s702R1OfflineHzAt(args.tContentSec)
      : null;
    const refHzNum = Number.isFinite(args.refHz as number) ? (args.refHz as number) : null;
    const receiveJitterMs = args.stamp
      ? (args.ctx.currentTime - args.stamp.currentFrameAtPost / args.sr) * 1000
      : 0;
    const n = args.stamp?.blockIndex ?? this._ref.frame;
    const ds = args.core.dipStats;
    pushR1LiveDump({
      n,
      samplesFed: (n + 1) * args.hop,
      blockStartFrame: args.stamp?.blockStartFrame ?? null,
      currentFrameAtPost: args.stamp?.currentFrameAtPost ?? null,
      srActual: args.sr,
      captureHopActual: args.hop,
      hopParamPassed: args.hop,
      committedIndex: args.center?.contentIndex ?? (this._ref.frame - args.lag),
      contentCenterSamples: args.center?.samples ?? null,
      contentCenterSec: args.tContentSec,
      mainCtxNowAtReceive: args.ctx.currentTime,
      receiveJitterMs,
      outputLatencySec: this._split?.outputSec ?? 0,
      inputLatencySec: this._inputLatencySec ?? this._split?.inputSec ?? 0,
      inputKnown: this._split?.inputKnown ?? false,
      crossContextOffsetSec: 0,
      anchorUncertaintySec: 0,
      rank: this._verdict?.rank ?? 2,
      offlineHzAtContentCenter: offlineHz,
      referenceHzAtContentCenter: refHzNum,
      admissible: admissibleForGate(offlineHz, refHzNum),
      coreF0: args.core.f0,
      coreBin: args.core.bin ?? -1,
      coreConf: args.core.conf,
      winPickTau: args.win.pickTau,
      winPickedF0: args.win.pickedF0,
      winHalfTau: args.win.halfTau,
      winHalfF0: args.win.halfF0,
      winDepth: args.win.winDepth,
      winHalfDepth: args.win.halfDepth,
      winOctUpRaw: args.win.octUp,
      winOctUpAccepted: args.win.octUp
        && args.core.conf >= PITCH_V2_CONFIG.octConfFloor,
      depthMin: ds?.depthMin ?? Number.POSITIVE_INFINITY,
      dipsAll: ds?.dipsAll ?? 0,
      dipsAdmissible: ds?.dipsAdmissible ?? 0,
      rejectedByTolerance: ds?.rejectedByTolerance ?? 0,
      rejectedPlateau: ds?.rejectedPlateau ?? 0,
      holdState: 'off',
      liveHz: args.f0,
      liveSource: args.source,
      liveEdge: this._ref.frame,
    });
  }

  private _tick(fromWorklet?: TickInput): void {
    if (this._paused) {return;}
    const ctx = this._ctx;
    if (!ctx) {return;}

    let buf: Float32Array<ArrayBuffer> | null;
    let stamp: WorkletBlockMessage | null = null;
    if (fromWorklet && 'pcm' in fromWorklet) {
      stamp = fromWorklet as WorkletBlockMessage;
      buf = stamp.pcm;
    } else if (fromWorklet instanceof Float32Array) {
      buf = fromWorklet as Float32Array<ArrayBuffer>;
    } else {
      buf = this._buf;
      if (!this._analyser || !buf) {return;}
      this._analyser.getFloatTimeDomainData(buf);
    }
    if (!buf) {return;}

    const sr = ctx.sampleRate;
    const hop = buf.length; // R1b: реальный каденс = 2048; config.hop не участвует
    const lag = PITCH_V2_CONFIG.lag;
    const cfg: CadenceConfig = {
      sampleRate: sr,
      frameSamples: PITCH_V2_CONFIG.frameSize,
      captureHopSamples: hop,
      lagFrames: lag,
    };
    const center = stamp
      ? contentCenterOfBlock(
        { blockStartFrame: stamp.blockStartFrame, blockIndex: stamp.blockIndex },
        cfg,
      )
      : null;
    // В mic-пути центр берётся из currentFrame ворклета: без performance.now
    // и без момента приёма сообщения. Fallback — только analyser-путь без штампа.
    const tContentSec = center
      ? center.sec
      : ctx.currentTime - (lag + 0.5) * hop / sr;

    const frameRms = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
    const { cmnd } = computeCmnd(buf, Math.floor(sr / PITCH_V2_CONFIG.fmin), 1);
    const coreFrame = this._core.processFrame(buf, sr, hop);
    if (center && center.warmup) {return;}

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
          timestamp: tContentSec,
        });
      } else if (frameRms > PITCH_V2_CONFIG.absGate) {
        this._emit({ type: 'no_pitch', rms: frameRms, tAudible: tContentSec });
      } else {
        this._emit({ type: 'silence', rms: frameRms, tAudible: tContentSec });
      }
      return;
    }

    // ── mic: окно v2 ────────────────────────────────────────────────
    // N2: Δ — только из LatencyModel (единственный писатель, см. initFromMic).
    const delta = this._ref.deltaSec;
    const snap = this._latencySnapshot();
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
    let octUp = win.octUp;
    // Слепой V2 допускается ТОЛЬКО как source='blind' + unconfirmed=true.
    if (source !== 'ref' && blindF0 > 0) {
      f0 = blindF0;
      source = 'blind';
      unconfirmed = true;
    }
    // Р4: октавный скачок доверяем только при уверенности ядра выше порога.
    // conf:0 / вырожденный кадр (vmass≈0) ⇒ откат к независимой оценке ядра
    // (blindF0), иначе помечаем unconfirmed (не идёт в скоринг T-9).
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
      this._recordR1Dump({
        ctx, sr, hop, lag, stamp, center,
        tContentSec, f0: 0, source, refHz, core: coreFrame, win,
      });
      this._emit({ type: 'no_pitch', rms: frameRms, tAudible: tContentSec });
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

    // R1b §7: receiveJitter публикуется, но НЕ компенсируется.
    this._recordR1Dump({
      ctx, sr, hop, lag, stamp, center,
      tContentSec, f0, source, refHz, core: coreFrame, win,
    });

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
      timestamp: tContentSec,
    });
  }

  /** R1b: мост вычитает output+input; commit уже внутри content-center stamp. */
  get machineAlignmentSec(): number {
    return this._split ? contentCenterPlaybackOffset(this._split) : 0;
  }

  get inputLatencyKnown(): boolean {
    return this._split?.inputKnown ?? false;
  }

  get clockVerdict(): ClockVerdict | null {
    return this._verdict;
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
      // R1b (Гвен): захват и воспроизведение в ОДНОМ AudioContext.
      // crossContextOffset ≡ 0 тождественно, без измерения и без НТП-якоря.
      const micCtx = this._getContext();
      if (micCtx.state === 'suspended') { await micCtx.resume(); }
      this._micCtx = micCtx;
      this._ctx = micCtx;
      this._ownsAudioContext = false;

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

      // R1b: machineTotal = commit + output + input. performer НЕ вычитается.
      // physFactor удалён: незнание inputLatency — это ранг и полоса, не 0.8.
      const w = micCtx as AudioContext & { outputLatency?: number };
      const outLat = Number.isFinite(w.outputLatency as number) ? (w.outputLatency as number) : 0;
      const track = this._stream?.getAudioTracks?.()[0];
      const settings = track?.getSettings?.() as { latency?: number } | undefined;
      const inputKnown = typeof settings?.latency === 'number'
        && Number.isFinite(settings.latency as number);
      const inLat = inputKnown ? (settings?.latency as number) : 0;
      this._inputLatencySec = inputKnown ? inLat : null;
      this._cadence = {
        sampleRate: micCtx.sampleRate,
        frameSamples: PITCH_V2_CONFIG.frameSize,
        captureHopSamples: PITCH_V2_CONFIG.frameSize,
        lagFrames: PITCH_V2_CONFIG.lag,
      };
      this._split = splitLatency(this._cadence, {
        outputLatencySec: outLat,
        inputLatencySec: inputKnown ? inLat : undefined,
        performerSec: this._ref.tauReactSec,
      });
      this._verdict = clockRank(
        this._split,
        anchorFromSamples([], micCtx.sampleRate, true),
        true,
      );
      this._ref.deltaSec = this._split.machineTotalSec;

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
      this._worklet.port.onmessage = (e: MessageEvent) => this._tick(e.data as TickInput);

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
    if (this._micCtx && this._ownsAudioContext) {
      try { void this._micCtx.close(); } catch { /* ignore */ }
    }
    this._micCtx = null;
    this._split = null;
    this._verdict = null;
    this._cadence = null;
    this._inputLatencySec = null;
    this._paused = false;
    this._ctx = null;
    this._ownStream = false;
    this._status = 'idle';
  }
}
