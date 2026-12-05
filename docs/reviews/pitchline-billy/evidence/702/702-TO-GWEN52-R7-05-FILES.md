# Гвен_52 · R7 · 05 FILES · 2026-11-21

Четыре блока ниже извлечены из живого репо 702 (`/home/nikit/projects/beLive`, HEAD `619dad2`) байт-в-байт. Материализуй их в scratch, сверь SHA,прогоняй только после этого. Канон `reference-line.ts` не меняется.

| блок | SHA256 |
|---|---|
| `reference-line.ts` | `55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4` |
| `reference-line-feed.ts` | `a1223b4e9f1d4a9dbca085d479cd0160bb954ddf7fe41768580d04a34f0dcb07` |
| `useLivePitchFeed.ts` | `5ac4c38cb0074d92d3771238b9a5e7eda1ccd86a65720dc24365834d6b21b490` |
| `upcoming-notes.ts` (full) | `23c08e985f3ac6d89a8c3c5e79b255f392cb35c03fdfdceb59891d05cd34f940` |
| `upcoming-notes-excerpt.txt` | `7ed45e408640329164c3837fc3ec35174354772c3a364d4ac715670b6ef31fe3` |

=== FILE: src/sandbox702/pitch/reference-line.ts ===
export type CanonicalMode = 'raw' | 'med5' | 'med7' | 'unwrap' | 'smart'
export type ReferenceFilterMode = CanonicalMode | 'median5' | 'median7' | 'hybrid'

export interface ReferencePoint {
  t: number
  c: number
  conf: number
}

export interface ReferenceSamplePoint extends ReferencePoint {
  gap: false
  frame: number
}

export interface ReferenceGapPoint {
  gap: true
  t: number
}

export type ReferenceLinePoint = ReferenceSamplePoint | ReferenceGapPoint

export interface RejectedOutlier {
  t: number
  c: number
}

export interface ReferenceFilterOptions {
  mode: ReferenceFilterMode
  jumpCents?: number
  gapMs?: number
  markerThresholdCents?: number
}

export interface ReferenceFilterStats {
  points: number
  jumpCents: number
  gapMs: number
  markerThresholdCents: number
  jumpsBefore: number
  jumpsAfter: number
  rejected: number
}

export interface ReferenceFilterResult {
  line: ReferenceLinePoint[]
  rejected: RejectedOutlier[]
  stats: ReferenceFilterStats
}

export interface RefFrameLike {
  tContent: number
  f0Cents: number | null
  conf: number
}

const MODE_ALIAS: Record<ReferenceFilterMode, CanonicalMode> = {
  raw: 'raw',
  med5: 'med5',
  median5: 'med5',
  med7: 'med7',
  median7: 'med7',
  unwrap: 'unwrap',
  smart: 'smart',
  hybrid: 'smart',
}

export const REFERENCE_CANON = {
  mode: 'med7',
  width: 7,
  avg: 3,
  gapMs: 200,
  markerThresholdCents: 180,
  unwrap: false,
} as const

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

export function countJumps(line: readonly ReferenceLinePoint[], threshold = 600): number {
  let n = 0
  for (let i = 1; i < line.length; i += 1) {
    const prev = line[i - 1]
    const cur = line[i]
    if (prev.gap) continue
    if (cur.gap) continue
    if (Math.abs(cur.c - prev.c) > threshold) n += 1
  }
  return n
}

export function refFramesToPoints(
  frames: readonly RefFrameLike[],
  sr: number,
  tContent0: number,
): ReferencePoint[] {
  const out: ReferencePoint[] = []
  for (const frame of frames) {
    if (frame.f0Cents === null) continue
    out.push({
      t: (frame.tContent - tContent0) / sr,
      c: frame.f0Cents,
      conf: frame.conf,
    })
  }
  return out
}

export function filterReferenceContour(
  input: readonly ReferencePoint[],
  options: ReferenceFilterOptions,
): ReferenceFilterResult {
  const mode = MODE_ALIAS[options.mode]
  const jumpCents = Math.max(1, options.jumpCents ?? 700)
  const gapMs = Math.max(0, options.gapMs ?? 200)
  const gapSec = gapMs / 1000
  let src: ReferencePoint[] = input.map((p) => ({ ...p }))
  const markerThresholdCents = Math.max(1, options.markerThresholdCents ?? REFERENCE_CANON.markerThresholdCents)
  const rejected: RejectedOutlier[] = []

  const before: ReferenceSamplePoint[] = input.map((p, i) => ({ ...p, gap: false, frame: i }))

  if (mode !== 'raw') {
    if (mode === 'unwrap' || mode === 'smart') {
      let anchor = src.length > 0 ? src[0].c : 0
      for (const p of src) {
        while (p.c - anchor > jumpCents) p.c -= 1200
        while (anchor - p.c > jumpCents) p.c += 1200
        anchor = 0.94 * anchor + 0.06 * p.c
      }
    }

    const width = mode === 'med7' || mode === 'smart' ? 7 : 5
    const half = width >> 1

    const medianSource = src.map((p) => p.c)
    const medians = src.map((_, i) => {
      const lo = Math.max(0, i - half)
      const hi = Math.min(src.length, i + half + 1)
      return median(medianSource.slice(lo, hi))
    })
    src = src.map((p, i) => ({ ...p, c: medians[i] }))

    const avgSource = src.map((p) => p.c)
    const avgs = src.map((_, i) => {
      const lo = Math.max(0, i - 1)
      const hi = Math.min(src.length, i + 2)
      const values = avgSource.slice(lo, hi)
      return values.reduce((sum, x) => sum + x, 0) / Math.max(1, values.length)
    })
    src = src.map((p, i) => ({ ...p, c: avgs[i] }))

    if (mode === 'smart') {
      for (let i = 1; i < src.length - 1; i += 1) {
        const lo = Math.max(0, i - 4)
        const hi = Math.min(src.length, i + 5)
        const window = src.slice(lo, hi).map((p) => p.c)
        const m = median(window)
        if (Math.abs(src[i].c - m) > markerThresholdCents) {
          rejected.push({ t: src[i].t, c: input[i].c })
        }
      }
    }
  }

  const line: ReferenceLinePoint[] = []
  let prevT: number | null = null
  for (let i = 0; i < src.length; i += 1) {
    const p = src[i]
    if (prevT !== null && p.t - prevT > gapSec) {
      line.push({ gap: true, t: p.t })
    }
    line.push({ ...p, gap: false, frame: i })
    prevT = p.t
  }

  return {
    line,
    rejected,
    stats: {
      points: input.length,
      jumpCents,
      gapMs,
      markerThresholdCents,
      jumpsBefore: countJumps(before, jumpCents),
      jumpsAfter: countJumps(line, jumpCents),
      rejected: rejected.length,
    },
  }
}
=== END FILE ===

