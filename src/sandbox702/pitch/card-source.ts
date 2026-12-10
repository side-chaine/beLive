// src/sandbox702/pitch/card-source.ts · R3 · единственный потребитель hit-signal.
// MICRO-PACK §6: «первый вызов hitParamsFrom обязан передать ZONE_IN_CENTS,
// иначе константа мёртвая». Эта функция и есть тот первый вызов — он здесь один.
// Подпись применённого модуля: hitParamsFrom(meta, gapBreakMs, zoneInCents, zoneOutCents).
// Позиционные аргументы, четыре штуки. API с объектом зоны потребовал бы нового MICRO-PACK.
import type { Meta } from '../../components/pitchviz/contract'
import {
  hitTrack, hitAt, hitParamsFrom,
  ZONE_IN_CENTS, ZONE_ANCHOR_CENTS, THETA_GAP_CORPUS_V2,
  type HitSample, type HitVerdict,
} from './hit-signal'
import type { CardInput, CardVerdict } from './card-params'

/** Пороги канона едут в meta-вызов, а не литералом в UI. */
export function canonParams(meta: Meta, line: { gapBreakMs: number }) {
  return hitParamsFrom(
    meta,
    line.gapBreakMs,
    ZONE_IN_CENTS,
    ZONE_ANCHOR_CENTS,
  )
}

/** Продукт = layerOn, контроль = layerOff. Два входа, никогда один вместо другого. */
export function cardInput(
  samples: readonly HitSample[],
  meta: Meta,
  line: { gapBreakMs: number },
): CardInput {
  const p = canonParams(meta, line)
  const v = hitTrack(samples, p)
  return {
    samples,
    verdicts: v.map((x): CardVerdict => ({
      zone: x.zone, reason: x.reason as CardVerdict['reason'],
      devCents: x.devCents, statCents: x.statCents, n: x.n,
    })),
    meta,
  }
}

/**
 * Одиночный кадр для карточки. Берём ТОЛЬКО последний элемент среза:
 * префикс — разогрев с неполными окнами (контракт hitAt).
 */
export function cardVerdictAt(
  samples: readonly HitSample[],
  i: number,
  meta: Meta,
  line: { gapBreakMs: number },
): HitVerdict {
  return hitAt(samples, i, canonParams(meta, line))
}

/** Печать канона рядом с числом: без него 35.8 в отчёте не отличим от 35.83. */
export const CANON_STAMP = {
  zoneInCents: ZONE_IN_CENTS,
  zoneOutCents: ZONE_ANCHOR_CENTS,
  gapCents: THETA_GAP_CORPUS_V2,
  gapSource: '007, 11266 pairs, dmin=4, p90; ratified by 702',
} as const
