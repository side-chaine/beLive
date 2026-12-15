/**
 * 902 · контракт публикации визуала питча (связка движок → pitchViz.store → полотно 007).
 *
 * Зачем: Пич_Визуал просил три вещи, без которых его полотно рисует ноты не там, где звучит:
 *   1) `meta.clockMap` — точные формулы прямой и обратной связи контент-клок ↔ транспорт;
 *   2) `meta.maskId` + текстовые определения — иначе «доля не сужу» на двух экранах разная;
 *   3) `Seam.reason` — список значений, чтобы шов «эталона нет» не выглядел как «крик».
 *
 * Модуль чистый (ни DOM, ни сторы) — закрыт тестами.
 *
 * Клоки:
 *   • кадры ДВИЖКА и швы            — `tContent` в СЭМПЛАХ контента;
 *   • границы единиц (слово/фраза…) — секунды ТРАНСПОРТА;
 *   • мост между ними               — `clockMap` (ниже), применяется в ОДНОМ месте.
 */
import type { BridgeStatus, Frame, Meta, Seam, Span, Units, VoiceFrame } from '../../components/pitchviz/contract';

/** Версия контракта публикации. Меняется только вместе с 007. */
export const PITCHVIZ_CONTRACT = 'v1' as const;

/** 51 CORRECTIONS №2: пауза — отдельное состояние моста, доходит до UI без кадров. */
export type LiveBridgeState = 'waiting-audio' | 'waiting-tap' | 'mic-only' | 'both' | 'paused' | 'error' | 'off';

/** Чистая проекция состояния бриджа в контракт 007 (тестируется без React). */
export function bridgeStatus(s: LiveBridgeState): BridgeStatus['status'] {
  if (s === 'both') { return 'running'; }
  if (s === 'mic-only') { return 'mic-only'; }
  if (s === 'paused') { return 'paused'; }
  if (s === 'error') { return 'error'; }
  return 'idle';
}

/**
 * Кадр эталона с полями, которых в контракте 007 нет, но без которых число «не сужу»
 * неканонично: `voiced` отделяет ТИШИНУ от ОЗВУЧЕННОГО кадра, который движок отказался судить.
 * Без него знаменатель масок M1/M2 «плывёт» — ровно из-за этого у 007 было 32,5 % против наших 27,4 %.
 */
export interface RefFrame extends Frame {
  /** true = в кадре был звук (flags & 1 у экспортёра). Знаменатель ВСЕХ масок. */
  voiced?: boolean;
  /** на какой высоте эталона смотрело окно (null — эталон не дошёл) */
  refHzNum?: number | null;
  /** возраст найденной точки эталона, мс */
  refAgeMs?: number;
  /** прошёл ли кадр VAD ядра и по уровню */
  vadPassed?: boolean;
  /**
   * Поколение сессии (K3 Гвен_PE): кадр принадлежит конкретному проходу.
   * after seek старые кадры не должны попадать в контракт — визуал фильтрует по нему.
   */
  generation?: number;
}

/** Порог уверенности ядра по умолчанию (совпадает с PITCH_V2_CONFIG.octConfFloor). */
export const DEFAULT_CONF_FLOOR = 0.12;
/** Порог «в тоне» движка для маски M2: ниже — кадр не судится. */
export const DEFAULT_CONF_CUT = 0.45;

/**
 * Маски отказа. **M3 снят (19.11, по находке внешнего архитектора 51):** его ветка
 * (`depth ≥ 0,5`) уже входит в M1, то есть M3 ≡ M2, а разметки выбросов («студия») в коде нет.
 * Числа «M3» из ранних отчётов — это числа M2; маска без определения не имеет права называться.
 */
export type MaskId = 'M1' | 'M2';

/**
 * Три определения отказа. Все три честные, но числа разные — поэтому в meta едет
 * не только id, но и формулировка: через месяц никто не должен спорить, что такое M2.
 */
export const MASK_DEFS: Record<MaskId, string> = {
  M1: 'экспортёр: source ≠ ref (флаги 2|4|8|16) ИЛИ depth ≥ 0.5',
  M2: 'движок: M1 ИЛИ conf < 0.45 (кадр не подтверждён ядром)',
};


