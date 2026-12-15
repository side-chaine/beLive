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
import { useTrackStore } from '../stores/track.store';
import { filterByGeneration, pitchVizPublish, sessionIdentity } from '../stores/pitchViz.store';
import type { PublishMeta } from '../stores/pitchViz.store';
import { createPitchEngine } from './pitch/createPitchEngine';
import { createPitchV2Context } from './pitch/context';
import { PITCH_V2_CONFIG } from './pitch/config';
import { bridgeStatus, buildLiveClockMap, ctxTimeToTransportSec } from './pitch/pitchviz';
import type { LiveBridgeState, LiveClockMap, RefFrame } from './pitch/pitchviz';
import type { PitchEngineLike } from './pitch/types';
import type { WorkletMessage } from '../audio/pitch/types';

// F6 (находка 51): 250 мс — это была крупнейшая компонента задержки показа (2/3 бюджета).
// 60 мс ≈ 1,5 живых тика (42,7 мс): контур на экране отстаёт от потока меньше чем на два кадра.
const PUBLISH_MS = 60;
const BUFFER_MS = 600_000;           // 21.11: 120 с обрезало партию до первого фрагмента; держим всю песню
const S2_TIMES_MS = [1_000, 2_000, 60_000, 61_000, 62_000, 63_000, 64_000];
const CONTEXT_WAIT_MS = 20_000;

type BridgeState = LiveBridgeState;

/** T1.3 (007): кадр голоса несёт экземпляр источника; кадры чужого экземпляра отбрасываются. */
type VoiceBufFrame = RefFrame & { sourceInstance?: number };

function pushWindowed(buf: RefFrame[], f: VoiceBufFrame): void {
  buf.push(f);
  const t1 = f.tContent;
  while (buf.length > 1 && t1 - buf[0].tContent > BUFFER_MS) {buf.shift();}
}

interface LiveMsg {
  tMs: number;        // ctx-время (мс), штампует движок
  hz: number;
  conf: number;
  rms: number;
  type?: string;
  analyzed?: boolean;
}

/** Сырая телеметрия ворклера: чтобы видеть, почему все кадры стали none. */
interface RawTally {
  count: number;
  types: Record<string, number>;
  hzPos: number;
  rmsMax: number;
  rmsSum: number;
  examples: Array<{ type: string; hz: number; conf: number; rms: number }>;
}
const makeRawTally = (): RawTally => ({
  count: 0, types: {}, hzPos: 0, rmsMax: 0, rmsSum: 0, examples: [],
});
const resetTally = (t: RawTally): void => {
  t.count = 0; t.types = {}; t.hzPos = 0; t.rmsMax = 0; t.rmsSum = 0; t.examples = [];
};
const rawSnapshot = (t: RawTally): object => ({
  count: t.count,
  types: { ...t.types },
  hzPos: t.hzPos,
  hzNeg: t.count - t.hzPos,
  rmsMax: +t.rmsMax.toFixed(5),
  rmsAvg: t.count > 0 ? +(t.rmsSum / t.count).toFixed(5) : 0,
  examples: t.examples.slice(-8),
});
/** Что реально лежит в буфере публикации — отдельно от накопительного tally. */
const bufSnapshot = (buf: RefFrame[]): object => {
  const types: Record<string, number> = {};
  let hzPos = 0;
  let minT = Infinity;
  let maxT = -Infinity;
  let rmsMax = 0;
  for (const f of buf) {
    const k = f.vetoReason ?? (f.f0Cents !== null ? 'pitch' : 'none');
    types[k] = (types[k] ?? 0) + 1;
    if (f.f0Cents !== null) {hzPos += 1;}
    if (f.tContent < minT) {minT = f.tContent;}
    if (f.tContent > maxT) {maxT = f.tContent;}
    rmsMax = Math.max(rmsMax, f.rms ?? 0);
  }
  return {
    frames: buf.length,
    voiced: hzPos,
    types,
    minSec: buf.length ? +(minT / 1000).toFixed(2) : null,
    maxSec: buf.length ? +(maxT / 1000).toFixed(2) : null,
    rmsMax: +rmsMax.toFixed(5),
  };
};

function getAudioCtx(): AudioContext | null {
  const w = window as unknown as { audioEngine?: { audioContext?: AudioContext } };
  return w.audioEngine?.audioContext ?? null;
}

function getVocalTap(): AudioNode | null {
  const w = window as unknown as { __belive?: { pipeline?: { vocalReferenceTap?: AudioNode | null } } };
  return w.__belive?.pipeline?.vocalReferenceTap ?? null;
}

/**
 * Любой msg движка → кадр контракта, включая silence/no_pitch (Sonnet S5).
 * Живой кадр живёт в миллисекундах транспорта (clockMap.sr = 1000).
 */
