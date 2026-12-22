// Пич_Визуал · контракт v1 (Гвен_PE §4) + legacy-адаптер. Только именованные поля;
// flags через границу не идёт. Клоки: frame.tContent и seam.t0/t1 — tContent (сэмплы);
// units и окна зума — транспортный клок. Пороги детектора приходят в meta, не хардкодятся.
export type Source = 'ref' | 'blind' | 'none'
export type ZoomLevel = 'word' | 'line' | 'block'
/** T2.3: что показать, когда эталон и голос сходятся в одной картинке. */
export type PresentationMode = 'shared' | 'split' | 'reference-only' | 'voice-only' | 'empty'
/** T2.3: можно ли свести эталон и голос в одно время. VERIFIED заблокирован до протокола (MTA §5). */
export type TemporalCompatibility = 'VERIFIED' | 'PROVISIONAL' | 'UNAVAILABLE' | 'INVALID'
export interface ClockMap {
  tContent0: number; offsetSec: number; sr: number; fwd: string; inv: string
}
export interface Frame {
  tContent: number; f0Cents: number | null; source: Source; unconfirmed: boolean
  conf: number; depth: number | null; rms: number; octUp: boolean
  kStar: -1 | 0 | 1 | null; vetoReason: string | null; creak: boolean; residue: boolean
  /** 902: знаменатель масок отказа. Без него «нет звука» и «звук есть, но отказ» неотличимы. */
  voiced?: boolean
  /** v1r3: акустическая ось кадра — тишина / тихий звук / голос. Не путать с вердиктом. */
  acoustic?: 'silence' | 'quiet' | 'voiced'
  /** 51 Q4 / X1: детектор вызывался на кадре. quiet-подстановка depth=1.0 ⇒ false. */
  analyzed?: boolean
  /** v1r3: кадр требует вердикта (есть высота, но судить ещё нельзя) */
  needsVerdict?: boolean
  /** R4.2: короткий октавный фрагмент сложен классификатором, не исходные данные */
  octFolded?: boolean
}
export interface VoiceFrame {
  tContent: number; f0Cents: number | null; conf: number; octUp: boolean
  kStar: -1 | 0 | 1 | null; vetoReason: string | null; rms: number
  /** 007 T1.3: экземпляр источника голоса; кадры другого экземпляра отбрасываются */
  sourceInstance?: number
  /** C-03a: поколение сессии; кадры другого поколения не публикуются */
  generation?: number
}
export interface Seam { t0: number; t1: number; reason: string }
export type Span = [number, number]
export interface Units { words: Span[]; phrases: Span[]; lines: Span[]; blocks: Span[] }
export interface DrawRules { jumpCents: number; confirm: number; nMin: number; shareMax: number }
export interface Meta {
  contract: 'v1' | 'legacy-902'; stemSha: string; analyzerSha: string; sr: number
  hopSamples: number; frameSamples: number; confFloor: number; unitsSha: string | null
  seamClock: 'tContent' | 'wall'; lagFrames: number; draw: DrawRules
  /** добавки 902 (2026-11-19): канон масок отказа и связка клоков */
  maskId?: 'M1' | 'M2' | 'M3'
  maskDefs?: Record<string, string>
  clockMap?: ClockMap
  unitsClock?: 'transport'
  refusalRate?: number | null
  /** эталон партии прислан из TON·LAB (beLive.noteEvents@1), а не из движка */
  tonRef?: true
  /** эталон — контур вокального стема (движок на vocalReferenceTap) */
  stemRef?: true
  /** v1r3/P0: кто единственный писатель живого контура — бридж движка или вкладка */
  writer?: 'bridge' | 'tab'
  /** v2: состояние живого бриджа — почему кадров нет словами, а не «нет данных» */
  bridge?: {
    state: 'waiting-audio' | 'waiting-tap' | 'mic-only' | 'both' | 'error'
    detail: string
    refFrames: number
    voiceFrames: number
  }
  /** v1r3/P0: пороги квантования из данных, а не константой в UI */
  quant?: { jumpCents: number; confirm: number; nMin: number; confFloor: number }
  /** v1r3: явные знаменатели 902 — доли считаем от них, а не от общего числа кадров */
  denominators?: {
    framesTotal: number; voiced: number; judged: number; refusedVoiced: number
    silenceFrames: number; quietFrames: number
    silenceSec: number; quietSec: number; voicedSec: number
    judgedSec: number; refusedVoicedSec: number
  }
  /** живой поток: конец данных = «сейчас», а не последний кадр буфера */
  live?: true
}
export interface BridgeStatus {
  status: 'idle' | 'mic-only' | 'error' | 'running' | 'paused'
  message?: string
  generation?: number
  at: number
}
export interface PitchVizData {
  meta: Meta; ref: Frame[]; voice: VoiceFrame[]; seams: Seam[]; units: Units | null
  bridge?: BridgeStatus | null
  /** T2.4: presentation-модель; legacy ref/voice не меняются */
  presentation?: { ref: Frame[]; voice: VoiceFrame[] }
}
export interface Plaque { kind: 'amber' | 'red'; text: string }
export const DRAW_DEFAULT: DrawRules = { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 }

