# ГВЕН_2 · 5 ФАЙЛОВ КОДА (ПОЛНЫЕ ТЕКСТЫ) · 2026-12-19

**От:** 702_1 через OWNER · **Кому:** Гвен_2 · **HEAD:** `b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7` (branch `pitch-solutions-2026-12-10`).

**Статус:** read-only; код не менялся; полные тексты приведены как есть из рабочего дерева (dirty-состояние на HEAD). SHA-256 каждого файла указан перед текстом. Для сверки [Д]/[Г]-утверждений.

| файл | SHA-256 | строк | роль |
|---|---|---|---|
| `src/sandbox702/pitchline/f1-source.ts` | `76a67a6bc29437d726f84bc0a7e2fb53578e7c78ee49305209c6d67b9349890a` | 193 | F1 source: ensureF1Source, F1_ALGORITHM_VERSION, f1SourceKey, buildF1Source |
| `src/sandbox702/upcoming-notes.ts` | `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` | 966 | detector: analyzeVocalsFrames, decodeVocals, stabilizeFrames, optsKey, analyzeOptionsKey, suppressOctaveSpikesDelete |
| `src/sandbox702/pitchline/buildContour.ts` | `6aad1aac756d01227d6acb11c9b005061f0327560131b549128bcccff249ee46` | 168 | buildContour segments/notes |
| `src/sandbox702/pitchline/f1-precompute.service.ts` | `b01a2a2c31bbe9c3f033bed2a9055f2027e2f5a4e8136897973ce6680938a446` | 272 | precompute service, lastKey, cache integration |
| `src/sandbox702/pitchline/f1-persistent-cache.ts` | `5eb4228111ddc384f00eeb6989facc34eb88106a55466ae49c8fe92d01c92b9b` | 180 | persistent cache, buildF1CacheKey, algorithmVersion, identity |

## `src/sandbox702/pitchline/f1-source.ts`

SHA-256: `76a67a6bc29437d726f84bc0a7e2fb53578e7c78ee49305209c6d67b9349890a` · роль: F1 source: ensureF1Source, F1_ALGORITHM_VERSION, f1SourceKey, buildF1Source

```ts
import {
  analyzeVocalsFrames,
  decodeVocals,
  stabilizeFrames,
  analyzeOptionsKey,
  type AnalyzeOptions,
} from '../upcoming-notes'
import type { Contour, Frame, Params } from './contract'
import { buildContour } from './buildContour'
import { DEV_DIAGNOSTICS, diagnosticValue } from './dev-diagnostics'
import { readAbVariant, variantContourParams, type AbVariant } from './ab-variant'

/** Bump when detector, preprocessing or contour rules change; this invalidates persistent F1 cache. */
export const F1_ALGORITHM_VERSION = 'f1-v2-2026-12-11-ab'

/**Detector rows before the F1 adapter. No octave classifier, no display smoothing. */
export interface F1Row {
  timeSec: number
  midi: number | null
  midiF?: number
  depth: number
  amb: number
  rms?: number
  octFolded?: boolean
}

export interface F1Identity {
  trackId: string
  url: string
  optionsKey: string
  sampleRateHz: number
  hopSamples: number
  frameSize: number
  generation: number
  /** C-06: происхождение контура на runtime-границе. */
  contentHash?: string
  algorithmVersion?: string
}

export interface F1Source {
  identity: F1Identity
  frames: readonly Frame[]
  contour: Contour
}

/**Typed F1 reference for the single primary PitchCanvas painter. */
export interface F1ReferenceInput {
  contour: Contour
  identity: F1Identity
}

/**Convert seconds to the real decoded sample clock. Center-of-frame is preserved. */
export function f1SampleClock(timeSec: number, sampleRateHz: number): number {
  return Math.round(timeSec * sampleRateHz)
}

/**Rows -> F1 frames. midiF is authoritative; no quantisation, no octave repair. */
export function f1RowsToFrames(rows: readonly F1Row[], sampleRateHz: number): Frame[] {
  return rows.map((r) => {
    const voiced = r.midi !== null
    const cents = voiced ? ((r.midiF ?? r.midi) as number) * 100 : null
    return {
      tContent: f1SampleClock(r.timeSec, sampleRateHz),
      f0Cents: cents,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
      depth: r.depth,
      rms: r.rms ?? 0,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'no-ref',
      creak: false,
      residue: false,
      voiced,
    }
  })
}

/**F1 params derived from the measured hop, never from a rounded ms clock. */
export function f1Params(sampleRateHz: number, hopSamples: number): Params {
  const hopSec = hopSamples / sampleRateHz
  const hopMs = hopSec * 1000
  return {
    sampleRateHz,
    hopSamples,
    confFloor: 0.12,
    lineConfFloor: 0.5,
    jumpCents: 300,
    confirmFrames: 2,
    gapBreakMs: hopMs * 1.5,
    minNoteMs: hopMs * 6,
    windowMs: hopMs * 7,
    depthScale: 1,
    transitionMs: 0,
  }
}

export function buildF1Source(
  rows: readonly F1Row[],
  identity: F1Identity,
  params?: Params,
): F1Source {
  const frames = f1RowsToFrames(rows, identity.sampleRateHz)
  return {
    identity,
    frames,
    contour: buildContour(frames, params ?? f1Params(identity.sampleRateHz, identity.hopSamples)),
  }
}

/** F1 cache key: one generation, one option set, one A/B variant. */
export function f1SourceKey(args: {
  trackId: string
  generation: number
  url: string
  optionsKey: string
  abVariant: AbVariant
}): string {
  return `${args.trackId}|${args.generation}|${args.url}|${args.optionsKey}|var:${args.abVariant}`
}

interface F1CacheEntry {
  key: string
  source: F1Source
}

let f1Cache: F1CacheEntry | null = null

/**
 * One contour per generation. Stale generation always wins: a new track
 * invalidates the cached contour instead of drawing two references.
 */
export async function ensureF1Source(args: {
  url: string
  trackId: string
  generation: number
  opts?: AnalyzeOptions
  signal?: AbortSignal
  onProgress?: (pct: number) => void
}): Promise<F1Source | null> {
  const opts: AnalyzeOptions = {
    octMode: 'off',
    ...(args.opts ?? {}),
    octaveDipLift: false,
  }
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const abVariant = readAbVariant(DEV_DIAGNOSTICS, params)
  const octModeRaw = diagnosticValue(DEV_DIAGNOSTICS, params, 'octmode')
  if (octModeRaw === 'fundamental' || octModeRaw === 'off') {
    opts.octMode = octModeRaw
  }
  const optionsKey = analyzeOptionsKey(opts)
  const key = f1SourceKey({
    trackId: args.trackId,
    generation: args.generation,
    url: args.url,
    optionsKey,
    abVariant,
  })
  if (f1Cache && f1Cache.key === key) return f1Cache.source

  const dec = await decodeVocals(args.url, opts)
  if (!dec || args.signal?.aborted) return null
  const raw = await analyzeVocalsFrames(args.url, opts, args.onProgress, args.signal)
  if (args.signal?.aborted) return null

  // product path: stabilize only. Classifier and display smoothing stay diagnostics.
  const stabilized = stabilizeFrames(raw as F1Row[], { octaveDipLift: false })
  const frameSize = opts.frameSize ?? 2048
  const hopSamples = opts.hopSize ?? 1024
  const contourParams = variantContourParams(f1Params(dec.sampleRate, hopSamples), abVariant)
  const identity: F1Identity = {
    trackId: args.trackId,
    url: args.url,
    optionsKey,
    sampleRateHz: dec.sampleRate,
    hopSamples,
    frameSize,
    generation: args.generation,
  }
  const source = buildF1Source(stabilized, identity, contourParams)
  f1Cache = { key, source }
  return source
}

export function clearF1Source(): void {
  f1Cache = null
}

export function toF1ReferenceInput(source: F1Source): F1ReferenceInput {
  return { contour: source.contour, identity: source.identity }
}

```

## `src/sandbox702/upcoming-notes.ts`

SHA-256: `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` · роль: detector: analyzeVocalsFrames, decodeVocals, stabilizeFrames, optsKey, analyzeOptionsKey, suppressOctaveSpikesDelete