function toFrame(m: LiveMsg, cm: LiveClockMap, source: 'ref' | 'blind'): RefFrame | null {
  const transportSec = ctxTimeToTransportSec(m.tMs / 1000, cm);
  if (!Number.isFinite(transportSec)) {return null;}
  const isPitch = m.type === 'pitch' || m.type === undefined;
  const voiced = isPitch && m.hz > 0 && m.rms > 0.003;
  const midi = voiced ? 69 + 12 * Math.log2(m.hz / 440) : 0;
  const loudNoPitch = !isPitch && m.rms >= 0.05;
  const vetoReason = voiced ? null
    : m.type === 'silence' ? 'silence'
    : m.rms <= 0.003 ? 'below-abs-gate' : 'low-conf';
  return {
    tContent: Math.round(transportSec * 1000),
    f0Cents: voiced ? +(midi * 100).toFixed(1) : null,
    source: voiced ? source : 'none',
    unconfirmed: !voiced || source === 'blind',
    conf: voiced ? m.conf : 0,
    depth: null,
    rms: m.rms,
    octUp: false,
    kStar: voiced ? 0 : null,
    vetoReason,
    creak: false,
    residue: false,
    voiced: voiced || loudNoPitch,
    acoustic: m.type === 'silence' ? 'silence' : m.rms < 0.05 ? 'quiet' : 'voiced',
    // 51 Q4 / X1: детектор не вызывался на quiet/silence — depth=1.0 подставка в офлайне.
    // 51 Q4: no_pitch от вызванного детектора — analyzed=true, причина в vetoReason.
    analyzed: m.analyzed ?? (m.type === 'pitch' || m.type === 'no_pitch' || m.type === undefined),
    // Диагностика: сырая частота движка видна даже на кадре-отказе.
    refHzNum: m.hz > 0 ? m.hz : null,
    vadPassed: voiced,
  };
}

