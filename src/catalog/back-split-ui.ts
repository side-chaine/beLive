/**
 * P8-01 + C1.3: чистая матрица кнопки «Back» в Track Card каталога.
 * Только по полям TrackMeta (tracksMeta = IDB) — без dev-only window.trackCatalog.
 */
import type { TrackMeta } from '../stores/track.store';

export type BackButtonMode = 'hidden' | 'ready' | 'retry' | 'empty' | 'running' | 'active';

const RETRY_STATUSES = new Set<string>(['failed', 'interrupted', 'cancelled', 'cancelled_after_submit', 'skipped_quota']);
const RUNNING_STATUSES = new Set<string>(['queued', 'waiting_lock', 'processing']);

export function backButtonMode(
  meta: Pick<TrackMeta, 'hasVocals' | 'hasLead' | 'hasBacking' | 'backSplitStatus' | 'mvsepStatus'>,
  opts: { backRunning?: boolean } = {},
): BackButtonMode {
  const st = meta.backSplitStatus ?? null;
  if (meta.mvsepStatus === 'processing') {return 'hidden';}                        // main ещё делится
  if (!meta.hasVocals) {return 'hidden';}                                          // нечего делить
  if (meta.hasLead || meta.hasBacking || st === 'done') {return 'active';}         // C1.3: Back готов — активная кнопка-индикатор
  if (opts.backRunning || (st !== null && RUNNING_STATUSES.has(st))) {return 'running';} // идёт: приглушённая кнопка «Back…» (отмена — в Пульте)
  if (st === 'empty') {return 'empty';}                                            // «Модель не выделила Back»
  if (st !== null && RETRY_STATUSES.has(st)) {return 'retry';}                     // «Повторить Back»
  return 'ready';                                                                  // манифеста нет → «Разделить вокал на Back»
}
