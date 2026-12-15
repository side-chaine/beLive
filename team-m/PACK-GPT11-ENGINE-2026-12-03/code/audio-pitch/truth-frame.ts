/**
 * TASK A · Честный кадр.
 *
 * Заменяет «cents от ближайшего полутона» на ошибку relative to эталону.
 * КЛЮЧЕВОЕ РЕШЕНИЕ БОССА 16.11:
 *   scoreRefMidi = refBaseMidi по умолчанию (strict octave).
 *   k живёт в логе ВСЕГДА; в зачёт входит только при явном adaptive-профиле.
 *   octaveMismatch пишется ВСЕГДА, даже когда adaptive принял октаву.
 *
 * source:
 *   'none'        — тишина/нет высоты; эталон не запрашивается;
 *   'blind'       — контура нет (stem = null / вне контура / зазор);
 *   'unconfirmed' — контур есть, но conf < CONF_MIN; невиноватый кадр, не зачёт;
 *   'ref'         — контур есть и подтверждён; только здесь считается hit.
 *
 * VAD — гистерезис 0.012 / 0.008. SINGING_GATE=0.05 — отдельная колонка.
 */
import type { WorkletMessage } from './types';
import {
  VAD_GATE, VAD_EXIT_GATE, SINGING_GATE, CONF_MIN,
  HIT25_CENTS, HIT50_CENTS, hzToMidi, errCentsVsRef,
} from './types';
import type { ReferenceService, ReferenceContourData } from './reference-service';
import {
  ContourReferenceService, NullReferenceService, inRefWindow, classDistancePt,
} from './reference-service';
import { OctaveShiftEstimator } from './octave-shift';
import type { OctK } from './octave-shift';

export type TruthSource = 'ref' | 'blind' | 'unconfirmed' | 'none';
export type ScoreMode = 'strict' | 'adaptive';

export interface PitchTruthFrame {
  tAudible: number;
  micMidi: number | null;
  /** Базовая высота стема, без октавного сдвига. */
  refBaseMidi: number | null;
  /** Фактический target для зачёта. strict → равно refBaseMidi. */
  refMidi: number | null;
  refHz: number | null;
  /** Ошибка relative to scoreRefMidi (зачёт). */
  errCentsVsRef: number | null;
  /** Ошибка relative to базовой октаве (диагностика). */
  errCentsVsBase: number | null;
  octShiftK: OctK;
  /** Всегда: k !== 0 или явный скачок ≥6 полутонов от базы. */
  octaveMismatch: boolean;
  adaptiveApplied: boolean;
  scoreMode: ScoreMode;
  source: TruthSource;
  isScoreable: boolean;
  rms: number;
  voiced: boolean;
  gated: boolean;
  gatedFrames: number;
  refWin: boolean;
  clsMatch: boolean | null;
  hit25: boolean;
  hit50: boolean;
}

export interface TruthPipelineOptions {
  adaptive?: boolean;
  profileK?: OctK;
}

function emptyFrame(t: number, gatedFrames: number): PitchTruthFrame {
  return {
    tAudible: t,
    micMidi: null,
    refBaseMidi: null,
    refMidi: null,
    refHz: null,
    errCentsVsRef: null,
    errCentsVsBase: null,
    octShiftK: null,
    octaveMismatch: false,
    adaptiveApplied: false,
    scoreMode: 'strict',
    source: 'none',
    isScoreable: false,
    rms: 0,
    voiced: false,
    gated: false,
    gatedFrames,
    refWin: false,
    clsMatch: null,
    hit25: false,
    hit50: false,
  };
}

export class TruthPipeline {
  private ref: ReferenceService;
  private est: OctaveShiftEstimator;
  private adaptive: boolean;
  private gated = 0;
  private voiced = false;

  constructor(ref: ReferenceService = new NullReferenceService(), opts: TruthPipelineOptions = {}) {
    this.ref = ref;
    this.adaptive = opts.adaptive === true;
    this.est = new OctaveShiftEstimator(undefined, opts.profileK ?? null);
  }

  setContour(data: ReferenceContourData | null): void {
    this.ref = data ? new ContourReferenceService(data) : new NullReferenceService();
  }

  /** Only an explicit user/profile action may enable k in scoring. */
  setAdaptive(on: boolean): void {
    this.adaptive = on === true;
  }

  get adaptiveEnabled(): boolean { return this.adaptive; }
  get octShiftK(): OctK { return this.est.k; }
  get gatedFrames(): number { return this.gated; }

  reset(): void {
    this.gated = 0;
    this.voiced = false;
    this.est.reset();
  }

  push(msg: WorkletMessage): PitchTruthFrame {
    if (msg.type === 'ready') { return emptyFrame(msg.tAudible ?? 0, this.gated); }

    const rms = msg.rms;
    const t = msg.tAudible ?? 0;

    /* VAD hysteresis: enter at 0.012, exit at 0.008; band between keeps previous state. */
    if (!this.voiced && rms >= VAD_GATE) { this.voiced = true; }
    else if (this.voiced && rms <= VAD_EXIT_GATE) { this.voiced = false; }
    const gated = !this.voiced;
    if (gated) { this.gated++; }

    const micMidi = msg.type === 'pitch' ? msg.midi : null;
    const base = emptyFrame(t, this.gated);
    base.rms = rms;
    base.voiced = this.voiced;
    base.gated = gated;
    base.micMidi = micMidi;
    base.scoreMode = this.adaptive ? 'adaptive' : 'strict';
    base.octShiftK = this.est.k;

    /* Тишина и «нет высоты» не имеют права становиться 'ref'. */
    if (gated || micMidi === null) { return base; }

    const s = this.ref.refAt(t);
    if (!s || !s.voiced || !(s.hz > 0)) { return { ...base, source: 'blind' }; }

    const refBase = hzToMidi(s.hz);
    const win = inRefWindow(micMidi, refBase);
    const singing = rms >= SINGING_GATE;
    if (win && singing) { this.est.push(t, micMidi, refBase); }

    const k = this.est.k;
    const strictK = Math.round((micMidi - refBase) / 12);
    const octaveMismatch = k !== null ? k !== 0 : strictK !== 0;
    const adaptiveApplied = this.adaptive && k !== null && k !== 0;
    const scoreRefMidi = this.adaptive ? refBase + 12 * (k ?? 0) : refBase;

    const confirmed = msg.type === 'pitch' && msg.confidence >= CONF_MIN;
    const scoreable = confirmed && singing && win;
    const err = errCentsVsRef(micMidi, scoreRefMidi);

    return {
      ...base,
      refBaseMidi: refBase,
      refMidi: scoreRefMidi,
      refHz: s.hz,
      errCentsVsRef: err,
      errCentsVsBase: errCentsVsRef(micMidi, refBase),
      octShiftK: k,
      octaveMismatch,
      adaptiveApplied,
      refWin: win,
      clsMatch: classDistancePt(micMidi, refBase) <= 0.5,
      source: confirmed ? 'ref' : 'unconfirmed',
      isScoreable: scoreable,
      hit25: scoreable && Math.abs(err) <= HIT25_CENTS,
      hit50: scoreable && Math.abs(err) <= HIT50_CENTS,
    };
  }
}