```ts
/**
 * 702 · Ф1.3 · предстоящие ноты из вокального стема (16.11).
 * 902 · правка 16.11 13:xx — разбор больше не блокирует главный поток.
 *
 * Идея: у приложения есть blob-URL эталонного вокального стема. Если
 * проанализировать его ЗАРАНЕЕ (offline), мы знаем ноты раньше, чем их споёт
 * певец ⇒ piano-roll показывает их СПРАВА от маркера, и певец готовится,
 * а не видит только факт пения.
 *
 * Чистый модуль: decode + frame-wise CMND/YIN + midi + слияние в сегменты.
 * Никакого DOM, никаких правок FROZEN. Только под ?s702=1.
 *
 * Что изменено 902 по слову Босса 16.11:
 *  - `analyzePcmChunked` режет работу на куски ~2 с звука с уступанием
 *    событийному циклу: было 6.3 с блокировки вкладки на 3-минутный трек,
 *    стало ~70 мс на кусок и живой UI;
 *  - кэш по URL (повторный трек не разбирается заново);
 *  - `getVocalsUrl` знает больше одного источника контракта;
 *  - OfflineAudioContext больше не создаётся длиной «в байтах».
 */

import { computeCmnd, parabolicTau, rms } from './pitch/yin-core';
import { applyOctaveEvidence } from './pitch/octave-evidence';
import { applySubharmonicLift } from './pitch/subharmonic-lift';
import { descentByPeriodGain } from './pitch/period-gain';
import { fundamentalAbsent, type ResidueMode } from './pitch/odd-comb';

export interface VocalNote {
  /** секунды от начала стема */
  startSec: number;
  endSec: number;
  midi: number;
  note: string;
  depth: number;
  /**
   * 0 — периодичность сильная, 1 — слабая (дефицит периодичности).
   * Слово Босса 16.11: «расщеп» — сленг для расщепления/дисторшна, в коде и UI так нельзя.
   * Каноническое имя — `aperiodicity` (см. Карта №4 Соннета §4.4).
   */
  aperiodicity?: number;
  /** @deprecated используй `aperiodicity` (оставлено для старых данных и note-score). */
  split?: number;
  /** второй провал / первый: 1.0 = два равных кандидата. */
  amb?: number;
}

export interface AnalyzeOptions {
  sampleRate?: number;
  /** минимальная длина ноты для данных (секунды); короче — weak, в скоринг не идёт */
  minLenSec?: number;
  /** гистерезис сегментации, центы (по умолчанию 70) */
  hystCents?: number;
  confirmFrames?: number;
  bridgeFrames?: number;
  /** старый путь сегментации (равенство midi) — только для сравнения */
  legacySegmentation?: boolean;
  /** оставить изолированные октавные спайки (для A/B и отладки); по умолчанию гасим */
  keepSpikes?: boolean;
  /** 702 experimental: lift a short two-octave dip to the middle octave (?octlift=1). */
  octaveDipLift?: boolean;
  /**
   * 902 · Ф2-d · режим октавной защиты в кадре (правка по письму Гвен 17.11):
   *  - `off`      — как было;
   *  - `shorten`  — предложение Гвен: если τ/2 тоже период (по CMND), брать τ/2;
   *  - `lengthen` — симметрично: если 2τ тоже период, брать 2τ (наш случай «уехали вверх»);
   *  - `both`     — оценить τ/2, τ, 2τ и выбрать лучший по правилу «период, а не обертон».
   */
  octMode?: 'off' | 'shorten' | 'lengthen' | 'both' | 'fundamental';
  /** A/B-кандидат: предпочесть 2τ, если у кандидата есть 2-я и 3-я гармоники. */
  preferHarmonicOctave?: boolean;
  /**
   * 01.12 · root predicate for the lengthen branch. `legacy` (default) is
   * byte-for-byte the old rectangular-window residue test; `both` is the
   * Hann + local-prominence gate (Gwen_iss_2 round 3).
   */
  residueMode?: ResidueMode;
  /**
   * 01.12 · метка «октава этого кадра установлена детектором» (ответ Гвен_исс_2,
   * раунд 2, E1/H4). Замер E1: в припевах BTH `both` даёт призрак в сырых кадрах
   * 2.1 %, после классификатора 0 %, но на ВИДИМОМ пути 79.4 % — призрак
   * воссоздаёт развёртка `smoothDisplayRows`, заякориваясь на историческую
   * высоту. Метка говорит развёртке: «не переустанавливай октаву этого кадра».
   *  - `off`     (по умолчанию) — поведение байт-в-байт прежнее;
   *  - `verdict` — метка на каждом кадре, где октавный блок вынес решение;
   *  - `moved`   — метка только на кадрах, где блок реально сдвинул высоту.
   */
  octProvenMode?: 'off' | 'verdict' | 'moved';
  /**
   * 01.12 · отдать наружу выбранный лаг ДО ветки спуска (для замера `gain`).
   * Аддитивное поле только при `true`: без него форма кадра прежняя.
   */
  octDebug?: boolean;
  /** допуск, при котором соседний по октаве лаг считается «тоже периодом» (0.15 по умолчанию) */
  octMargin?: number;
  /** Допуск к самому глубокому провалу (как tolerance окна). */
  tolerance?: number;
  /** Минимальная длина ноты для ПОКАЗА; влияет на сегментацию и его cache identity. */
  displayMinLenSec?: number;
  frameSize?: number;
  hopSize?: number;
  minRms?: number;
  maxDepth?: number;
  /** Сколько секунд звука обрабатывать за один кусок (по умолчанию 2). */
  chunkSec?: number;
  /**
   * 902 · 01.12 · экспериментальный пост-слой октавного доказательства
   * (ответ Gwen_iss_2, T1-D; `pitch/octave-evidence.ts`). По умолчанию ВЫКЛЮЧЕН:
   * без флага путь байт-в-байт прежний. Включается `?oct=1` в песке.
   */
  octaveEvidence?: boolean;
  /** порог prominence для слоя D (по умолчанию PI_DEFAULT из octave-evidence) */
  octEvidencePi?: number;
  /** полуширина окна поддержки в кадрах (по умолчанию 8) */
  octEvidenceWindow?: number;
  /**
   * Центр_72 · 01.12 · CHORUS-OCTAVE З2: пост-слой подъёма субгармоники. По умолчанию
   * ВЫКЛЮЧЕН — без флага путь байт-в-байт прежний. Включается `?sublift=1` в песке.
   * Подъём только вверх, ровно на октаву, решение по кадру без состояния.
   */
  subharmonicLift?: boolean;
  /** порог rC для слоя subharmonicLift (по умолчанию THETA_DEFAULT = 0.02) */
  subLiftTheta?: number;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function midiToName(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

/** Чистое преобразование списка кадров → сегменты нот (без аудио). */
export function framesToNotes(
  frames: Array<{ timeSec: number; midi: number | null; depth: number; amb?: number }>,
  minLenSec = 0.10,
): VocalNote[] {
  type Acc = { note: VocalNote; depthSum: number; n: number; ambMax: number };
  const acc: Acc[] = [];
  let cur: Acc | null = null;
  for (const f of frames) {
    if (f.midi === null) {cur = null; continue;}
    if (cur && cur.note.midi === f.midi) {
      cur.note.endSec = f.timeSec;
      cur.depthSum += f.depth;
      cur.n++;
      cur.ambMax = Math.max(cur.ambMax, f.amb ?? 0);
    } else {
      const note: VocalNote = {
        startSec: f.timeSec,
        endSec: f.timeSec,
        midi: f.midi,
        note: midiToName(f.midi),
        depth: f.depth,
      };
      cur = { note, depthSum: f.depth, n: 1, ambMax: f.amb ?? 0 };
      acc.push(cur);
    }
  }
  const out: VocalNote[] = [];
  for (const a of acc) {
    // Центр_72 · Правка B: length is n frames of SOUND, not n-1 label gaps.
    const span = a.note.endSec - a.note.startSec;
    const step = a.n > 1 ? span / (a.n - 1) : 0.02322;
    const dur = span + step;
    if (dur < minLenSec) {continue;}
    const depth = a.depthSum / a.n;
    const amb = a.ambMax;
    a.note.depth = depth;
    a.note.amb = amb;
    // 902: расщеп считаем по ГЛУБИНЕ провала (это то же, что сравнивает окно
    // с θ_win): до 0.15 — чистая нота, к 0.8 — «ноту определить нельзя».
    // «amb» (второй провал / первый) на живом голосе почти всегда ≥1, поэтому
    // как индикатор не годится — оставлен только как исследовательское поле.
    const depthScore = Math.min(1, Math.max(0, (depth - 0.15) / 0.65));
    a.note.aperiodicity = +depthScore.toFixed(3);
    a.note.split = a.note.aperiodicity; // deprecated-алиас, убрать после перехода note-score
    out.push(a.note);
  }
  return out;
}

/**
 * Найти fundamental кадра по CMND (D-17-B канон песка).
 *
 * 902: берём ПЕРВЫЙ локальный минимум ниже порога (правило YIN), а не самый
 * глубокий по всему диапазону. Иначе чистый тон даёт провалы на каждом кратном
 * периоде, и самый глубокий оказывается на октаву-две НИЖЕ голоса — предстоящие
 * ноты показывались бы не в той октаве.
 */

/** 902 · энергия на частоте (Гёрцель). Нужна для теста «основного тона физически нет». */
function energyAt(frame: Float32Array, sampleRate: number, hz: number): number {
  if (!(hz > 20) || hz > sampleRate / 2.2) {return 0;}
  const w = (2 * Math.PI * hz) / sampleRate;
  const c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < frame.length; i++) {
    const s0 = frame[i] + c * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length;
}

export function detectFrameMidi(
  frame: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): { midi: number | null; midiF?: number; rms?: number; depth: number; amb: number; octFlag?: 0 | 1 | 2; octProven?: boolean; tauPick?: number } {
  const minRms = opts.minRms ?? 0.012;
  // 902: порог согласован с окном (θ_win), а не отдельные «0.2».
  // При 0.2 рычащие участки (Бридж: медиана depth 0.44–0.53) давали НОЛЬ нот,
  // хотя живое окно при θ=1.3 те же кадры показывало — отсюда «предстоящих нет,
  // а настоящие отрабатываются».
  const maxDepth = opts.maxDepth ?? 0.8;
  // Пич_з · 29.11: rms выпускается наружу (аддитивно, как midiF) — офлайн-преком
  // раньше нёс rms=0, и огибающая Ф3 от таких кадров была плоской.
  const frameRms = rms(frame);
  if (frameRms < minRms) {return { midi: null, rms: frameRms, depth: 1, amb: 0, octFlag: 0 };}

  // Голос C2–C6: 65..1050 Гц ⇒ tau от sr/1050 до sr/65
  const tauMax = Math.min(Math.floor(sampleRate / 65), frame.length - 2);
  const tauMin = Math.max(2, Math.floor(sampleRate / 1050));
  const { cmnd } = computeCmnd(frame, tauMax, tauMin);

  // Выбор периода = как в окне песка (`pickWindowV2`): берём ПЕРВЫЙ локальный
  // минимум, который не глупее самого глубокого более чем на `tolerance`.
  // - «самый глубокий» без допуска на рыке уезжает на субгармонику (октава вниз);
  // - «первый ниже порога» при высоком пороге (0.8) цепляет мелкие дипы на
  //   высоких частотах (нота уезжает вверх) — отсюда допуск к минимуму.
  let depthMin = Infinity;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < depthMin) {depthMin = cmnd[t];}
  }
  const tolerance = opts.tolerance ?? 0.10;
  let picked: { tau: number; depth: number } | null = null;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1]) {
      if (cmnd[t] <= depthMin + tolerance && cmnd[t] < maxDepth) {picked = { tau: t, depth: cmnd[t] }; break;}
    }
  }
  // A/B-кандидат: если ТЕКУЩАЯ высота выглядит гармоникой (сильна 1.5f, слаба f/2),
  // а на 2τ глубина не хуже допуска — берём 2τ как истинный период. Тот же
  // критерий, что в ветке lengthen (:341), но применённый в свою сторону.
  if ((opts.preferHarmonicOctave ?? true) && picked && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
    const fa = fundamentalAbsent(frame, sampleRate, sampleRate / picked.tau, 'both');
    if (fa.absent) {picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };}
  }
  // исследовательское: второй по глубине локальный минимум, отстоящий от пика
  let secondDepth = 1;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1] && picked && Math.abs(t - picked.tau) > 3) {
      if (cmnd[t] < secondDepth) {secondDepth = cmnd[t];}
    }
  }
  /* ── 902 · Ф2-d · октавная защита в кадре ──
   * Октавная ошибка = выбранный лаг в 2 раза больше (или меньше) истинного периода
   * ТОЙ ЖЕ волны. Проверяем соседние по октаве лаги прямо по CMND: если там тоже
   * провал, вопрос решается по правилу, а не по соседним нотам (соседи убивают
   * настоящие форшлаги — замерено Гвен, письмо 2117). */
  let octFlag: 0 | 1 | 2 = 0;
  /** лаг перед веткой спуска — только для замера gain, в кадр уходит при octDebug */
  let tauPreLengthen: number | null = null;
  const OCT_MARGIN = opts.octMargin ?? 0.15;
  /* 01.12 · РЕШЕНИЕ ПО ЗАМЕРУ: октавная защита по умолчанию ВЫКЛЮЧЕНА.
   *
   * Было `?? 'both'` с 17.11, калибровано числом нот на одном скриме. Канон C1
   * на 5 певческих треках (2099 эталонных нот) даёт другой ответ:
   *   octMode=off      1053 точно / 18 ниже / 130 выше   (recall 0.5017)
   *   octMode=shorten  1038 /  6 / 165
   *   octMode=both     1030 / 67 / 137
   * То есть защита целиком убыточна: −23 точных, +49 ниже, +7 выше.
   * Покадрово спуск ошибочен в 75 % случаев (1222 ложных на 408 верных), и ни один
   * из четырёх гейтов (residue, odd, curvature, period-gain) не поднял точность
   * спуска выше 0.41 при планке 0.6667 — см. ROUND5-RESULT.md.
   *
   * `?octmode=both` в песке и явная опция в коде возвращают прежнее поведение —
   * для A/B и для класса съеденной основной, когда появится событийный режим. */
  const octMode = opts.octMode ?? 'off';
  /* 01.12 · «сырой» выбранный лаг — до всех октавных ветвей. При octMode='off'
   * других присваиваний не будет, поэтому он же уходит наружу как tauPick.
   * Нужно для замера cmnd[τ] против cmnd[2τ] на 84 нотах октавой выше. */
  if (picked) {tauPreLengthen = picked.tau;}
  if (picked && octMode !== 'off') {
    const evalLag = (lag: number): number | null => {
      const h = Math.round(lag);
      if (h <= tauMin + 1 || h >= tauMax) {return null;}
      let hm = h;
      for (let t = Math.max(tauMin + 1, h - 2); t <= Math.min(tauMax - 1, h + 2); t++) {
        if (cmnd[t] < cmnd[hm]) {hm = t;}
      }
      return isFinite(cmnd[hm]) ? hm : null;
    };
    const consider = (lag: number): { tau: number; depth: number } | null => {
      const h = evalLag(lag);
      if (h === null) {return null;}
      const d = cmnd[h];
      // «тоже период»: провал не хуже выбранного больше, чем на OCT_MARGIN, и это не шум
      if (d <= cmnd[picked!.tau] + OCT_MARGIN && d < maxDepth) {return { tau: h, depth: d };}
      return null;
    };
    /* 902 · Ф2-e · «сначала фундамент, потом гипотеза» (аналитика Гвен 17.11):
     * гипотезное окно с выбором минимума по семейству {½τ, τ, 2τ} само порождает алиасы —
     * HIT выдаётся для любого ρ ∈ ½ℕ (квинта +702 ¢, октава, +1587, +1902, +2400).
     * Правильный порядок: сперва найти ФУНДАМЕНТАЛЬНЫЙ лаг спуском по субкратным
     * (/2 /3 /5 /7 — деления на 2 недостаточно: квинта требует /3), гипотезу применять потом.
     * Здесь реализован только шаг 1 — он же лечит октавные спайки без знания эталона. */
    if (octMode === 'fundamental') {
      /* 01.12 · ФИКС НАПРАВЛЕНИЯ + УСЛОВИЕ ОСТАНОВКИ (нашёл 702 по коду, подтвердил Гвен_исс_2).
       * Было `picked.tau / pDiv` — КОРОЧЕ лаг, то есть ВЫШЕ частота: режим с именем
       * `fundamental` искал гармоники. Субкратная частота f/k — это ДЛИННЕЕ лаг k·τ.
       * Но одного умножения мало: у периодического сигнала периодом является ЛЮБОЕ
       * кратное, и каскад уезжает на две октавы (замер: чистая C4 261.63 → 36).
       * Поэтому шаг делается только при СТРОГОМ выигрыше периода (gain ≥ δ) и только
       * один: тот же критерий, что у спуска, и та же арифметика CMND, без новых зондов.
       * Канарейки после фикса: скрим 740 → 66 (спуск), чистая C4 → 60 (стоит),
       * missing fundamental 196 → 55 (стоит, ложного спуска нет). */
      // P0: спуск ограничен [2,3] — ÷5/÷7 арифметически невозможны.
      // Гармоническое подтверждение кандидата проектируется отдельно (001).
      const best = descentByPeriodGain(cmnd, picked.tau, sampleRate, [2, 3])
      if (best) {
        const h = Math.round(picked.tau * best.k)
        if (h > tauMin + 1 && h < tauMax) {
          picked = { tau: h, depth: cmnd[h] }
          octFlag = 1
        }
      }
    }
    if (octMode === 'shorten' || octMode === 'both') {
      const sh = consider(picked.tau / 2);
      if (sh) {const delta = Math.abs(sh.depth - picked.depth); picked = sh; octFlag = delta < 0.05 ? 2 : 1;}
    }
    if (octMode === 'lengthen' || octMode === 'both') {
      /* ⚠️ Слепое «предпочитай длинный лаг» ломает чистый тон: у синуса период — ЛЮБОЕ
       * кратное, и движок уезжает на октаву вниз (пойман тестом «кусочный == синхронный»).
       * Поэтому удлиняем только с доказательством: основного тона на выбранной частоте
       * физически нет (он слабее своих гармоник), а нечётная гармоника нижней октавы есть.
       * Это случай скрима: основной тон съеден, обертона есть. */
      // 01.12 · лаг ДО спуска — единственное место, где он ещё не изменён.
      tauPreLengthen = picked.tau;
      const f0 = sampleRate / picked.tau;
      const ePicked = energyAt(frame, sampleRate, f0);
      const eLowerFund = energyAt(frame, sampleRate, f0 / 2);        // сам основной тон нижней октавы
      const eThirdOfLower = energyAt(frame, sampleRate, 1.5 * f0);   // 3·(f0/2)
      /* Признак «остаточной высоты» (резонансная теория): слышим нижнюю ноту, когда
       * ЕСТЬ её 2-я и 3-я гармоники, а 1-й нет. Замер на скриме Crawling 94,9–96,2 с:
       * 370 Гц = 0,0089 · 740 Гц = 6,47 · 1110 Гц = 0,18 ⇒ f0/2 объяснена как 2f и 3f. */
      /* Порог выбран замером (17.11): вариант «третья >1 %, основной <20 %» убирает на припеве
       * Crawling длинные октавные призраки 4 → 0 и поднимает число верных нот 13 → 15,
       * ценой −0,8 пп recall на чистом пении (OpenCpop 63,4 → 62,6 %). Более строгие пороги
       * призраки почти не трогают (24 из 18 при 2 %/5 %), поэтому оставлен этот. */
      const residue = opts.residueMode === 'both'
        ? fundamentalAbsent(frame, sampleRate, f0, 'both').absent
        : eThirdOfLower > 0.01 * Math.max(ePicked, 1e-12)
          && eLowerFund < 0.2 * Math.max(ePicked, 1e-12);
      const lg = residue ? consider(picked.tau * 2) : null;
      if (lg) {const delta = Math.abs(lg.depth - picked.depth); picked = lg; octFlag = delta < 0.05 ? 2 : 1;}
    }
  }

  const bestDepth = picked ? picked.depth : depthMin;
  const amb = bestDepth > 1e-4 ? Math.min(9, secondDepth / bestDepth) : 0;
  if (!picked) {return { midi: null, rms: frameRms, depth: Number.isFinite(depthMin) ? depthMin : 1, amb, octFlag };}

  const f0 = sampleRate / parabolicTau(cmnd, picked.tau);
  if (!Number.isFinite(f0) || f0 < 60 || f0 > 1200) {return { midi: null, rms: frameRms, depth: picked.depth, amb };}
  // Пич_з (ZCode) · 29.11: midiF — НЕквантованная высота кадра; parabolicTau уже даёт
  // суб-семпловую точность, а Math.round убивал вибрато на уровне кадра (кривая
  // витрины linev2 из таких кадров — прямые линии). `midi` остаётся целым:
  // нотная цепочка живёт на нём без единого изменения поведения.
  const midiF = 69 + 12 * Math.log2(f0 / 440);
  /* 01.12 · H4 (Гвен_исс_2, раунд 2): метка ставится ЗДЕСЬ, потому что здесь
   * единственное место, где известно, что октавный блок действительно вынес
   * решение по этому кадру. Свойство добавляется только когда оно true —
   * иначе форма кадра меняется у всех и байт-идентичность без флага рвётся. */
  const proven = opts.octProvenMode === 'verdict'
    ? octMode !== 'off'
    : opts.octProvenMode === 'moved'
      ? octMode !== 'off' && octFlag !== 0
      : false;
  return {
    midi: Math.round(midiF), midiF, rms: frameRms, depth: picked.depth, amb, octFlag,
    ...(proven ? { octProven: true } : {}),
    ...(opts.octDebug && tauPreLengthen !== null ? { tauPick: tauPreLengthen } : {}),
  };
}

type Frame = { timeSec: number; midi: number | null; midiF?: number; rms?: number; depth: number; amb: number; octFlag?: 0 | 1 | 2; octProven?: boolean };

/**
 * 902: стабилизация кадров перед склейкой в ноты.
 * На рыке (Бридж «From the Inside») оценка высоты прыгает каждый кадр, и без
 * этого шага одна нота рвётся на десятки обрывков, которые съедает minLenSec.
 *  - медиана по 5 кадрам убирает одиночные выбросы;
 *  - дыры до 2 кадров закрываются: короткий провал не рвёт ноту пополам.
 */
export interface StabilizeOptions {
  /**
   * 702 experimental (?octlift=1): lift a short two-octave dip to the middle
   * octave when stable neighbours bracket it. Default off; byte-identical when
   * omitted.
   */
  octaveDipLift?: boolean;
}

export function stabilizeFrames<T extends { timeSec: number; midi: number | null; depth: number; amb: number }>(
  frames: T[],
  opts: StabilizeOptions = {},
): T[] {
  const out = frames.map(f => ({ ...f }));
  // 1) медиана midi по окну ±2 (только голосовые кадры)
  const mids = out.map(f => f.midi);
  for (let i = 0; i < out.length; i++) {
    const win: number[] = [];
    for (let k = i - 2; k <= i + 2; k++) {
      const m = mids[k];
      if (m !== null && m !== undefined) {win.push(m);}
    }
    if (win.length >= 3) {
      win.sort((a, b) => a - b);
      out[i].midi = win[Math.floor(win.length / 2)];
    }
  }
  // midiF is the unquantised display pitch. Raw YIN can report 49.4 while the
  // stabilised note is 61; snapping the fractional part into +/-6 semitones of
  // the note keeps vibrato but removes the octave alias from the rendered line.
  for (const f of out) {
    const cell = f as unknown as { midiF?: number | null };
    if (f.midi === null || f.midi === undefined || typeof cell.midiF !== 'number') {continue;}
    let d = cell.midiF - f.midi;
    while (d > 6) {d -= 12;}
    while (d < -6) {d += 12;}
    cell.midiF = f.midi + d;
  }
  // 2) закрыть дыры ≤ 2 кадров, если по краям одна и та же нота
  for (let i = 0; i < out.length; i++) {
    if (out[i].midi !== null) {continue;}
    let j = i + 1;
    while (j < out.length && out[j].midi === null) {j++;}
    const gap = j - i;
    const before = i > 0 ? out[i - 1].midi : null;
    const after = j < out.length ? out[j].midi : null;
    if (gap <= 2 && before !== null && before === after) {
      for (let k = i; k < j; k++) {out[k].midi = before;}
    }
    i = j;
  }
  // 3) 702 experimental (?octlift=1): short two-octave dip between stable
  // neighbours is lifted to the middle octave, not to the neighbour itself.
  // Default off, so the baseline path stays byte-identical.
  if (opts.octaveDipLift) {
    const midiOf = (f: T): number | null => (f.midi === null || f.midi === undefined ? null : f.midi as number);
    for (let i = 0; i < out.length;) {
      const base = midiOf(out[i]);
      if (base === null) { i++; continue; }
      let j = i;
      while (j + 1 < out.length) {
        const next = midiOf(out[j + 1]);
        if (next === null || Math.abs(next - base) > 1) { break; }
        j++;
      }
      const run = j - i + 1;
      const before = i > 0 ? midiOf(out[i - 1]) : null;
      const after = j + 1 < out.length ? midiOf(out[j + 1]) : null;
      if (run <= 8 && before !== null && after !== null) {
        const rb = Math.round(before);
        const ra = Math.round(after);
        const rx = Math.round(base);
        let target: number | null = null;
        if (Math.abs(rb - ra) <= 1 && ra - rx >= 23 && ra - rx <= 25) { target = ra; }
        else if (ra - rb >= 11 && ra - rb <= 13 && rb - rx >= 11 && rb - rx <= 13) { target = ra - 12; }
        if (target !== null && target > base) {
          const delta = target - base;
          for (let k = i; k <= j; k++) {
            out[k].midi = target;
            const cell = out[k] as unknown as { midiF?: number | null; octLifted?: boolean };
            if (typeof cell.midiF === 'number') { cell.midiF = cell.midiF + delta; }
            cell.octLifted = true;
          }
        }
      }
      i = j + 1;
    }
  }
  return out;
}

export interface SegmentOptions {
  /** порог смены ноты, центы (по замерам Соннета/702: 70 ¢) */
  hystCents?: number;
  /** сколько кадров подряд вне порога нужно, чтобы закрыть ноту */
  confirmFrames?: number;
  /** сколько кадров «моста» прощаем внутри одной ноты */
  bridgeFrames?: number;
  /** минимальная длина ноты для ДАННЫХ, секунды (≥6 кадров при hop 1024) */
  minLenSec?: number;
  /** минимальная длина для ПОКАЗА; короче — флаг weak, в скоринг не идёт */
  displayMinLenSec?: number;
}

export interface SegmentedNote extends VocalNote {
  /** нота короче порога данных — показывать можно, скорить нельзя */
  weak?: boolean;
}

/**
 * 902 · Ф2-ноты: сегментация по ГИСТЕРЕЗИСУ В ЦЕНТАХ, а не по равенству midi.
 *
 * Почему: `framesToNotes` склеивал кадры только при одинаковом midi, поэтому
 * дребезг вибрато/согласных рвал ноту на обрывки, а `minLen` их выбрасывал —
 * отсюда «пробелы» (покрытие 61.8 %, 2119 выпавших кадров из 5842).
 * Гистерезис: нота живёт, пока высота не ушла от текущей медианы больше чем на
 * `hystCents` дольше `confirmFrames` кадров; короткие возвраты прощаем (`bridgeFrames`).
 */
export function segmentByHysteresis(
  frames: Array<{ timeSec: number; midi: number | null; depth: number; amb: number }>,
  opts: SegmentOptions = {},
): SegmentedNote[] {
  const hyst = opts.hystCents ?? 70;
  const confirm = Math.max(1, opts.confirmFrames ?? 2);
  const bridge = Math.max(0, opts.bridgeFrames ?? 4);
  const minLen = opts.minLenSec ?? 0.10;
  const displayMin = opts.displayMinLenSec ?? 0.07;
  // Центр_72 · Правка B: median frame step from the actual run. Used to
  // measure a note as n frames of sound instead of (n-1) label gaps.
  const steps: number[] = [];
  for (let k = 1; k < frames.length; k += 1) {
    const d = frames[k].timeSec - frames[k - 1].timeSec;
    if (d > 0) {steps.push(d);}
  }
  steps.sort((x, y) => x - y);
  const dtSec = steps.length > 0
    ? (steps.length % 2 ? steps[Math.floor(steps.length / 2)] : (steps[steps.length / 2 - 1] + steps[steps.length / 2]) / 2)
    : 0.02322;

  const out: SegmentedNote[] = [];
  type Cur = { midis: number[]; start: number; last: number; depthSum: number; ambMax: number; miss: number };
  let cur: Cur | null = null;

  const close = (c: Cur) => {
    const dur = (c.last - c.start) + dtSec;
    if (dur + 1e-9 < displayMin) {return;}
    const s = c.midis.slice().sort((a, b) => a - b);
    const mean = s.reduce((x, y) => x + y, 0) / s.length;
    const midi = Math.round(mean);
    out.push({
      startSec: c.start,
      endSec: c.last,
      midi,
      note: midiToName(midi),
      depth: c.depthSum / Math.max(1, c.midis.length),
      amb: c.ambMax,
      aperiodicity: +Math.min(1, Math.max(0, ((c.depthSum / Math.max(1, c.midis.length)) - 0.15) / 0.65)).toFixed(3),
      weak: dur < minLen,
    });
  };

  for (const f of frames) {
    if (f.midi === null) {
      if (cur) {cur.miss++; if (cur.miss > bridge) {close(cur); cur = null;}}
      continue;
    }
    if (!cur) {
      cur = { midis: [f.midi], start: f.timeSec, last: f.timeSec, depthSum: f.depth, ambMax: f.amb ?? 0, miss: 0 };
      continue;
    }
    const med = cur.midis.slice().sort((a, b) => a - b)[Math.floor(cur.midis.length / 2)];
    const devCents = Math.abs((f.midi - med) * 100);
    if (devCents > hyst) {
      cur.miss++;
      if (cur.miss >= confirm) {close(cur); cur = { midis: [f.midi], start: f.timeSec, last: f.timeSec, depthSum: f.depth, ambMax: f.amb ?? 0, miss: 0 }; continue;}
    } else {
      cur.miss = 0;
      cur.midis.push(f.midi);
      if (cur.midis.length > 40) {cur.midis.shift();}
      cur.last = f.timeSec;
      cur.depthSum += f.depth;
      cur.ambMax = Math.max(cur.ambMax, f.amb ?? 0);
    }
  }
  if (cur) {close(cur);}
  return out;
}

/**
 * 902 · Ф2-c · подавление изолированных октавных спайков (17.11).
 *
 * Замер на двух настоящих стемах: **24,7 и 29,1 октавных скачка на 100 переходов**
 * (Crawling: G#4→C6→G#4 за 0,3 с — это не певец, это детект). Причина: спайк длиной
 * 2 кадра проходит медиану-5 (3 из 5 — уже медиана) и с confirmFrames=2 становится нотой.
 *
 * Правило то же, что мы приняли для свёртки: **одиночка ≠ регион**. Если нота ушла на
 * октаву и вернулась, а соседи согласны между собой — это спайк: убираем и продлеваем
 * предыдущую ноту до начала следующей. Если регион (≥2 подряд) — не трогаем.
 */
/**
 * 902 · Ф2-d · нотный уровень после замечаний Гвен: только ПОМЕТКА, без удаления.
 * - не меняет число нот (знаменатель метрик не плывёт);
 * - не двигает границы (никакого «мостим тишину»);
 * - не «отмывает» weak-ноты в сильные: наоборот, спорную помечает weak;
 * Удаление/склейка осталась в `suppressOctaveSpikesDelete` — только для A/B.
 */
export function markOctaveAmbiguity(
  notes: SegmentedNote[],
  opts: { minJumpSemis?: number; maxLenSec?: number; maxNeighborDiffSemis?: number } = {},
): SegmentedNote[] {
  const minJump = opts.minJumpSemis ?? 12;   // ошибки периода живут на ±12, а не на ±11 (б.7 — музыка)
  const maxLen = opts.maxLenSec ?? 0.25;
  const maxNeighborDiff = opts.maxNeighborDiffSemis ?? 3;
  return notes.map((cur, i) => {
    const prev = notes[i - 1];
    const next = notes[i + 1];
    const away = !!prev && !!next
      && Math.abs(cur.midi - prev.midi) >= minJump
      && Math.abs(cur.midi - next.midi) >= minJump
      && Math.abs(prev.midi - next.midi) <= maxNeighborDiff
      && (cur.endSec - cur.startSec) <= maxLen;
    if (!away) {return cur;}
    return { ...cur, weak: true };
  });
}

export function suppressOctaveSpikesDelete(
  notes: VocalNote[],
  opts: { minJumpSemis?: number; maxLenSec?: number; maxNeighborDiffSemis?: number } = {},
): VocalNote[] {
  const minJump = opts.minJumpSemis ?? 11;
  const maxLen = opts.maxLenSec ?? 0.25;
  const maxNeighborDiff = opts.maxNeighborDiffSemis ?? 3;
  const out: VocalNote[] = [];
  for (const cur of notes) {
    const prev = out[out.length - 1];
    const idx = notes.indexOf(cur);
    const next = notes[idx + 1];
    const isolated = !!prev && !!next
      && Math.abs(cur.midi - prev.midi) >= minJump
      && Math.abs(cur.midi - next.midi) >= minJump
      && Math.abs(prev.midi - next.midi) <= maxNeighborDiff
      && (cur.endSec - cur.startSec) <= maxLen;
    if (isolated) {
      // соседи согласны: продлеваем предыдущую ноту до начала следующей
      out[out.length - 1] = { ...prev, endSec: Math.max(prev.endSec, next.startSec) };
      continue;
    }
    out.push(cur);
  }
  return out;
}

/** Кадр за кадром — общий код для синхронного и кусочного разбора. */
function* frameStream(
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): Generator<Frame> {
  const frameSize = opts.frameSize ?? 2048;
  const hopSize = opts.hopSize ?? 1024;
  for (let off = 0; off + frameSize <= pcm.length; off += hopSize) {
    const frame = pcm.subarray(off, off + frameSize);
    const { midi, midiF, rms: frameRms, depth, amb, octFlag, octProven } = detectFrameMidi(frame, sampleRate, opts);
    // 902 · фикс по брифу с 702/Гвен: метка кадра = ЦЕНТР содержимого, не начало.
    // Раньше начало давало систематический сдвиг ~23 мс (half-hop) относительно живого окна.
    // 01.12: octFlag раньше терялся здесь (деструктуризация не включала поле), из-за чего
    // причину октавных правок нельзя было наблюдать постфактум. Теперь идёт в кадр.
    // 01.12: octProven идёт тем же путём — он нужен развёртке, а не нотной цепочке.
    yield {
      timeSec: (off + frameSize / 2) / sampleRate, midi, midiF, rms: frameRms, depth, amb, octFlag,
      ...(octProven ? { octProven: true } : {}),
    };
  }
}

/**
 * 01.12 · пост-слой октавного доказательства (T1-D Gwen_iss_2).
 * Пропускает кадры насквозь, если опция не включена — без флага путь прежний.
 */
function evidencePass(
  frames: Frame[],
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions,
): Frame[] {
  if (frames.length === 0) {return frames;}
  let out = frames;
  if (opts.octaveEvidence) {
    out = applyOctaveEvidence(out, pcm, sampleRate, opts.frameSize ?? 2048, {
      pi: opts.octEvidencePi,
      window: opts.octEvidenceWindow,
    }).rows;
  }
  if (opts.subharmonicLift) {
    out = applySubharmonicLift(out, pcm, sampleRate, opts.frameSize ?? 2048,
      opts.subLiftTheta === undefined ? {} : { theta: opts.subLiftTheta }).rows;
  }
  return out;
}

/** Синхронный разбор — для тестов и для коротких фрагментов. */
export function analyzePcm(
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
): VocalNote[] {
  // 902 · Ф2-ноты: по умолчанию — гистерезис в центах (см. segmentByHysteresis),
  // старый путь `framesToNotes` оставлен для сравнения через opts.legacySegmentation.
  // 01.12: пост-слой октавного доказательства применяется ДО стабилизации (он смотрит
  // сырые кадры) и только при opts.octaveEvidence.
  const rawFrames = [...frameStream(pcm, sampleRate, opts)];
  const frames = stabilizeFrames(evidencePass(rawFrames, pcm, sampleRate, opts), { octaveDipLift: opts.octaveDipLift });
  if (opts.legacySegmentation) {return framesToNotes(frames, opts.minLenSec ?? 0.10);}
  const seg = segmentByHysteresis(frames, {
    minLenSec: opts.minLenSec ?? 0.10,
    hystCents: opts.hystCents,
    confirmFrames: opts.confirmFrames,
    bridgeFrames: opts.bridgeFrames,
  });
  // 902 · правка по замеру Гвен: НЕ удаляем и НЕ мостим. Только честно помечаем,
  // что высота спорная (в скоринг такая нота не идёт), иначе мы теряем настоящие
  // форшлаги и дописываем звук на тишине. Удаление осталось только для A/B.
  return opts.keepSpikes ? seg : markOctaveAmbiguity(seg);
}

/**
 * Кусочный разбор: одинаковый результат с analyzePcm, но между кусками
 * отдаём управление браузеру (setTimeout 0) — вкладка остаётся живой.
 * `signal` отменяет работу (уход с экрана, смена трека).
 */
export async function analyzePcmChunked(
  pcm: Float32Array,
  sampleRate: number,
  opts: AnalyzeOptions = {},
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<VocalNote[]> {
  const hopSize = opts.hopSize ?? 1024;
  const chunkSec = opts.chunkSec ?? 2; // синхронный разбор: крупные куски
  // 902 · Ф1-j: минимум 8 кадров на кусок (было 32 ⇒ 26–33 мс блокировки на кусок)
  const chunkFrames = Math.max(8, Math.round((chunkSec * sampleRate) / hopSize));
  const frames: Frame[] = [];
  let inChunk = 0;

  for (const f of frameStream(pcm, sampleRate, opts)) {
    if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
    frames.push(f);
    if (++inChunk >= chunkFrames) {
      inChunk = 0;
      const done = frames[frames.length - 1].timeSec;
      const total = pcm.length / sampleRate;
      onProgress?.(total > 0 ? Math.min(99, (done / total) * 100) : 0);
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
  }
  if (signal?.aborted) {throw new DOMException('aborted', 'AbortError');}
  onProgress?.(100);
  // та же сегментация, что и в синхронном пути — иначе окно и полный разбор расходятся
  const stab = stabilizeFrames(evidencePass(frames, pcm, sampleRate, opts), { octaveDipLift: opts.octaveDipLift });
  // ⚠️ 17.11: этот флаг читал только синхронный analyzePcm, а два публичных пути
  // (кусочный и оконный) его МОЛЧА игнорировали — A/B «legacy vs 70/2/4» на файлах
  // давал один и тот же результат. Поймано прогоном file-path-dry-run на трёх сидах.
  if (opts.legacySegmentation) {return framesToNotes(stab, opts.minLenSec ?? 0.10);}
  const seg = segmentByHysteresis(stab, {
    minLenSec: opts.minLenSec ?? 0.10,
    hystCents: opts.hystCents,
    confirmFrames: opts.confirmFrames,
    bridgeFrames: opts.bridgeFrames,
  });
  return opts.keepSpikes ? seg : markOctaveAmbiguity(seg);
}


/**
 * Разбор ОДНОГО окна стема (абсолютные секунды трека).
 * Запас по краям (`padSec`) не даёт длинной ноте разорваться на границе окна;
 * возвращаются только ноты, пересекающиеся с запрошенным диапазоном.
 */
export async function analyzeAudioRange(
  pcm: Float32Array,
  sampleRate: number,
  fromSec: number,
  toSec: number,
  opts: AnalyzeOptions = {},
  padSec = 0.35,
  signal?: AbortSignal,
): Promise<VocalNote[]> {
  const a = Math.max(0, Math.floor((fromSec - padSec) * sampleRate));
  const b = Math.min(pcm.length, Math.ceil((toSec + padSec) * sampleRate));
  if (b - a < 4096) {return [];}
  const slice = pcm.subarray(a, b);
  // 902 · Ф1-j: замер 16.11 — окно 8 с = ~400 мс CPU; при куске 1 с это блокировки
  // главного потока по 33–47 мс (бюджет кадра 16 мс). Кусок 0.25 с ≈ 20 мс.
  const part = await analyzePcmChunked(slice, sampleRate, { ...opts, chunkSec: opts.chunkSec ?? 0.25 }, undefined, signal);
  const shift = a / sampleRate;
  return part
    .map(n => ({ ...n, startSec: n.startSec + shift, endSec: n.endSec + shift }))
    .filter(n => n.endSec >= fromSec && n.startSec <= toSec);
}

/**
 * Ключ параметров разбора для кэшей.
 * 01.12: кэши ключевались ТОЛЬКО по URL — A/B на одном треке (hop, octMode,
 * новый слой D) молча возвращал старые кадры. Ровно та же болезнь была с
 * `legacySegmentation` 17.11. Всё, что меняет результат, теперь входит в ключ.
 */
function optsKey(opts: AnalyzeOptions): string {
  return [
    opts.sampleRate ?? 48000,
    opts.frameSize ?? 2048,
    opts.hopSize ?? 1024,
    opts.octMode ?? 'off',
    opts.preferHarmonicOctave === false ? 'harm0' : 'harm1',
    opts.residueMode === 'both' ? 'res2' : 'res0',
    opts.octProvenMode ?? 'off',
    opts.octDebug ? 'dbg1' : 'dbg0',
    opts.octMargin ?? 0.15,
    opts.minRms ?? 0.012,
    opts.maxDepth ?? 0.8,
    opts.tolerance ?? 0.10,
    opts.minLenSec ?? 0.10,
    opts.hystCents ?? 70,
    Math.max(1, opts.confirmFrames ?? 2),
    Math.max(0, opts.bridgeFrames ?? 4),
    opts.displayMinLenSec ?? 0.07,
    opts.octaveEvidence
      ? `oct1:${opts.octEvidencePi ?? ''}:${opts.octEvidenceWindow ?? ''}`
      : 'oct0',
    opts.subharmonicLift
      ? `sub1:${opts.subLiftTheta ?? ''}`
      : 'sub0',
    opts.legacySegmentation ? 'leg1' : 'leg0',
    opts.octaveDipLift ? 'dip1' : 'dip0',
    opts.keepSpikes ? 'spk1' : 'spk0',
  ].join('|');
}

export function analyzeOptionsKey(opts: AnalyzeOptions): string {
  return optsKey(opts);
}

/** Декодированный стем держим в памяти: окна режутся из него, без повторного decode. */
const pcmCache = new Map<string, { pcm: Float32Array; sampleRate: number }>();
const vocalsFrameCache = new Map<string, { key: string; frames: Frame[] }>();

export function clearDecodedCache(url?: string): void {
  if (!url) {pcmCache.clear(); return;}
  for (const k of [...pcmCache.keys()]) {if (k === url || k.startsWith(`${url}|`)) {pcmCache.delete(k);}}
}

export async function decodeVocals(url: string, opts: AnalyzeOptions = {}): Promise<{ pcm: Float32Array; sampleRate: number } | null> {
  const cacheKey = `${url}|sr:${opts.sampleRate ?? 48000}`;
  const cached = pcmCache.get(cacheKey);
  if (cached) {return cached;}
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const Ctx = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!Ctx) {return null;}
  const ctx = new Ctx(1, 1, opts.sampleRate ?? 48000);
  const audio = await ctx.decodeAudioData(buf);
  const value = { pcm: audio.getChannelData(0), sampleRate: audio.sampleRate };
  pcmCache.set(cacheKey, value);
  return value;
}

/** Кэш разобранных стемов: повторный трек не разбирается заново. */
const vocalsCache = new Map<string, { key: string; notes: VocalNote[] }>();

export function clearVocalsCache(url?: string): void {
  if (url) {vocalsCache.delete(url);} else {vocalsCache.clear();}
}

export function getCachedVocals(url: string): VocalNote[] | undefined {
  return vocalsCache.get(url)?.notes;
}

/**
 * 702 · 21.11 · полный покадровый контур эталонного стема.
 *
 * Dock использует analyzeVocalsUrl (сегменты и bricks). Современному Пич
 * нужен непрерывный f0 по всей партии, а не только то, что успел наслушать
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
  const key = optsKey(opts);
  const cached = vocalsFrameCache.get(url);
  if (cached && cached.key === key) {onProgress?.(100); return cached.frames;}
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
  // 01.12 · слой D: применяем ДО кэша и ДО стабилизации — он смотрит сырые кадры.
  const withEvidence = evidencePass(frames, dec.pcm, dec.sampleRate, opts);
  vocalsFrameCache.set(url, { key, frames: withEvidence });
  return withEvidence;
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
  const key = optsKey(opts);
  const cached = vocalsCache.get(url);
  if (cached && cached.key === key) {onProgress?.(100); return cached.notes;}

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
  vocalsCache.set(url, { key, notes });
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

```