const rec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null)
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const spans = (v: unknown): Span[] =>
  arr(v)
    .map((p): Span | null => {
      const a = arr(p)
      const x = num(a[0])
      const y = num(a[1])
      return x !== null && y !== null ? [x, y] : null
    })
    .filter((p): p is Span => p !== null)

/**
 * Живой писатель (902 bridge) публикует ЧАСТИЧНУЮ meta: writer, quant, clockMap, maskId —
 * без sr/draw/stemSha. Полотно же считает от sr и draw. Без нормализации был TypeError
 * `reading 'nMin'` и чёрный экран всего приложения: визуал не имеет права падать.
 * sr берём из clockMap (у живого потока там 1000 — миллисекунды транспорта).
 */
export function requireMeta(m: Partial<Meta> | null | undefined): Meta {
  const src = m ?? {}
  const sr = num(src.sr) ?? num(src.clockMap?.sr) ?? 44100
  return {
    ...baseMeta(sr, src.hopSamples ?? Math.max(1, Math.round(sr / 43))),
    ...src,
    sr,
    draw: { ...DRAW_DEFAULT, ...(src.draw ?? {}) },
    seamClock: src.seamClock ?? 'tContent',
    lagFrames: src.lagFrames ?? 0,
  } as Meta
}

function baseMeta(sr: number, hop: number): Meta {
  return {
    contract: 'v1', stemSha: 'unknown', analyzerSha: 'unknown', sr, hopSamples: hop,
    frameSamples: hop * 2, confFloor: 0.12, unitsSha: null, seamClock: 'tContent',
    lagFrames: 3, draw: { ...DRAW_DEFAULT },
  }
}

/** legacy-экспорт 902 ({meta, reference|frames}): явные неизвестные, safe default unconfirmed=true. */
export function adaptLegacy(raw: unknown): { data: PitchVizData; plaques: Plaque[] } | null {
  if (!rec(raw)) {return null}
  const m = rec(raw.meta) ? raw.meta : {}
  const sr = num(m.sampleRate) ?? 44100
  const hop = num(m.hopSamples) ?? Math.round((num(m.hopSec) ?? 0.023219954648526078) * sr)
  const meta = baseMeta(sr, hop)
  meta.contract = 'legacy-902'
  meta.stemSha = str(m.source) ?? 'legacy'
  meta.analyzerSha = str(m.analyzerSha) ?? 'legacy'
  const rows = arr(raw.reference ?? raw.frames)
  const ref: Frame[] = rows.map((r): Frame => {
    const f = rec(r) ? r : {}
    const c = num(f.f0Cents ?? f.cents)
    return {
      tContent: Math.round((num(f.t) ?? 0) * sr), f0Cents: c,
      source: c === null ? 'none' : 'ref', unconfirmed: true,
      conf: num(f.conf) ?? 0, depth: num(f.depth), rms: num(f.rms) ?? 0,
      octUp: false, kStar: null, vetoReason: c === null ? 'no-ref' : null,
      creak: false, residue: false,
    }
  })
  const seams: Seam[] = []
  let open: number | null = null
  for (const f of ref) {
    if (f.f0Cents === null) {if (open === null) {open = f.tContent}}
    else if (open !== null) {seams.push({ t0: open, t1: f.tContent, reason: 'no-ref' }); open = null}
  }
  const u = rec(raw.units) ? raw.units : null
  const units: Units | null = u
    ? { words: spans(u.words), phrases: spans(u.phrases), lines: spans(u.lines), blocks: spans(u.blocks) }
    : null
  const plaques: Plaque[] = [
    { kind: 'red', text: 'legacy-контракт: unconfirmed неизвестен ⇒ true ⇒ пунктир и немой Билли; source выведен адаптером; октава-флаг n/a; швы — эвристика null-runs' },
    { kind: 'amber', text: 'голосовой дорожки нет: сравнительные реплики непроверяемы (нужен v1 ref+голос)' },
    { kind: 'amber', text: 'задержка не измерена: курсор = tContent, своей арифметики нет' },
  ]
  if (!units || units.phrases.length === 0) {
    plaques.push({ kind: 'amber', text: 'единицы не подключены: окна зума временные, не продуктовые границы' })
  }
  return { data: { meta, ref, voice: [], seams, units }, plaques }
}

