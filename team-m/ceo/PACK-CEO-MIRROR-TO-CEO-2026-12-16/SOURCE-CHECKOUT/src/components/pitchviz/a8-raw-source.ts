// 702 · sandbox only · read-only offline raw contour for the A8 vocal line.
// Цель: синяя линия обязана покрывать весь трек и переживать релоад/seek.
// Замок useLivePitchFeed.ts и канон med7nc НЕ трогаются: здесь свой кэш на
// тот же `analyzeVocalsFrames`, под флагом ?a8=1. Результат чисто render-only.
// 23.11: применяем тот же stabilizeFrames (медиана ±2, дыры ≤2 кадра), что и
// нотный контур 902 — иначе офлайн-слой сыплет одиночными точками/пилообразным
// шумом. `?a8stab=0` оставляет сырые кадры для A/B. Канон не меняется.
import { analyzeVocalsFrames, getVocalsUrl, stabilizeFrames } from '../../sandbox702/upcoming-notes'
import { classifyOctFragments } from './oct-fragment-classifier'
import type { Frame } from './contract'
import { DEV_DIAGNOSTICS, diagnosticParam, octaveEvidenceEnabled } from '../../sandbox702/pitchline/dev-diagnostics'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface Cache {
  key: string
  frames: Frame[]
  status: Status
  progress: number
  error: string | null
  abort: AbortController | null
  stats: Record<string, number>
}

const cache: Cache = {
  key: '', frames: [], status: 'idle', progress: 0, error: null, abort: null, stats: {},
}

// Счётчики «ошметков» для R4.2: одиночные voiced-кадры и короткие прогоны.
function frameStats(frames: readonly Frame[]): Record<string, number> {
  let voiced = 0, nullF0 = 0, singletons = 0, shortRunFrames = 0, runs = 0
  let run = 0
  const flush = (): void => {
    if (run === 0) { return }
    runs++
    if (run <= 2) { shortRunFrames += run }
    run = 0
  }
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].f0Cents === null) { nullF0++; flush(); continue }
    voiced++
    if ((i === 0 || frames[i - 1].f0Cents === null)
      && (i === frames.length - 1 || frames[i + 1].f0Cents === null)) { singletons++ }
    run++
  }
  flush()
  const dts: number[] = []
  for (let i = 1; i < frames.length; i++) {
    const dt = (frames[i].tContent - frames[i - 1].tContent) / 1000
    if (Number.isFinite(dt) && dt > 0) { dts.push(dt) }
  }
  dts.sort((a, b) => a - b)
  const dtSec = dts.length > 0 ? dts[Math.floor(dts.length / 2)] : 1024 / 44100
  return { total: frames.length, voiced, nullF0, singletons, shortRunFrames, runs, dtSec: +dtSec.toFixed(6) }
}

type OfflineRow = { timeSec: number; midi: number | null; depth: number; amb: number; octFolded?: boolean; midiF?: number; rms?: number; octLifted?: boolean; octProven?: boolean }

/**
 * 702 experimental (?smooth=1): display-only contour smoothing.
 * YIN alternates octaves on short frames (105 jumps > 6 st in BTH 20-40 s vs 0
 * for CREPE). Unwrap each frame to the running reference, then median-5. Only
 * midiF is changed; notes, scoring and metrics keep the raw midi. Frames that
 * were explicitly lifted by ?octlift=1 stay untouched.
 */