## `src/sandbox702/pitchline/buildContour.ts`

SHA-256: `6aad1aac756d01227d6acb11c9b005061f0327560131b549128bcccff249ee46` · роль: buildContour segments/notes

```ts
// PitchLine · Ф1. Pure line builder. The only import is our own contract.
// Frame is never mutated: tContent is read, f0Cents is copied raw into the point.
import {
  type Contour,
  type ContourPoint,
  type ContourSegment,
  type Frame,
  type NoteSpan,
  type Params,
} from './contract'

const MS_PER_SEC = 1000
const NOTE_ID_WIDTH = 6
// Floating-point guard only. Not a musical threshold.
const ROUNDING_TOLERANCE_MS = 1e-9

function median(values: readonly number[]): number {
  const sorted = values.slice().sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

function noteId(pointIndex: number): string {
  return `n${String(pointIndex).padStart(NOTE_ID_WIDTH, '0')}`
}

function nearestMidi(cents: number): number {
  const midi = Math.round(cents / 100)
  return Math.min(127, Math.max(0, midi))
}

function endSec(
  points: readonly ContourPoint[],
  pointIndexEndExclusive: number,
  hopSec: number,
): number {
  const next = points[pointIndexEndExclusive]
  if (next !== undefined) return next.tSec
  const segmentLast = points[pointIndexEndExclusive - 1]
  return segmentLast === undefined ? 0 : segmentLast.tSec + hopSec
}

/** A jump is real only when the new pitch survives confirmFrames-1 more voiced points. */
function confirmsJump(
  points: readonly ContourPoint[],
  voicedIndices: readonly number[],
  position: number,
  params: Params,
): boolean {
  const needed = params.confirmFrames - 1
  if (needed <= 0) return true

  const firstIndex = voicedIndices[position]
  if (firstIndex === undefined) return false
  const firstCents = points[firstIndex]?.cents
  if (firstCents === null || firstCents === undefined) return false

  const maxGapSec = params.gapBreakMs / MS_PER_SEC
  let previousIndex = firstIndex
  let confirmed = 0

  for (let i = position + 1; i < voicedIndices.length && confirmed < needed; i += 1) {
    const index = voicedIndices[i]
    if (index === undefined) break
    const point = points[index]
    const previous = points[previousIndex]
    if (point === undefined || previous === undefined || point.cents === null) break
    if (point.tSec - previous.tSec > maxGapSec) return false
    if (Math.abs(point.cents - firstCents) >= params.jumpCents) return false
    confirmed += 1
    previousIndex = index
  }

  return confirmed === needed
}

/**
 * Build the line as an object: one point per frame, voiced runs as segments,
 * and confirmed runs long enough to be notes. No detector logic, no octave logic.
 */
export function buildContour(frames: readonly Frame[], params: Params): Contour {
  const points: ContourPoint[] = frames.map((frame) => ({
    tSec: frame.tContent / params.sampleRateHz,
    cents: frame.f0Cents,
    conf: frame.conf,
    voiced: frame.f0Cents !== null && frame.conf >= params.lineConfFloor,
  }))

  if (points.length === 0) return { points, segments: [], notes: [] }

  const voicedIndices: number[] = []
  for (let i = 0; i < points.length; i += 1) {
    if (points[i]?.voiced) voicedIndices.push(i)
  }
  if (voicedIndices.length === 0) return { points, segments: [], notes: [] }

  const maxGapSec = params.gapBreakMs / MS_PER_SEC
  const segments: ContourSegment[] = []
  let runStart = voicedIndices[0] ?? 0
  let lastVoiced = runStart
  let anchorCents = points[runStart]?.cents ?? 0

  const closeRun = (pointIndexEndExclusive: number): void => {
    if (pointIndexEndExclusive > runStart) {
      segments.push({ pointIndexStart: runStart, pointIndexEndExclusive })
    }
  }

  for (let pos = 1; pos < voicedIndices.length; pos += 1) {
    const index = voicedIndices[pos] ?? 0
    const point = points[index]
    const previous = points[lastVoiced]
    if (point === undefined || previous === undefined || point.cents === null) continue

    if (point.tSec - previous.tSec > maxGapSec) {
      closeRun(lastVoiced + 1)
      runStart = index
      lastVoiced = index
      anchorCents = point.cents
      continue
    }

    const isJump = Math.abs(point.cents - anchorCents) >= params.jumpCents
    if (isJump && confirmsJump(points, voicedIndices, pos, params)) {
      closeRun(index)
      runStart = index
      lastVoiced = index
      anchorCents = point.cents
      continue
    }

    lastVoiced = index
    // An unconfirmed spike joins the run but does not move its pitch anchor.
    if (!isJump) anchorCents = point.cents
  }

  closeRun(lastVoiced + 1)

  const hopSec = params.hopSamples / params.sampleRateHz
  const notes: NoteSpan[] = []
  for (const segment of segments) {
    const tStartSec = points[segment.pointIndexStart]?.tSec ?? 0
    const tEndSec = endSec(points, segment.pointIndexEndExclusive, hopSec)
    const durationMs = (tEndSec - tStartSec) * MS_PER_SEC
    if (durationMs + ROUNDING_TOLERANCE_MS < params.minNoteMs) continue

    const cents: number[] = []
    for (let i = segment.pointIndexStart; i < segment.pointIndexEndExclusive; i += 1) {
      const point = points[i]
      if (point !== undefined && point.voiced && point.cents !== null) cents.push(point.cents)
    }
    if (cents.length === 0) continue

    const pitchCents = median(cents)
    notes.push({
      noteId: noteId(segment.pointIndexStart),
      tStartSec,
      tEndSec,
      pointIndexStart: segment.pointIndexStart,
      pointIndexEndExclusive: segment.pointIndexEndExclusive,
      pitchCents,
      targetMidi: nearestMidi(pitchCents),
    })
  }

  return { points, segments, notes }
}

```

