import type { CSSProperties } from 'react';
import {
  MARKER_RATIO, WINDOW_SEC, TICK_MS,
  buildSegments, noteIndex, pickHistory, xOf,
  yOfIndexZoom, zoomWindow,
  type RollSample, type UpcomingNote,
} from './pitchRollGeometry';
import type { ScanStatus } from './upcomingWindows';

/**
 * 902 · Ф1.3 · полотно «история | предстоящие» — чистый рендер.
 *
 * Никакого состояния и никаких часов внутри: сюда приходит `nowSec` (позиция
 * трека), поток сэмплов и заранее разобранные ноты стема. Поэтому этот же
 * компонент рендерится на превью-странице с моками, без трека и без микрофона.
 *
 * Главное правило: маркер — ровно по середине, слева факт пения, справа то,
 * что певец должен УВИДЕТЬ ДО того, как споёт.
 */

export type { ScanStatus } from './upcomingWindows';

interface Props {
  nowSec: number;
  samples: RollSample[];
  upcoming: UpcomingNote[];
  status: ScanStatus;
  height?: number;
  /** растянуться на всю доступную высоту (клавиатура свёрнута) */
  fill?: boolean;
}

const wrap: CSSProperties = {
  position: 'relative',
  width: '100%',
  overflow: 'hidden',
  background: 'linear-gradient(180deg, rgba(28,20,54,0.88) 0%, rgba(12,12,20,0.94) 100%)',
  borderBottom: '1px solid rgba(167,139,250,0.18)',
};

const lane: CSSProperties = {
  position: 'absolute',
  inset: '10px 0 8px 0',
  backgroundImage: 'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px)',
  backgroundSize: '100% 12.5%',
  pointerEvents: 'none',
};

function statusStyle(s: ScanStatus): { text: string; color: string } {
  switch (s.kind) {
    case 'loading': return {
      text: s.pct === undefined ? 'разбираю стем…' : `разбираю стем… ${Math.round(s.pct)}%`,
      color: '#FBBF24',
    };
    case 'ready': return {
      text: s.total > 0 ? `${s.total} нот впереди` : 'впереди пауза — вокала нет',
      color: s.total > 0 ? '#86EFAC' : 'rgba(196,181,253,0.8)',
    };
    case 'none': return { text: s.reason, color: '#FCA5A5' };
    default: return { text: 'piano roll · жду воспроизведение', color: 'rgba(196,181,253,0.75)' };
  }
}