export function smoothDisplayRows(rows: OfflineRow[]): OfflineRow[] {
  const vals = rows.map(r => (r.midi === null ? null : (r.midiF ?? r.midi)))
  const unwrapped: Array<number | null> = []
  let ref: number | null = null
  for (const v of vals) {
    if (v === null) { unwrapped.push(null); continue }
    if (ref === null) { ref = v; unwrapped.push(v); continue }
    let best = v
    for (const sh of [-24, -12, 12, 24]) {
      if (Math.abs(v + sh - ref) < Math.abs(best - ref)) { best = v + sh }
    }
    if (Math.abs(best - ref) > 6) { best = v }
    unwrapped.push(best)
    ref = ref * 0.9 + best * 0.1
  }
  const smoothed: Array<number | null> = []
  for (let i = 0; i < unwrapped.length; i++) {
    const v = unwrapped[i]
    if (v === null) { smoothed.push(null); continue }
    const win: number[] = []
    for (let k = i - 2; k <= i + 2; k++) {
      const w = unwrapped[k]
      if (w !== null && w !== undefined) { win.push(w) }
    }
    win.sort((a, b) => a - b)
    const med = win[Math.floor(win.length / 2)]
    // Edge-preserving: replace only real spikes, keep vibrato and glides.
    smoothed.push(Math.abs(v - med) > 3 ? med : v)
  }
  return rows.map((r, i) => {
    if (r.octLifted === true || r.octProven === true || vals[i] === null) { return r }
    return { ...r, midiF: smoothed[i] ?? r.midiF }
  })
}

function toFrames(rows: OfflineRow[]): Frame[] {
  return rows.map((r) => {
    const voiced = r.midi !== null
    return {
      tContent: Math.round(r.timeSec * 1000),
      // Пич_з · 29.11: кривую кормим НЕквантованной высотой (midiF — суб-семпл
      // parabolicTau); Math.round(midi)*100 стирал вибрато на уровне кадра.
      // Нотная цепочка не меняется: она живёт на целом midi.
      f0Cents: voiced ? ((r.midiF ?? r.midi) as number) * 100 : null,
      // Пич_з · 29.11: реальный rms кадра (для огибающей Ф3) вместо нуля —
      // detectFrameMidi теперь отдаёт его аддитивно, как midiF.
      rms: r.rms ?? 0,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
      depth: r.depth,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'no-ref',
      creak: false,
      residue: false,
      voiced,
      octFolded: r.octFolded === true,
    }
  })
}