=== FILE: src/components/pitchviz/reference-line-feed.ts ===
/**
 * 702 · 21.11 · живой адаптер опорной линии.
 *
 * Канон НЕ меняется: `filterReferenceContour` вызывается как есть из
 * `src/sandbox702/pitch/reference-line.ts` (SHA 55947703…). Этот файл только
 * переводит `Frame[]` полотна в точки канона и переводит результат обратно.
 *
 * Зачем отдельный файл: живой путь публикует сырой f0 движка, в котором
 * октавные/гармонические выбросы дают 563/902 скачка. Линия med7nc убирает
 * одиночные выбросы, НЕ трогая настоящие октавы (unwrap/smart их ломают —
 * KNOWN-FAIL, закрытый Центром_51 и Гвен_52).
 */
import {
  REFERENCE_CANON,
  filterReferenceContour,
  refFramesToPoints,
  type ReferenceFilterOptions,
  type ReferenceSamplePoint,
} from '../../sandbox702/pitch/reference-line';
import type { Frame } from './contract';

export type ReferenceLinePath = 'bridge' | 'stem';

export interface ReferenceLineFeedStats {
  /** Что реально ушло в канон: всегда med7, unwrap выключен. */
  mode: string;
  jumpCents: number;
  gapMs: number;
  markerThresholdCents: number;
  framesIn: number;
  framesOut: number;
  voicedIn: number;
  voicedOut: number;
  points: number;
  jumpsBefore: number;
  jumpsAfter: number;
  rejected: number;
  gaps: number;
  elapsedMs: number;
  appliedAt: number;
  source: 'med7nc';
}

export interface ReferenceLineFeedResult {
  frames: Frame[];
  stats: ReferenceLineFeedStats;
  /** t в секундах от начала переданного буфера — для отладки разрывов. */
  gapTimes: number[];
}

/** 600 ¢ — порог, на котором заморожены числа 33/16 и 56/37. */
export const LIVE_REFERENCE_OPTIONS: ReferenceFilterOptions = {
  mode: REFERENCE_CANON.mode,
  jumpCents: 600,
  gapMs: REFERENCE_CANON.gapMs,
  markerThresholdCents: REFERENCE_CANON.markerThresholdCents,
};

let _last: ReferenceLineFeedStats | null = null;
let _feedMs: number | null = null;
let _uiMs: number | null = null;
let _path: ReferenceLinePath | null = null;

const nowMs = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Сырые кадры эталона → кадры с канонической линией med7nc.
 * Длина и `tContent` НЕ меняются: полотно, швы и якоря остаются на месте.
 */