export function RollCanvas({ nowSec, samples, upcoming, status, height = 196, fill = false }: Props) {
  const history = pickHistory(samples, nowSec);
  const segments = buildSegments(history).filter(g => g.kind === 'mic');
  const st = statusStyle(status);

  // 902 · «каша»: раньше справа рисовался стем (аналайзер), а слева — ТОТ ЖЕ стем,
  // но живым движком V1 ⇒ две цепочки одного источника не совпадали. Теперь:
  //   цель (стем) — одна цепочка по всему окну (прошлое — тускло, будущее — ярко);
  //   микрофон (кто реально поёт) — только в истории.
  const fromSec = nowSec - WINDOW_SEC * MARKER_RATIO - 0.5;
  const toSec = nowSec + WINDOW_SEC * (1 - MARKER_RATIO) + 0.15;
  const targetNotes = upcoming.filter(n => n.endSec >= fromSec && n.startSec <= toSec);
  const visibleUpcoming = targetNotes;

  // Вертикальный зум: показываем только реально звучащий диапазон (мин. октава),
  // иначе полутоновая полоса = 2.4 px и ноты не читаются.
  const idxPool = [
    ...segments.filter(g => g.kind === 'mic').map(g => noteIndex(g.note)),
    ...targetNotes.map(n => noteIndex(n.note)),
  ];
  const zoom = zoomWindow(idxPool, fill ? 10 : 13);
  const yNote = (note: string) => yOfIndexZoom(noteIndex(note), zoom.base, zoom.span);
  const centsPerPct = (100 - 12) / Math.max(1, zoom.span - 1); // % высоты на полутон

  const inView = (x1: number, x2: number) => x2 >= 0 && x1 <= 100;

  const futurePath = visibleUpcoming
    .map((n, i) => `${i === 0 ? 'M' : 'L'}${xOf(n.startSec, nowSec).toFixed(2)},${yNote(n.note).toFixed(2)}`)
    .join(' ');

  /**
   * 902 · Ф1: попадание считаем по кадрам внутри плашки (±25 ¢), а не «на глаз».
   * Возвращает долю кадров в строю — ею красим обводку блока.
   */
  const hitRatio = (startMs: number, endMs: number, kind: 'vocal' | 'mic'): number | null => {
    const ckey = kind === 'vocal' ? 'vocalCents' : 'micCents';
    const from = startMs / 1000;
    const to = endMs / 1000;
    const pts = history.filter(s => s.tt >= from && s.tt <= to && (s as any)[ckey] != null);
    if (pts.length < 2) {return null;}
    const ok = pts.filter(s => Math.abs((s as any)[ckey] as number) <= 25).length;
    return ok / pts.length;
  };

  return (
    <div
      style={fill
        ? { ...wrap, height: 'auto', flex: '1 1 auto', minHeight: 150 }
        : { ...wrap, height }}
      data-s702-roll="on"
      aria-label="История и предстоящие ноты"
    >
      <div style={{ ...lane, inset: '22px 0 8px 0' }} />

      {/* полосы полутонов и подписи C-нот в зоне зума — чтобы читать высоту */}
      {Array.from({ length: zoom.span }, (_, k) => zoom.base + k).map(idx => {
        const isC = idx % 12 === 0;
        return (
          <div key={`row-${idx}`} style={{
            position: 'absolute', left: 0, right: 0,
            top: `${yOfIndexZoom(idx, zoom.base, zoom.span)}%`,
            height: isC ? 1 : 1,
            background: isC ? 'rgba(196,181,253,0.35)' : 'rgba(255,255,255,0.05)',
            pointerEvents: 'none',
          }}>
            {isC && (
              <span style={{
                position: 'absolute', left: 4, top: -9, fontSize: fill ? 11 : 9,
                color: 'rgba(196,181,253,0.85)', letterSpacing: '0.4px',
              }}>{`C${idx / 12 + 2}`}</span>
            )}
          </div>
        );
      })}

      {segments.length === 0 && status.kind === 'ready' && (
        <span style={{
          position: 'absolute', bottom: 6, left: 10, zIndex: 6,
          fontSize: 10, letterSpacing: '0.3px', color: 'rgba(253,186,116,0.85)',
          textShadow: '0 1px 2px rgba(0,0,0,0.8)',
        }}>слева пусто — твоё пение появится, когда нажмёшь Mic</span>
      )}
      <span style={{
        position: 'absolute', top: 4, left: 10, zIndex: 6,
        fontSize: 10, letterSpacing: '0.6px', color: st.color,
        textShadow: '0 1px 2px rgba(0,0,0,0.8)',
      }}>{st.text}</span>

      <span style={{
        position: 'absolute', top: 4, left: '50%', transform: 'translateX(6px)', zIndex: 6,
        fontSize: 9, letterSpacing: '0.5px', color: 'rgba(134,239,172,0.75)',
      }}>предстоящие →</span>
      <span style={{
        position: 'absolute', top: 4, left: '50%', transform: 'translateX(-100%) translateX(-6px)', zIndex: 6,
        fontSize: 9, letterSpacing: '0.5px', color: 'rgba(165,180,252,0.7)', textAlign: 'right',
      }}>← спел</span>

      {futurePath && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <path d={futurePath} fill="none" stroke="rgba(34,197,94,0.55)" strokeWidth="1" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
        </svg>
      )}

      {segments.map((s, i) => {
        const x1 = xOf(s.startMs / 1000, nowSec);
        const x2 = xOf(s.endMs / 1000, nowSec);
        if (!inView(x1, x2)) {return null;}
        const left = Math.max(0, x1);
        const width = Math.min(100, x2) - left;
        if (width <= 0) {return null;}
        const isVocal = s.kind === 'vocal';
        const hit = isVocal ? null : hitRatio(s.startMs, s.endMs, 'mic');
        // 902 · Ф1: цель — индиго, микрофон — оранж; обводка по попаданию (±25 ¢).
        const border = isVocal
          ? '1px dashed rgba(165,180,252,0.65)'
          : hit === null ? '1px solid rgba(253,186,116,0.55)'
            : hit >= 0.6 ? '1.5px solid rgba(74,222,128,0.95)'
              : hit <= 0.25 ? '1.5px solid rgba(248,113,113,0.9)'
                : '1px solid rgba(253,186,116,0.75)';
        return (
          <div key={`${s.kind}-${i}`} style={{
            position: 'absolute', left: `${left}%`, width: `${width}%`,
            top: `${yNote(s.note)}%`, height: `${Math.max(4.2, centsPerPct * (fill ? 0.8 : 0.72))}%`,
            borderRadius: 5,
            // цель (эталон) — контуром, чтобы не перекрывать микрофон;
            // если микрофона нет — цель залита, иначе пустота читается как «ничего нет»
            background: isVocal
              ? (segments.some(g => g.kind === 'mic') ? 'transparent' : 'rgba(129,140,248,0.32)')
              : 'rgba(249,115,22,0.38)',
            border,
            pointerEvents: 'none',
            overflow: 'hidden',
          }} />
        );
      })}

      {/* Цель (стем) — одна цепочка. Нота, звучащая СЕЙЧАС, рисуется двумя кусками:
          тусклым до маркера и ярким после, иначе на плейхэде возникал разрыв. */}
      {targetNotes.flatMap((n, i) => {
        const mid = MARKER_RATIO * 100;
        const xs = xOf(n.startSec, nowSec);
        const xe = xOf(n.endSec, nowSec);
        const straddles = n.startSec < nowSec && n.endSec > nowSec;
        const parts: { from: number; to: number; dim: boolean; key: string }[] = [];
        if (straddles) {
          parts.push({ from: xs, to: mid, dim: true, key: `p${i}` });
          parts.push({ from: mid, to: xe, dim: false, key: `f${i}` });
        } else if (n.endSec <= nowSec) {
          parts.push({ from: xs, to: xe, dim: true, key: `p${i}` });
        } else {
          parts.push({ from: xs, to: xe, dim: false, key: `f${i}` });
        }
        const shaky = (n.split ?? 0) >= 0.4;
        return parts.map(part => {
          if (!inView(part.from, part.to)) {return null;}
          const left = Math.max(0, part.from);
          const width = Math.max(0.6, Math.min(100, part.to) - left);
          return (
            <div key={`target-${part.key}`} style={{
              position: 'absolute', left: `${left}%`, width: `${width}%`,
              top: `${yNote(n.note)}%`, height: `${Math.max(4.2, centsPerPct * (fill ? 0.8 : 0.72))}%`,
              borderRadius: 5,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden',
              background: shaky
                ? (part.dim ? 'rgba(251,191,36,0.16)' : 'rgba(251,191,36,0.28)')
                : (part.dim ? 'rgba(34,197,94,0.16)' : 'rgba(34,197,94,0.42)'),
              border: shaky
                ? `1px ${part.dim ? 'dotted' : 'dashed'} rgba(251,191,36,${part.dim ? 0.5 : 0.9})`
                : `1px solid rgba(134,239,172,${part.dim ? 0.35 : 0.85})`,
              boxShadow: shaky || part.dim ? 'none' : '0 0 8px rgba(34,197,94,0.35)',
              pointerEvents: 'none',
            }} title={`${n.note} · ${n.startSec.toFixed(1)}–${n.endSec.toFixed(1)} с${shaky ? ` · расщеп ${Math.round((n.split ?? 0) * 100)}%` : ''}`}>
            </div>
          );
        });
      })}


      {/* Подписи нот — отдельным слоем у НАЧАЛА ноты.
          Раньше имя центрировалось внутри плашки и «съезжало» при клипе по маркеру
          и при разной ширине блоков. Теперь позиция подписи зависит только от
          времени начала ноты, поэтому она не двигается. */}
      {targetNotes.map((n, i) => {
        const x = xOf(n.startSec, nowSec);
        if (x < -1 || x > 99) {return null;}
        const left = Math.max(0.3, Math.min(97, x));
        const blockH = Math.max(4.2, centsPerPct * (fill ? 0.8 : 0.72));
        return (
          <div key={`lbl-${i}`} style={{
            position: 'absolute', left: `${left}%`, top: `${yNote(n.note)}%`,
            height: `${blockH}%`, display: 'flex', alignItems: 'center',
            paddingLeft: 5, zIndex: 4, pointerEvents: 'none',
          }}>
            <span style={{
              fontSize: fill ? 12 : 10, fontWeight: 800, letterSpacing: '0.4px',
              color: (n.split ?? 0) >= 0.4 ? 'rgba(253,230,138,0.98)' : 'rgba(214,255,231,0.98)',
              textShadow: '0 1px 3px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.8)',
              whiteSpace: 'nowrap',
            }}>{n.note}</span>
          </div>
        );
      })}

      {/* то же для микрофона — только если он есть */}
      {segments.map((g, i) => {
        const x = xOf(g.startMs / 1000, nowSec);
        if (x < -1 || x > 99) {return null;}
        // не дублируем подпись, если в унисон звучит цель с тем же именем
        const sameAsTarget = targetNotes.some(n =>
          n.note === g.note && Math.abs(n.startSec - g.startMs / 1000) < 0.2);
        if (sameAsTarget) {return null;}
        const left = Math.max(0.3, Math.min(97, x));
        const blockH = Math.max(4.2, centsPerPct * (fill ? 0.8 : 0.72));
        return (
          <div key={`lbl-mic-${i}`} style={{
            position: 'absolute', left: `${left}%`, top: `${yNote(g.note)}%`,
            height: `${blockH}%`, display: 'flex', alignItems: 'center',
            paddingLeft: 5, zIndex: 5, pointerEvents: 'none',
          }}>
            <span style={{
              fontSize: fill ? 12 : 10, fontWeight: 800, letterSpacing: '0.4px',
              color: 'rgba(255,237,213,0.98)',
              textShadow: '0 1px 3px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.8)',
              whiteSpace: 'nowrap',
            }}>{g.note}</span>
          </div>
        );
      })}

      {/* Маркер «сейчас» — ровно по середине, с мягким лучом */}
      <div style={{
        position: 'absolute', left: `${MARKER_RATIO * 100}%`, top: 0, bottom: 0, width: 18,
        transform: 'translateX(-50%)',
        background: 'linear-gradient(90deg, rgba(192,132,252,0) 0%, rgba(192,132,252,0.14) 35%, rgba(192,132,252,0.14) 65%, rgba(192,132,252,0) 100%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', left: `${MARKER_RATIO * 100}%`, top: 0, bottom: 0, width: 2,
        transform: 'translateX(-1px)',
        background: '#C084FC', boxShadow: '0 0 12px rgba(192,132,252,0.9)', pointerEvents: 'none', zIndex: 5,
      }} />
    </div>
  );
}

export { TICK_MS };
