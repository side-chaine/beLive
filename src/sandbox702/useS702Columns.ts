import { useState, useRef, useCallback, useEffect, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';

/**
 * 702 · песок · ресайз трёх колонок (14.11.2026).
 * Паттерн взят из src/feed/useResizeColumns.ts (TC-102), чтобы «шевеление»
 * плашек в репетиции ощущалось точно так же, как на ленте у кнопки bL.
 * Отличия: симметричный дефолт, сохранение в localStorage (не трогаем UI store),
 * обе границы ресайзятся, двойной клик / Home возвращает симметрию.
 */
const MIN_SIDE = 240;
const MIN_SIDE_FLOOR = 160;
const MAX_SIDE = 440;
const MIN_CENTER = 420;
const KEYBOARD_STEP = 10;
const STORAGE_KEY = 's702:cols';
/** design-review: зоны встык, внешних полей и зазоров нет. */
const FRAME_GUTTER = 0;

export type S702Side = 'left' | 'right';
export type S702Widths = { left: number; right: number };

function clamp(v: number, min: number, max: number): number {
  return Math.round(Math.min(Math.max(v, min), max));
}

function symmetricDefaults(vw: number): S702Widths {
  const side = vw < 1200 ? 260 : vw >= 1600 ? 340 : 300;
  return { left: side, right: side };
}

function readSaved(): S702Widths | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {return null;}
    const parsed = JSON.parse(raw) as Partial<S702Widths>;
    if (typeof parsed.left !== 'number' || typeof parsed.right !== 'number') {return null;}
    return { left: clamp(parsed.left, MIN_SIDE, MAX_SIDE), right: clamp(parsed.right, MIN_SIDE, MAX_SIDE) };
  } catch {
    return null;
  }
}

/** Центр никогда не становится уже MIN_CENTER — иначе лирика уезжает в колодец. */
function clampWidths(w: S702Widths, vw: number): S702Widths {
  // На узком ноутбуке крайние колонки ужимаются пропорционально,
  // но центр никогда не становится уже MIN_CENTER.
  const available = Math.max(2 * MIN_SIDE_FLOOR, vw - MIN_CENTER - FRAME_GUTTER);
  const minSide = Math.min(MIN_SIDE, Math.floor(available / 2));
  let left = clamp(w.left, minSide, MAX_SIDE);
  let right = clamp(w.right, minSide, MAX_SIDE);
  if (left + right > available) {
    const scale = available / (left + right);
    left = Math.max(minSide, Math.round(left * scale));
    right = Math.max(minSide, Math.round(right * scale));
  }
  return { left, right };
}

export function useS702Columns(viewportWidth: number) {
  const [widths, setWidths] = useState<S702Widths>(() => readSaved() ?? symmetricDefaults(window.innerWidth));
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ side: S702Side; startX: number; start: S702Widths } | null>(null);
  const liveRef = useRef<S702Widths | null>(null);

  const resolved = clampWidths(liveRef.current ?? widths, viewportWidth || window.innerWidth);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(widths)); } catch { /* приватный режим */ }
  }, [widths]);

  const onPointerDown = useCallback((e: ReactPointerEvent, side: S702Side) => {
    // Синтетические pointer-события из безголовых проверок могут не иметь
    // pointerId; перехват тогда пропускаем — слушатели на document всё равно
    // доставляют move/up.
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* no-op */
    }
    dragRef.current = { side, startX: e.clientX, start: { ...resolved } };
    liveRef.current = { ...resolved };
    setDragging(true);
  }, [resolved.left, resolved.right]);

  useEffect(() => {
    if (!dragging) {return;}
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) {return;}
      const delta = e.clientX - d.startX;
      const next: S702Widths = { ...d.start };
      if (d.side === 'left') {next.left = d.start.left + delta;}
      else {next.right = d.start.right - delta;}
      const safe = clampWidths(next, viewportWidth || window.innerWidth);
      liveRef.current = safe;
      setWidths(safe);
    };
    const onUp = () => {
      dragRef.current = null;
      liveRef.current = null;
      requestAnimationFrame(() => setDragging(false));
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };
  }, [dragging, viewportWidth]);

  const reset = useCallback(() => {
    const next = symmetricDefaults(viewportWidth || window.innerWidth);
    liveRef.current = null;
    setWidths(next);
  }, [viewportWidth]);

  const onKeyDown = useCallback((e: ReactKeyboardEvent, side: S702Side) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const delta = e.key === 'ArrowLeft' ? -KEYBOARD_STEP : KEYBOARD_STEP;
      const signed = side === 'left' ? delta : -delta;
      setWidths(prev => clampWidths({ ...prev, [side]: prev[side] + signed }, viewportWidth || window.innerWidth));
    }
    if (e.key === 'Home') {
      e.preventDefault();
      reset();
    }
  }, [reset, viewportWidth]);

  return { resolved, dragging, onPointerDown, onDoubleClick: reset, onKeyDown };
}
