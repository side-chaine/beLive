import type { CSSProperties } from 'react';
import {
  MARKER_RATIO, WINDOW_SEC, TICK_MS,
  buildSegments, foldToRegister, midiNameFromIndex, noteIndex, pickHistory, xOf, zoomTarget,
  yOfIndexZoom,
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
  /** устойчивый зум, рассчитанный снаружи (гистерезис живёт в PianoRoll) */
  zoom?: { base: number; span: number };
  /** блоки TrackMap (слова Босса 16.11): нота светится цветом своего блока */
  sections?: { start: number; end: number | null; color?: string; label?: string }[];
  /** свёртка в регистр певца: в ДОКе включена, в полноэкранном режиме — нет */
  fold?: boolean;
  /** удобный диапазон пользователя (MIDI) — «умная система под голос» */
  userMinIdx?: number;
  userMaxIdx?: number;
}

/**
 * 902 · Ф1-i · палитра полотна (слово Босса 16.11 21:2x):
 *   ЦЕЛЬ (стем) — синий, как вокал в приложении (`--bl-c-pitch-vocal` #3B82F6);
 *   ПОПАЛ в ноту (±25 ¢) — блок зеленеет;
 *   МИКРОФОН (что поёт пользователь) — оранжевый.
 */
const C_TARGET = '#3B82F6';
const C_HIT = '#22C55E';
const C_MIC = '#F97316';
const HIT_TOLERANCE_CENTS = 25;
const HIT_SHARE_TO_GREEN = 0.5;