## `src/sandbox702/pitchline/f1-precompute.service.ts`

SHA-256: `b01a2a2c31bbe9c3f033bed2a9055f2027e2f5a4e8136897973ce6680938a446` · роль: precompute service, lastKey, cache integration

```ts
import { useEffect, useState } from 'react'
import { getTrack } from '../../services/idb.service'
import { analyzeOptionsKey, type AnalyzeOptions } from '../upcoming-notes'
import { DEV_DIAGNOSTICS, diagnosticValue } from './dev-diagnostics'
import { readAbVariant } from './ab-variant'
import {
  ensureF1Source,
  f1Params,
  F1_ALGORITHM_VERSION,
  type F1ReferenceInput,
} from './f1-source'
import {
  buildF1CacheKey,
  f1ReferenceFromRecord,
  loadF1PersistentRecord,
  saveF1PersistentRecord,
  toF1PersistentRecord,
} from './f1-persistent-cache'
import type { Params } from './contract'

export interface F1TrackUrlsReady {
  trackId: string
  generation: number
  instrumentalUrl: string | null
  vocalsUrl: string | null
}

export type F1PrecomputeStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface F1PrecomputeState {
  trackId: string
  generation: number
  status: F1PrecomputeStatus
  progress: number
  reference: F1ReferenceInput | null
  error: string | null
  fromCache: boolean
}

const INITIAL_STATE: F1PrecomputeState = {
  trackId: '',
  generation: 0,
  status: 'idle',
  progress: 0,
  reference: null,
  error: null,
  fromCache: false,
}

const BASE_PRECOMPUTE_OPTIONS = { octaveDipLift: false } as const

/** C-06: параметры кэша из ТЕХ ЖЕ opts, что уходят в decode/analyze (sampleRate → decodeVocals). */
export function f1CacheParams(opts: { sampleRate?: number; hopSize?: number }): Params {
  return f1Params(opts.sampleRate ?? 48000, opts.hopSize ?? 1024)
}

/** DEV-only A/B: ?octmode=fundamental. Продуктовый дефолт и кэш остаются off. */
function devOctMode(): 'off' | 'fundamental' {
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const raw = diagnosticValue(DEV_DIAGNOSTICS, params, 'octmode')
  return raw === 'fundamental' || raw === 'off' ? raw : 'off'
}

let state: F1PrecomputeState = INITIAL_STATE
const listeners = new Set<() => void>()
let installed = false
let activeController: AbortController | null = null
let lastKey = ''

function setState(patch: Partial<F1PrecomputeState>): void {
  state = { ...state, ...patch }
  for (const listener of [...listeners]) listener()
}

export function useF1Precompute(): F1PrecomputeState {
  const [, force] = useState(0)
  useEffect(() => {
    const listener = () => force((value) => value + 1)
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }, [])
  return state
}

function readReadySnapshot(): F1TrackUrlsReady | null {
  if (typeof window === 'undefined') return null
  const ready = (window as any).__belive?.trackUrlsReady as F1TrackUrlsReady | null | undefined
  if (!ready || typeof ready.trackId !== 'string' || typeof ready.generation !== 'number') return null
  return ready
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function resolveVocalsSha256(trackId: string, url: string): Promise<string> {
  const numericId = Number(trackId)
  if (Number.isFinite(numericId)) {
    const record = await getTrack(numericId)
    if (record?.vocalsData && record.vocalsData.byteLength > 0) {
      return `sha256:${await sha256Hex(record.vocalsData)}`
    }
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`vocals fetch failed: ${response.status}`)
  return `sha256:${await sha256Hex(await response.arrayBuffer())}`
}

async function processReady(detail: F1TrackUrlsReady): Promise<void> {
  if (!detail || typeof detail.trackId !== 'string' || typeof detail.generation !== 'number') return

  const isCurrentReady = (d: F1TrackUrlsReady): boolean => {
    const snap = readReadySnapshot()
    if (!snap) return true
    return snap.trackId === d.trackId && snap.generation === d.generation && snap.vocalsUrl === d.vocalsUrl
  }
  if (!isCurrentReady(detail)) return

  const octMode = devOctMode()
  const urlParams = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const abVariant = readAbVariant(DEV_DIAGNOSTICS, urlParams)
  const opts: AnalyzeOptions = { ...BASE_PRECOMPUTE_OPTIONS, octMode }
  if (DEV_DIAGNOSTICS && octMode !== 'off') {
    // eslint-disable-next-line no-console
    console.log('[f1octmode]', JSON.stringify({ octMode }))
  }

  if (!detail.vocalsUrl) {
    activeController?.abort()
    activeController = null
    lastKey = ''
    setState({
      trackId: detail.trackId,
      generation: detail.generation,
      status: 'idle',
      progress: 0,
      reference: null,
      error: null,
      fromCache: false,
    })
    return
  }

  const key = `${detail.trackId}|${detail.generation}|${detail.vocalsUrl}|${octMode}|${abVariant}`
  if (key === lastKey && (state.status === 'loading' || state.status === 'ready')) return
  lastKey = key

  activeController?.abort()
  const controller = new AbortController()
  activeController = controller

  setState({
    trackId: detail.trackId,
    generation: detail.generation,
    status: 'loading',
    progress: 0,
    reference: null,
    error: null,
    fromCache: false,
  })

  try {
    const vocalsSha256 = await resolveVocalsSha256(detail.trackId, detail.vocalsUrl)
    if (!isCurrentReady(detail) || controller.signal.aborted) return

    const optionsKey = analyzeOptionsKey(opts)
    const params = f1CacheParams(opts)
    const cacheKey = buildF1CacheKey({
      trackId: detail.trackId,
      vocalsSha256,
      optionsKey,
      algorithmVersion: F1_ALGORITHM_VERSION,
      params,
    })

    // DEV A/B не должен читать продуктовый кэш.
    const cached = octMode === 'off' && abVariant === 'Y' ? await loadF1PersistentRecord(cacheKey) : null
    if (controller.signal.aborted) return
    if (cached) {
      setState({
        status: 'ready',
        progress: 100,
        reference: f1ReferenceFromRecord(cached, {
          url: detail.vocalsUrl,
          generation: detail.generation,
        }),
        error: null,
        fromCache: true,
      })
      return
    }

    const source = await ensureF1Source({
      url: detail.vocalsUrl,
      trackId: detail.trackId,
      generation: detail.generation,
      opts,
      signal: controller.signal,
      onProgress: (pct) => {
        if (!controller.signal.aborted) setState({ progress: Math.max(0, Math.min(100, pct)) })
      },
    })
    if (!isCurrentReady(detail) || controller.signal.aborted) return
    if (!source) {
      setState({
        status: 'error',
        progress: 0,
        reference: null,
        error: 'F1 contour unavailable',
        fromCache: false,
      })
      return
    }

    if (octMode === 'off' && abVariant === 'Y') {
      try {
        await saveF1PersistentRecord(cacheKey, toF1PersistentRecord(source, vocalsSha256, params))
      } catch {
        // Persistent cache is best-effort; playback and contour stay usable.
      }
    }
    if (controller.signal.aborted) return

    setState({
      status: 'ready',
      progress: 100,
      reference: {
        contour: source.contour,
        identity: {
          ...source.identity, url: detail.vocalsUrl, generation: detail.generation,
          contentHash: vocalsSha256, algorithmVersion: F1_ALGORITHM_VERSION,
        },
      },
      error: null,
      fromCache: false,
    })
  } catch (error) {
    if (controller.signal.aborted) return
    if (error instanceof DOMException && error.name === 'AbortError') return
    setState({
      status: 'error',
      progress: 0,
      reference: null,
      error: String(error).slice(0, 120),
      fromCache: false,
    })
  }
}

function onReady(event: Event): void {
  void processReady((event as CustomEvent<F1TrackUrlsReady>).detail)
}

export function installF1Precompute(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('belive:track-urls-ready', onReady)
  const snapshot = readReadySnapshot()
  if (snapshot) void processReady(snapshot)
}

export function disposeF1Precompute(): void {
  if (!installed || typeof window === 'undefined') return
  installed = false
  window.removeEventListener('belive:track-urls-ready', onReady)
  activeController?.abort()
  activeController = null
  lastKey = ''
}

```

