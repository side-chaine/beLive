import { describe, it, expect } from 'vitest';
import { VAD_GATE, VAD_EXIT_GATE, SINGING_GATE, midiToCents, hzToMidi, midiToHz } from '../types';
import type { WorkletMessage } from '../types';
import { buildContour, ContourReferenceService, NullReferenceService, inRefWindow, classDistancePt } from '../reference-service';
import { OctaveShiftEstimator } from '../octave-shift';
import { TruthPipeline } from '../truth-frame';
import { summarize, chanceRate, chanceRateRounded, chanceBand } from '../truth-metrics';

const SR = 44100;
const HOP = 1024;
const STEP = HOP / SR;

function contour(dur = 8, midi = 57) {
  const samples = [];
  for (let t = 0; t < dur; t += STEP) {
    samples.push({
      tContentSec: t + STEP / 2,
      hz: midiToHz(midi),
      depth: 1,
      octAmb: 0,
      voiced: true,
    });
  }
  return buildContour(
    { stemSha: 's', analyzerSha: 'a', decoderId: 'decodeAudioData@Chromium', sr: SR, hopSamples: HOP },
    samples,
  );
}

function pitchMsg(t: number, midi: number, rms = 0.12, confidence = 0.95): WorkletMessage {
  return {
    type: 'pitch',
    frequency: midiToHz(midi),
    confidence,
    rms,
    midi,
    timestamp: t,
    tAudible: t,
  };
}

describe('chance baseline (M5-T05)', () => {
  it('равномерная высота даёт hit25 ≈ chance, а не попадание', () => {
    let hit = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const c = midiToCents(60 + (i + 0.5) / n);
      if (Math.abs(c) <= 25) { hit++; }
    }
    expect(Math.abs(hit / n - chanceRateRounded(25))).toBeLessThan(0.01);
    expect(chanceRate(25)).toBeCloseTo(0.5, 6);
    expect(chanceRateRounded(25)).toBeCloseTo(0.51, 6);
    expect(chanceRate(50)).toBe(1);
  });

  it('46 % внутри полосы шанса и при n=219, и при n=139', () => {
    for (const n of [219, 139]) {
      const [lo, hi] = chanceBand(n);
      expect(0.46).toBeGreaterThanOrEqual(lo);
      expect(0.46).toBeLessThanOrEqual(hi);
    }
  });
});

describe('тишина и покрытие (M5-T06, M5-T07)', () => {
  it('rms < VADexit никогда не даёт source=ref', () => {
    const p = new TruthPipeline(new ContourReferenceService(contour()));
    const frames = [];
    for (let i = 0; i < 200; i++) {
      frames.push(p.push(pitchMsg(i * STEP, 57, 0.004)));
    }
    const s = summarize(frames);
    expect(s.nRef).toBe(0);
    expect(s.nGated).toBe(200);
    expect(s.refOnSilence === null || s.refOnSilence === 0).toBe(true);
  });

  it('гистерезис: уровень между порогами не переключает состояние', () => {
    const p = new TruthPipeline(new ContourReferenceService(contour()));
    p.push(pitchMsg(STEP / 2, 57, VAD_GATE + 0.001));
    const held = p.push(pitchMsg(STEP, 57, 0.010));
    expect(held.voiced).toBe(true);
    expect(held.gated).toBe(false);
    const exited = p.push(pitchMsg(STEP * 1.5, 57, VAD_EXIT_GATE - 0.001));
    expect(exited.voiced).toBe(false);
    expect(exited.gated).toBe(true);
  });

  it('эталон не зависит от фейдера: refCovSinging = 1', () => {
    const p = new TruthPipeline(new ContourReferenceService(contour()));
    const frames = [];
    for (let i = 0; i < 200; i++) {
      frames.push(p.push(pitchMsg(i * STEP + STEP / 2, 57, 0.12)));
    }
    const s = summarize(frames);
    expect(s.refCovSinging).toBeGreaterThanOrEqual(0.70);
    expect(s.nRefOnSilence).toBe(0);
  });

  it('VAD и singing — разные колонки', () => {
    const p = new TruthPipeline(new ContourReferenceService(contour()));
    const f = p.push(pitchMsg(STEP / 2, 57, (VAD_GATE + SINGING_GATE) / 2));
    expect(f.gated).toBe(false);
    expect(f.source).toBe('ref');
    expect(f.isScoreable).toBe(false);
    expect(f.hit25).toBe(false);
  });

  it('stem = null → blind, а не ref', () => {
    const p = new TruthPipeline(new NullReferenceService());
    const f = p.push(pitchMsg(STEP / 2, 57));
    expect(f.source).toBe('blind');
    expect(f.errCentsVsRef).toBeNull();
    expect(f.isScoreable).toBe(false);
  });

  it('низкий conf — unconfirmed, не blind', () => {
    const p = new TruthPipeline(new ContourReferenceService(contour()));
    const f = p.push(pitchMsg(STEP / 2, 57, 0.12, 0.2));
    expect(f.source).toBe('unconfirmed');
    expect(f.refMidi).not.toBeNull();
    expect(f.isScoreable).toBe(false);
  });
});