/** C-03a: единая сборка публикации бриджа. null = identity неизвестна. */
export function bridgePublication(input: {
  trackId: string | null | undefined
  mountId: string
  generation: number
  refBuf: readonly RefFrame[]
  voiceBuf: readonly { tContent: number; generation?: number }[]
}): { sessionId: string; stemSha: string; ref: RefFrame[]; voice: { tContent: number; generation?: number }[] } | null {
  const ident = sessionIdentity({ trackId: input.trackId, mountId: input.mountId, generation: input.generation })
  if (!ident) return null
  return { ...ident, ref: filterByGeneration(input.refBuf, input.generation), voice: filterByGeneration(input.voiceBuf, input.generation) }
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
    const mountId = Date.now().toString(36);
    let micEngine: PitchEngineLike | null = null;
    let vocalEngine: PitchEngineLike | null = null;
    let vocalTap: AudioNode | null = null;
    let timer = 0;
    let state: BridgeState = 'waiting-audio';
    let detail = 'ждём аудио-контекст';
    let generation = 1;
    // T1.3 (007): экземпляр mic-движка; инкремент при создании и уничтожении, НЕ при смене tap.
    let voiceSourceInstance = 1;

    // 51 Q6: S2-log — честная пара часов двух AudioContext.
    const s2Lines: string[] = [];
    const s2Timers: number[] = [];
    let s2FirstPublished = false;
    const logS2 = (event: string): void => {
      const micCtx = (micEngine as unknown as { _micCtx?: AudioContext } | null)?._micCtx ?? null;
      const mainCtx = getAudioCtx();
      const micT = micCtx?.currentTime;
      const mainT = mainCtx?.currentTime;
      const num = (v: number | undefined): string => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(3) : '-');
      const line = [
        'S2LOG',
        `iso=${new Date().toISOString()}`,
        `perf=${performance.now().toFixed(1)}`,
        `micCtx=${num(micT)}`,
        `mainCtx=${num(mainT)}`,
        `deltaMs=${(typeof micT === 'number' && typeof mainT === 'number' ? (micT - mainT) * 1000 : Number.NaN).toFixed(1)}`,
        `micSr=${micCtx?.sampleRate ?? '-'}`,
        `mainSr=${mainCtx?.sampleRate ?? '-'}`,
        `micState=${micCtx?.state ?? '-'}`,
        `mainState=${mainCtx?.state ?? '-'}`,
        `event=${event}`,
        `gen=${generation}`,
      ].join(' ');
      s2Lines.push(line);
      if (s2Lines.length > 40) {s2Lines.shift();}
      console.info(line);
    };
    (window as unknown as Record<string, unknown>).__s702S2Log = {
      lines: () => s2Lines.slice(),
      text: () => s2Lines.join('\n') + '\n',
      download: () => {
        const blob = new Blob([s2Lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 's2-log-2026-11-20.txt';
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 0);
      },
    };

    const refBuf: RefFrame[] = [];
    const voiceBuf: VoiceBufFrame[] = [];
    const rawRef = makeRawTally();
    const rawVoice = makeRawTally();
    const wRaw = w as unknown as Record<string, unknown>;
    wRaw.__pvizBridgeRaw = {
      ref: () => rawSnapshot(rawRef),
      voice: () => rawSnapshot(rawVoice),
      windowedRef: () => bufSnapshot(refBuf),
      windowedVoice: () => bufSnapshot(voiceBuf),
    };
    const unsubs: Array<() => void> = [];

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

    /** Правда о воспроизведении — у транспорта, а не у store.isPlaying (в autoplay он бывает false).
     *  Без транспорта (unit-тесты) — fallback на store. */
    const isTransportPlaying = (): boolean => {
      const w = window as unknown as { __belive?: { transport?: { state?: string } } };
      const st = w.__belive?.transport?.state;
      return typeof st === 'string' ? st === 'playing' : useAudioStore.getState().isPlaying;
    };

    const publish = (force = false): void => {
      if (stopped) {return;}
      if (!force && !refBuf.length && !voiceBuf.length) {return;}
      const trackId = useTrackStore.getState().currentTrack?.id;
      const pub = bridgePublication({ trackId, mountId, generation, refBuf, voiceBuf });
      if (!pub) { setState('waiting-audio', 'трек не выбран: identity неизвестна'); return; }
      const errs = pitchVizPublish.publish({
        // ПОЛНАЯ meta: живой поток живёт в миллисекундах транспорта (clockMap.sr = 1000),
        // поэтому и sr/hop/frame = 1000 — иначе читатель возьмёт 44100 и уедет в 44 раза (B1).
        // T1.4 (007): ref и voice едут ОДНИМ обновлением стора, а не двумя публикациями.
        meta: {
          contract: 'v1',
          sessionId: pub.sessionId,
          stemSha: pub.stemSha,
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
        } as PublishMeta,
        ref: pub.ref,
        voice: pub.voice as never,
      });
      if (!errs.length && !s2FirstPublished) {s2FirstPublished = true; logS2('first-publish');}
    };

    const setState = (s: BridgeState, d: string): void => {
      if (state === s && detail === d) {return;}
      state = s; detail = d;
      if (import.meta.env.DEV) {console.info(`[pviz] bridge ${s} · ${d}`);}
      // 51 Q7: состояние не требует кадров и НЕ проходит validatePublish.
      pitchVizPublish.publishBridgeState({
        status: bridgeStatus(s), message: d, generation, at: Date.now(),
      });
    };

    const onMsg = (buf: RefFrame[], src: 'ref' | 'blind') => (msg: WorkletMessage): void => {
      const m = msg as unknown as {
        type?: string; frequency?: number; confidence?: number; rms?: number;
        timestamp?: number; tAudible?: number; analyzed?: boolean;
      };
      if (m.type === 'ready') {return;}
      const tally = src === 'ref' ? rawRef : rawVoice;
      const kind = m.type ?? 'pitch';
      tally.count += 1;
      tally.types[kind] = (tally.types[kind] ?? 0) + 1;
      if ((m.frequency ?? 0) > 0) { tally.hzPos += 1 }
      const rms = typeof m.rms === 'number' && Number.isFinite(m.rms) ? m.rms : 0;
      tally.rmsMax = Math.max(tally.rmsMax, rms);
      tally.rmsSum += rms;
      tally.examples.push({
        type: kind,
        hz: +(m.frequency ?? 0).toFixed(1),
        conf: +(m.confidence ?? 0).toFixed(3),
        rms: +rms.toFixed(5),
      });
      if (tally.examples.length > 32) { tally.examples.shift() }
      const ac = getAudioCtx();
      const tMs = (m.timestamp ?? m.tAudible ?? ac?.currentTime ?? 0) * 1000;
      const f = toFrame({
        tMs, hz: m.frequency ?? 0, conf: m.confidence ?? 0, rms: m.rms ?? 0, type: m.type,
        analyzed: m.analyzed,
      }, liveMap, src);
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
      if (stopped) {return;}
      const tap = getVocalTap();
      if (!tap) {return;}
      // Смена трека меняет физический outputNode стема. Без retarget движок
      // остаётся на старой (уже остановленной) ноде и честно видит тишину —
      // ровно так мы получили 313 silence при live-вокале на экране.
      if (vocalEngine) {
        if (vocalTap === tap) {return;}
        vocalTap = tap;
        // Новый трек = новый tap: старые кадры другого стема больше не годны.
        // Seek/pause историю НЕ трогаем — чистим только при реальной смене ноды.
        refBuf.length = 0;
        voiceBuf.length = 0;
        generation += 1;
        liveMap.generation = generation;
        // C-03a: чистим ОБЕ опубликованные дорожки одним обновлением стора.
        pitchVizPublish.clearTracks();
        resetTally(rawRef);
        resetTally(rawVoice);
        void vocalEngine.retarget(tap).then(() => {
          if (stopped) {return;}
          setState(micEngine ? 'both' : 'waiting-tap', 'эталон перецепен на новый тап стема');
          if (!isTransportPlaying()) {engineCall(vocalEngine, 'pause');}
        }).catch((e: unknown) => {
          setState('error', 'эталон не перецепился: ' + String(e).slice(0, 120));
        });
        return;
      }
      vocalTap = tap;
      const eng = createPitchEngine(true, ctx, 'vocal');
      vocalEngine = eng;
      unsubs.push(eng.subscribe(onMsg(refBuf, 'ref')));
      void eng.initFromNode(tap).then(() => {
        if (stopped) {eng.destroy(); return;}
        setState(micEngine ? 'both' : 'waiting-tap', 'эталон подключён (живой тап стема)');
        if (!isTransportPlaying()) {engineCall(eng, 'pause');}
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
      voiceSourceInstance += 1;
      const myVoiceInstance = voiceSourceInstance;
      unsubs.push(mic.subscribe((msg: WorkletMessage) => {
        if (myVoiceInstance !== voiceSourceInstance) {return;}
        onMsg(voiceBuf, 'blind')(msg);
      }));
      try {
        await mic.initFromMic();
        if (stopped) {mic.destroy(); return;}
        // R1b: адаптер штампует content-center, поэтому commit уже учтён;
        // мост вычитает только output+input, иначе 149.333 мс снимутся дважды.
        const aligned = mic as unknown as {
          machineAlignmentSec?: number;
          inputLatencyKnown?: boolean;
        };
        liveMap.latencySec = aligned.machineAlignmentSec ?? 0;
        liveMap.measured = aligned.inputLatencyKnown ?? false;
        setState('mic-only', 'микрофон подключён · эталона ещё нет');
        if (!isTransportPlaying()) {engineCall(mic, 'pause');}
        logS2('mic-init');
        for (const ms of S2_TIMES_MS) {
          s2Timers.push(window.setTimeout(() => logS2(ms >= 60_000 ? 't+60s' : `t+${ms / 1000}s`), ms));
        }
      } catch (e: unknown) {
        setState('error', 'микрофон не стартовал: ' + String(e).slice(0, 120));
        return;
      }

      tryStartVocal();
      ['track-stem-ready', 'track-fully-loaded', 'playback-state-changed', 'vocalmix-state-changed']
        .forEach((ev) => window.addEventListener(ev, tryStartVocal));   // S3 (Соннет): событие уходит на window, не document

      const onS2Playback = (e: Event): void => {
        const d = (e as CustomEvent<{ isPlaying?: boolean }>).detail;
        logS2(d?.isPlaying ? 'resume' : 'pause');
      };
      window.addEventListener('playback-state-changed', onS2Playback);
      unsubs.push(() => window.removeEventListener('playback-state-changed', onS2Playback));

      timer = window.setInterval(() => publish(), PUBLISH_MS);
    })();

    const reanchor = (t: number): void => {
      generation += 1;
      liveMap.ctxAnchor = getAudioCtx()?.currentTime ?? liveMap.ctxAnchor;
      liveMap.transportAnchor = t;
      liveMap.generation = generation;
      // старые кадры другого generation отсекаются фильтром в publish.
      // S4 (Соннет): seek/pause/rate — переякорь, а не амнезия.
    };

    // Последнее наблюдение тика стора: по нему отличаем настоящий seek от ступора
    // главного потока (rAF-тик редеет, но транспорт и ctx идут 1:1) и держим якорь свежим.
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

    const unsubStore = useAudioStore.subscribe((s, prev) => {
      const ac = getAudioCtx();
      const ctxNow = ac ? ac.currentTime : null;
      const rate = rateOf(s.playbackRate);
      const realTransport = attachTransport();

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
    });

    return () => {
      stopped = true;
      window.clearInterval(timer);
      for (const id of s2Timers) {window.clearTimeout(id);}
      delete (window as unknown as Record<string, unknown>).__s702S2Log;
      delete wRaw.__pvizBridgeRaw;
      unsubStore();
      seekTarget?.removeEventListener('seek', onTransportSeek);
      seekTarget?.removeEventListener('statechange', onTransportState);
      for (const u of unsubs) {try {u();} catch { /* noop */ }}
      voiceSourceInstance += 1;   // инвалидируем поздние callback'и уничтожаемого mic-движка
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
