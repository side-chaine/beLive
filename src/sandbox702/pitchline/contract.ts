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
