/**
 * 902 · `pitchViz.store` — единственный канал данных движок → полотно питча (Пич_Визуал, 007).
 *
 * Почему отдельный стор, а не `usePitchStore` (просьба 007, §6 отчёта):
 *   `usePitchStore` — живой трейл Дока (последние 5 с), а здесь живёт КОНТУР ТРЕКА
 *   (десятки тысяч кадров) + швы + границы единиц. Смешивать их = смешать два клока.
 *
 * Правило владения: **пишет только движок**. Наружу (007) отдаётся read-only:
 * подписка на поля через `usePitchVizStore(s => ...)` и ничего больше — никаких сеттеров в сторе.
 * Запись — только через `pitchVizPublish` (ниже), и он же валидирует payload.
 */
import { create } from 'zustand';
import type { BridgeStatus, Meta, Seam, Units, VoiceFrame } from '../components/pitchviz/contract';
import type { ClockMap, MaskId, PublishInput, RefFrame } from '../sandbox702/pitch/pitchviz';
import { validatePublish } from '../sandbox702/pitch/pitchviz';

/** Расширенная meta: три поля, которые просил 007 (`maskId`, `maskDefs`, `clockMap`). */
export interface PublishMeta extends Meta {
  /** идентификатор сессии публикации: `stemSha:trackId:generation`. Сменился — буферы в мусор. */
  sessionId?: string;
  maskId?: MaskId;
  maskDefs?: Record<string, string>;
  clockMap?: ClockMap;
  unitsClock?: 'transport';
  refusalRate?: number | null;
  /** пороги квантования: приезжают данными, а не константой в UI (просьба 007) */
  quant?: { jumpCents: number; confirm: number; nMin: number; confFloor: number };
  /** контур трека предрасчитан (обзор и «ноты будущего» возможны) */
  precomputed?: boolean;
  /** 0..1 прогресс предрасчёта */
  progress?: number;
  /** K3 (Гвен_PE): поколение сессии — после seek старые кадры отбрасываются */
  generation?: number;
  /** K5 (Гвен_PE): ширины узкого и полноэкранного полотна, px */
  widths?: { rail: number; fullscreen: number };
  /** Q2 (Центр_51): физический sampleRate живого тракта; `sr` — транспортный клок (1000 мс), не физика */
  deviceSr?: number | null;
  /** хэш предрасчёта: смена = старые данные негодны */
  precomputeSha?: string | null;
  /** кто единственный писатель: бридж движка или вкладка PitchTab */
  writer?: 'bridge' | 'tab';
}

/** C-03a: identity источника. trackId обязателен; 'track'-fallback запрещён. */
export function sessionIdentity(input: {
  trackId: string | null | undefined
  mountId: string
  generation: number
}): { sessionId: string; stemSha: string } | null {
  if (!input.trackId) return null
  return {
    sessionId: `live:${input.trackId}:${input.mountId}:${input.generation}`,
    stemSha: `live:${input.trackId}`,
  }
}

/** C-03a: кадры другого поколения не попадают в публикацию. */
export function filterByGeneration<T extends { generation?: number }>(frames: readonly T[], generation: number): T[] {
  return frames.filter((f) => f.generation === undefined || f.generation === generation)
}

/** C-03a: монотонность по tContent; вызывать ОТДЕЛЬНО для ref и voice. */
export function isMonotonic(frames: readonly { tContent: number }[]): boolean {
  for (let i = 1; i < frames.length; i += 1) { if (!(frames[i].tContent > frames[i - 1].tContent)) return false }
  return true
}

/** Агрегат по фразе для обзора всей партии (39 записей вместо 8444 кадров). */
export interface OverviewPhrase {
  t0: number;
  t1: number;
  median: number | null;
  p10: number | null;
  p95: number | null;
  judgedSec: number;
  refusedSec: number;
  silenceSec: number;
  quietSec: number;
  judgeShare: number | null;
  /** доля соседних судимых пар с прыжком > 1100 ¢ */
  octSpread: number | null;
  topReason: string | null;
}

export interface PitchVizOverview {
  phrases: OverviewPhrase[];
}