/** #RRGGBB → rgba(...) с прозрачностью; поддерживает уже готовый rgba(). */
function withAlpha(color: string | undefined, alpha: number): string {
  if (!color) {return `rgba(148,163,184,${alpha})`;}
  if (color.startsWith('rgba') || color.startsWith('rgb')) {
    return color.replace(/rgba?\(([^)]+)\)/, (_m, inner) => {
      const parts = String(inner).split(',').map(x => x.trim());
      return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`;
    });
  }
  const hex = color.replace('#', '');
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
  const n = parseInt(full.slice(0, 6), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

const wrap: CSSProperties = {
  position: 'relative',
  width: '100%',
  overflow: 'hidden',
  // 902 · Ф1-g: «стильно чёрный» канвас — глубокий чёрный с мягкой виньеткой,
  // чтобы цветные светящиеся ноты были главным объектом.
  background: 'radial-gradient(120% 130% at 50% -10%, #0c0e16 0%, #06070c 45%, #020305 100%)',
  borderBottom: '1px solid rgba(255,255,255,0.06)',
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

export function RollCanvas({ nowSec, samples, upcoming, status, height = 196, fill = false, zoom: zoomProp, sections = [], fold = false, userMinIdx, userMaxIdx }: Props) {
  const history = pickHistory(samples, nowSec);
  const segments = buildSegments(history).filter(g => g.kind === 'mic');
  const st = statusStyle(status);

  // 902 · «каша»: раньше справа рисовался стем (аналайзер), а слева — ТОТ ЖЕ стем,
  // но живым движком V1 ⇒ две цепочки одного источника не совпадали. Теперь:
  //   цель (стем) — одна цепочка по всему окну (прошлое — тускло, будущее — ярко);
  //   микрофон (кто реально поёт) — только в истории.
  // 902 · Ф2-a: свёртка в регистр — только для показа в ДОКе
  const displayUpcoming = fold
    ? foldToRegister(
        upcoming.map(n => ({ ...n, midi: noteIndex(n.note), startSec: n.startSec, endSec: n.endSec })),
        { userMinIdx, userMaxIdx },
      ).map(n => ({ ...n, note: midiNameFromIndex(n.midi) }))
    : upcoming;
  const fromSec = nowSec - WINDOW_SEC * MARKER_RATIO - 0.5;
  const toSec = nowSec + WINDOW_SEC * (1 - MARKER_RATIO) + 0.15;
  const allTargets = (fold ? displayUpcoming : upcoming).filter(n => n.endSec >= fromSec && n.startSec <= toSec);

  // Вертикальный зум: показываем только реально звучащий диапазон (мин. октава),
  // иначе полутоновая полоса = 2.4 px и ноты не читаются.
  /** Доля кадров микрофона (±25 ¢) внутри ноты — ею решаем, зеленеть ли блоку. */
  const hitShare = (startSec: number, endSec: number): number | null => {
    const pts = history.filter(s => s.tt >= startSec && s.tt <= endSec && s.micCents != null);
    if (pts.length < 2) {return null;}
    const ok = pts.filter(s => Math.abs(s.micCents as number) <= HIT_TOLERANCE_CENTS).length;
    return ok / pts.length;
  };

  /** 902 · свёртка сдвигает ЦЕЛЬ; микрофон надо сдвигать на столько же,
   *  иначе певец видит «мимо» там, где он точно попал (только на другую октаву). */
  const offsetAt = (tSec: number): number => {
    if (!fold) {return 0;}
    const hit = targetNotes.find(n => tSec >= n.startSec && tSec <= n.endSec) as any;
    return hit?.foldedBy ?? 0;
  };

  const zoomAuto = zoomTarget(
    allTargets.map(n => ({ note: n.note, startSec: n.startSec, endSec: n.endSec })),
    fill ? 10 : 13,
  );
  const zoom = zoomProp ?? zoomAuto;
  /**
   * 902 · Ф1-k: ноту ВНЕ диапазона зума не рисуем. Раньше yOfIndexZoom прижимал её к
   * краю, и одиночная октавная ошибка детекта висела «застрявшей» плашкой у границы.
   * Реальные регионы (≥3 нот) диапазон расширяют (см. zoomByBlock) — их видно всегда.
   */
  const inZoom = (note: string) => {
    const idx = noteIndex(note);
    return idx >= zoom.base && idx <= zoom.base + zoom.span - 1;
  };
  const targetNotes = allTargets.filter(n => inZoom(n.note));
  const yNote = (note: string) => yOfIndexZoom(noteIndex(note), zoom.base, zoom.span);
  const centsPerPct = (100 - 12) / Math.max(1, zoom.span - 1); // % высоты на полутон

  const inView = (x1: number, x2: number) => x2 >= 0 && x1 <= 100;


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
            background: isC ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.035)',
            pointerEvents: 'none',
          }}>
            {isC && (
              <span style={{
                position: 'absolute', left: 4, top: -9, fontSize: fill ? 11 : 9,
                color: 'rgba(203,213,225,0.55)', letterSpacing: '0.4px',
              }}>{`C${idx / 12 + 2}`}</span>
            )}
          </div>
        );
      })}

      {/* 902 · Ф1-e: строку «N нот впереди» и подписи «← спел / предстоящие →» убрал —
          они занимали первое место под нотами. Статус живёт маленьким чипом справа сверху. */}
      <span style={{
        position: 'absolute', top: 3, right: 8, zIndex: 6,
        fontSize: 9, letterSpacing: '0.3px', color: st.color,
        background: 'rgba(10,10,16,0.55)', padding: '0px 5px', borderRadius: 4,
        textShadow: '0 1px 2px rgba(0,0,0,0.8)',
      }}>{st.text}</span>
      {segments.length === 0 && status.kind === 'ready' && (
        <span style={{
          position: 'absolute', bottom: 4, left: 8, zIndex: 6,
          fontSize: 9, letterSpacing: '0.3px', color: 'rgba(253,186,116,0.8)',
          background: 'rgba(10,10,16,0.5)', padding: '0px 5px', borderRadius: 4,
        }}>цель стема · нажми 🎤, чтобы видеть своё пение</span>
      )}

      {/* 902 · Ф1-f: связующая пунктирная линия убрана по слову Босса — оставляем только ноты. */}

      {/* границы блоков TrackMap: тонкая линия цветом блока + подпись, если места хватает */}
      {sections.map((b, i) => {
        const x = xOf(b.start, nowSec);
        if (x < -2 || x > 102) {return null;}
        const left = Math.max(0, Math.min(100, x));
        const nextX = xOf(b.end ?? (b.start + 30), nowSec);
        const wide = nextX - x >= 8;
        return (
          <div key={`sec-${i}`} style={{ position: 'absolute', left: `${left}%`, top: 0, bottom: 0, zIndex: 2, pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', top: 0, bottom: 0, width: 1, background: withAlpha(b.color, 0.22) }} />
            {wide && b.label && (
              <span style={{
                position: 'absolute', top: 3, left: 5, fontSize: 9, letterSpacing: '0.5px',
                color: withAlpha(b.color, 0.55), textTransform: 'uppercase', whiteSpace: 'nowrap',
              }}>{b.label}</span>
            )}
          </div>
        );
      })}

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
        // микрофон: обводка по попаданию — зелёная если в строю, красная если мимо
        const border = hit === null
          ? `1.5px solid ${withAlpha(C_MIC, 0.75)}`
          : hit >= 0.6 ? `1.5px solid ${withAlpha(C_HIT, 0.95)}`
            : hit <= 0.25 ? '1.5px solid rgba(248,113,113,0.9)'
              : `1.5px solid ${withAlpha(C_MIC, 0.85)}`;
        const blockH = Math.max(4.2, centsPerPct * (fill ? 0.8 : 0.72));
        const offMic = isVocal ? 0 : offsetAt(s.startMs / 1000);
        const micTopPct = yNote(s.note) - offMic * centsPerPct;   // сдвиг вверх на offMic полутонов
        return (
          <div key={`${s.kind}-${i}`} style={{
            position: 'absolute', left: `${left}%`, width: `${width}%`,
            // микрофон — тоньше цели и по центру полосы: видно и цель (синий), и пение (оранжевый)
            top: isVocal ? `${yNote(s.note)}%` : `calc(${micTopPct}% + ${blockH * 0.18}%)`,
            height: isVocal ? `${blockH}%` : `${blockH * 0.64}%`,
            borderRadius: isVocal ? 5 : 4,
            background: isVocal ? withAlpha(C_TARGET, 0.30) : withAlpha(C_MIC, 0.5),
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
        // «расщеп» = сленг; каноническое имя — слабая периодичность (дисторшн)
        const aper = n.aperiodicity ?? n.split ?? 0;
        const shaky = aper >= 0.4;
        return parts.map(part => {
          if (!inView(part.from, part.to)) {return null;}
          const left = Math.max(0, part.from);
          const width = Math.max(0.6, Math.min(100, part.to) - left);
          // 902 · Ф1-h: слово Босса — вернуть семантические цвета нот.
          // Цвет блока на нотах дал бы какофонию, когда сверху появится пение пользователя:
          // цвет должен говорить «цель / я», а принадлежность к блоку показывают линии секций.
          const share = hitShare(n.startSec, n.endSec);
          const isHit = share !== null && share >= HIT_SHARE_TO_GREEN;
          const base = isHit ? C_HIT : C_TARGET;
          return (
            <div key={`target-${part.key}`} style={{
              position: 'absolute', left: `${left}%`, width: `${width}%`,
              top: `${yNote(n.note)}%`, height: `${Math.max(4.2, centsPerPct * (fill ? 0.8 : 0.72))}%`,
              borderRadius: 5,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden',
              background: withAlpha(base, part.dim ? 0.14 : 0.30),
              border: shaky
                ? `1px ${part.dim ? 'dotted' : 'dashed'} ${withAlpha('#FBBF24', part.dim ? 0.55 : 0.95)}`
                : `1.5px solid ${withAlpha(base, part.dim ? 0.45 : 1)}`,
              boxShadow: part.dim
                ? 'none'
                : `0 0 12px ${withAlpha(base, 0.55)}, inset 0 0 10px ${withAlpha(base, 0.25)}`,
              pointerEvents: 'none',
            }} title={`${n.note} · ${n.startSec.toFixed(1)}–${n.endSec.toFixed(1)} с${shaky ? ` · дисторшн ${Math.round(aper * 100)}%` : ''}`} />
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
        const shareL = hitShare(n.startSec, n.endSec);
        const base = shareL !== null && shareL >= HIT_SHARE_TO_GREEN ? C_HIT : C_TARGET;
        return (
          <div key={`lbl-${i}`} style={{
            position: 'absolute', left: `${left}%`, top: `${yNote(n.note)}%`,
            height: `${blockH}%`, display: 'flex', alignItems: 'center',
            paddingLeft: 5, zIndex: 4, pointerEvents: 'none',
          }}>
            <span style={{
              fontSize: fill ? 12 : 10, fontWeight: 800, letterSpacing: '0.4px',
              color: (n.aperiodicity ?? n.split ?? 0) >= 0.4 ? 'rgba(253,230,138,0.98)' : 'rgba(255,255,255,0.97)',
              textShadow: `0 1px 3px rgba(0,0,0,0.95), 0 0 10px ${withAlpha(base, 0.85)}`,
              whiteSpace: 'nowrap',
            }}>{n.note}</span>
          </div>
        );
      })}

      {/* то же для микрофона — только если он есть */}
      {segments.map((g, i) => {
        const x = xOf(g.startMs / 1000, nowSec);
        if (x < -1 || x > 99) {return null;}
        const offLbl = offsetAt(g.startMs / 1000);
        // не дублируем подпись, если в унисон звучит цель с тем же именем
        const sameAsTarget = targetNotes.some(n =>
          n.note === g.note && Math.abs(n.startSec - g.startMs / 1000) < 0.2);
        if (sameAsTarget) {return null;}
        const left = Math.max(0.3, Math.min(97, x));
        const blockH = Math.max(4.2, centsPerPct * (fill ? 0.8 : 0.72));
        return (
          <div key={`lbl-mic-${i}`} style={{
            position: 'absolute', left: `${left}%`, top: `${yNote(g.note) - offLbl * centsPerPct}%`,
            height: `${blockH}%`, display: 'flex', alignItems: 'center',
            paddingLeft: 5, zIndex: 5, pointerEvents: 'none',
          }}>
            <span style={{
              fontSize: fill ? 12 : 10, fontWeight: 800, letterSpacing: '0.4px',
              color: 'rgba(255,237,213,0.98)',
              textShadow: '0 1px 3px rgba(0,0,0,0.95), 0 0 10px rgba(249,115,22,0.85)',
              whiteSpace: 'nowrap',
            }}>{g.note}{offLbl !== 0 ? ' 8va' : ''}</span>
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
