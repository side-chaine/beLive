import { describe, expect, it } from 'vitest';
import {
  hitAt, hitTrack, zoneShares, denominators, hitParamsFrom,
  ZONE_ANCHOR_CENTS, ZONE_IN_CENTS, THETA_GAP_CORPUS_V2,
  type HitSample, type HitParams,
} from '../hit-signal';
import type { Frame, Meta } from '../../../components/pitchviz/contract';

const HOP = 1024;
const SR = 48000;
const TARGET = 6000; // C5 в центах

const P: HitParams = {
  hopSamples: HOP,
  sampleRateHz: SR,
  confFloor: 0.12,
  zoneInCents: ZONE_IN_CENTS,
  zoneOutCents: ZONE_ANCHOR_CENTS,
  windowFrames: 7,
  confirmFrames: 2,
  maxGapFrames: 1,
  depthMax: 0.5,
  octaveCents: 600,
};

function frame(over: Partial<Frame> = {}): Frame {
  return {
    tContent: 0,
    f0Cents: TARGET,
    source: 'ref',
    unconfirmed: false,
    conf: 0.9,
    depth: 0.1,
    rms: 0.2,
    octUp: false,
    kStar: null,
    vetoReason: null,
    creak: false,
    residue: false,
    ...over,
  };
}

/** Один кадр с заданным отклонением от цели; null = кадра нет. */
function at(dev: number | null, over: Partial<Frame> = {}): HitSample {
  return {
    frame: frame({ f0Cents: dev === null ? null : TARGET + dev, ...over }),
    targetCents: TARGET,
  };
}

function line(devs: ReadonlyArray<number | null>): HitSample[] {
  return devs.map((d) => at(d));
}

describe('hitTrack · зона и гистерезис', () => {
  it('входит в зону только после confirmFrames', () => {
    const v = hitTrack(line([10, 10, 10, 10]), P);
    expect(v[0]?.reason).toBe('pending');
    expect(v[1]?.zone).toBe('in');
    expect(v[1]?.reason).toBe('ok');
    expect(v[3]?.zone).toBe('in');
  });

  it('выходит из зоны только за 50 ц, а входит по 35.8', () => {
    // 45 ц: из «неясно» это выше (порог входа 35.8)
    const fresh = hitTrack(line([45, 45, 45]), P);
    expect(fresh[2]?.zone).toBe('above');
    // та же величина после входа в зону — ещё «в зоне» (порог выхода 50)
    const held = hitTrack(line([10, 10, 45, 45, 45]), P);
    expect(held[4]?.zone).toBe('in');
    // 55 ц — выход, но окно тянет медиану: 55 должно продержаться
    const out = hitTrack(line([10, 10, 55, 55, 55, 55]), P);
    expect(out[5]?.zone).toBe('above');
  });
});

describe('hitTrack · отказы', () => {
  it('depth ровно 0.5 — апериодичность; 0.499 — судится', () => {
    const edge = hitTrack(line([5, 5, 5]).map(() => at(5, { depth: 0.5 })), P);
    expect(edge[2]?.reason).toBe('aperiodic');
    const below = hitTrack(line([5, 5, 5]).map(() => at(5, { depth: 0.499 })), P);
    expect(below[2]?.reason).toBe('ok');
  });

  it('прыжок на 700 ц — октава, кадр не судится', () => {
    const v = hitTrack(line([10, 10, 700, 10, 10]), P);
    expect(v[2]?.reason).toBe('octave');
    expect(v[2]?.zone).toBe('unclear');
  });

  it('короткий разрыв удерживает зону, длинный сбрасывает вердикт', () => {
    const short = hitTrack(line([10, 10, null, 10]), P);
    expect(short[2]?.reason).toBe('gap');
    expect(short[2]?.zone).toBe('in');
    expect(short[3]?.zone).toBe('in');

    const long = hitTrack(line([10, 10, null, null, 10]), P);
    expect(long[3]?.zone).toBe('unclear');
    expect(long[4]?.reason).toBe('pending');
  });

  it('кадр без эталона считается разрывом: absent проверяется раньше unusable', () => {
    // no-pitch / no-target в unusable() недостижимы из hitTrack: их перехватывает absent().
    const v = hitTrack([{ frame: frame(), targetCents: null }], P);
    expect(v[0]?.reason).toBe('gap');
    expect(v[0]?.zone).toBe('unclear');
    expect(v[0]?.statCents).toBeNull();
  });
});

