# 02 · Контракт данных: на что ты опираешься

007 → Гвен_исс_3 · 02.12.2026 · документ 2 из 5

Здесь четыре модуля целиком, без сокращений. Это **вход** твоей работы, а не задание: их не надо
переделывать. Их надо понять до последнего поля — потому что любой твой порог будет жить внутри
этих структур, и если ты назовёшь знаменатель не тот, что здесь, число будет верным арифметически
и ложным по смыслу.

---

## 1. Правила контракта (пять штук, нарушение = баг)

1. **Имена полей `Frame` не переименовываются.** Это поле-в-поле копия выхода детектора. Мы уже
   дорого заплатили за расхождение имён между звенями; контракт — единственное место, где это
   запрещено буквально.
2. **Единица — в имени.** `*Sec` — секунды, `*Ms` — миллисекунды, `cents` — центы над C-1
   (`MIDI · 100`), `*Samples` — сэмплы, `*Frames` — кадры, `*Hz` — герцы. Поле без суффикса —
   величина без единицы (доля, счётчик, флаг).
3. **Клоков два, и они не взаимозаменяемы.** `tContent` — сэмпловый клок контента (считать по нему);
   `units` и окна зума — транспортный клок (показывать по нему). Пересчёт — только через `ClockMap`,
   руками не складывать.
4. **Флаги через границу не идут.** Признак может быть внутри рендера, но в контракт попадает
   значение, а не «включён ли режим X».
5. **Пороги не хардкодятся.** Они приходят в `meta` (`draw`, `quant`, `confFloor`). Если твой
   порог окажется верным — он должен уметь приехать в `meta` полем, а не константой в трёх местах.

---

## 2. `pitch/types.ts` — формат кадра детектора

Это тот кадр, из которого рождается всё остальное. Обрати внимание на поля, которых обычно нет
в учебных контрактах: `kStar` (класс октавы: −1 / 0 / +1), `vetoReason` (почему кадр отвергнут),
`residue` (сработал ли тест, порождающий призрак), `creak` (скрип), `deltaConf` (уверенность
в оценке задержки). Кадр уже знает о себе больше, чем показывает линия.