/**
 * 902 · 19.11 · МОСТ ЖИВОГО КЛОКА (ответ на вопрос 007 «для живого потока clockMap нет»).
 *
 * Факт из движка: `PitchEngine._onMsg` штампует кадр как
 *   `tAudible = getOutputTimestamp().contextTime − outputLatency`
 * — это время **AudioContext** (живёт с открытия страницы), а не транспорта (стартует с нуля на треке).
 * Поэтому живой кадр нельзя сравнивать с транспортным окном напрямую: нужен якорь.
 *
 * Канон: публикуем якорь `{ctxAnchor, transportAnchor, generation}` при play/seek/load, и каждый
 * живой кадр переводим одной формулой. При `seek` якорь пересоздаётся, `generation` растёт, старые
 * кадры отбрасываются — иначе после перемотки кадры «висят» в прошлом.
 */
export interface LiveClockMap {
  /** ctx-время (сек), в которое транспорт стоял на transportAnchor */
  ctxAnchor: number;
  /** позиция транспорта (сек) в этот момент */
  transportAnchor: number;
  /** измеренная задержка от звука до кадра, сек (пока не измерена — 0 и флаг measured=false) */
  latencySec: number;
  /** была ли задержка измерена или это ноль «по умолчанию» */
  measured: boolean;
  /** растёт при каждом play/seek/load: кадры с чужим generation отбрасываем */
  generation: number;
  fwd: string;
}

export function buildLiveClockMap(opts: {
  ctxAnchor: number; transportAnchor: number; latencySec?: number; measured?: boolean; generation: number;
}): LiveClockMap {
  return {
    ctxAnchor: opts.ctxAnchor,
    transportAnchor: opts.transportAnchor,
    latencySec: opts.latencySec ?? 0,
    measured: opts.measured ?? false,
    generation: opts.generation,
    fwd: 'transportSec = transportAnchor + (ctxTime - ctxAnchor) - latencySec',
  };
}

/** ctx-время живого кадра → секунды транспорта. */
export function ctxTimeToTransportSec(ctxTime: number, m: LiveClockMap): number {
  return m.transportAnchor + (ctxTime - m.ctxAnchor) - m.latencySec;
}

/** секунды транспорта → ctx-время (для проверки и обратных тестов). */
export function transportSecToCtxTime(transportSec: number, m: LiveClockMap): number {
  return transportSec - m.transportAnchor + m.ctxAnchor + m.latencySec;
}

/** Кадр живого потока годится к показу только если его generation совпадает с текущим. */
export function isLiveFrameFresh(frameGeneration: number, m: LiveClockMap): boolean {
  return frameGeneration === m.generation;
}

/** Контракт моста клоков (офлайн): одна формула, два направления, без «примеров». */
export interface ClockMap {
  /** первый кадр контура, сэмплы контента */
  tContent0: number;
  /** где этот кадр стоит на транспорте, секунды */
  offsetSec: number;
  sr: number;
  /** текст прямого правила — едет в meta, чтобы формула не жила в голове */
  fwd: string;
  /** текст обратного правила */
  inv: string;
}

export function buildClockMap(opts: {
  sr: number; tContent0: number; offsetSec?: number;
}): ClockMap {
  const offsetSec = opts.offsetSec ?? 0;
  return {
    tContent0: opts.tContent0,
    offsetSec,
    sr: opts.sr,
    fwd: `transportSec = (tContent - tContent0) / sr + offsetSec`,
    inv: `tContent = round((transportSec - offsetSec) * sr) + tContent0`,
  };
}

/** tContent (сэмплы) → секунды транспорта. */
export function tContentToTransportSec(tContent: number, cm: ClockMap): number {
  return (tContent - cm.tContent0) / cm.sr + cm.offsetSec;
}

/** секунды транспорта → tContent (сэмплы, целые). Обратная к предыдущей. */
export function transportSecToTContent(transportSec: number, cm: ClockMap): number {
  return Math.round((transportSec - cm.offsetSec) * cm.sr) + cm.tContent0;
}

/** Сколько кадров отказала маска на этом наборе. Знаменатель — всегда озвученные. */
export interface MaskStats {
  maskId: MaskId;
  definition: string;
  denom: number;
  refused: number;
  /** refused / denom, 0..1; null когда знаменатель 0 (не «ноль процентов!») */
  refusalRate: number | null;
}

/** Озвучен ли кадр. Приоритет — явный флаг `voiced`; иначе выводим из source/f0. */
export const isVoicedFrame = (f: RefFrame): boolean =>
  f.voiced !== undefined ? f.voiced : (f.source !== 'none' || f.f0Cents !== null);
