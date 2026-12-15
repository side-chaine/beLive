/**
 * 902 · 19.11 · P0 (v2): headless-бридж питча → `pitchViz.store`.
 *
 * Что было сломано в v1 (по живому логу владельца):
 *   1. `[s702:v2] audioEngine.audioContext not found` — бридж стартовал раньше аудио-движка
 *      и сдавался навсегда. Теперь ждём контекст с повторами (до 20 с).
 *   2. Поднимался только микрофон, а эталон трека никто не считал. Теперь:
 *        • **vocal** адаптер на `__belive.pipeline.vocalReferenceTap` → кадры **эталона** (`ref`);
 *        • **mic** адаптер → кадры **голоса** (`voice`).
 *      Это семантика контракта: `ref` = как должно звучать, `voice` = что спето.
 *   3. Состояние было невидимым: полотно писало «данные не подключены», хотя причина другая.
 *      Теперь `meta.bridge = {state, detail}` публикуется всегда — UI может честно подписать состояние.
 *
 * Правила (условия приёмки 007):
 *   • один писатель: `window.__pitchOwner='bridge'`; при `'tab'` не стартуем;
 *   • пороги — данными (`meta.quant`), не константами UI;
 *   • `liveClock.measured=false`, пока задержка не измерена;
 *   • живые кадры — в МИЛЛИСЕКУНДАХ транспорта, объявлено через `clockMap` с `sr = 1000`.
 */
import { useEffect, useRef } from 'react';
import { useAudioStore } from '../stores/audio.store';
import { pitchVizPublish } from '../stores/pitchViz.store';
import { createPitchEngine } from './pitch/createPitchEngine';
import { createPitchV2Context } from './pitch/context';
import { PITCH_V2_CONFIG } from './pitch/config';
import { buildLiveClockMap, ctxTimeToTransportSec } from './pitch/pitchviz';
import type { LiveClockMap, RefFrame } from './pitch/pitchviz';
import type { PitchEngineLike } from './pitch/types';
import type { WorkletMessage } from '../audio/pitch/types';

// F6 (находка 51): 250 мс — это была крупнейшая компонента задержки показа (2/3 бюджета).
// 60 мс ≈ 1,5 живых тика (42,7 мс): контур на экране отстаёт от потока меньше чем на два кадра.
const PUBLISH_MS = 60;
const MAX_BUFFER = 600;              // 600 × 42,7 мс ≈ 25,6 с живого потока (не 30)
const CONTEXT_WAIT_MS = 20_000;

type BridgeState = 'waiting-audio' | 'waiting-tap' | 'mic-only' | 'both' | 'error' | 'off';

interface LiveMsg {
  tMs: number;        // ctx-время (мс), штампует движок
  hz: number;
  conf: number;
  rms: number;
}

function getAudioCtx(): AudioContext | null {
  const w = window as unknown as { audioEngine?: { audioContext?: AudioContext } };
  return w.audioEngine?.audioContext ?? null;
}

function getVocalTap(): AudioNode | null {
  const w = window as unknown as { __belive?: { pipeline?: { vocalReferenceTap?: AudioNode | null } } };
  return w.__belive?.pipeline?.vocalReferenceTap ?? null;
}

/** hz+conf → кадр контракта. Живой кадр живёт в миллисекундах транспорта (clockMap.sr = 1000). */
function toFrame(m: LiveMsg, cm: LiveClockMap, source: 'ref' | 'blind'): RefFrame | null {
  const transportSec = ctxTimeToTransportSec(m.tMs / 1000, cm);
  if (!Number.isFinite(transportSec)) {return null;}
  const midi = 69 + 12 * Math.log2(m.hz / 440);
  const voiced = m.hz > 0 && m.rms > 0.003;
  return {
    tContent: Math.round(transportSec * 1000),
    f0Cents: voiced ? +(midi * 100).toFixed(1) : null,
    source: voiced ? source : 'none',
    unconfirmed: !voiced || source === 'blind',
    conf: m.conf,
    depth: null,
    rms: m.rms,
    octUp: false,
    kStar: voiced ? 0 : null,
    // F10 (находка 51): у живого отказа не измеряется depth, поэтому причина — гейт уровня,
    // который реально проверяется здесь, а не выдуманный 'depth'.
    vetoReason: voiced ? null : (m.rms <= 0.003 ? 'below-abs-gate' : 'low-conf'),
    creak: false,
    residue: false,
    voiced,
    refHzNum: null,
    vadPassed: voiced,
  };
}