```ts
import type { WorkletMessage } from '../../audio/pitch/types';
import { RefTrack } from './RefTrack';
import type { RefState } from './RefTrack';
export type { RefState };

/**
 * 702 · песок: единый контракт движка питча.
 * Старый PitchEngine удовлетворяет ему структурно, новый адаптер — явно.
 * PitchTab больше не привязан к конкретному классу.
 */
export interface PitchEngineLike {
  subscribe(fn: (msg: WorkletMessage) => void): () => void;
  initFromNode(node: AudioNode): Promise<void>;
  initFromMic(): Promise<void>;
  retarget(node: AudioNode): Promise<void>;
  pause(): void;
  resume(): void;
  destroy(): void;
}

export type PitchSource = 'ref' | 'blind' | 'none';

/** D-25-A + поля «окна v2» (HANDOFF-702-SONNET-WINDOW-V2.md §4). */
export interface PitchFrameV3 {
  /** 0 когда голоса нет */
  f0: number;
  midi: number;
  cents: number;
  conf: number;
  rms: number;
  source: PitchSource;
  octUp: boolean;
  winDepth: number;
  unconfirmed: boolean;
  topK: Array<{ f0: number; mass: number }>;
  entropy: number;
  /** метка центра содержимого кадра, мс (DOMHighResTimeStamp / performance.now) */
  tContentMs: number;
  /** использованная Δ (мс) — из LatencyModel */
  deltaUsedMs: number;
  /** R1b: машинная Δ (мс) = commit + output + input; performer в неё не входит */
  deltaPhysMs: number;
  /** оценочная Δ (мс), если оценщик активен; 0 иначе */
  deltaEstMs: number;
  /** confidence оценщика (0..1) */
  deltaConf: number;
  /** состояние эталона в момент look */
  refState: RefState;
  /** реальный каденс кадра (сэмплов) */
  hopSamples: number;
  /** 902 · 17.11: высота эталона, на которой смотрело окно (null — эталон не дошёл).
   *  Без неё постфактум нельзя отличить «эталон не дошёл» от «эталон соврал». */
  refHzNum?: number | null;
  /** возраст найденной точки эталона, мс */
  refAgeMs?: number;
  /** прошёл ли кадр VAD ядра и по уровню (для аудита вето `ref`) */
  vadPassed?: boolean;
  /** причина вето `ref` (null — вето не было) */
  vetoReason?: 'below-abs-gate' | 'core-unvoiced' | 'low-conf' | 'blind-low-conf' | null;
  /** 902 · 17.11 · ГВЕН: сетка — поле паспорта, а не подразумеваемое.
   *  Живой тракт и офлайн-экспортёр живут на РАЗНЫХ сетках; без этих полей
   *  нельзя ни вывести латентность, ни сравнивать «живое против стема». */
  sr?: number;
  frameSamples?: number;
  tickMs?: number;
  lagFrames?: number;
}

export interface RefPoint {
  /** R1b: секунды AudioContext (content-center из currentFrame), не performance.now */
  t: number;
  hz: number;
}

/**
 * Один контекст на пару vocal / mic. refHistory нужен для t_ref = playhead − Δ
 * (§3.1): эталон берётся не «сейчас», а с задержкой outputLatency + τ_react.
 */
export interface PitchV2Context {
  refHistory: RefPoint[];
  /** типизированное кольцо эталона (MAP-2 §4.3, N1/N4): метки контент-центра + refState */
  refTrack: RefTrack;
  thetaWin: number;
  deltaSec: number;
  tauReactSec: number;
  frame: number;
}

export interface WindowV2Config {
  thetaWin: number;
  tolerance: number;
  halfLagFloor: number;
  halfLagSpan: number;
  /** Р4: октава ВВЕРХ только если полулаг-провал СТРОГО глубже полного лага
   *  минус этот запас. Иначе «полулаг» — 2-я гармоника ⇒ ложный скачок. */
  octMargin: number;
}

export interface WindowV2Result {
  /** 0 когда source === 'none' — это «не знаю», а не «ноль» */
  f0: number;
  source: PitchSource;
  octUp: boolean;
  winDepth: number;
  unconfirmed: boolean;
  pickTau: number;
  edge: boolean;
  halfDepth: number;
  halfTau: number;
  halfF0: number;
  /** Полный лаг до возможной транспозиции — нужен, чтобы откатить удержание. */
  pickedF0: number;
  refHz: number | null;
}

/** Инвариант скоринга T-9: только ref, только raw, без unconfirmed. */
export function isScoreable(f: Pick<PitchFrameV3, 'source' | 'unconfirmed'>): boolean {
  return f.source === 'ref' && !f.unconfirmed;
}
```

---

## 3. `pitchviz/contract.ts` — контракт витрины

Это то, что витрина обязана потреблять и отдать дальше. Ключевое для твоих задач:

- `Frame.kStar: -1 | 0 | 1 | null` — класс октавы **на кадре**; `null` = неизвестно, это не ноль;
- `Frame.unconfirmed` — кадр ещё не подтверждён (кандидат, не факт);
- `Frame.vetoReason` — почему кадр не считается звучащим;
- `Frame.depth` — глубина модуляции (вибрато); она понадобится тебе в правиле отказа;
- `Meta.draw` / `Meta.quant` — пороги рисования приходят **снаружи**, не из констант;
- `Meta.refusalRate` — доля отказов, если она посчитана; `null` ≠ 0.