function ensure(): void {
  const url = getVocalsUrl()
  if (!url) { return }
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const rawMode = diagnosticParam(DEV_DIAGNOSTICS, params, 'a8stab', '0')
  const octFixOff = diagnosticParam(DEV_DIAGNOSTICS, params, 'a8octfix', '0')
  // 702 experimental: ?octlift=1 lifts a short two-octave dip to the middle
  // octave. Off by default; the key keeps A/B from reusing baseline frames.
  const octLiftOn = diagnosticParam(DEV_DIAGNOSTICS, params, 'octlift')
  const smoothOn = diagnosticParam(DEV_DIAGNOSTICS, params, 'smooth')
  // MP-F1-03: detector-level octave evidence is a developer diagnostic flag.
  // User ?oct=1 must not change the product pitch data.
  const octEvidenceOn = octaveEvidenceEnabled(DEV_DIAGNOSTICS, params)
  // Центр_72 · 01.12 · CHORUS-OCTAVE З2: ?sublift=1 — пост-слой подъёма субгармоники
  // (pitch/subharmonic-lift.ts), тем же местом конвейера, что слой D. По умолчанию выкл.
  const subLiftOn = diagnosticParam(DEV_DIAGNOSTICS, params, 'sublift')
  // 702 · 01.12 · ?octroot=1 — рабочая связка both+sub (лучшая ветка Фазы 1).
  // ?residue=both оставляет только корневой предикат для A/B; descent не входит.
  const octRootOn = diagnosticParam(DEV_DIAGNOSTICS, params, 'octroot')
  const residueBothOn = octRootOn || diagnosticParam(DEV_DIAGNOSTICS, params, 'residue', 'both')
  const subLiftEffective = subLiftOn || octRootOn
  // 01.12 · ?octproven=1|2 — метка «октава установлена детектором» (H4 Гвен_исс_2).
  // 1 — на каждом кадре с вердиктом, 2 — только там, где блок реально сдвинул высоту.
  // Действует только на видимый путь (?smooth=1): нотную цепочку метка не трогает.
  const octProvenRaw = DEV_DIAGNOSTICS && params ? params.get('octproven') : undefined
  const octProvenMode: 'off' | 'verdict' | 'moved' =
    octProvenRaw === '1' ? 'verdict' : octProvenRaw === '2' ? 'moved' : 'off'
  // 01.12 · ?octmode=off|shorten|lengthen|both — какая ветка октавной защиты работает.
  // Замер сетки residue×octMode (5 треков, канон C1): `off` дал exact 997 / below 14 /
  // above 109 против `both` 974/63/120. То есть защита в целом убыточна, и это надо
  // слышать, а не только читать. Пустое значение = прежний дефолт движка ('both').
  const octModeRaw = DEV_DIAGNOSTICS && params ? params.get('octmode') : undefined
  const octMode: 'off' | 'shorten' | 'lengthen' | 'both' | undefined =
    octModeRaw === 'off' || octModeRaw === 'shorten' || octModeRaw === 'lengthen' || octModeRaw === 'both'
      ? octModeRaw
      : undefined
  // Ключ включает все режимы: A/B обязан пересчитать кэш, а не взять старые кадры.
  const key = url + '|' + (rawMode ? 'raw' : 'stab') + '|' + (octFixOff ? 'oct0' : 'oct1')
    + '|' + (octLiftOn ? 'lift1' : 'lift0') + '|' + (smoothOn ? 'smooth1' : 'smooth0')
    + '|' + (octEvidenceOn ? 'ev1' : 'ev0') + '|' + (subLiftEffective ? 'sub1' : 'sub0')
    + '|' + (residueBothOn ? 'res2' : 'res0') + '|' + (octRootOn ? 'root1' : 'root0')
    + '|' + (octProvenMode === 'off' ? 'pv0' : `pv${octProvenMode}`)
    + '|' + (octMode ?? 'def')
  if (cache.key === key && (cache.status === 'ready' || cache.status === 'loading')) { return }
  cache.abort?.abort()
  cache.key = key
  cache.frames = []
  cache.stats = {}
  cache.progress = 0
  cache.error = null
  cache.status = 'loading'
  const ac = new AbortController()
  cache.abort = ac
  void analyzeVocalsFrames(url, { chunkSec: 0.25, octaveEvidence: octEvidenceOn, subharmonicLift: subLiftEffective, residueMode: residueBothOn ? 'both' : 'legacy', octProvenMode, ...(octMode ? { octMode } : {}) }, (pct) => {
    if (!ac.signal.aborted) { cache.progress = pct }
  }, ac.signal).then((rows) => {
    if (ac.signal.aborted || cache.key !== key) { return }
    const rawRows = rows as OfflineRow[]
    const stabilized = rawMode ? rawRows : stabilizeFrames(rawRows, { octaveDipLift: octLiftOn })
    // N1 (CENTER52-R42-CLOSING): cache.frames is empty here. Compute the pin
    // from the stabilized rows that actually feed the classifier.
    const dtSec = frameStats(toFrames(stabilized)).dtSec || 1024 / 44100
    const classified = classifyOctFragments(stabilized, { W: 13, G: 4, Lmax: 8, dtSec, glissMinStPerSec: 0.5 })
    const repaired = octFixOff ? { rows: stabilized, fixed: 0 } : { rows: classified.rows, fixed: classified.folds }
    const displayRows = smoothOn ? smoothDisplayRows(repaired.rows as OfflineRow[]) : repaired.rows
    cache.frames = toFrames(displayRows as OfflineRow[])
    cache.stats = { ...frameStats(cache.frames), octFixes: repaired.fixed, dtSec }
    cache.progress = 100
    cache.status = 'ready'
  }).catch((e: unknown) => {
    if (ac.signal.aborted) { return }
    cache.error = String(e).slice(0, 160)
    cache.status = 'error'
  })
}

export interface A8RawSource {
  readonly frames: Frame[]
  readonly status: Status
  readonly progress: number
  readonly key: string
  readonly error: string | null
  readonly stats: Record<string, number>
  ensure(): void
}

export function getA8RawSource(): A8RawSource {
  return {
    get frames() { return cache.frames },
    get status() { return cache.status },
    get progress() { return cache.progress },
    get key() { return cache.key },
    get error() { return cache.error },
    get stats() { return cache.stats },
    ensure,
  }
}
