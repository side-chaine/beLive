import {
  useEffect,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useAiCoachStore } from '../features/ai-coach/ai-coach.store';
import { usePlateStore } from '../stores/plate.store';
import { useS702Columns, type S702Side } from './useS702Columns';
import { installLatencyProbe } from './latencyProbe';
import { RehearsalRail } from '../components/RehearsalRail';
import { VizBoundary } from '../components/pitchviz/VizBoundary';
import { LineV2Layer } from './pitchline/LineV2Layer';
import { R3LivePanel } from './R3LivePanel';
import { DEV_DIAGNOSTICS, canShowLineV2, canShowR3Panel, diagnosticParam } from './pitchline/dev-diagnostics';
import './sandbox702.css';

/**
 * 702 · песочный слой Ф1 · шаг 5 · design-review (14.11.2026).
 *
 * Мастер-выключатель — кнопка AI Coach: ОБЕ крайние колонки, окантовка и
 * ручки ресайза появляются и исчезают вместе с правой панелью. На экране
 * приветствия, в ленте, караоке, шоу и на сплеше слоя нет.
 *
 * Геометрия (замеры живого DOM, а не fallback из CSS):
 *   --react-header-height = 54px, --wagon-train-height = 0/54px,
 *   --bl-deck-height = 36px. Три зоны заполняют прямоугольник
 *   «низ TrackMap → верх Дока → левый/правый край страницы» БЕЗ зазоров:
 *   внешние поля 0, швы 0, рамка == этот же прямоугольник.
 *
 * Без ?s702=1 не рендерится и не публикует ни одной CSS-переменной.
 */
const COLLAPSED_COACH = 56;

interface Props {
  /** surface === 'app' && splashGone && mode === 'rehearsal' && ... (ставит App.tsx) */
  active: boolean;
}

/** Цифры «оживают» один раз при входе; prefers-reduced-motion уважаем. */
function useEntrance(on: boolean): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!on) {return;}
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setT(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 900);
      setT(1 - Math.pow(1 - k, 3));
      if (k < 1) {raf = requestAnimationFrame(step);}
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return t;
}

