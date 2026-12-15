/**
 * 702 · 02.12 · R1 — read-only replay дампа §6 Гвен на пяти стемах.
 *
 * ВАЖНО: это офлайн-replay каденса AudioWorklet, а не живой AudioContext.
 * Он доказывает арифметику commit-latency и инвариант committedIndex = n - lag.
 * Живые столбцы tCallbackCtx / tPerformanceNow / crossContextOffset требуют прогона
 * в браузере с микрофоном: здесь они идеальные по построению.
 */

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { PitchEngineV2 } from '../src/sandbox702/pitch/pitch-core-v2';
import {
  committedIndex,
  commitLatency,
  idealCallbackSec,
  liveClockDumpRow,
  rankClock,
  type CaptureClockSpec,
  type ClockStatus,
} from '../src/sandbox702/pitch/live-clock';

const SR = 48000;
const FRAME = 2048;
const HOP = FRAME;
const LAG = 3;
const CTX_ANCHOR = 1000;
const MAX_FRAMES = 600;

const SPEC: CaptureClockSpec = {
  frameSamples: FRAME,
  captureHopSamples: HOP,
  sampleRate: SR,
  lagFrames: LAG,
};

const STEMS = [
  {
    name: 'Breaking the Habit — vocals',
    path: '/home/nikit/projects/beLive/.tmp-m4/Linkin Park - Breaking the Habit_vocals.mp3',
  },
  {
    name: 'A Place for My Head — vocals',
    path: '/home/nikit/projects/beLive/.tmp-song/Linkin Park - A Place for My Head_vocals.mp3',
  },
  {
    name: 'stem.vocals',
    path: '/home/nikit/projects/beLive/team-m/PACK-CENTER12-SONNET-2026-11-16/data/real/stem.vocals.mp3',
  },
  {
    name: 'stem-7',
    path: '/home/nikit/projects/beLive/.tmp-dry/stem-7.wav',
  },
  {
    name: 'stem-11',
    path: '/home/nikit/projects/beLive/.tmp-dry/stem-11.wav',
  },
] as const;

function decodeMono(path: string): Float32Array {
  const bytes = execFileSync('ffmpeg', [
    '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-',
  ], { maxBuffer: 512 * 1024 * 1024 });
  const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Float32Array(copy);
}

function median(values: number[]): number {
  if (values.length === 0) { return 0; }
  const s = values.slice().sort((a, b) => a - b);
  return s[s.length >> 1];
}

interface StemSummary {
  name: string;
  path: string;
  durationSec: number;
  frames: number;
  voicedFrames: number;
  commitLatencyMs: number;
  actualHopSamples: number;
  hopParamPassed: number;
  hopMismatchCount: number;
  committedIndexOk: boolean;
  centerErrorMedianMs: number;
  centerErrorMaxMs: number;
  f0Min: number | null;
  f0Max: number | null;
}

function runStem(stem: { name: string; path: string }, status: ClockStatus): StemSummary {
  const pcm = decodeMono(stem.path);
  const core = new PitchEngineV2({ lag: LAG });
  const frames = Math.min(MAX_FRAMES, Math.max(0, Math.floor(pcm.length / FRAME) - 1));
  const errors: number[] = [];
  let voiced = 0;
  let mismatch = 0;
  let indexOk = true;
  let f0Min: number | null = null;
  let f0Max: number | null = null;

  for (let n = 0; n < frames; n++) {
    const frame = pcm.subarray(n * HOP, n * HOP + FRAME);
    const out = core.processFrame(frame, SR, HOP);
    if (out.voiced && out.f0 > 0) {
      voiced++;
      f0Min = f0Min === null ? out.f0 : Math.min(f0Min, out.f0);
      f0Max = f0Max === null ? out.f0 : Math.max(f0Max, out.f0);
    }
    const tCallback = idealCallbackSec(n, SPEC, CTX_ANCHOR);
    const row = liveClockDumpRow({
      n,
      tCallbackCtx: tCallback,
      tPerformanceNow: tCallback,
      samplesFed: (n + 1) * HOP,
      previousSamplesFed: n * HOP,
      hopParamPassed: HOP,
      ctxAnchorSec: CTX_ANCHOR,
      playheadCtx: n * HOP / SR,
      baseLatency: 0,
      outputLatency: 0,
      spec: SPEC,
      clockStatus: status,
    });
    errors.push(Math.abs(row.centerErrorMs));
    if (row.hopMismatch) { mismatch++; }
    if (row.committedIndex !== committedIndex(n, LAG)) { indexOk = false; }
  }

  return {
    name: stem.name,
    path: stem.path,
    durationSec: +(pcm.length / SR).toFixed(3),
    frames,
    voicedFrames: voiced,
    commitLatencyMs: +(commitLatency(SPEC).commitLatencySec * 1000).toFixed(3),
    actualHopSamples: HOP,
    hopParamPassed: HOP,
    hopMismatchCount: mismatch,
    committedIndexOk: indexOk,
    centerErrorMedianMs: +median(errors).toFixed(9),
    centerErrorMaxMs: +Math.max(...errors).toFixed(9),
    f0Min: f0Min === null ? null : +f0Min.toFixed(1),
    f0Max: f0Max === null ? null : +f0Max.toFixed(1),
  };
}

const status = rankClock({
  sampleRateKnown: true,
  captureHopKnown: true,
  lagKnown: true,
  playheadAnchored: false,
  crossContextAnchorKnown: false,
  inputLatencyKnown: false,
});

const results = STEMS.map((s) => runStem(s, status));
const report = {
  generatedAt: new Date().toISOString(),
  mode: 'offline-worklet-cadence-replay',
  note: 'tPerformanceNow/crossContextOffset are ideal by construction; live browser dump still required',
  spec: {
    frameSamples: FRAME,
    captureHopSamples: HOP,
    sampleRate: SR,
    lagFrames: LAG,
  },
  commitLatency: commitLatency(SPEC),
  clockStatus: status,
  stems: results,
};

const outPath = resolve(process.cwd(), 'team-m/zones/pitch/measure-2026-12-01/phase1/R1-LIVE-CLOCK-DUMP.json');
writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  outPath,
  commitLatencyMs: report.commitLatency.commitLatencySec * 1000,
  rank: status.rank,
  stems: results.map((r) => ({
    name: r.name,
    frames: r.frames,
    voiced: r.voicedFrames,
    maxErrMs: r.centerErrorMaxMs,
    indexOk: r.committedIndexOk,
    mismatches: r.hopMismatchCount,
  })),
}, null, 2));
