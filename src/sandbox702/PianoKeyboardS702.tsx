import type { CSSProperties } from 'react';

/**
 * 902 · Ф1.3 · песочная клавиатура по референсу GPT (16.11, правка 902).
 *
 * Отличия от прод-PianoKeyboard:
 *  - тональность C♯ Minor (12A) видна на клавиатуре;
 *  - активный pitch — ФИОЛЕТОВАЯ клавиша + луч + чип с названием ноты;
 *  - pitch trail (линия движения голоса) рисуется полотном сверху.
 *
 * Правка 902 по слову Босса («клавиатура поломалась!») — четыре причины
 * поломки и что сделано вместо:
 *  1. затемнение клавиш делалось через `opacity` (0.5 × 0.62 = 0.31 на краях) —
 *     клавиша не «гасла», а превращалась в серое пятно и теряла форму.
 *     Теперь яркость клавиши всегда 1, а края гасит ОБЩАЯ маска-градиент
 *     поверх клавиатуры: форма и зазоры остаются читаемыми.
 *  2. зазор 1 px при opacity 0.12 не читался — клавиши слипались в блоки.
 *     Теперь зазор 1 px тёмный (0.45–0.6) и есть у каждой белой клавиши.
 *  3. активная БЕЛАЯ клавиша рисовалась выше чёрных (zIndex 3 > 2) и
 *     накрывала соседнюю чёрную — та выглядела обрезанной. Теперь чёрные
 *     всегда выше подсветки белых (LAYERS.highlightWhite < LAYERS.black).
 *  4. внутри активной клавиши рисовалась вторая вертикальная линия — «шов».
 *     Теперь один луч на всю высоту + чип с нотой.
 *
 * Прод-компонент src/components/PianoKeyboard НЕ тронут. Только ?s702=1.
 */

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const WHITE = new Set(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
const TOTAL_WHITES = 29;

/** C♯ natural minor: C♯ D♯ E F♯ G♯ A B */
export const CSHARP_MINOR = new Set(['C#', 'D#', 'E', 'F#', 'G#', 'A', 'B']);

export function inCSharpMinor(note: string): boolean {
  const m = /^([A-G]#?)(\d)$/.exec(note);
  return !!m && CSHARP_MINOR.has(m[1]);
}

export interface KeyDef {
  id: string;
  isBlack: boolean;
  /** % ширины контейнера */
  left: number;
  width: number;
  octave: number;
  label?: string;
}

export interface KeyLayout {
  whites: KeyDef[];
  blacks: KeyDef[];
}

/**
 * Слои. Инвариант, который проверяется тестом:
 * чёрная клавиша ВСЕГДА выше подсветки белой (иначе чёрная «обрезается»).
 */
export const LAYERS = {
  white: 1,
  highlightWhite: 2,
  black: 4,
  highlightBlack: 5,
  beam: 6,
  chip: 7,
  edge: 8,
  badge: 9,
} as const;

export function buildKeyLayout(): KeyLayout {
  const whites: KeyDef[] = [];
  const blacks: KeyDef[] = [];
  let wi = 0;
  const ww = 100 / TOTAL_WHITES;
  const bw = ww * 0.58;
  for (let oct = 2; oct <= 6; oct++) {
    for (let n = 0; n < 12; n++) {
      if (oct === 6 && n > 0) {break;}
      const note = NOTES[n];
      const id = `${note}${oct}`;
      if (!WHITE.has(note)) {
        blacks.push({ id, isBlack: true, left: wi * ww - bw / 2, width: bw, octave: oct });
      } else {
        whites.push({
          id, isBlack: false, left: wi * ww, width: ww, octave: oct,
          label: note === 'C' ? id : undefined,
        });
        wi++;
      }
    }
  }
  return { whites, blacks };
}

export const KEY_LAYOUT: KeyLayout = buildKeyLayout();

/**
 * Яркость клавиши ВСЕГДА 1 — затемнение делается маской поверх, а не
 * прозрачностью клавиши. Функция оставлена как контракт для теста.
 */
export function keyOpacity(): number {
  return 1;
}

/** Плавное затухание к краям диапазона: около 0 по торцам, 1 в центре. */
export function edgeFade(octave: number): number {
  if (octave <= 2) {return 0.32;}
  if (octave >= 6) {return 0.28;}
  return 0;
}

const root: CSSProperties = {
  position: 'relative',
  width: '100%',
  // 902 · Ф1: клавиатура уступает полотну (слово Босса: «сократить высоту в пользу ролла»)
  height: 96,
  flex: '0 0 96px',
  minHeight: 78,
  overflow: 'hidden',
  background: 'linear-gradient(180deg, rgba(24,20,40,0.55), rgba(8,8,12,0.95))',
};

const badge: CSSProperties = {
  position: 'absolute',
  top: 6,
  left: 10,
  zIndex: LAYERS.badge,
  padding: '2px 8px',
  borderRadius: 4,
  border: '1px solid rgba(167,139,250,0.35)',
  background: 'rgba(30,22,54,0.82)',
  color: '#DDD6FE',
  fontSize: 10,
  letterSpacing: '0.5px',
  pointerEvents: 'none',
};

interface Props {
  vocalNote: string | null;
  micNote: string | null;
}

export function PianoKeyboardS702({ vocalNote, micNote }: Props) {
  // Микрофон приоритетнее эталона: певец видит СВОЮ ноту.
  const active = micNote || vocalNote || null;
  const { whites, blacks } = KEY_LAYOUT;
  const activeKey = active
    ? [...whites, ...blacks].find(k => k.id === active) ?? null
    : null;

  const whiteBg = (k: KeyDef): CSSProperties => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: `${k.left}%`,
    width: `${k.width}%`,
    zIndex: LAYERS.white,
    borderRight: '1px solid rgba(0,0,0,0.42)',
    borderBottom: '2px solid rgba(0,0,0,0.2)',
    // Одинаковая яркость для всех белых: гамму показывает тонкий акцент снизу,
    // а не серые пятна на полклавиатуры (это и читалось как «поломалась»).
    background: 'linear-gradient(180deg, #ffffff 0%, #f1f1f6 58%, #d7d7e0 100%)',
    boxShadow: 'inset 1px 0 0 rgba(255,255,255,0.8)',
  });

  const blackBg = (k: KeyDef): CSSProperties => ({
    position: 'absolute',
    top: 0,
    height: '55%',
    left: `${k.left}%`,
    width: `${k.width}%`,
    zIndex: LAYERS.black,
    borderRadius: '0 0 4px 4px',
    border: '1px solid rgba(0,0,0,0.65)',
    background: 'linear-gradient(180deg, #3d3d46 0%, #1a1a1f 48%, #08080a 100%)',
    boxShadow: '0 3px 6px rgba(0,0,0,0.6), inset 0 -2px 0 rgba(255,255,255,0.08)',
  });

  const highlight = (k: KeyDef): CSSProperties => ({
    position: 'absolute',
    top: 0,
    bottom: k.isBlack ? undefined : 0,
    height: k.isBlack ? '62%' : undefined,
    left: `${k.left}%`,
    width: `${k.width}%`,
    zIndex: k.isBlack ? LAYERS.highlightBlack : LAYERS.highlightWhite,
    borderRadius: k.isBlack ? '0 0 4px 4px' : 0,
    background: 'linear-gradient(180deg, #E9D5FF 0%, #C084FC 40%, #9333EA 100%)',
    boxShadow: 'inset 0 -10px 22px rgba(88,28,135,0.55), 0 0 18px rgba(168,85,247,0.55)',
    pointerEvents: 'none',
  });

  const centerPct = activeKey ? activeKey.left + activeKey.width / 2 : 0;

  return (
    <div style={root} data-s702-keyboard="on" aria-label="Клавиатура C♯ Minor">
      <span style={badge}>Key: C♯ Minor · 12A</span>

      {whites.map(k => <div key={k.id} style={whiteBg(k)} data-key={k.id} data-scale={inCSharpMinor(k.id) ? 'in' : 'out'}>
        {inCSharpMinor(k.id) && (
          <span style={{
            position: 'absolute', left: '18%', right: '18%', bottom: 0, height: 3,
            borderRadius: 2, background: 'rgba(147,51,234,0.55)', pointerEvents: 'none',
          }} />
        )}
        {k.label && (
          <span style={{
            position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)',
            fontSize: 9, fontWeight: 600, color: 'rgba(0,0,0,0.38)',
            whiteSpace: 'nowrap', pointerEvents: 'none',
          }}>{k.label}</span>
        )}
      </div>)}

      {/* подсветка активной БЕЛОЙ — под чёрными клавишами, чтобы не обрезать их */}
      {activeKey && !activeKey.isBlack && <div style={highlight(activeKey)} data-s702-active="white" />}

      {blacks.map(k => <div key={k.id} style={blackBg(k)} data-key={k.id} data-scale={inCSharpMinor(k.id) ? 'in' : 'out'}>
        {inCSharpMinor(k.id) && (
          <span style={{
            position: 'absolute', left: '22%', right: '22%', bottom: 2, height: 3,
            borderRadius: 2, background: 'rgba(192,132,252,0.75)', pointerEvents: 'none',
          }} />
        )}
      </div>)}

      {activeKey && activeKey.isBlack && <div style={highlight(activeKey)} data-s702-active="black" />}

      {/* Луч активной ноты — один, на всю высоту клавиатуры */}
      {activeKey && (
        <>
          <div style={{
            position: 'absolute', left: `${centerPct}%`, top: 0, bottom: 0, width: 30,
            transform: 'translateX(-50%)', zIndex: LAYERS.beam, pointerEvents: 'none',
            background: 'linear-gradient(90deg, rgba(192,132,252,0) 0%, rgba(192,132,252,0.22) 50%, rgba(192,132,252,0) 100%)',
          }} />
          <div style={{
            position: 'absolute', left: `${centerPct}%`, top: 0, bottom: 0, width: 2,
            transform: 'translateX(-1px)', zIndex: LAYERS.beam, pointerEvents: 'none',
            background: 'rgba(233,213,255,0.9)', boxShadow: '0 0 14px rgba(192,132,252,0.95)',
          }} />
          <div style={{
            position: 'absolute', left: `${centerPct}%`, bottom: 6, transform: 'translateX(-50%)',
            zIndex: LAYERS.chip, pointerEvents: 'none',
            padding: '1px 6px', borderRadius: 8,
            border: '1px solid rgba(233,213,255,0.55)',
            background: 'rgba(88,28,135,0.88)',
            color: '#F5F3FF', fontSize: 9, fontWeight: 700, letterSpacing: '0.3px',
            boxShadow: '0 0 10px rgba(168,85,247,0.6)',
          }}>{active}</div>
        </>
      )}

      {/* Общая маска краёв: гасим диапазон, а не отдельные клавиши */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: 0, width: '9%', zIndex: LAYERS.edge,
        pointerEvents: 'none',
        background: 'linear-gradient(90deg, rgba(6,6,10,0.92) 0%, rgba(6,6,10,0.55) 45%, rgba(6,6,10,0) 100%)',
      }} />
      <div style={{
        position: 'absolute', top: 0, bottom: 0, right: 0, width: '9%', zIndex: LAYERS.edge,
        pointerEvents: 'none',
        background: 'linear-gradient(270deg, rgba(6,6,10,0.92) 0%, rgba(6,6,10,0.55) 45%, rgba(6,6,10,0) 100%)',
      }} />
    </div>
  );
}