export function applyReferenceLine(
  frames: readonly Frame[],
  sr: number,
  options: ReferenceFilterOptions = LIVE_REFERENCE_OPTIONS,
): ReferenceLineFeedResult {
  const t0 = nowMs();
  if (frames.length === 0) {
    const stats: ReferenceLineFeedStats = {
      mode: options.mode,
      jumpCents: options.jumpCents ?? 600,
      gapMs: options.gapMs ?? REFERENCE_CANON.gapMs,
      markerThresholdCents: options.markerThresholdCents ?? REFERENCE_CANON.markerThresholdCents,
      framesIn: 0, framesOut: 0, voicedIn: 0, voicedOut: 0, points: 0,
      jumpsBefore: 0, jumpsAfter: 0, rejected: 0, gaps: 0,
      elapsedMs: +(nowMs() - t0).toFixed(3), appliedAt: Date.now(), source: 'med7nc',
    };
    _last = stats;
    return { frames: [], stats, gapTimes: [] };
  }

  const safeSr = Number.isFinite(sr) && sr > 0 ? sr : 44100;
  const tContent0 = frames[0].tContent;
  const voicedIndex: number[] = [];
  for (let i = 0; i < frames.length; i += 1) {
    if (frames[i].f0Cents !== null && Number.isFinite(frames[i].f0Cents)) { voicedIndex.push(i); }
  }
  const points = refFramesToPoints(frames as Frame[], safeSr, tContent0);
  const res = filterReferenceContour(points, options);

  // gap-маркер стоит ПЕРЕД sample-точкой; его `frame` — индекс в `points`.
  // Выставляем разрыв на первом озвученном кадре после паузы: честный шов,
  // а не «тишина» (voiced сохраняем — звук был, высоты не стали).
  const gapAtPoint = new Set<number>();
  for (let i = 0; i < res.line.length; i += 1) {
    const p = res.line[i];
    const next = res.line[i + 1];
    if (p.gap && next && !next.gap) { gapAtPoint.add(next.frame) }
  }

  const byPoint = res.line.filter((p): p is ReferenceSamplePoint => !p.gap);
  const out: Frame[] = frames.map((f) => ({ ...f }));
  for (let k = 0; k < byPoint.length && k < voicedIndex.length; k += 1) {
    const p = byPoint[k];
    const idx = voicedIndex[p.frame];
    if (idx === undefined) { continue }
    const frame = out[idx];
    if (gapAtPoint.has(p.frame)) {
      frame.f0Cents = null;
      frame.source = 'none';
      frame.vetoReason = 'line-gap';
    } else {
      frame.f0Cents = p.c;
      frame.source = 'ref';
      if (frame.vetoReason === 'line-gap') { frame.vetoReason = null; }
    }
  }

  const stats: ReferenceLineFeedStats = {
    mode: options.mode,
    jumpCents: res.stats.jumpCents,
    gapMs: res.stats.gapMs,
    markerThresholdCents: res.stats.markerThresholdCents,
    framesIn: frames.length,
    framesOut: out.length,
    voicedIn: voicedIndex.length,
    voicedOut: out.filter((f) => f.f0Cents !== null).length,
    points: res.stats.points,
    jumpsBefore: res.stats.jumpsBefore,
    jumpsAfter: res.stats.jumpsAfter,
    rejected: res.stats.rejected,
    gaps: gapAtPoint.size,
    elapsedMs: +(nowMs() - t0).toFixed(3),
    appliedAt: Date.now(),
    source: 'med7nc',
  };
  _last = stats;
  return { frames: out, stats, gapTimes: [...gapAtPoint].map((k) => points[k]?.t ?? 0) };
}

/** Пометить путь и время, затраченное до next paint. Не меняет данные. */
export function markReferenceLineFeed(path: ReferenceLinePath, startedAt: number): void {
  _path = path;
  _feedMs = +(nowMs() - startedAt).toFixed(3);
  if (typeof requestAnimationFrame !== 'function') { return }
  requestAnimationFrame(() => { _uiMs = +(nowMs() - startedAt).toFixed(3) });
}

/** Зонд для браузера: только под `?s702=1`. */
export function installReferenceLineProbe(): void {
  if (typeof window === 'undefined') { return }
  if (!new URLSearchParams(window.location.search).has('s702')) { return }
  const w = window as unknown as Record<string, unknown>;
  if (w.__s702RefLine) { return }
  // Зонд обязан отвечать объектом сразу: `null` в консоли выглядит как поломка,
  // хотя это просто «кадров эталона ещё не было».
  if (!_last) { applyReferenceLine([], 44100) }
  w.__s702RefLine = {
    stats: (): ReferenceLineFeedStats | null => (_last ? { ..._last } : null),
    feedMs: (): number | null => _feedMs,
    uiMs: (): number | null => _uiMs,
    path: (): ReferenceLinePath | null => _path,
  };
}

export function lastReferenceLineStats(): ReferenceLineFeedStats | null {
  return _last ? { ..._last } : null;
}
=== END FILE ===

=== FILE: src/components/pitchviz/useLivePitchFeed.ts ===
// Пич_Визуал · живой фид полотна.
// Две дорожки из двух источников:
//   эталон  — движок питча на `__belive.pipeline.vocalReferenceTap` (вокальный стем), либо
//             партия, присланная из TON·LAB (`beLive.noteEvents@1`);
//   голос   — микрофонный питч из `usePitchStore`.
// Раньше здесь был только микрофон: трек играет, вокал звучит, а полотно пишет
// «данные не подключены» — эталон стема никто не считал (PitchTab не смонтирован).
// На паузе кадры не пишутся: время стоит, значит и контур стоит. В конце трека — пусто,
// а не «чужая песня».
import { useEffect, useRef, useState } from 'react'
import { usePitchStore } from '../../stores/pitch.store'
import { useAudioStore } from '../../stores/audio.store'
import { useTonStore } from '../../features/tone/ton.store'
import { createPitchEngine } from '../../sandbox702/pitch/createPitchEngine'
import { usePitchVizStore } from '../../stores/pitchViz.store'
import type { PitchEngineLike, PitchV2Context } from '../../sandbox702/pitch/types'
import type { WorkletMessage } from '../../audio/pitch/types'
import type { Frame, PitchVizData, VoiceFrame } from './contract'
import { DRAW_DEFAULT, requireMeta } from './contract'
import { applyReferenceLine, installReferenceLineProbe, lastReferenceLineStats, markReferenceLineFeed } from './reference-line-feed'
import { analyzeVocalsFrames, getVocalsUrl } from '../../sandbox702/upcoming-notes'

/** Сколько секунд истории держим в буфере. */
const KEEP_SEC = 120
/** Частота опроса стора: он и так обновляется ~10 Гц. */
const POLL_MS = 100
/** Шаг кадра в «сэмплах» для контракта: 10 Гц → 4410 сэмплов при 44,1 кГц. */
const SR = 44100
const HOP = 4410
/** Шаг кадра эталона TON·LAB: 1024 сэмпла (23,2 мс) — как у движка. */
const STEP = 1024

// Зонд линии ставим на импорт модуля, а не в эффект RehearsalRail:
// слой песка может быть неактивен (режим не rehearsal / чат закрыт), но при
// любом ?s702 консоль обязана видеть __s702RefLine, иначе ловим ReferenceError.
installReferenceLineProbe()

