import { useEffect, useMemo, useRef, useState } from 'react';
import { RollCanvas } from './RollCanvas';
import { TICK_MS, zoomByBlock, type RollSample } from './pitchRollGeometry';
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
  /**
   * 902 · Ф1-k · зум по БЛОКУ TrackMap (слово Босса 17.11): «в музыке всё более-менее
   * симметрично». Ноты копим по текущему блоку (включая уже прошедшие в нём) и считаем
   * диапазон по медиане блока — масштаб держится весь блок, а не дёргается каждые 8 с.
   */
  const blockNotesRef = useRef<{ key: string; map: Map<string, { note: string; startSec: number; endSec: number }> }>(
    { key: '', map: new Map() },
  );
  const { status, notes } = useUpcomingNotes(trackTimeSec);
  /* 902 · Ф1-g: ноты светятся цветом своего блока TrackMap (Verse зелёный, Pre-Chorus золотой,
     Chorus красный, Bridge фиолетовый) — цвета берём из канонического контракта блоков. */
  const rawSections = useMarkersStore(st => st.sections);
  // 902 · стабильная ссылка: от неё зависит эффект зума (иначе setState → рендер → новый
  // массив → бесконечный цикл «Maximum update depth exceeded», поймано в превью 17.11)
  const sections = useMemo(() => rawSections.map(b => ({
    start: b.start,
    end: b.end,
    color: b.color,
    label: b.label,
  })), [rawSections]);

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
    const inBlock = sections.find((s: { start: number; end: number | null }) => trackTimeSec >= s.start && trackTimeSec < (s.end ?? Infinity)) ?? null;
    const block = inBlock ? { start: inBlock.start, end: inBlock.end ?? Infinity } : null;
    const blockKey = block ? `${block.start}-${block.end}` : 'none';
    const reg = blockNotesRef.current;
    if (reg.key !== blockKey) { blockNotesRef.current = { key: blockKey, map: new Map() }; }
    for (const n of notes) {
      const inside = !block || (n.startSec >= block.start && n.startSec < block.end);
      if (inside) {blockNotesRef.current.map.set(`${n.note}@${n.startSec.toFixed(2)}`, { note: n.note, startSec: n.startSec, endSec: n.endSec });}
    }
    const blockNotes = [...blockNotesRef.current.map.values()];
    const pool = blockNotes.length >= 3
      ? blockNotes
      : notes.map(n => ({ note: n.note, startSec: n.startSec, endSec: n.endSec }));
    const target = zoomByBlock(pool, { minSpan: fill ? 10 : 12, maxSpan: 24 });
    const same = (a: { base: number; span: number }, b: { base: number; span: number }) =>
      a.base === b.base && a.span === b.span;
    const now = performance.now();
    const key = `${target.base}:${target.span}`;
    if (stableRef.current.key !== key) {stableRef.current = { key, since: now }; return;}
    const stableMs = now - stableRef.current.since;
    setZoom(prev => {
      if (!prev) {return target;}
      if (same(prev, target)) {return prev;}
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
      if (same(prev, target)) {return prev;}
      if (Math.abs(target.base - prev.base) <= 1 && Math.abs(target.span - prev.span) <= 1) {return target;}
      const stepped = {
        base: prev.base + Math.sign(target.base - prev.base) * 1,
        span: prev.span + Math.sign(target.span - prev.span) * 1,
      };
      return same(prev, stepped) ? prev : stepped;
    });
  }, [notes, fill, trackTimeSec, sections]);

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
