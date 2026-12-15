export declare const VAD_GATE: number;
export declare const VAD_EXIT_GATE: number;
export declare const SINGING_GATE: number;
export declare const CONF_MIN: number;
export declare const HIT25: number;
export declare const HIT50: number;
export declare const SPAN: number;
export declare const REF_WIN: number;
export declare const OCT_CFG: { windowSec: number; agreeMin: number; tolPt: number; switchSec: number };

export declare function chanceRate(tol: number, span?: number): number;
export declare function chanceRateRounded(tol: number, span?: number): number;
export declare function wilson(k: number, n: number, z?: number): [number, number];
export declare function chanceBand(n: number, p?: number, z?: number): [number, number];
export declare function hzToMidi(f: number): number;
export declare function midiToHz(m: number): number;
export declare function classDistPt(a: number, b: number): number;
export declare function familyErr(mic: number, ref: number): { err: number; k: number };
export declare function inRefWindow(mic: number, ref: number): boolean;
export declare function mulberry32(seed: number): () => number;

export declare class OctEst {
  constructor(cfg?: typeof OCT_CFG, pinned?: number | null);
  get k(): number | null;
  push(t: number, mic: number, ref: number): number | null;
}

export declare function synthContour(
  rng: () => number,
  opts?: { dur?: number; sr?: number; hop?: number; base?: number },
): { stemSha: string; analyzerSha: string; decoderId: string; sr: number; hopSamples: number; samples: Array<{ tContentSec: number; hz: number; voiced: boolean }> };

export declare function synthSinger(
  rng: () => number,
  contour: ReturnType<typeof synthContour>,
  opts?: {
    octave?: number; sigmaCents?: number; vibCents?: number; vibHz?: number;
    gapProb?: number; faderVoc?: number; inconsistent?: boolean;
  },
): Array<{ tAudible: number; refHz: number; micMidi: number | null; rms: number; tapRms: number; confidence: number }>;

export interface StandScore {
  n: number; nRef: number; nBlind: number; nUnconf: number; nNone: number;
  nSinging: number; nGated: number; nScoreable: number; nHit25: number; nHit50: number;
  nRefSinging: number; nRefOnSilence: number; nCls: number; nClsOk: number; nOctMismatch: number;
  hit25: number | null; hit50: number | null; refCovSinging: number | null;
  refOnSilence: number | null; clsAcc: number | null; k: number | null; kAt: number | null;
}

export declare function scoreFrames(
  frames: ReturnType<typeof synthSinger>,
  opts?: { useTap?: boolean; withRef?: boolean; adaptive?: boolean },
): StandScore;