/* ── Эталон вокального стема: один движок на приложение ─────────────────────
   Держим его на уровне модуля: пересборка компонента (HMR, ремоунт рейла) не должна
   поднимать второй DSP-поток и второй tap. */
let _eng: PitchEngineLike | null = null
let _tgt: AudioNode | null = null
const refBuf: Frame[] = []
/** Голос: пассивный анализ на УЖЕ открытом стриме микрофона (нового разрешения не просим). */
const micBuf: Frame[] = []
let _micEng: PitchEngineLike | null = null

/** 702 · 21.11 · полный контур стема (offline), чтобы Пич видел не только 120 с живого потока. */
let _offlineKey = ''
let _offlineFrames: Frame[] = []
let _offlineProgress = 0
let _offlineAbort: AbortController | null = null

function toOfflineFrames(rows: Array<{ timeSec: number; midi: number | null; depth: number; amb: number }>): Frame[] {
  return rows.map((r) => {
    const voiced = r.midi !== null
    return {
      tContent: Math.round(r.timeSec * 1000),
      f0Cents: voiced ? r.midi! * 100 : null,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
      depth: r.depth,
      rms: 0,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'no-ref',
      creak: false,
      residue: false,
      voiced,
    }
  })
}

/** Слышимое время → сэмплы контента. Отрицательное и NaN не пускаем. */
function contentOf(t: number): number {
  return Number.isFinite(t) && t > 0 ? Math.round(t * SR) : 0
}

/** Частота → центы (MIDI-абсолют, 69 = A4 = 6900 ¢). Не целые полутоны: нужен вибрато. */
function hzToCents(hz: number): number {
  return 6900 + 1200 * Math.log2(hz / 440)
}

/** Медиана confidence по озвученным кадрам — чтобы шкала движка была видна числом. */
function medConf(buf: Frame[]): number {
  const c = buf.filter((f) => f.f0Cents !== null).map((f) => f.conf).sort((a, b) => a - b)
  return c.length > 0 ? +c[c.length >> 1].toFixed(2) : 0
}

function pushRef(frame: Frame): void {
  const last = refBuf[refBuf.length - 1]
  if (last && last.tContent === frame.tContent) { refBuf[refBuf.length - 1] = frame; return }
  if (last && frame.tContent < last.tContent) { return }
  refBuf.push(frame)
  const now = useAudioStore.getState().currentTime
  const minT = Math.round((now - KEEP_SEC) * SR)
  while (refBuf.length > 0 && refBuf[0].tContent < minT) { refBuf.shift() }
}

function onRefMessage(m: WorkletMessage): void {
  // КЛОК. `m.tAudible` у движка — это время AudioContext (`getOutputTimestamp().contextTime`
  // минус задержка выхода), а не транспорт. Транспорт стартует с нуля на каждом треке, ctx
  // живёт с открытия страницы — на живом треке кадры улетали на сотни секунд мимо окна
  // (бейдж при этом честно писал «эталон стема», а плашек не было). Живому потоку нужен
  // транспортный клок, тот же, что у курсора.
  const t = contentOf(useAudioStore.getState().currentTime)
  if (t <= 0) { return }
  if (m.type === 'pitch') {
    const voiced = m.confidence >= 0.3 && m.frequency > 0
    pushRef({
      tContent: t,
      f0Cents: voiced ? hzToCents(m.frequency) : null,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: m.confidence,
      depth: null,
      rms: m.rms,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'low-conf',
      creak: false,
      residue: false,
      voiced,
    })
    return
  }
  // silence / no_pitch — это НЕ пустое место в контуре, а честный шов
  pushRef({
    tContent: t, f0Cents: null, source: 'none', unconfirmed: false, conf: 0,
    depth: null, rms: 'rms' in m && typeof m.rms === 'number' ? m.rms : 0,
    octUp: false, kStar: null, vetoReason: m.type, creak: false, residue: false, voiced: false,
  })
}

function pushMic(frame: Frame): void {
  const last = micBuf[micBuf.length - 1]
  if (last && last.tContent === frame.tContent) { micBuf[micBuf.length - 1] = frame; return }
  if (last && frame.tContent < last.tContent) { return }
  micBuf.push(frame)
  const now = useAudioStore.getState().currentTime
  const minT = Math.round((now - KEEP_SEC) * SR)
  while (micBuf.length > 0 && micBuf[0].tContent < minT) { micBuf.shift() }
}

function onMicMessage(m: WorkletMessage): void {
  const t = contentOf(useAudioStore.getState().currentTime)   // транспортный клок, см. onRefMessage
  if (t <= 0) { return }
  if (m.type === 'pitch') {
    const voiced = m.confidence >= 0.5 && m.frequency > 0
    pushMic({
      tContent: t, f0Cents: voiced ? hzToCents(m.frequency) : null, source: voiced ? 'blind' : 'none',
      unconfirmed: false, conf: m.confidence, depth: null, rms: m.rms, octUp: false, kStar: null,
      vetoReason: voiced ? null : 'low-conf', creak: false, residue: false, voiced,
    })
    return
  }
  pushMic({
    tContent: t, f0Cents: null, source: 'none', unconfirmed: false, conf: 0, depth: null,
    rms: 'rms' in m && typeof m.rms === 'number' ? m.rms : 0, octUp: false, kStar: null,
    vetoReason: m.type, creak: false, residue: false, voiced: false,
  })
}