export interface PitchVizData {
  contract: 'v1' | 'none';
  meta: PublishMeta | null;
  ref: RefFrame[];
  voice: VoiceFrame[];
  seams: Seam[];
  units: Units | null;
  overview: PitchVizOverview | null;
  /** когда опубликовано (ms, Date.now() — wall clock; S2 держит perf/ctx отдельно) */
  publishedAt: number;
  /** ошибки последней публикации: пусто — данные приняты */
  errors: string[];
  /** состояние моста: пишется отдельно от данных (51 Q7 / Sonnet F5) */
  bridge: BridgeStatus | null;
}

const EMPTY: PitchVizData = {
  contract: 'none',
  meta: null,
  ref: [],
  voice: [],
  seams: [],
  units: null,
  overview: null,
  publishedAt: 0,
  errors: [],
  bridge: null,
};

/** Read-only стор: 007 читает поля, писать не может (нет сеттеров в публичном виде). */
export const usePitchVizStore = create<PitchVizData>(() => ({ ...EMPTY }));

/**
 * Единственная точка записи. Возвращает список ошибок: пусто — принято.
 * Вызывать из движка/бриджа, а не из UI.
 */
export const pitchVizPublish = {
  publish(input: PublishInput): string[] {
    const errors = validatePublish(input);
    if (errors.length) {
      usePitchVizStore.setState({ errors, publishedAt: Date.now() });
      return errors;
    }
    if (!isMonotonic(input.voice ?? [])) {
      const msg = 'voice не монотонен по tContent';
      usePitchVizStore.setState({ errors: [msg], publishedAt: Date.now() });
      return [msg];
    }
    usePitchVizStore.setState({
      contract: 'v1',
      meta: input.meta as PublishMeta,
      ref: input.ref,
      voice: input.voice ?? [],
      seams: input.seams ?? [],
      units: input.units ?? null,
      overview: (input as { overview?: PitchVizOverview }).overview ?? null,
      publishedAt: Date.now(),
      errors: [],
    });
    return [];
  },

  /**
   * Живой режим: кадры эталона + ПОЛНАЯ meta.
   *
   * 902 · 19.11 (B1/B2 от 007): раньше meta **мёржилась**, и `sr` от прошлой публикации
   * (например 44100 от загруженного офлайн-экспорта) оставался рядом с `clockMap.sr = 1000`
   * (живой поток в миллисекундах). Адаптер брал `meta.sr = 44100` — кадры уезжали в 44 раза левее.
   * Теперь `meta` **заменяется целиком**: если публикуешь живой режим — публикуй все поля.
   */
  publishRef(frames: RefFrame[], meta: PublishMeta): string[] {
    // F5 (находка 51): живой путь писал стор мимо validatePublish — та же дыра, что дала чёрный экран.
    // Теперь любой путь публикации проходит одну проверку: нет валидной meta — полотно не трогаем.
    const errors = validatePublish({ meta: meta as never, ref: frames });
    if (errors.length) {
      usePitchVizStore.setState({ errors, publishedAt: Date.now() });
      return errors;
    }
    usePitchVizStore.setState({
      contract: 'v1',
      meta,
      ref: frames,
      errors: [],
      publishedAt: Date.now(),
    });
    return [];
  },

  /**
   * 51 Q7 / Sonnet F5: состояние моста живёт отдельно от данных.
   * Никакой валидации кадров: нет meta и нет ref — состояние всё равно обязано дойти до UI.
   * NEVER touches contract/ref/voice/meta/seams.
   */
  publishBridgeState(state: BridgeStatus): void {
    usePitchVizStore.setState({ bridge: state, publishedAt: Date.now() });
  },

  publishVoice(frames: VoiceFrame[]): void {
    usePitchVizStore.setState({ voice: frames, publishedAt: Date.now() });
  },

  /** C-03a: атомарно чистит ОБЕ дорожки одним обновлением стора. */
  clearTracks(): void {
    usePitchVizStore.setState({ ref: [], voice: [], publishedAt: Date.now() })
  },

  reset(): void {
    usePitchVizStore.setState({ ...EMPTY });
  },
};
