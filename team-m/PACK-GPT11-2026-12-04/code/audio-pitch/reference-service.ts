/**
 * TASK A · Reference Service.
 *
 * Эталон — офлайн-контур вокал-стема. Он не зависит от фейдера Voc и от живого тапа:
 * refAt() — чистая функция (контур, tAudible). Тап остаётся только legacy/отладке.
 *
 * Ключ контура ровно {stemSha, analyzerSha, decoderId}: один контур на три потребителя
 * (будущий слой F13, REF-WIN микрофона, скоринг). Кэш окон F13 добавит windowIdx поверх
 * этого ключа, не подменяя его.
 *
 * Время — AudibleClock (contextTime − L_s), не ctx.currentTime и не performance.now().
 * Октава НЕ выдумывается: refAt возвращает базовую высоту стема; сдвиг k живёт отдельно.
 */
import { hzToMidi, midiToHz } from './types';

export interface RefSample {
  /** Центр содержимого кадра, не начало. */
  tContentSec: number;
  hz: number;
  /** Класс высоты без октавы, [0..12). */
  midiCls: number;
  depth: number;
  octAmb: number;
  voiced: boolean;
}

export interface ReferenceContourData {
  stemSha: string;
  analyzerSha: string;
  /** decodeAudioData@Chromium | ffmpeg */
  decoderId: string;
  sr: number;
  hopSamples: number;
  samples: RefSample[];
}

export interface ReferenceService {
  refAt(tAudible: number): RefSample | null;
}

export interface ReferenceKey {
  stemSha: string;
  analyzerSha: string;
  decoderId: string;
}

/** REF-WIN: окно защиты в центах, семейство ref·{½,1,2}. Только для окна, не для зачёта. */
export const REF_WIN_CENTS = 300;
export const REF_OCTAVE_FAMILY: ReadonlyArray<-1 | 0 | 1> = [-1, 0, 1];
/** Больше этого зазора между voiced-кадрами — честно отдаём null. */
export const REF_MAX_GAP_SEC = 0.12;

export function referenceKey(k: ReferenceKey): string {
  return `${k.stemSha}|${k.analyzerSha}|${k.decoderId}`;
}

export function pitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

/** Циклическое расстояние классов в полутонах, [0..6]. Октава не влияет. */
export function classDistancePt(a: number, b: number): number {
  const d = ((a - b) % 12 + 12) % 12;
  return Math.min(d, 12 - d);
}

/** Минимальная по модулю ошибка по семейству октав — только для REF-WIN. */
export function familyErrorCents(micMidi: number, refMidi: number): { errCents: number; k: -1 | 0 | 1 } {
  let best = { errCents: (micMidi - refMidi) * 100, k: 0 as -1 | 0 | 1 };
  for (const k of REF_OCTAVE_FAMILY) {
    const e = (micMidi - (refMidi + 12 * k)) * 100;
    if (Math.abs(e) < Math.abs(best.errCents)) { best = { errCents: e, k }; }
  }
  return best;
}

export function inRefWindow(micMidi: number, refMidi: number): boolean {
  return Math.abs(familyErrorCents(micMidi, refMidi).errCents) <= REF_WIN_CENTS;
}

/** stem = null → нет эталона. Никаких «подставим октаву сами». */
export class NullReferenceService implements ReferenceService {
  refAt(): null {
    return null;
  }
}

export class ContourReferenceService implements ReferenceService {
  readonly key: string;
  private readonly s: RefSample[];
  private readonly maxGap: number;

  constructor(data: ReferenceContourData, maxGapSec: number = REF_MAX_GAP_SEC) {
    this.key = referenceKey(data);
    this.s = data.samples.slice().sort((a, b) => a.tContentSec - b.tContentSec);
    this.maxGap = maxGapSec;
  }

  refAt(tAudible: number): RefSample | null {
    const s = this.s;
    if (!Number.isFinite(tAudible) || s.length === 0) { return null; }
    if (tAudible < s[0].tContentSec || tAudible > s[s.length - 1].tContentSec) { return null; }
    let lo = 0;
    let hi = s.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s[mid].tContentSec <= tAudible) { lo = mid; } else { hi = mid; }
    }
    const a = s[lo];
    const b = s[hi];
    if (!a.voiced || !b.voiced) { return null; }
    const span = b.tContentSec - a.tContentSec;
    if (span > this.maxGap) { return null; }
    const w = span > 0 ? (tAudible - a.tContentSec) / span : 0;
    /* Интерполяция в log-frequency (MIDI), не в Гц: линейная по Гц даёт фальшивые центы. */
    const ma = hzToMidi(a.hz);
    const mb = hzToMidi(b.hz);
    const m = ma + (mb - ma) * w;
    return {
      tContentSec: tAudible,
      hz: midiToHz(m),
      midiCls: pitchClass(m),
      depth: a.depth + (b.depth - a.depth) * w,
      octAmb: Math.max(a.octAmb, b.octAmb),
      voiced: true,
    };
  }
}

/** Заполняет midiCls из hz — единственный источник истины по классу. */
export function buildContour(
  meta: Omit<ReferenceContourData, 'samples'>,
  samples: Array<Omit<RefSample, 'midiCls'>>,
): ReferenceContourData {
  return {
    ...meta,
    samples: samples.map((s) => ({ ...s, midiCls: pitchClass(hzToMidi(s.hz)) })),
  };
}

const _registry = new Map<string, ContourReferenceService>();

/** Регистрация одного контура на всех потребителей. Повтор того же ключа идемпотентен. */
export function registerContour(data: ReferenceContourData): ReferenceService {
  const key = referenceKey(data);
  const hit = _registry.get(key);
  if (hit) { return hit; }
  const svc = new ContourReferenceService(data);
  _registry.set(key, svc);
  return svc;
}

export function getContour(key: ReferenceKey): ReferenceService {
  return _registry.get(referenceKey(key)) ?? new NullReferenceService();
}

export function clearContours(): void {
  _registry.clear();
}