/** Кто писатель. 902 ставит window.__pitchOwner='bridge' до старта своего движка. */
function bridgeOwns(): boolean {
  const w = window as unknown as { __pitchOwner?: string }
  if (w.__pitchOwner === 'bridge') { return true }
  const meta = usePitchVizStore.getState().meta
  return meta?.writer === 'bridge'
}

/** Голос: движок на общем мик-стриме. Стрим уже открыт монитором 902 — разрешение не спрашиваем. */
function ensureMicEngine(): boolean {
  if (bridgeOwns()) { _micEng?.pause(); return false }
  if (_micEng) { return true }
  const src = (window as unknown as {
    __belive?: { micSource?: { acquire?: () => Promise<MediaStream>; release?: () => Promise<void> | void } }
  }).__belive?.micSource
  const ctx = (window as unknown as { __belive?: { pipeline?: { ctx?: AudioContext } } })
    .__belive?.pipeline?.ctx
  if (!src?.acquire || !ctx) { return false }
  void src.acquire().then((stream: MediaStream) => {
    if (_micEng) { return }
    const node = ctx.createMediaStreamSource(stream)
    const eng = createPitchEngine(false, null as unknown as PitchV2Context, 'mic')
    _micEng = eng
    eng.subscribe(onMicMessage)
    void eng.initFromNode(node).catch((err: unknown) => {
      console.warn('[pviz] голос не поднялся:', err)
    })
  }).catch((err: unknown) => {
    console.warn('[pviz] мик-стрим недоступен:', err)
  })
  return true
}

/** Поднять (или перецепить) движок эталона на актуальный tap. */
function ensureRefEngine(): boolean {
  // Чужой писатель: свой движок эталона глушим, данные придят из pitchViz.store.
  if (bridgeOwns()) { _eng?.pause(); return false }
  const tap = ((window as unknown as { __belive?: { pipeline?: { vocalReferenceTap?: AudioNode | null } } })
    .__belive?.pipeline?.vocalReferenceTap) ?? null
  if (!tap) {
    _eng?.pause()
    return false
  }
  if (_eng && _tgt === tap) { return true }
  if (_eng) {
    _tgt = tap
    void _eng.retarget(tap)
    return true
  }
  const eng = createPitchEngine(false, null as unknown as PitchV2Context, 'vocal')
  _eng = eng
  _tgt = tap
  eng.subscribe(onRefMessage)
  void eng.initFromNode(tap).catch((err: unknown) => {
    console.warn('[pviz] эталон стема не поднялся:', err)
  })
  return true
}

/** Ноты, присланные из TON·LAB, → кадры эталона в окне истории. */
function toneFrames(ref: NonNullable<ReturnType<typeof useTonStore.getState>['ref']>, now: number, live: Frame[]): Frame[] {
  if (!ref) { return [] }
  const w0 = now - KEEP_SEC
  const out: Frame[] = []
  for (const n of ref.notes) {
    if (n.t1 < w0 || n.t0 > now) { continue }
    const a = Math.max(n.t0, w0)
    const b = Math.min(n.t1, now)
    for (let t = a; t <= b; t += STEP / SR) {
      out.push({
        tContent: Math.round(t * SR), f0Cents: n.midi * 100, source: 'ref',
        unconfirmed: false, conf: 1, depth: null, rms: 0, octUp: false, kStar: null,
        vetoReason: null, creak: false, residue: false, voiced: true,
      })
    }
  }
  // пустые кадры эталона нужны, чтобы на паузах между нотами были честные швы
  if (out.length > 0 && live.length > 0) {
    const first = out[0].tContent
    const last = out[out.length - 1].tContent
    for (let i = 0; i < live.length; i += 1) {
      const t = live[i].tContent
      if (t < first || t > last) { continue }
      const near = out.some((f) => Math.abs(f.tContent - t) <= STEP)
      if (!near) {
        out.push({ ...out[0], tContent: t, f0Cents: null, source: 'none', conf: 0, voiced: false })
      }
    }
    out.sort((a, b) => a.tContent - b.tContent)
  }
  return out
}

/** Полотно по эталону TON·LAB: эталон целиком + (если есть) живой голос. */
function tonPayload(ref: NonNullable<ReturnType<typeof useTonStore.getState>['ref']>, live: Frame[]): PitchVizData {
  const last = ref.notes.reduce((a, n) => Math.max(a, n.t1), 0)
  return {
    meta: {
      contract: 'v1', stemSha: 'tonlab-reference', analyzerSha: 'pitch.store',
      sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.5,
      unitsSha: 'pitch.store', seamClock: 'tContent', lagFrames: 0,
      draw: { ...DRAW_DEFAULT }, tonRef: true,
    },
    ref: toneFrames(ref, last, live),
    voice: live.length > 0 ? toVoice(live) : [],
    seams: [],
    units: null,
  }
}

/** Живой питч → дорожка голоса. */
function toVoice(live: Frame[]): VoiceFrame[] {
  return live.map((f) => ({
    tContent: f.tContent, f0Cents: f.f0Cents, conf: f.conf, octUp: f.octUp,
    kStar: f.kStar, vetoReason: f.vetoReason, rms: f.rms,
  }))
}