const LIVE_CLOCK = {
  tContent0: 0, offsetSec: 0, sr: 1000,
  fwd: 'transportSec = tContent / 1000',
  inv: 'tContent = round(transportSec * 1000)',
} as const;

const LIVE_QUANT = {
  jumpCents: 300, confirm: 2, nMin: 6, confFloor: PITCH_V2_CONFIG.octConfFloor,
} as const;

export function PitchVizBridge(): null {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) {return;}
    const w = window as unknown as { __pitchOwner?: 'bridge' | 'tab' };
    if (w.__pitchOwner === 'tab') {return;}          // вкладка владеет вычислением
    w.__pitchOwner = 'bridge';
    started.current = true;

    let stopped = false;
    let micEngine: PitchEngineLike | null = null;
    let vocalEngine: PitchEngineLike | null = null;
    let timer = 0;
    let state: BridgeState = 'waiting-audio';
    let detail = 'ждём аудио-контекст';
    let generation = 1;

    const refBuf: RefFrame[] = [];
    const voiceBuf: RefFrame[] = [];
    const unsubs: Array<() => void> = [];

    const ctx = createPitchV2Context();
    const liveMap = buildLiveClockMap({
      ctxAnchor: getAudioCtx()?.currentTime ?? 0,
      transportAnchor: useAudioStore.getState().currentTime,
      latencySec: 0,
      measured: false,
      generation,
    });

    const publish = (force = false): void => {
      if (stopped) {return;}
      if (!force && !refBuf.length && !voiceBuf.length) {return;}
      const trackKey = String((useAudioStore.getState() as { trackId?: string | number }).trackId ?? 'track');
      pitchVizPublish.publishRef(refBuf.slice(), {
        // ПОЛНАЯ meta: живой поток живёт в миллисекундах транспорта (clockMap.sr = 1000),
        // поэтому и sr/hop/frame = 1000 — иначе читатель возьмёт 44100 и уедет в 44 раза (B1).
        contract: 'v1',
        sessionId: 'live:' + trackKey + ':' + generation,
        stemSha: 'live:' + trackKey,
        analyzerSha: 'bridge@v2',
        unitsSha: null,
        sr: 1000, hopSamples: 1000, frameSamples: 1000,
        confFloor: PITCH_V2_CONFIG.octConfFloor,
        lagFrames: PITCH_V2_CONFIG.lag,
        seamClock: 'tContent',
        draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
        writer: 'bridge',
        maskId: 'M2',
        maskDefs: { M2: 'движок: флаги 2|4|8|16 ∨ depth ≥ 0.5 ∨ conf < 0.45' },
        quant: { ...LIVE_QUANT },
        precomputed: false,
        progress: 0,
        generation,
        // Q2 (51): sr = 1000 — транспортный клок; физический sampleRate тракта обязан быть виден
        deviceSr: getAudioCtx()?.sampleRate ?? null,
        unitsClock: 'transport',
        clockMap: { ...LIVE_CLOCK },
        refusalRate: null,
        ...({ bridge: { state, detail, refFrames: refBuf.length, voiceFrames: voiceBuf.length } } as object),
      });
      if (voiceBuf.length) {pitchVizPublish.publishVoice(voiceBuf.slice());}
    };

    const setState = (s: BridgeState, d: string): void => {
      if (state === s && detail === d) {return;}
      state = s; detail = d;
      if (import.meta.env.DEV) {console.info(`[pviz] bridge ${s} · ${d}`);}
      publish(true);
    };

    const onMsg = (buf: RefFrame[], src: 'ref' | 'blind') => (msg: WorkletMessage): void => {
      const m = msg as unknown as { type?: string; frequency?: number; confidence?: number; rms?: number; timestamp?: number };
      if (m.type && m.type !== 'pitch') {return;}
      if (!(m.frequency && m.frequency > 0)) {return;}
      const ac = getAudioCtx();
      const tMs = (m.timestamp ?? ac?.currentTime ?? 0) * 1000;
      const f = toFrame({ tMs, hz: m.frequency, conf: m.confidence ?? 0, rms: m.rms ?? 0 }, liveMap, src);
      if (!f) {return;}
      buf.push({ ...f, generation });   // K3: поколение едет в каждом кадре
      if (buf.length > MAX_BUFFER) {buf.splice(0, buf.length - MAX_BUFFER);}
    };

    /** Ждём аудио-контекст: без него движок падал и бридж сдавался. */
    const waitCtx = async (): Promise<AudioContext | null> => {
      const t0 = Date.now();
      while (!stopped && Date.now() - t0 < CONTEXT_WAIT_MS) {
        const ac = getAudioCtx();
        if (ac) {return ac;}
        await new Promise((r) => setTimeout(r, 120));
      }
      return null;
    };

    /** Эталон: живой тап вокального стема (появляется после загрузки стемов). */
    const tryStartVocal = (): void => {
      if (stopped || vocalEngine) {return;}
      const tap = getVocalTap();
      if (!tap) {return;}
      const eng = createPitchEngine(true, ctx, 'vocal');
      vocalEngine = eng;
      unsubs.push(eng.subscribe(onMsg(refBuf, 'ref')));
      void eng.initFromNode(tap).then(() => {
        if (stopped) {eng.destroy(); return;}
        setState(micEngine ? 'both' : 'waiting-tap', 'эталон подключён (живой тап стема)');
      }).catch((e: unknown) => {
        setState('error', 'эталон не стартовал: ' + String(e).slice(0, 120));
      });
    };

    void (async () => {
      setState('waiting-audio', 'ждём аудио-контекст');
      const ac = await waitCtx();
      if (stopped) {return;}
      if (!ac) {setState('error', 'audioContext не появился за 20 с'); return;}

      liveMap.ctxAnchor = ac.currentTime;
      liveMap.transportAnchor = useAudioStore.getState().currentTime;

      const mic = createPitchEngine(true, ctx, 'mic');
      micEngine = mic;
      unsubs.push(mic.subscribe(onMsg(voiceBuf, 'blind')));
      try {
        await mic.initFromMic();
        if (stopped) {mic.destroy(); return;}
        setState('mic-only', 'микрофон подключён · эталона ещё нет');
      } catch (e: unknown) {
        setState('error', 'микрофон не стартовал: ' + String(e).slice(0, 120));
        return;
      }

      tryStartVocal();
      ['track-stem-ready', 'track-fully-loaded', 'playback-state-changed', 'vocalmix-state-changed']
        .forEach((ev) => window.addEventListener(ev, tryStartVocal));   // S3 (Соннет): событие уходит на window, не document

      timer = window.setInterval(() => publish(), PUBLISH_MS);
    })();

    const unsubStore = useAudioStore.subscribe((s, prev) => {
      if (s.currentTime === prev.currentTime) {return;}
      if (Math.abs(s.currentTime - prev.currentTime) > 0.35) {
        generation += 1;
        liveMap.ctxAnchor = getAudioCtx()?.currentTime ?? liveMap.ctxAnchor;
        liveMap.transportAnchor = s.currentTime;
        liveMap.generation = generation;
        refBuf.length = 0;
        voiceBuf.length = 0;
      }
    });

    return () => {
      stopped = true;
      window.clearInterval(timer);
      unsubStore();
      for (const u of unsubs) {try {u();} catch { /* noop */ }}
      micEngine?.destroy();
      vocalEngine?.destroy();
      ['track-stem-ready', 'track-fully-loaded', 'playback-state-changed', 'vocalmix-state-changed']
        .forEach((ev) => window.removeEventListener(ev, tryStartVocal));
      const ww = window as unknown as { __pitchOwner?: 'bridge' | 'tab' };
      if (ww.__pitchOwner === 'bridge') {delete ww.__pitchOwner;}
    };
  }, []);

  return null;
}