describe('hitAt ≡ hitTrack', () => {
  const mixed: HitSample[] = [
    ...line([5, 8, 12, 9, 7, 6, 11, 13, 10, 8]),
    ...line([null, null, 10, 9, 11, 12, 8, 7, 9, 10]),
    ...line([700, 700, 700, 710, 690, 700, 10, 9, 8, 7]),
    ...line([40, 42, 44, 46, 48, 52, 54, 10, 8, 6]),
  ];

  for (const tin of [ZONE_IN_CENTS, 34.6, 41.2]) {
    it(`0 расхождений по четырём полям при θ ${tin}`, () => {
      const p = { ...P, zoneInCents: tin };
      const track = hitTrack(mixed, p);
      let bad = 0;
      for (let i = 0; i < mixed.length; i += 1) {
        const a = hitAt(mixed, i, p);
        const b = track[i];
        if (b === undefined) continue;
        if (a.zone !== b.zone || a.reason !== b.reason || a.statCents !== b.statCents || a.n !== b.n) bad += 1;
      }
      expect(bad).toBe(0);
    });
  }
});

describe('zoneShares · знаменатель по reason === ok', () => {
  const samples = line([10, 10, null, null, 10, 400, 400, 400, 10, 10]);
  const v = hitTrack(samples, P);

  it('gap-кадры не входят в знаменатель, хотя удерживают зону', () => {
    const held = v.filter((x) => x.zone !== 'unclear').length;
    const z = zoneShares(v, HOP / SR);
    expect(z.judged).toBe(v.filter((x) => x.reason === 'ok').length);
    expect(held).toBeGreaterThan(z.judged);
    expect(z.in + z.above + z.below).toBe(z.judged);
    expect((z.inShare ?? 0) + (z.aboveShare ?? 0) + (z.belowShare ?? 0)).toBeCloseTo(1, 12);
    expect(z.judgedSec).toBeCloseTo(z.judged * HOP / SR, 12);
  });

  it('пустой вход — null, а не ноль', () => {
    const z = zoneShares([], HOP / SR);
    expect(z.judged).toBe(0);
    expect(z.inShare).toBeNull();
    expect(z.aboveShare).toBeNull();
    expect(z.belowShare).toBeNull();
  });
});

describe('denominators · три линейки не смешиваются', () => {
  const v = hitTrack(line([10, 10, 10, 400, 400]), P);

  it('null отличается от нуля и называет причину', () => {
    const d = denominators({ voicedFrames: null, layerOff: v, layerOn: null });
    expect(d.voiced).toBeNull();
    expect(d.judgedLayerOn).toBeNull();
    expect(d.judgedLayerOff).toBe(v.filter((x) => x.reason === 'ok').length);
    expect(d.absent).toEqual(['voiced', 'judgedLayerOn']);
  });

  it('ноль кадров — это 0, а не null', () => {
    const d = denominators({ voicedFrames: 0, layerOff: [], layerOn: [] });
    expect(d.voiced).toBe(0);
    expect(d.judgedLayerOff).toBe(0);
    expect(d.judgedLayerOn).toBe(0);
    expect(d.absent).toEqual([]);
  });
});

describe('hitParamsFrom · канон вместо дефолта из meta', () => {
  const meta = {
    hopSamples: HOP,
    sr: SR,
    confFloor: 0.12,
    draw: { jumpCents: 50, confirm: 2, nMin: 3, shareMax: 0.2 },
  } as unknown as Meta;

  it('берёт пороги из канона, а зазор разрыва — снаружи', () => {
    const p = hitParamsFrom(meta, 50);
    expect(p.zoneInCents).toBe(ZONE_IN_CENTS);
    expect(p.zoneOutCents).toBe(ZONE_ANCHOR_CENTS);
    expect(p.depthMax).toBe(0.5);
    expect(p.octaveCents).toBe(600);
    expect(p.confirmFrames).toBe(2);
    expect(p.maxGapFrames).toBe(2); // 50 мс / 21.33 мс = 2.34 → 2
    expect(p.windowFrames).toBe(7);
  });

  it('14.17 не является порогом входа', () => {
    expect(THETA_GAP_CORPUS_V2).toBe(14.17);
    expect(ZONE_IN_CENTS).not.toBe(THETA_GAP_CORPUS_V2);
    expect(ZONE_ANCHOR_CENTS - THETA_GAP_CORPUS_V2).toBeCloseTo(35.83, 2);
  });
});
