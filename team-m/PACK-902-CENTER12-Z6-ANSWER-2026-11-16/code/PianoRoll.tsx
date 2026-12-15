import { useEffect, useRef, useState } from 'react';
import { RollCanvas } from './RollCanvas';
import { TICK_MS, type RollSample } from './pitchRollGeometry';
import { useUpcomingNotes } from './useUpcomingNotes';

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
  /** Позиция трека в секундах — единственная шкала времени полотна. */
  trackTimeSec?: number;
}

/** Сколько секунд истории держим в памяти (окно 12 с + запас на склейку). */
const KEEP_SEC = 30;

export function PianoRoll({ vocalNote, micNote, vocalCents = null, micCents = null, active, trackTimeSec = 0, fill = false }: Props) {
  const [samples, setSamples] = useState<RollSample[]>([]);
  const { status, notes } = useUpcomingNotes(trackTimeSec);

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
  return (
    <RollCanvas
      nowSec={trackTimeSec}
      samples={samples}
      upcoming={notes}
      status={status}
      fill={fill}
    />
  );
}