const isVoiced = isVoicedFrame;

/** Одно формальное определение на маску. Никаких пересчётов и «на будущее». */
function refusedByMask(f: RefFrame, maskId: MaskId, confCut: number): boolean {
  const m1 = f.source !== 'ref' || (f.depth !== null && f.depth >= 0.5);
  return maskId === 'M1' ? m1 : m1 || f.conf < confCut;
}

export function maskStats(frames: RefFrame[], maskId: MaskId, confCut = DEFAULT_CONF_CUT): MaskStats {
  const voiced = frames.filter(isVoiced);
  const refused = voiced.filter((f) => refusedByMask(f, maskId, confCut)).length;
  return {
    maskId,
    definition: MASK_DEFS[maskId],
    denom: voiced.length,
    refused,
    refusalRate: voiced.length ? refused / voiced.length : null,
  };
}

/**
 * Значения `Seam.reason`. Все генерируются движком, не эвристикой визуала.
 * `no-ref`   — прибор не нашёл высоту (тишина, шум, вне окна эталона);
 * `scream`   — срыв/крик: апериодика, ядро не подтверждает;
 * `creak`    — крэк/фрай: высота есть, но цель спорна ⇒ это ПРИЁМ, а не ошибка;
 * `low-conf` — периодичность есть, уверенность ниже порога;
 * `octave`   — устойчивая октавная неоднозначность.
 */
export type SeamReason =
  | 'residue'      // остаточная высота (2f/3f без f) — «голос без опоры»
  | 'mix'          // нецелый лаг: несколько голосов/инструментов
  | 'scream'       // апериодика: периодичности нет вовсе (крик/шум)
  | 'depth'        // офлайн-факт: CMND-depth ≥ 0,5 при отсутствии флагов (в двух песнях 0 кадров)
  | 'low-conf';    // ядро не подтвердило (conf < пола) — отказ, а не «бледная точка"
export const SEAM_REASONS: readonly SeamReason[] =
  ['residue', 'mix', 'scream', 'depth', 'low-conf'];

/**
 * Владельцы значений. Значение без владельца не живёт в контракте (наша красная линия):
 * `depth` оставлен с владельцем — офлайн-экспортёр (живой путь его НЕ эмитит: там depth не измеряется).
 * `outlier` снят: разметки выбросов нет, вместе с маской M3.
 */
export const SEAM_REASON_OWNERS: Record<SeamReason, string> = {
  residue: 'экспортёр: флаги & 2 (остаток 2f/3f без основного тона)',
  mix: 'экспортёр: флаги & 8 (нецелый лаг)',
  scream: 'экспортёр: флаги & 4 (апериодика); в двух песнях 0 кадров',
  depth: 'экспортёр: depth ≥ 0,5 при отсутствии флагов; живой путь не эмитит (depth = null)',
  'low-conf': 'движок: conf ниже пола суждения',
};

/**
 * Причина шва — ТОЛЬКО факт из кадра: `vetoReason` от экспортёра/движка, иначе `low-conf`.
 * Никаких «если нет высоты и conf мал, значит крик»: тишина и крик — разные вещи,
 * и именно эта эвристика давала 316 ложных `scream` в первом экспорте.
 */
export function seamReason(f: RefFrame, confCut: number): SeamReason | null {
  const v = f.vetoReason as SeamReason | null | undefined;
  if (v && (SEAM_REASONS as readonly string[]).includes(v)) {return v;}
  if (f.f0Cents !== null && f.conf < confCut) {return 'low-conf';}
  return null;
}

export interface SeamBuildOptions {
  maskId?: MaskId;
  confCut?: number;
  /** швы короче — склеиваем (решение визуала: ≤150 мс) */
  minGapSamples: number;
  /** разрыв между причинами: разные причины не сливаем */
  sr: number;
}

/**
 * Швы с причиной. Один проход, без эвристик по знаку разности высот:
 * причина берётся из кадра, который «объясняет» провал.
 */