```ts
// Пич_Визуал · контракт v1 (Гвен_PE §4) + legacy-адаптер. Только именованные поля;
// flags через границу не идёт. Клоки: frame.tContent и seam.t0/t1 — tContent (сэмплы);
// units и окна зума — транспортный клок. Пороги детектора приходят в meta, не хардкодятся.
export type Source = 'ref' | 'blind' | 'none'
export type ZoomLevel = 'word' | 'line' | 'block'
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
export interface PitchVizData { meta: Meta; ref: Frame[]; voice: VoiceFrame[]; seams: Seam[]; units: Units | null; bridge?: BridgeStatus | null }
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
```

---

## 4. `pitchline/contract.ts` — контракт линии

Здесь важно, что такое `Contour`, `ContourSegment` и `NoteSpan` и как они между собой связаны:
`points` — кадры, `segments` — непрерывные куски, `notes` — ноты поверх сегментов. Индексы
`pointIndexStart/EndExclusive` — половина открытая, как в JS-слайсах; ошибка на единицу здесь
даёт «пропавшую ноту» без единой ошибки типа.

`NoteSpan.targetMidi` — зачем ноте цель: нота эталона и спетая нота живут в одной структуре,
и это единственное место, где note-level и frame-level соприкасаются. Соприкасаются — не значит
смешиваются: `notes` для карточек, `points` для линии.

```ts
// PitchLine · contract v1 (Ф0, amended in Ф1). Types and DEFAULT_PARAMS only: no functions, no logic,
// no imports. Every field carries its unit in its name: *Sec (seconds), cents (cents above
// C-1 = MIDI*100), *Ms (milliseconds), *Hz (hertz), *Samples (samples), *Frames (frames).
// Frame is a field-for-field copy of the input contract; its field names must not be renamed.

export type Source = 'ref' | 'blind' | 'none'

/** Detector output. tContent is a sample clock; f0Cents is null when there is no pitch. */
export interface Frame {
  /** Sample clock of the frame. */
  tContent: number
  /** Cents above C-1 (MIDI*100); null = no pitch on this frame. */
  f0Cents: number | null
  source: Source
  unconfirmed: boolean
  /** Confidence, 0..1. */
  conf: number
  depth: number | null
  /** Loudness, 0..1; used by the envelope in phase F3. */
  rms: number
  octUp: boolean
  kStar: -1 | 0 | 1 | null
  vetoReason: string | null
  creak: boolean
  residue: boolean
  /** True when the frame carries a judged pitch. */
  voiced?: boolean
  acoustic?: 'silence' | 'quiet' | 'voiced'
}

/** One contour point: one input frame, on the uniform hop grid. */
export interface ContourPoint {
  /** Centre time of the frame, seconds. */
  tSec: number
  /** Cents above C-1 (MIDI*100); null = no pitch. Raw pitch may remain voiced=false. */
  cents: number | null
  /** Detector confidence, 0..1. */
  conf: number
  /** cents !== null && conf >= Params.lineConfFloor. confFloor is the data-validity floor, not the line threshold. */
  voiced: boolean
}

/** A contiguous run of voiced points, cut by gapBreakMs or a confirmed jumpCents. */
export interface ContourSegment {
  /** First point index in Contour.points. */
  pointIndexStart: number
  /** One past the last point index (exclusive). */
  pointIndexEndExclusive: number
}

/** A note: immutable detected pitch, editable boundaries and target. */
export interface NoteSpan {
  /** Deterministic, position-derived id; used as the EditSet key. */
  noteId: string
  /** Left boundary, seconds. */
  tStartSec: number
  /** Right boundary, seconds. */
  tEndSec: number
  /** First point index in Contour.points. */
  pointIndexStart: number
  /** One past the last point index (exclusive). */
  pointIndexEndExclusive: number
  /** Representative detected pitch, cents above C-1 (MIDI*100). Not changed by boundary edits. */
  pitchCents: number
  /** Nearest semitone, MIDI 0..127; the goal of an edit. */
  targetMidi: number
}

/** The line as an object: uniform points plus derived segments and notes. */
export interface Contour {
  points: readonly ContourPoint[]
  segments: readonly ContourSegment[]
  notes: readonly NoteSpan[]
}

/** A point of a per-note offset curve: cents relative to the note target. */
export interface CurvePoint {
  /** Absolute time inside the note, seconds. */
  tSec: number
  /** Offset from the note target, cents. */
  cents: number
}

/** Sparse per-note change. An absent field means "no such edit"; never write null or 0 as a marker. */
export interface NoteEdit {
  /** New target semitone, MIDI 0..127. */
  targetMidi?: number
  /** Constant shift of the whole note, cents. */
  centsOffset?: number
  /** Per-note curve, at least two points when present. */
  curve?: readonly CurvePoint[]
}

/** Sparse map: a note without edits has no key at all. */
export type EditSet = Readonly<Record<string, NoteEdit>>

/** All parameters required, flat, no nested objects. Units live in the field names. */
export interface Params {
  /** Audio sample rate, Hz. */
  sampleRateHz: number
  /** Analysis hop, samples. */
  hopSamples: number
  /** Minimum confidence for a point to be voiced, 0..1. */
  confFloor: number
  /** Min confidence for a line point to be voiced, 0..1; detector-level confFloor remains 0.12. */
  lineConfFloor: number
  /** Difference treated as a jump, cents. */
  jumpCents: number
  /** Consecutive frames required to confirm a jump, frames. */
  confirmFrames: number
  /** Largest silent gap the line may bridge, ms. */
  gapBreakMs: number
  /** Minimum confirmed note duration, ms. */
  minNoteMs: number
  /** Drift window width, ms. */
  windowMs: number
  /** Vibrato depth multiplier, 0..1 (1 = untouched). */
  depthScale: number
  /** Length of the pull into a note target, ms (0 = no transition). */
  transitionMs: number
}

// Derivation bases. Named so no threshold appears as an unnamed literal.
const SAMPLE_RATE_HZ = 44100
const HOP_SAMPLES = 1024
const HOP_MS = (HOP_SAMPLES / SAMPLE_RATE_HZ) * 1000
const LINE_CONF_FLOOR = 0.5
const GAP_BREAK_HOPS = 1.5
const NOTE_MIN_FRAMES = 6
const DRIFT_MEDIAN_FRAMES = 7

/** Caution: measured constants of the project. Do not "improve" the numbers. */
export const DEFAULT_PARAMS: Readonly<Params> = Object.freeze({
  sampleRateHz: SAMPLE_RATE_HZ,
  hopSamples: HOP_SAMPLES,
  confFloor: 0.12,
  lineConfFloor: LINE_CONF_FLOOR,
  jumpCents: 300,
  confirmFrames: 2,
  gapBreakMs: HOP_MS * GAP_BREAK_HOPS,
  minNoteMs: HOP_MS * NOTE_MIN_FRAMES,
  windowMs: HOP_MS * DRIFT_MEDIAN_FRAMES,
  depthScale: 1,
  transitionMs: 0,
})
```