export function useLivePitchFeed(): PitchVizData | null {
  const [data, setData] = useState<PitchVizData | null>(null)
  const framesRef = useRef<Frame[]>([])
  const fpRef = useRef('')

  // Читаем ТОЛЬКО стор 902 (read-only), когда писатель — их бридж.
  useEffect(() => {
    let lastSig = ''
    const pull = (): void => {
      const st = usePitchVizStore.getState()
      if (st.meta?.writer !== 'bridge' && !st.bridge) { return }
      // Бридж владеет, но кадров ещё нет: показываем состояние, а не «макет».
      const sig = `${st.publishedAt}:${_offlineFrames.length}:${_offlineKey}`
      if (st.ref.length === 0 && _offlineFrames.length === 0) {
        if (lastSig !== '' && !st.bridge) { return }
        lastSig = sig
        // Честный ноль: зонд показывает «кадров эталона нет», а не null.
        applyReferenceLine([], requireMeta(st.meta).sr)
        setData({
          meta: { ...requireMeta(st.meta), live: true }, ref: [], voice: [], seams: [], units: null,
          bridge: st.bridge ?? null,
        })
        return
      }
      if (sig === lastSig) { return }
      lastSig = sig
      const t0 = performance.now()
      const meta = requireMeta(st.meta)
      // 702 · 21.11: эталон из бриджа идёт через канон med7nc. Канон не трогаем —
      // адаптер только переводит Frame[] ↔ точки и возвращает те же времена.
      const base = _offlineFrames.length > 0 ? _offlineFrames : (st.ref as Frame[])
      const line = applyReferenceLine(base, meta.sr)
      setData({
        // meta от бриджа: это ЖИВОЙ поток, даже если флага live в ней нет.
        // Без флага «конец данных» скачет вместе с последним кадром и окно дёргается.
        meta: {
          ...meta,
          live: true,
          // fullscreen рисует контур кадрами: порог сегментации должен совпадать
          // с каноном med7nc (600 ¢), иначе линия рвётся на каждом полутоне.
          draw: { ...meta.draw, jumpCents: _offlineFrames.length > 0 ? 600 : meta.draw.jumpCents },
        },
        ref: line.frames,
        voice: st.voice,
        seams: st.seams,
        units: st.units,
        bridge: st.bridge ?? null,
      })
      markReferenceLineFeed('bridge', t0)
    }
    pull()
    const unsub = usePitchVizStore.subscribe(pull)
    return () => { unsub() }
  }, [])

  // 702 · 21.11 · фоновый предрасчёт полного контура стема.
  // Живой бридж держит только 120 с и начинает с нуля после смены трека —
  // поэтому «весь трек» раньше показывал только первые секунды. Здесь мы
  // один раз на трек считаем тот же f0, что использует Dock, и отдаём его
  // как эталонную линию. Работа кусочная и отменяемая.
  useEffect(() => {
    const start = (): void => {
      const url = getVocalsUrl()
      if (!url) { return }
      const trackId = String((useAudioStore.getState() as { trackId?: string | number }).trackId ?? 'none')
      const key = `${trackId}|${url}`
      if (key === _offlineKey) { return }
      _offlineAbort?.abort()
      _offlineKey = key
      _offlineFrames = []
      _offlineProgress = 0
      const ac = new AbortController()
      _offlineAbort = ac
      void analyzeVocalsFrames(url, { chunkSec: 0.25 }, (pct) => {
        _offlineProgress = pct
      }, ac.signal).then((rows) => {
        if (ac.signal.aborted || key !== _offlineKey) { return }
        _offlineFrames = toOfflineFrames(rows)
        _offlineProgress = 100
      }).catch((e: unknown) => {
        if (ac.signal.aborted) { return }
        console.warn('[pviz] offline contour:', String(e).slice(0, 120))
      })
    }
    start()
    const id = window.setInterval(start, 500)
    return () => { window.clearInterval(id); _offlineAbort?.abort() }
  }, [])

  // движок эталона: поднимаем сразу и перепроверяем, пока стем не отдал tap
  useEffect(() => {
    ensureRefEngine()
    // диагностика для приёмки: видно, поднялся ли движок на стеме и сколько кадров он дал
    if (new URLSearchParams(window.location.search).has('s702')) {
      ;(window as unknown as Record<string, unknown>).__pvizStore = usePitchVizStore
      const summarize = (buf: readonly Frame[]): { frames: number; voiced: number; confMed: number } => ({
        frames: buf.length,
        voiced: buf.filter((f) => f.f0Cents !== null).length,
        confMed: medConf(buf as Frame[]),
      })
      const summarizeTimes = (buf: readonly Frame[], sr: number) => {
        const rows = buf.filter((f) => f.f0Cents !== null).map((f) => f.tContent / sr)
        if (rows.length === 0) { return { minSec: null, maxSec: null, buckets: {} as Record<string, number> } }
        const buckets: Record<string, number> = {}
        for (const t of rows) {
          const k = `${Math.floor(t / 10) * 10}-${Math.floor(t / 10) * 10 + 10}`
          buckets[k] = (buckets[k] ?? 0) + 1
        }
        return {
          minSec: +Math.min(...rows).toFixed(2),
          maxSec: +Math.max(...rows).toFixed(2),
          buckets,
        }
      }
      ;(window as unknown as Record<string, unknown>).__pvizFeed = {
        owner: () => (bridgeOwns() ? 'bridge' : 'visual'),
        tap: () => _tgt !== null,
        engine: () => _eng !== null,
        mic: () => _micEng !== null,
        // Бридж владеет — локальный движок на паузе, поэтому refBuf честно пуст.
        // Приёмка смотрит СТОР, а не локальный буфер (иначе «frames: 0» вводит в заблуждение).
        ref: () => (bridgeOwns()
          ? summarize(usePitchVizStore.getState().ref)
          : summarize(refBuf)),
        localRef: () => summarize(refBuf),
        voice: () => summarize(micBuf),
        // Одна команда вместо трёх: DevTools при multifile-paste показывает только последний результат.
        probe: () => {
          const st = usePitchVizStore.getState()
          return {
            owner: bridgeOwns() ? 'bridge' : 'visual',
            tap: _tgt !== null,
            engine: _eng !== null,
            mic: _micEng !== null,
            bridge: st.bridge ?? null,
            storeRef: summarize(st.ref),
            shownRef: summarize(_offlineFrames.length > 0 ? _offlineFrames : st.ref),
            offline: { frames: _offlineFrames.length, voiced: _offlineFrames.filter((f) => f.f0Cents !== null).length, progress: _offlineProgress, key: _offlineKey },
            time: summarizeTimes(st.ref, requireMeta(st.meta).sr),
            shownTime: summarizeTimes(_offlineFrames.length > 0 ? _offlineFrames : st.ref, requireMeta(st.meta).sr),
            localRef: summarize(refBuf),
            voice: summarize(micBuf),
            line: lastReferenceLineStats(),
          }
        },
      }
    }
    ensureMicEngine()
    let tries = 0
    const id = window.setInterval(() => {
      tries += 1
      const refOk = ensureRefEngine()
      const micOk = ensureMicEngine()
      if ((refOk && micOk) || tries > 40) { window.clearInterval(id) }
    }, 500)
    const onState = (e: Event): void => {
      const d = (e as CustomEvent<{ isPlaying?: boolean }>).detail
      if (d?.isPlaying) { _eng?.resume(); _micEng?.resume() } else { _eng?.pause(); _micEng?.pause() }
    }
    window.addEventListener('playback-state-changed', onState)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('playback-state-changed', onState)
      // движок не глушим: он общий на приложение (см. комментарий выше)
    }
  }, [])

  useEffect(() => {
    const tick = (): void => {
      const p = usePitchStore.getState()
      const now = useAudioStore.getState().currentTime
      const tonRef = useTonStore.getState().ref
      // транспорт стоит — кадры не пишем (иначе на паузе «плывёт»), но эталон
      // из TON·LAB показываем сразу: стенд должен работать до нажатия Play
      if (!Number.isFinite(now) || now <= 0) {
        if (tonRef) {
          const fp = `ton:0:${tonRef.notes.length}`
          if (fp !== fpRef.current) { fpRef.current = fp; setData(tonPayload(tonRef, [])) }
        }
        return
      }

      const voiced = p.isSinging && p.midi !== null && p.confidence >= 0.5
      const cents = voiced && p.midi !== null ? p.midi * 100 + (p.cents || 0) : null

      const buf = micBuf.length >= 3 ? micBuf : framesRef.current
      const tContent = Math.round(now * SR)
      const last = buf[buf.length - 1]
      // на том же тике времени — обновляем кадр, а не плодим дубли
      const frame: Frame = {
        tContent,
        f0Cents: cents,
        source: voiced ? 'blind' : 'none',
        unconfirmed: false,
        conf: p.confidence || 0,
        depth: null,
        rms: 0,
        octUp: false,
        kStar: null,
        vetoReason: voiced ? null : 'no-voice',
        creak: false,
        residue: false,
      }
      if (last && last.tContent === tContent) { buf[buf.length - 1] = frame }
      else { buf.push(frame) }

      // обрезаем историю
      const minT = Math.round((now - KEEP_SEC) * SR)
      while (buf.length > 0 && buf[0].tContent < minT) { buf.shift() }

      const voiceVoiced = buf.filter((f) => f.f0Cents !== null).length
      const refVoiced = refBuf.filter((f) => f.f0Cents !== null).length

      // 1) эталон TON·LAB — его выбрал человек, он и главный
      if (tonRef) {
        const refFrames = toneFrames(tonRef, now, buf)
        const fp = `ton:${tonRef.notes.length}:${voiceVoiced}`
        if (fp === fpRef.current) { return }
        fpRef.current = fp
        setData(tonPayload(tonRef, buf))
        void refFrames
        return
      }

      // 2) эталон вокального стема: трек играет → контур есть, даже если не поёшь
      if (refVoiced >= 3) {
        const fp = `stem:${refBuf.length}:${refVoiced}:${voiceVoiced}`
        if (fp === fpRef.current) { return }
        fpRef.current = fp
        const t0 = performance.now()
        const base = _offlineFrames.length > 0 ? _offlineFrames : refBuf
        const line = applyReferenceLine(base, SR)
        setData({
          meta: {
            contract: 'v1', stemSha: 'vocal-stem-tap', analyzerSha: 'pitch-engine/YIN/med7nc',
            sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.3,
            unitsSha: null, seamClock: 'tContent', lagFrames: 0,
            draw: { ...DRAW_DEFAULT }, stemRef: true, live: true,
          },
          ref: line.frames,
          // пустая мик-дорожка не выдаётся за голос: иначе бейдж обещает «+ голос»,
          // которого нет (микрофон молчит, а кадры-заглушки есть)
          voice: voiceVoiced > 0 ? toVoice(buf) : [],
          seams: [],
          units: null,
        })
        markReferenceLineFeed('stem', t0)
        return
      }

      // 3) без эталона: то, что слышит микрофон, — единственная дорожка (честный blind)
      if (buf.length > 2 && voiceVoiced >= 3) {
        const fp = `mic:${voiceVoiced}`
        if (fp === fpRef.current) { return }
        fpRef.current = fp
        setData({
          meta: {
            contract: 'v1', stemSha: 'live-vocal-tap', analyzerSha: 'pitch.store',
            sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.5,
            unitsSha: 'pitch.store', seamClock: 'tContent', lagFrames: 0,
            draw: { ...DRAW_DEFAULT }, live: true,
          },
          ref: buf.map((f) => ({ ...f, source: f.f0Cents === null ? 'none' : 'blind' })),
          voice: [],
          seams: [],
          units: null,
        })
      }
    }

    tick()
    const id = window.setInterval(tick, POLL_MS)
    return () => { window.clearInterval(id) }
  }, [])

  return data
}
=== END FILE ===

