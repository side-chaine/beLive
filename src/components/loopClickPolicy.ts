/**
 * A.E.v.3 · Политика клика по блоку/суб-блоку при активной петле.
 *
 * Канон (OWNER 30.12 23:09): пока петля активна —
 *   • клик по блоку/суб-блоку ВНУТРИ петли — только seek (петля не меняется);
 *   • клик по блоку/суб-блоку ВНЕ петли — НЕ перепривязывает петлю и НЕ двигает
 *     плейхед: UI коротко подмигивает границами петли (сигнал «идёт прослушивание
 *     только зоны лупа; сними луп — и иди куда хочешь»).
 * Явная смена петли — только через элементы петли (∞ / + / − / ✕ / драг границ).
 */

export interface LoopClickContext {
  isLooping: boolean;
  loopBlockIds: string[];
  loopSubBlockKeys: string[];
  loopStartTime: number | null;
  loopEndTime: number | null;
}

export interface LoopClickTarget {
  blockId: string;
  /** undefined = клик по блоку целиком; число = индекс суб-блока */
  subIndex?: number;
  /** время маркера (старт блока/суб-блока), сек */
  time: number;
}

export type LoopClickDecision =
  | { action: 'seek'; time: number }
  | { action: 'blink' };

function isTargetInLoop(ctx: LoopClickContext, target: LoopClickTarget): boolean {
  if (ctx.loopSubBlockKeys.length > 0) {
    if (target.subIndex != null) {
      return ctx.loopSubBlockKeys.includes(`${target.blockId}:${target.subIndex}`);
    }
    return ctx.loopBlockIds.includes(target.blockId);
  }
  // raw-loop с canvas (ключи пустые) — определяем по времени
  if (ctx.loopStartTime != null && ctx.loopEndTime != null) {
    return target.time >= ctx.loopStartTime && target.time < ctx.loopEndTime;
  }
  return false;
}

/**
 * Time-based решение для seek, который не привязан к блоку (полоса прогресс-бара).
 * Канон тот же: при активной петле клик ВНЕ [loopStartTime, loopEndTime) не двигает
 * плейхед (blink), внутри — обычный seek. В отличие от decideLoopClick, здесь нет
 * blockId/subIndex, поэтому принадлежность определяется строго по времени.
 */
export function decideLoopSeek(ctx: LoopClickContext, time: number): LoopClickDecision {
  if (!ctx.isLooping) {return { action: 'seek', time };}
  if (ctx.loopStartTime == null || ctx.loopEndTime == null) {return { action: 'seek', time };}
  if (time < ctx.loopStartTime || time >= ctx.loopEndTime) {return { action: 'blink' };}
  // Не пускаем seek точно в loopEnd: иначе петля мгновенно заворачивает на начало.
  // Та же поправка, что в decideLoopClick (0.05 c).
  const safeEnd = ctx.loopEndTime - 0.05;
  if (safeEnd > ctx.loopStartTime && time >= safeEnd) {return { action: 'seek', time: safeEnd };}
  return { action: 'seek', time };
}

export function decideLoopClick(ctx: LoopClickContext, target: LoopClickTarget): LoopClickDecision {
  if (!ctx.isLooping) {return { action: 'seek', time: target.time };}
  if (!isTargetInLoop(ctx, target)) {return { action: 'blink' };}

  // Внутри петли: seek не выводим за границы лупа (частичный блок/суб-блок)
  let time = target.time;
  if (ctx.loopStartTime != null && time < ctx.loopStartTime) {time = ctx.loopStartTime;}
  if (ctx.loopEndTime != null && time >= ctx.loopEndTime) {
    time = Math.max(ctx.loopStartTime ?? 0, ctx.loopEndTime - 0.05);
  }
  return { action: 'seek', time };
}