export function buildSeams(frames: RefFrame[], opts: SeamBuildOptions): Seam[] {
  const confCut = opts.confCut ?? DEFAULT_CONF_CUT;
  const seams: Array<Seam & { r: SeamReason }> = [];
  let openAt: number | null = null;
  let openReason: SeamReason | null = null;

  const flush = (t1: number): void => {
    if (openAt === null || openReason === null) {return;}
    if (t1 - openAt <= 0) {return;}
    seams.push({ t0: openAt, t1, reason: openReason, r: openReason });
    openAt = null;
    openReason = null;
  };

  for (const f of frames) {
    const reason = seamReason(f, confCut);
    if (reason === null) {flush(f.tContent); continue;}
    if (openAt === null) {openAt = f.tContent; openReason = reason; continue;}
    if (openReason !== reason) {flush(f.tContent); openAt = f.tContent; openReason = reason;}
  }
  const last = frames.length ? frames[frames.length - 1].tContent : 0;
  flush(last);

  // склейка микрошвов: ≤ minGapSamples подряд с ОДНОЙ причиной сливаем
  const out: Seam[] = [];
  for (const s of seams) {
    const prev = out[out.length - 1];
    if (prev && prev.reason === s.reason && s.t0 - prev.t1 <= opts.minGapSamples) {
      prev.t1 = s.t1;
    } else {
      out.push({ t0: s.t0, t1: s.t1, reason: s.reason });
    }
  }
  return out;
}

/** Границы единиц: из кадров (сэмплы) в секунды транспорта. */
export function unitsToTransport(
  units: { blocks: Span[]; lines: Span[]; phrases: Span[]; words: Span[] },
  frames: RefFrame[],
  cm: ClockMap,
  hopSamples: number,
): Units {
  const toSec = (span: Span): Span => {
    const t0 = frames[span[0]]?.tContent ?? cm.tContent0 + span[0] * hopSamples;
    const t1 = frames[Math.min(span[1], frames.length - 1)]?.tContent ?? cm.tContent0 + span[1] * hopSamples;
    return [
      +tContentToTransportSec(t0, cm).toFixed(4),
      +tContentToTransportSec(t1, cm).toFixed(4),
    ];
  };
  return {
    words: units.words.map(toSec),
    phrases: units.phrases.map(toSec),
    lines: units.lines.map(toSec),
    blocks: units.blocks.map(toSec),
  };
}

/** Стабильный хэш payload (для stemSha/analyzerSha/unitsSha). FNV-1a 32 бит, hex. */
export function stableSha(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * meta для публикации. Расширяет `Meta` 007 тремя полями, которые они просили
 * (`maskId`, `maskDefs`, `clockMap`) — до тех пор, пока `contract.ts` их не валидирует,
 * они просто едут рядом и не ломают адаптер.
 */
export interface MetaV1 extends Meta {
  maskId?: MaskId;
  maskDefs?: Record<string, string>;
  clockMap?: ClockMap;
  unitsClock?: 'transport';
  refusalRate?: number | null;
}

export interface PublishInput {
  meta: MetaV1;
  ref: RefFrame[];
  voice?: VoiceFrame[];
  seams?: Seam[];
  units?: Units | null;
}

/** Полная проверка payload перед публикацией: падаем здесь, а не на полотне. */
export function validatePublish(input: PublishInput): string[] {
  const errs: string[] = [];
  const m = input.meta;
  for (const k of ['stemSha', 'analyzerSha', 'sr', 'hopSamples', 'frameSamples', 'confFloor'] as const) {
    if (m[k] === undefined || m[k] === null) {errs.push(`meta.${k} пуст`);}
  }
  if (!(m.sr > 0)) {errs.push('meta.sr должен быть > 0');}
  if (!(m.hopSamples > 0)) {errs.push('meta.hopSamples должен быть > 0');}
  if (!m.maskId) {errs.push('meta.maskId отсутствует: долю «не сужу» показывать нельзя');}
  if (!m.clockMap) {errs.push('meta.clockMap отсутствует: единицы не связать с кадрами');}
  if (m.unitsSha && m.analyzerSha && m.unitsSha !== m.analyzerSha && input.units) {
    errs.push('unitsSha ≠ analyzerSha: границы единиц рисовать нельзя');
  }
  // T1.4 (CEO): Reference-only, Voice-only и обе дорожки разрешены.
  // Пустая публикация обеих дорожек = явная очистка состояния (см. тест стора).
  let prev = -Infinity;
  for (const f of input.ref) {
    if (!(f.tContent > prev)) {errs.push('ref не монотонен по tContent'); break;}
    prev = f.tContent;
  }
  for (const s of input.seams ?? []) {
    if (!SEAM_REASONS.includes(s.reason as SeamReason)) {
      errs.push(`Seam.reason «${s.reason}» вне списка ${SEAM_REASONS.join('/')}`);
      break;
    }
  }
  return errs;
}
