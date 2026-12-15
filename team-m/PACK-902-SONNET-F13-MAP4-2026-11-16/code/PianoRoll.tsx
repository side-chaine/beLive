import { useEffect, useRef, useState } from 'react';
import { RollCanvas } from './RollCanvas';
import { TICK_MS, zoomTarget, type RollSample } from './pitchRollGeometry';
import { useUpcomingNotes } from './useUpcomingNotes';
import { useMarkersStore } from '../stores/markers.store';

/**
 * 902 · Ф1.3 · piano-roll над клавиатурой (песочный слой, ?s702=1).
 *
 * Маркер ПО СЕРЕДИНЕ: слева — история пения (vocal/mic), справа —
 * ПРЕДСТОЯЩИЕ ноты из заранее проанализированного вокального стема.
 * Певец видит, что ждёт, и готовится, а не просто констатирует факт.
 *
 * Правки 902 по слову Босса 16.11:
 *  - одна часовая база: и история, и предстоящие живут в секундах ТРЕКА;
 *  - разбор стема — окнами по требованию (см. useUpcomingNotes): пауза больше
 *    не стирает будущее, нужное окно готово за ~70–140 мс вместо 6.3 с.
 */

export { buildSegments } from './pitchRollGeometry';
export type { RollSegment } from './pitchRollGeometry';

interface Props {
  vocalNote: string | null;
  micNote: string | null;
  /** отклонение от центра ноты в центах — из него рисуется вибрато */
  vocalCents?: number | null;
  micCents?: number | null;
  active: boolean;
  /** полотно растягивается на всю доступную высоту (когда клавиатура свёрнута) */
  fill?: boolean;
  /** свёртка будущих нот в регистр (в ДОКе включена; полноэкранный режим — выключит) */
  fold?: boolean;
  /** удобный диапазон пользователя (домен индексов C2=0) */
  userMinIdx?: number;
  userMaxIdx?: number;
  /** Позиция трека в секундах — единственная шкала времени полотна. */
  trackTimeSec?: number;
}

/** Сколько секунд истории держим в памяти (окно 12 с + запас на склейку). */
const KEEP_SEC = 30;

export function PianoRoll({ vocalNote, micNote, vocalCents = null, micCents = null, active, trackTimeSec = 0, fill = false, fold = true, userMinIdx, userMaxIdx }: Props) {
  const [samples, setSamples] = useState<RollSample[]>([]);
  /**
   * 902 · Ф1-f: зум с гистерезисом. Причина «полотно дёргается» — диапазон
   * пересчитывался на каждом кадре, и одиночный выброс детекта (октава) менял
   * масштаб. Правило: расширяемся сразу (иначе обрежем ноту), сжимаемся только
   * после 400 мс устойчивой цели и не больше чем на 1 полутон за шаг.
   */
  const [zoom, setZoom] = useState<{ base: number; span: number } | null>(null);
  const stableRef = useRef<{ key: string; since: number }>({ key: '', since: 0 });
  const { status, notes } = useUpcomingNotes(trackTimeSec);
  /* 902 · Ф1-g: ноты светятся цветом своего блока TrackMap (Verse зелёный, Pre-Chorus золотой,
     Chorus красный, Bridge фиолетовый) — цвета берём из канонического контракта блоков. */
  const rawSections = useMarkersStore(st => st.sections);
  const sections = rawSections.map(b => ({
    start: b.start,
    end: b.end,
    color: b.color,
    label: b.label,
  }));

  const nowRef = useRef(trackTimeSec);
  nowRef.current = trackTimeSec;
  const notesRef = useRef<{ vocal: string | null; mic: string | null; vocalCents: number | null; micCents: number | null }>(
    { vocal: null, mic: null, vocalCents: null, micCents: null },
  );
  notesRef.current = { vocal: vocalNote, mic: micNote, vocalCents, micCents };

  /* Поток живых нот: сэмпл раз в TICK_MS, метка — время ТРЕКА. */
  useEffect(() => {
    if (!active) {return;}
    const id = window.setInterval(() => {
      const now = nowRef.current;
      const cur = notesRef.current;
      setSamples(prev => {
        const next = prev.concat({
          tt: now, vocal: cur.vocal, mic: cur.mic,
          vocalCents: cur.vocalCents, micCents: cur.micCents,
        });
        const cutoff = now - KEEP_SEC;
        let drop = 0;
        while (drop < next.length && next[drop].tt < cutoff) {drop++;}
        return drop ? next.slice(drop) : next;
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [active]);

  /* На паузе историю не стираем: певец должен видеть, что только что спел. */
  useEffect(() => {
    if (!notes.length) {return;}
    const minSpan = fill ? 10 : 13;
    const target = zoomTarget(
      notes.map(n => ({ note: n.note, startSec: n.startSec, endSec: n.endSec })),
      minSpan,
    );
    const now = performance.now();
    const key = `${target.base}:${target.span}`;
    if (stableRef.current.key !== key) {stableRef.current = { key, since: now }; return;}
    const stableMs = now - stableRef.current.since;
    setZoom(prev => {
      if (!prev) {return target;}
      const targetInside = target.base >= prev.base - 0.5
        && target.base + target.span <= prev.base + prev.span + 0.5;
      const prevInside = prev.base >= target.base - 1 && prev.base + prev.span <= target.base + target.span + 1;
      // расширяемся сразу, чтобы не обрезать ноту
      if (!targetInside && prevInside) {
        return {
          base: Math.min(prev.base, target.base),
          span: Math.max(prev.span, (target.base + target.span) - Math.min(prev.base, target.base)),
        };
      }
      // сжатие/сдвиг — только если цель стабильна ≥400 мс и шаг ≤1 полутон
      if (stableMs < 400) {return prev;}
      if (Math.abs(target.base - prev.base) <= 1 && Math.abs(target.span - prev.span) <= 1) {return target;}
      return {
        base: prev.base + Math.sign(target.base - prev.base) * 1,
        span: prev.span + Math.sign(target.span - prev.span) * 1,
      };
    });
  }, [notes, fill]);

  return (
    <RollCanvas
      nowSec={trackTimeSec}
      samples={samples}
      upcoming={notes}
      status={status}
      fill={fill}
      zoom={zoom ?? undefined}
      sections={sections}
      fold={fold}
      userMinIdx={userMinIdx}
      userMaxIdx={userMaxIdx}
    />
  );
}