=== FILE: src/sandbox702/upcoming-notes.ts (excerpt: 285-300, 480-500, 630-715) ===
type Frame = { timeSec: number; midi: number | null; depth: number; amb: number };

/**
 * 902: стабилизация кадров перед склейкой в ноты.
 * На рыке (Бридж «From the Inside») оценка высоты прыгает каждый кадр, и без
 * этого шага одна нота рвётся на десятки обрывков, которые съедает minLenSec.
 *  - медиана по 5 кадрам убирает одиночные выбросы;
 *  - дыры до 2 кадров закрываются: короткий провал не рвёт ноту пополам.
 */
export function stabilizeFrames<T extends { timeSec: number; midi: number | null; depth: number; amb: number }>(
  frames: T[],
): T[] {
  const out = frames.map(f => ({ ...f }));
  // 1) медиана midi по окну ±2 (только голосовые кадры)
  const mids = out.map(f => f.midi);
  for (let i = 0; i < out.length; i++) {
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): Generator<Frame> {
  const frameSize = opts.frameSize ?? 2048;
  const hopSize = opts.hopSize ?? 1024;
  for (let off = 0; off + frameSize <= pcm.length; off += hopSize) {
    const frame = pcm.subarray(off, off + frameSize);
    const { midi, depth, amb } = detectFrameMidi(frame, sampleRate, opts);
    // 902 · фикс по брифу с 702/Гвен: метка кадра = ЦЕНТР содержимого, не начало.
    // Раньше начало давало систематический сдвиг ~23 мс (half-hop) относительно живого окна.
    yield { timeSec: (off + frameSize / 2) / sampleRate, midi, depth, amb };
  }
}

/** Синхронный разбор — для тестов и для коротких фрагментов. */
export function analyzePcm(
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): VocalNote[] {
 * живой бридж за 120 с. Функция отдаёт сырые кадры frameStream без
 * сегментации — ровно тот же детектор, но с абсолютными секундами трека.
 * Работа кусочная и отменяемая: главный поток не блокируется.
 */
export async function analyzeVocalsFrames(
  url: string,
  opts: AnalyzeOptions = {},
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<Frame[]> {
  const cached = vocalsFrameCache.get(url);
  if (cached) {onProgress?.(100); return cached;}
  const dec = await decodeVocals(url, opts);
  if (!dec) {return [];}
  const frames: Frame[] = [];
  const hop = opts.hopSize ?? 1024;
  const chunkFrames = Math.max(8, Math.round((opts.chunkSec ?? 0.25) * dec.sampleRate / hop));
  let inChunk = 0;
  for (const f of frameStream(dec.pcm, dec.sampleRate, opts)) {
    if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
    frames.push(f);
    if (++inChunk >= chunkFrames) {
      inChunk = 0;
      const total = dec.pcm.length / dec.sampleRate;
      onProgress?.(total > 0 ? Math.min(99, (f.timeSec / total) * 100) : 0);
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
  }
  if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
  onProgress?.(100);
  vocalsFrameCache.set(url, frames);
  return frames;
}

export function clearVocalsFramesCache(url?: string): void {
  if (url) {vocalsFrameCache.delete(url);} else {vocalsFrameCache.clear();}
}

/**
 * Браузерная обёртка: fetch blob URL → decode → (кусочно) analyze.
 * Результат кладётся в кэш по URL; отмена — через signal.
 */
export async function analyzeVocalsUrl(
  url: string,
  opts: AnalyzeOptions = {},
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<VocalNote[]> {
  const cached = vocalsCache.get(url);
  if (cached) {onProgress?.(100); return cached;}

  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const Ctx = window.OfflineAudioContext
    || (window as any).webkitOfflineAudioContext;
  if (!Ctx) {return [];}
  // 902: длина контекста — в КАДРАХ и минимальная; decodeAudioData сам знает
  // длину файла. Раньше сюда передавался buf.byteLength (байты) — мусор.
  const ctx = new Ctx(1, 1, opts.sampleRate ?? 48000) as OfflineAudioContext;
  const audio = await ctx.decodeAudioData(buf);
  if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
  const pcm = audio.getChannelData(0);
  const notes = await analyzePcmChunked(pcm, audio.sampleRate, opts, onProgress, signal);
  vocalsCache.set(url, notes);
  return notes;
}

/**
 * Контракт blob-URL вокального стема. Основной источник — `trackUrls`
 * (публикует `src/boot/aetherBoot.ts` через `publishTrackUrls`), затем фасад
 * (кэш стемов), затем прямой стем в пайплайне. «Не установлено» — null.
 */
export function getVocalsUrl(): string | null {
  if (typeof window === 'undefined') {return null;}
  const w = window as any;
  const candidates = [
    w.__belive?.trackUrls?.vocalsUrl,
    w.__belive?.hybridEngine?.vocalsUrl,
    w.__belive?.pipeline?.vocalsUrl,
  ];
  for (const c of candidates) {
    if (typeof c === 'string' && c.length > 0) {return c;}
  }
  return null;
}
=== END FILE ===