export function Sandbox702Layer({ active }: Props) {
  const params = new URLSearchParams(window.location.search);
  const flag = diagnosticParam(DEV_DIAGNOSTICS, params, 's702');
  const linev2 = canShowLineV2(DEV_DIAGNOSTICS, params); // Пич_з: полоса «сырьё vs Ф1» — DEV-only
  const testMode = diagnosticParam(DEV_DIAGNOSTICS, params, 's702Test'); // только для безголовых проверок песка
  const r3 = canShowR3Panel(DEV_DIAGNOSTICS, params); // 702 · 03.12: R3 live panel — DEV-only
  const coachOpen = useAiCoachStore(s => s.open);
  const coachCollapsed = useAiCoachStore(s => s.collapsed);

  // Никита: «обе колонки должны открываться по кнопке AI Coach».
  // coachOpen — обязательный мастер-выключатель всегда; testMode обходит только
  // гейт режима (в безголовом браузере сплеш не вызывает onComplete).
  // MP-04: сцена репетиции несёт PitchLine и AI Coach по умолчанию.
  // Флаг ?s702=1 больше не является воротами продукта — он оставляет только
  // песочную окантовку и ручки ресайза.
  const enabled = testMode || active;

  const [win, setWin] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const t = useEntrance(enabled);
  void t; // вход плавный, но карточки теперь живые (TelemetryRail считает сам)
  const { resolved, dragging, onPointerDown, onDoubleClick, onKeyDown } = useS702Columns(win.w);

  useEffect(() => {
    if (!enabled) {return;}
    const measure = () => setWin({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [enabled]);

  // 702 · зонд латентности МОНИТОРИНГА (не питча). Публикует window.__s702
  // при ЛЮБОМ ?s702=1 — не зависит от колонки Билли/режима (иначе `enabled`
  // падает и зонда нет). Доступно сразу после маунта слоя.
  //   __s702.log()                — расклад base/output/micDelay/mainDelay/компенсации
  //   __s702.directMonitor(true)  — A/B: параллельный low-latency монитор
  useEffect(() => {
    if (!flag) {return;}
    installLatencyProbe();
  }, [flag]);

  const collapsed = coachOpen && coachCollapsed;
  // Пич_Визуал: правая колонка — РОВНО половина страницы (плашка слева, питч+чат справа).
  // 902 считал узкую колонку (240–440 px) под телеметрию; для питча она мала.
  const halfRight = Math.round(win.w / 2);
  const coachWidth = collapsed ? COLLAPSED_COACH : halfRight;
  // Пич_Визуал (18.11): левую колонку телеметрии убрали — вместо неё роль «левой
  // крайней» больше не нужна, плашка занимает весь остаток слева от чата.
  // Сама телеметрия не удалена: см. TelemetryRail.tsx, вернуть = одна строка.
  // MP-02: сторона области инструментов производна от позиции плашки.
  // Плашка справа → колонка питча и чата слева, и наоборот.
  const platePosition = usePlateStore((s) => s.position);
  const toolSide = platePosition === 'right' ? 'left' : 'right';
  const reserveLeft = toolSide === 'left' ? coachWidth : 0;
  const reserveRight = toolSide === 'right' ? coachWidth : 0;
  // центральная полоса и симметрия считались для линейки телеметрии; она убрана
  // вместе с левой колонкой, поэтому расчёт больше не нужен.

  // Токены публикуются на <html> ТОЛЬКО при включённом песке.
  // Без ?s702=1 → var(..., fallback) даёт исходную вёрстку приложения.
  useEffect(() => {
    if (!enabled) {return;}
    const root = document.documentElement;
    const vars: Record<string, string> = {
      '--bl-rail-left': `${reserveLeft}px`,
      '--bl-rail-right': `${reserveRight}px`,
      '--s702-col-left': `${reserveLeft}px`,
      '--s702-col-right': `${reserveRight}px`,  // полная половина: карточки вплотную к краю
      '--s702-col-width': `${coachWidth}px`,   // ширина активной колонки независимо от стороны
      '--s702-gutter': '0px',
      '--s702-gap': '0px',
      '--s702-space': '8px',
      // Шаг 1: плашка встык с колонками. Читает RehearsalLyrics.tsx:91
      // через var(--s702-plate-width, <plateWidth>%).
      '--s702-plate-width': '100%',
      // ВПЛОТНУЮ к TrackMap и Доку: никаких +12px.
      '--s702-top': 'calc(var(--react-header-height, 64px) + var(--wagon-train-height, 0px))',
      '--s702-bottom': 'var(--bl-deck-height, 76px)',
      '--s702-glass-bg': 'linear-gradient(180deg, rgba(22,22,30,0.9), rgba(13,13,19,0.88))',
      '--s702-glass-border': '1px solid rgba(255,255,255,0.08)',
      '--s702-glass-radius': '0px',
      '--s702-glass-shadow': '0 24px 64px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)',
      '--s702-glass-blur': '18px',
      '--s702-accent': 'rgba(227,162,74,0.65)',
      // Пич_Визуал: спрайт Билли стоит на Доке в правом нижнем углу и накрывал
      // нижнюю карточку правой колонки (поле ввода чата). Поднимаем низ колонки
      // над спрайтом: 96 px = высота спрайта + зазор.
      '--ai-coach-bottom': '96px',
    };
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    root.dataset.s702 = 'on';
    return () => {
      Object.keys(vars).forEach(k => root.style.removeProperty(k));
      delete root.dataset.s702;
    };
  }, [enabled, reserveLeft, reserveRight, resolved.left, coachWidth]);

  useEffect(() => {
    if (!enabled || !dragging) {return;}
    document.documentElement.classList.add('s702-dragging');
    return () => document.documentElement.classList.remove('s702-dragging');
  }, [enabled, dragging]);

  if (!enabled) {return null;}

  const handleProps = (side: S702Side, value: number) => ({
    role: 'separator' as const,
    'aria-orientation': 'vertical' as const,
    'aria-valuenow': value,
    'aria-valuemin': 240,
    'aria-valuemax': 440,
    'aria-label': side === 'left' ? 'Ширина телеметрии' : 'Ширина колонки Билли',
    tabIndex: 0,
    onPointerDown: (e: ReactPointerEvent) => onPointerDown(e, side),
    onDoubleClick,
    onKeyDown: (e: ReactKeyboardEvent) => onKeyDown(e, side),
  });

  return (
    <>
      {/* Песочная окантовка и ручки ресайза — только под ?s702=1. */}
      {flag && (
        <>
          <div className="s702-frame" data-dragging={dragging || undefined} aria-hidden="true">
            <i className="s702-corner s702-corner--tl" />
            <i className="s702-corner s702-corner--tr" />
            <i className="s702-corner s702-corner--bl" />
            <i className="s702-corner s702-corner--br" />
          </div>

          {/* Ручки стоят ровно на швах, а не в 12px зазоре. */}
          <div
            className="s702-handle s702-handle--0"
            style={{ left: reserveLeft }}
            data-active={dragging || undefined}
            {...handleProps('left', resolved.left)}
          />
          <div
            className="s702-handle s702-handle--1"
            style={{ right: reserveRight }}
            data-active={dragging || undefined}
            data-hidden={collapsed || undefined}
            {...handleProps('right', resolved.right)}
          />
        </>
      )}

      {/* Пич_Визуал: вместо телеметрии — полотно питча в правой колонке,
          над чатом AI Coach. Чат при этом занимает нижнюю половину колонки. */}
      <VizBoundary>
        <RehearsalRail />
      </VizBoundary>

      {/* MP-F1-03: сравнение «сырьё vs F1» — developer diagnostic only.
          продуктовый поток не монтирует второй анализатор даже при пользовательском ?linev2=1. */}
      {linev2 && <LineV2Layer />}

      {/* 702 · 03.12: R3 live panel, ?r3=1; ?r3demo=1 — явный демо-мост mic→ref */}
      {r3 && <R3LivePanel />}
    </>
  );
}
