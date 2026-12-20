/**
 * P6: «мастер вокала» — синий Voc-фейдер в V3-режиме управляет шиной vocal-bus
 * (на неё уже маршрутизированы роли vocal и backing в HybridPipelineService.busOf),
 * по аналогии с красным Inst-фейдером → music-bus.
 */
import { BUILTIN_STEMS } from '../stem/stemTypes';

/** Есть ли загруженные вокальные стемы (role vocal или backing). */
export function hasVocalStems(loadedStems: readonly string[]): boolean {
  return loadedStems.some((id) => {
    const role = BUILTIN_STEMS[id as keyof typeof BUILTIN_STEMS]?.role;
    return role === 'vocal' || role === 'backing';
  });
}

/** V3 + есть вокальные стемы → Voc-фейдер = мастер вокала (vocal-bus). */
export function isVocalBusMode(v3Active: boolean, loadedStems: readonly string[]): boolean {
  return v3Active && hasVocalStems(loadedStems);
}