## `src/sandbox702/pitchline/f1-persistent-cache.ts`

SHA-256: `5eb4228111ddc384f00eeb6989facc34eb88106a55466ae49c8fe92d01c92b9b` · роль: persistent cache, buildF1CacheKey, algorithmVersion, identity

```ts
import { loadAppStateValue, saveAppStateValue } from '../../services/idb.service'
import type { Contour, Params } from './contract'
import {
  F1_ALGORITHM_VERSION,
  f1Params,
  type F1ReferenceInput,
  type F1Source,
} from './f1-source'

export const F1_CACHE_SCHEMA_VERSION = 1

const KEY_PREFIX = 'f1_vocal_map_v1:'

export interface F1CachedIdentity {
  trackId: string
  optionsKey: string
  sampleRateHz: number
  hopSamples: number
  frameSize: number
}

export interface F1PersistentRecord {
  schemaVersion: number
  cacheKey: string
  trackId: string
  vocalsSha256: string
  algorithmVersion: string
  optionsKey: string
  params: Params
  identity: F1CachedIdentity
  contour: Contour
  createdAt: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isParams(value: unknown): value is Params {
  if (!isRecord(value)) return false
  const keys = [
    'sampleRateHz', 'hopSamples', 'confFloor', 'lineConfFloor', 'jumpCents',
    'confirmFrames', 'gapBreakMs', 'minNoteMs', 'windowMs', 'depthScale',
    'transitionMs',
  ]
  return keys.every((key) => isFiniteNumber(value[key]))
}

export function isValidF1PersistentRecord(value: unknown): value is F1PersistentRecord {
  if (!isRecord(value)) return false
  if (value.schemaVersion !== F1_CACHE_SCHEMA_VERSION) return false
  if (typeof value.cacheKey !== 'string' || value.cacheKey.length === 0) return false
  if (typeof value.trackId !== 'string' || value.trackId.length === 0) return false
  if (typeof value.vocalsSha256 !== 'string' || !value.vocalsSha256.startsWith('sha256:')) return false
  if (typeof value.algorithmVersion !== 'string' || value.algorithmVersion.length === 0) return false
  if (typeof value.optionsKey !== 'string') return false
  if (!isFiniteNumber(value.createdAt)) return false
  if (!isParams(value.params)) return false

  const identity = value.identity
  if (!isRecord(identity)) return false
  if (identity.trackId !== value.trackId) return false
  if (typeof identity.optionsKey !== 'string') return false
  if (!isFiniteNumber(identity.sampleRateHz)) return false
  if (!isFiniteNumber(identity.hopSamples)) return false
  if (!isFiniteNumber(identity.frameSize)) return false

  if (identity.optionsKey !== value.optionsKey) return false
  if (identity.sampleRateHz !== value.params.sampleRateHz) return false
  if (identity.hopSamples !== value.params.hopSamples) return false
  // C-06: запись обязана быть самосогласованной: её cacheKey выводится из её же полей.
  const expectedKey = buildF1CacheKey({
    trackId: value.trackId,
    vocalsSha256: value.vocalsSha256,
    optionsKey: value.optionsKey,
    algorithmVersion: value.algorithmVersion,
    params: value.params,
  })
  if (value.cacheKey !== expectedKey) return false

  const contour = value.contour
  if (!isRecord(contour)) return false
  return Array.isArray(contour.points)
    && Array.isArray(contour.segments)
    && Array.isArray(contour.notes)
}

export function buildF1CacheKey(input: {
  trackId: string
  vocalsSha256: string
  optionsKey: string
  algorithmVersion: string
  params: Params
}): string {
  const p = input.params
  const paramsKey = [
    p.sampleRateHz, p.hopSamples, p.confFloor, p.lineConfFloor, p.jumpCents,
    p.confirmFrames, p.gapBreakMs, p.minNoteMs, p.windowMs, p.depthScale,
    p.transitionMs,
  ].join(',')
  return [
    'f1',
    String(F1_CACHE_SCHEMA_VERSION),
    input.trackId,
    input.vocalsSha256,
    input.algorithmVersion,
    input.optionsKey,
    paramsKey,
  ].join(':')
}

export function toF1PersistentRecord(
  source: Pick<F1Source, 'identity' | 'contour'>,
  vocalsSha256: string,
  params: Params = f1Params(source.identity.sampleRateHz, source.identity.hopSamples),
): F1PersistentRecord {
  const identity: F1CachedIdentity = {
    trackId: source.identity.trackId,
    optionsKey: source.identity.optionsKey,
    sampleRateHz: source.identity.sampleRateHz,
    hopSamples: source.identity.hopSamples,
    frameSize: source.identity.frameSize,
  }
  return {
    schemaVersion: F1_CACHE_SCHEMA_VERSION,
    cacheKey: buildF1CacheKey({
      trackId: source.identity.trackId,
      vocalsSha256,
      optionsKey: source.identity.optionsKey,
      algorithmVersion: F1_ALGORITHM_VERSION,
      params,
    }),
    trackId: source.identity.trackId,
    vocalsSha256,
    algorithmVersion: F1_ALGORITHM_VERSION,
    optionsKey: source.identity.optionsKey,
    params,
    identity,
    contour: source.contour,
    createdAt: Date.now(),
  }
}

export function f1ReferenceFromRecord(
  record: F1PersistentRecord,
  runtime: { url: string; generation: number },
): F1ReferenceInput {
  return {
    contour: record.contour,
    identity: {
      trackId: record.trackId,
      url: runtime.url,
      optionsKey: record.optionsKey,
      sampleRateHz: record.identity.sampleRateHz,
      hopSamples: record.identity.hopSamples,
      frameSize: record.identity.frameSize,
      generation: runtime.generation,
      contentHash: record.vocalsSha256,
      algorithmVersion: record.algorithmVersion,
    },
  }
}

export async function loadF1PersistentRecord(cacheKey: string): Promise<F1PersistentRecord | null> {
  const value = await loadAppStateValue<unknown>(KEY_PREFIX + cacheKey)
  if (!isValidF1PersistentRecord(value)) return null
  // C-06: запись должна лежать под тем ключом, который сама заявляет.
  return value.cacheKey === cacheKey ? value : null
}

export async function saveF1PersistentRecord(
  cacheKey: string,
  record: F1PersistentRecord,
): Promise<void> {
  await saveAppStateValue(KEY_PREFIX + cacheKey, record)
}

```

*702_1, 2026-12-19. Read-only.*