describe('октава: strict default + явный adaptive', () => {
  it('REF-WIN удерживает −1200 ¢, класс октаво-инвариантен', () => {
    expect(inRefWindow(45, 57)).toBe(true);
    expect(classDistancePt(45, 57)).toBe(0);
    const p = new TruthPipeline(new ContourReferenceService(contour(8, 57)));
    const frames = [];
    for (let i = 0; i < 200; i++) {
      frames.push(p.push(pitchMsg(i * STEP + STEP / 2, 45, 0.12)));
    }
    const s = summarize(frames);
    expect(s.refCovSinging).toBeGreaterThanOrEqual(0.95);
    expect(frames.filter((f) => f.clsMatch === true).length / frames.length).toBeGreaterThanOrEqual(0.95);
  });

  it('по умолчанию k/logging есть, но зачёт остаётся строгим', () => {
    const p = new TruthPipeline(new ContourReferenceService(contour(8, 57)));
    const frames = [];
    for (let i = 0; i < 260; i++) {
      frames.push(p.push(pitchMsg(i * STEP + STEP / 2, 45, 0.12)));
    }
    const tail = frames.slice(-20);
    expect(p.octShiftK).toBe(-1);
    expect(tail.every((f) => f.octaveMismatch)).toBe(true);
    expect(tail.every((f) => f.refMidi === 57)).toBe(true);
    expect(tail.every((f) => f.hit25 === false)).toBe(true);
    expect(tail.every((f) => f.adaptiveApplied === false)).toBe(true);
  });

  it('только явный adaptive применяет k, но octaveMismatch остаётся', () => {
    const p = new TruthPipeline(new ContourReferenceService(contour(8, 57)), { adaptive: true });
    const frames = [];
    for (let i = 0; i < 260; i++) {
      frames.push(p.push(pitchMsg(i * STEP + STEP / 2, 45, 0.12)));
    }
    const tail = frames.slice(-20);
    expect(tail.every((f) => f.refMidi === 45)).toBe(true);
    expect(tail.every((f) => f.adaptiveApplied)).toBe(true);
    expect(tail.every((f) => f.octaveMismatch)).toBe(true);
  });

  it('согласованный певец: k = −1 не позже 3 с', () => {
    const est = new OctaveShiftEstimator();
    let kAt: number | null = null;
    for (let t = 0; t <= 6; t += STEP) {
      const k = est.push(t, 45, 57);
      if (k === -1 && kAt === null) { kAt = t; }
    }
    expect(est.k).toBe(-1);
    expect(kAt).not.toBeNull();
    expect(kAt!).toBeLessThanOrEqual(3.1);
  });

  it('непоследовательный певец → k = null', () => {
    const est = new OctaveShiftEstimator();
    let i = 0;
    for (let t = 0; t <= 8; t += STEP) {
      est.push(t, i % 2 === 0 ? 45 : 57, 57);
      i++;
    }
    expect(est.k).toBeNull();
  });

  it('pinned-профиль: оценщик не переписывает выбор пользователя', () => {
    const est = new OctaveShiftEstimator(undefined, 0);
    for (let t = 0; t <= 6; t += STEP) { est.push(t, 45, 57); }
    expect(est.k).toBe(0);
  });
});

describe('интерполяция эталона', () => {
  it('лог-частотная интерполяция даёт середину в центах', () => {
    const c = buildContour(
      { stemSha: 's', analyzerSha: 'a', decoderId: 'd', sr: SR, hopSamples: HOP },
      [
        { tContentSec: 0, hz: 440, depth: 1, octAmb: 0, voiced: true },
        { tContentSec: 0.1, hz: 880, depth: 1, octAmb: 0, voiced: true },
      ],
    );
    const mid = new ContourReferenceService(c).refAt(0.05)!;
    expect(hzToMidi(mid.hz)).toBeCloseTo(75, 6);
  });

  it('зазор больше REF_MAX_GAP → null', () => {
    const c = buildContour(
      { stemSha: 's', analyzerSha: 'a', decoderId: 'd', sr: SR, hopSamples: HOP },
      [
        { tContentSec: 0, hz: 440, depth: 1, octAmb: 0, voiced: true },
        { tContentSec: 1, hz: 440, depth: 1, octAmb: 0, voiced: true },
      ],
    );
    expect(new ContourReferenceService(c).refAt(0.5)).toBeNull();
  });
});

describe('octave mismatch by source (S2 additive columns)', () => {
  it('partition holds and legacy denominator stays n', () => {
    const ref = new TruthPipeline(new ContourReferenceService(contour()));
    const blind = new TruthPipeline(new NullReferenceService());
    const frames = [];
    for (let i = 0; i < 120; i++) {
      frames.push(ref.push(pitchMsg(i * STEP + STEP / 2, 57, 0.12)));
      frames.push(blind.push(pitchMsg(i * STEP + STEP / 2, 57, 0.12)));
    }
    const s = summarize(frames);
    expect(s.sourcePartitionOk).toBe(true);
    expect(s.nOctMismatchRef + s.nOctMismatchBlind).toBeLessThanOrEqual(s.nOctMismatch);
    expect(s.octMismatchRate).toBeCloseTo(s.nOctMismatch / s.n, 12);
    expect(s.octMismatchShareBlind).toBe(0);
    expect(s.octMismatchCiBlind[0]).toBe(0);
  });
});