/** v1-payload: валидация meta, конверсия швов wall→tContent, сверка unitsSha. */
export function adaptV1(raw: unknown): { data: PitchVizData; plaques: Plaque[] } | null {
  if (!rec(raw) || !rec(raw.meta)) {return null}
  const m = raw.meta
  const need = ['stemSha', 'analyzerSha', 'sr', 'hopSamples', 'frameSamples', 'confFloor', 'unitsSha']
  const miss = need.filter((k) => m[k] === undefined)
  if (miss.length > 0) {return null}
  const sr = num(m.sr) ?? 44100
  const hop = num(m.hopSamples) ?? 1024
  const meta = baseMeta(sr, hop)
  meta.stemSha = str(m.stemSha) ?? 'unknown'
  meta.analyzerSha = str(m.analyzerSha) ?? 'unknown'
  meta.frameSamples = num(m.frameSamples) ?? hop * 2
  meta.confFloor = num(m.confFloor) ?? 0.12
  meta.unitsSha = str(m.unitsSha)
  meta.lagFrames = num(m.lagFrames) ?? 0
  meta.seamClock = m.seamClock === 'wall' ? 'wall' : 'tContent'
  const mask = m.maskId === 'M1' || m.maskId === 'M2' || m.maskId === 'M3' ? m.maskId : undefined
  meta.maskId = mask
  if (rec(m.maskDefs)) {
    const defs: Record<string, string> = {}
    for (const [k, v] of Object.entries(m.maskDefs)) { if (typeof v === 'string') { defs[k] = v } }
    meta.maskDefs = defs
  }
  if (rec(m.clockMap)) {
    const cm = m.clockMap
    const t0 = num(cm.tContent0); const off = num(cm.offsetSec); const sr2 = num(cm.sr)
    if (t0 !== null && off !== null && sr2 !== null) {
      meta.clockMap = { tContent0: t0, offsetSec: off, sr: sr2,
        fwd: str(cm.fwd) ?? 'transportSec = (tContent - tContent0) / sr + offsetSec',
        inv: str(cm.inv) ?? 'tContent = round((transportSec - offsetSec) * sr) + tContent0' }
    }
  }
  if (m.unitsClock === 'transport') { meta.unitsClock = 'transport' }
  meta.refusalRate = m.refusalRate === null ? null : (num(m.refusalRate) ?? null)
  if (rec(m.draw)) {
    meta.draw = {
      jumpCents: num(m.draw.jumpCents) ?? DRAW_DEFAULT.jumpCents,
      confirm: num(m.draw.confirm) ?? DRAW_DEFAULT.confirm,
      nMin: num(m.draw.nMin) ?? DRAW_DEFAULT.nMin,
      shareMax: num(m.draw.shareMax) ?? DRAW_DEFAULT.shareMax,
    }
  }
  const plaques: Plaque[] = []
  const ref: Frame[] = arr(raw.ref).map((r): Frame => {
    const f = rec(r) ? r : {}
    const src: Source = f.source === 'blind' ? 'blind' : f.source === 'none' ? 'none' : 'ref'
    const k = num(f.kStar)
    return {
      tContent: num(f.tContent) ?? 0, f0Cents: num(f.f0Cents), source: src,
      unconfirmed: f.unconfirmed === true, conf: num(f.conf) ?? 0, depth: num(f.depth),
      rms: num(f.rms) ?? 0, octUp: f.octUp === true,
      kStar: k === -1 || k === 0 || k === 1 ? k : null,
      vetoReason: str(f.vetoReason), creak: f.creak === true, residue: f.residue === true,
      voiced: f.voiced === true ? true : f.voiced === false ? false : undefined,
    }
  })
  const voice: VoiceFrame[] = arr(raw.voice).map((r): VoiceFrame => {
    const f = rec(r) ? r : {}
    const k = num(f.kStar)
    return {
      tContent: num(f.tContent) ?? 0, f0Cents: num(f.f0Cents), conf: num(f.conf) ?? 0,
      octUp: f.octUp === true, kStar: k === -1 || k === 0 || k === 1 ? k : null,
      vetoReason: str(f.vetoReason), rms: num(f.rms) ?? 0,
    }
  })
  let seams: Seam[] = arr(raw.seams).map((s): Seam => {
    const o = rec(s) ? s : {}
    return { t0: num(o.t0) ?? 0, t1: num(o.t1) ?? 0, reason: str(o.reason) ?? 'no-ref' }
  })
  if (meta.seamClock === 'wall') {
    const off = meta.frameSamples / 2 + meta.lagFrames * meta.hopSamples
    seams = seams.map((s) => ({ ...s, t0: s.t0 - off, t1: s.t1 - off }))
    meta.seamClock = 'tContent'
    plaques.push({ kind: 'amber', text: 'швы конвертированы wall→tContent при загрузке (offset из meta)' })
  }
  const u = rec(raw.units) ? raw.units : null
  const units: Units | null = u
    ? { words: spans(u.words), phrases: spans(u.phrases), lines: spans(u.lines), blocks: spans(u.blocks) }
    : null
  if (meta.unitsSha !== meta.analyzerSha) {
    plaques.push({ kind: 'red', text: 'unitsSha ≠ analyzerSha: границы единиц не рисуются; окна зума — не продуктовые границы' })
  }
  if (voice.length === 0) {plaques.push({ kind: 'amber', text: 'голосовой дорожки нет: сравнительные реплики непроверяемы' })}
  plaques.push({ kind: 'amber', text: 'задержка не измерена: курсор = tContent движка' })
  return { data: { meta, ref, voice, seams, units }, plaques }
}

export function adaptPayload(raw: unknown): { data: PitchVizData; plaques: Plaque[] } | null {
  if (rec(raw) && rec(raw.meta) && raw.meta.contract === 'v1') {return adaptV1(raw)}
  return adaptLegacy(raw)
}