---

## 5. `note-score.ts` — note-level метрика (карточки будут на ней)

Это **не** кадровый сигнал. Это агрегат: доля кадров внутри ноты, попавших в `|cents| ≤ 25`.
Тебе он нужен по двум причинам:

1. документ 04 (карточки) стоит на этих определениях — знаменатели уже выбраны, и менять их
   в карточке нельзя без нового канона;
2. это **образец того, как нельзя делать R2**: здесь агрегат по ноте, а тебе нужен вердикт
   по кадру, в реальном времени, с гистерезисом. Общее у них — только идея «в зоне», не число.

Обрати внимание на `HIT_CENTS = 25` и `SPLIT_THRESHOLD = 0.4`: это note-level константы,
выведенные на нотах. **Молча переиспользовать 25 центов на кадре нельзя** — в R2 порог
нужно вывести заново и показать, почему он такой.

```ts
/**
 * pitch/note-score.ts — метрика приёмки «попал / мимо» (702, 16.11).
 *
 * Чистый модуль: ни DOM, ни сторы, ни файлы 902. Вход — уже посчитанные
 * ноты стема и кадры микрофона в контент-времени. Единственная роль —
 * превратить их в воспроизводимые числа, чтобы «прод-готово» не зависело
 * от субъективного F5.
 *
 * Дефиниции согласованы с 902 (BRIEF-4 §3):
 *  hitPct              — доля кадров |cents| ≤ 25 ВНУТРИ ноты;
 *  timeInTunePct       — доля кадров |cents| ≤ 25 среди ЗВУЧАЩИХ (rms ≥ gate);
 *  octaveMismatchPct   — доля нот, где спетая октава отличается на 12±1 пт;
 *  splitNotesPct       — доля нот с split ≥ 0.4 (фрай, НЕ ошибка).
 *
 * scoreMode разделяет две роли по BRIEF-4 §2:
 *  - цель показа              — строгая октава (note.midi);
 *  - оценка попадания         — класс высоты + отдельный octaveMismatch.
 * Поэтому hitPct считается по классу, а октавное расхождение показывается
 * отдельной строкой.
 */

export const HIT_CENTS = 25;
export const SPLIT_THRESHOLD = 0.4;
export const DEFAULT_RMS_GATE = 0.003;
const MIN_FRAMES_FOR_HIT = 2;
const OCTAVE_MIN = 11;
const OCTAVE_MAX = 13;

export interface ScoreNote {
  midi: number;
  startSec: number;
  endSec: number;
  /** 0…1, фрай; не ошибка, отдельная строка отчёта. */
  split?: number;
  /** Подсказка аналайзера; в скоринг не влияет. */
  octFlag?: 'clean' | 'amb';
}

export interface ScoreFrame {
  /** контент-время кадра, секунды; та же база, что у нот стема. */
  timeSec: number;
  /** дробный MIDI из движка (не округлять!). */
  midi: number | null;
  /** отклонение от неизвестной ноты; если есть, предпочитаем midi. */
  cents?: number | null;
  rms?: number;
}

export interface NoteScore {
  midi: number;
  startSec: number;
  endSec: number;
  /** доля кадров в строю, 0…1; null, если кадров < 2. */
  hitPct: number | null;
  /** средний |cents| по кадрам ноты. */
  centsAvg: number | null;
  /** 95-й перцентиль |cents|. */
  centsP95: number | null;
  /** спетая октава отличается на 12±1 пт. */
  octaveMismatch: boolean;
  /** фрай ≥ 0.4; не ошибка. */
  split: boolean;
  frames: number;
}

export interface TrackScore {
  noteHitPct: number | null;
  timeInTunePct: number | null;
  octaveMismatchPct: number;
  splitNotesPct: number;
  notes: NoteScore[];
  scoredNotes: number;
  totalNotes: number;
}

function p95(values: number[]): number | null {
  if (!values.length) {return null;}
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1);
  return sorted[idx];
}

function mean(values: number[]): number | null {
  if (!values.length) {return null;}
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Знак не важен: всегда модуль отклонения от центра ноты. */
function centsAbs(frame: ScoreFrame, noteMidi: number): number | null {
  const fromCents = frame.cents;
  if (fromCents !== null && fromCents !== undefined && Number.isFinite(fromCents)) {
    return Math.abs(fromCents);
  }
  if (frame.midi === null || !Number.isFinite(frame.midi)) {return null;}
  // Класс высоты: разница по модулю 12, приведённая к [-6, +6].
  let d = (frame.midi - noteMidi) * 100;
  d = ((d + 600) % 1200 + 1200) % 1200 - 600;
  return Math.abs(d);
}

/** Октавное расхождение: 11…13 полутонов, отдельно от попадания в класс. */
function octaveDiffers(frame: ScoreFrame, noteMidi: number): boolean {
  if (frame.midi === null || !Number.isFinite(frame.midi)) {return false;}
  const d = Math.round(frame.midi - noteMidi);
  return Math.abs(d) >= OCTAVE_MIN && Math.abs(d) <= OCTAVE_MAX;
}

export function scoreNote(
  note: ScoreNote,
  frames: ScoreFrame[],
  hitCents: number = HIT_CENTS,
): NoteScore {
  const inside = frames.filter(
    f => f.timeSec >= note.startSec && f.timeSec <= note.endSec,
  );
  const abs = inside
    .map(f => centsAbs(f, note.midi))
    .filter((v): v is number => v !== null);
  const hits = abs.filter(v => v <= hitCents).length;
  const octaves = inside.filter(f => octaveDiffers(f, note.midi)).length;
  return {
    midi: note.midi,
    startSec: note.startSec,
    endSec: note.endSec,
    hitPct: abs.length >= MIN_FRAMES_FOR_HIT ? hits / abs.length : null,
    centsAvg: mean(abs),
    centsP95: p95(abs),
    octaveMismatch: inside.length > 0 && octaves / inside.length > 0.5,
    split: (note.split ?? 0) >= SPLIT_THRESHOLD,
    frames: abs.length,
  };
}

export function scoreTrack(
  notes: ScoreNote[],
  frames: ScoreFrame[],
  opts: { hitCents?: number; rmsGate?: number } = {},
): TrackScore {
  const hitCents = opts.hitCents ?? HIT_CENTS;
  const rmsGate = opts.rmsGate ?? DEFAULT_RMS_GATE;
  const scored = notes.map(n => scoreNote(n, frames, hitCents));

  // noteHitPct — взвешивание по длительности: длинная нота весит больше.
  let weightSum = 0;
  let hitSum = 0;
  for (let i = 0; i < scored.length; i++) {
    const s = scored[i];
    if (s.hitPct === null) {continue;}
    const dur = Math.max(0, notes[i].endSec - notes[i].startSec);
    weightSum += dur;
    hitSum += dur * s.hitPct;
  }

  // timeInTunePct — среди ЗВУЧАЩИХ кадров, по ближайшей ноте трека.
  const sounding = frames.filter(
    f => (f.rms ?? 0) >= rmsGate,
  );
  const inTune = sounding.filter(f => {
    if (!notes.length) {return false;}
    let nearest = notes[0];
    let best = Infinity;
    for (const n of notes) {
      const d = f.timeSec < n.startSec ? n.startSec - f.timeSec
        : f.timeSec > n.endSec ? f.timeSec - n.endSec : 0;
      if (d < best) {best = d; nearest = n;}
    }
    const c = centsAbs(f, nearest.midi);
    return c !== null && c <= hitCents;
  }).length;

  const mismatch = scored.filter(s => s.octaveMismatch).length;
  const split = scored.filter(s => s.split).length;
  return {
    noteHitPct: weightSum > 0 ? hitSum / weightSum : null,
    timeInTunePct: sounding.length ? inTune / sounding.length : null,
    octaveMismatchPct: notes.length ? mismatch / notes.length : 0,
    splitNotesPct: notes.length ? split / notes.length : 0,
    notes: scored,
    scoredNotes: scored.filter(s => s.hitPct !== null).length,
    totalNotes: notes.length,
  };
}

/** Прямой аналог hitRatio из RollCanvas — для сверки цифр 1:1. */
export function hitRatioForNote(
  note: ScoreNote,
  frames: ScoreFrame[],
  hitCents: number = HIT_CENTS,
): number | null {
  return scoreNote(note, frames, hitCents).hitPct;
}
```

---

## 6. Что от тебя ждём на этом контракте

- свои функции — **чистые**: вход → выход, без DOM, без сторов, без `Date.now()`;
- время — только из кадров (счётчик кадров), не из настенных часов: иначе `run1 ≡ run2` не выполнится;
- новый модуль не импортирует ничего, кроме `./contract` и, если нужно, `./metrics`;
- если тебе не хватает поля в контракте — **скажи это первой строкой ответа**, а не добавляй
  поле молча. Контракт меняется только с обеих сторон.

Дальше: документ 03 — первая задача (R2).
