// T1 · слой D: решение об октаве на одном кадре. Чистая, без состояния, без часов.
// Соседство — по индексу кадра (не по времени). Идемпотентна: применяющий слой
// обязан записать kStar (1 при lift, 0 при established) ⇒ D∘D ≡ D, второго +12 нет.
import type { Frame } from './contract'

export type DAction = 'lift' | 'established' | 'abstain'
export type DReason =
  | 'ghost' | 'tone'
  | 'not-ref' | 'no-pitch' | 'unconfirmed' | 'veto' | 'low-conf' | 'creak'
  | 'depth' | 'oct-up' | 'kstar-set' | 'no-theta' | 'grid' | 'range' | 'no-evidence'

export interface DResult {
  action: DAction
  /** 0 или ровно +1200. Других значений правило не производит. */
  deltaCents: 0 | 1200
  /** медиана rC по окну; null — вывода не было (не ноль). */
  rCMed: number | null
  /** сколько кадров окна реально участвовало. */
  n: number
  reason: DReason
}

export interface DCtx {
  /** индекс кадра в тех же массивах. */
  i: number
  /** rC слоя subharmonic-lift по кадрам; null — признак не посчитан, не 0. */
  rC: readonly (number | null)[]
  /** f0Cents того же грида: допуск ±1 пт и сверка индекса. */
  cents: readonly (number | null)[]
  /** из meta, не константа модуля. */
  theta: number
  confFloor: number
}

const F_MIN_HZ = 60
const F_MAX_HZ = 1200
const HALF_WIN = 2          // окно слоя ±2 кадра, не меняется
const TOL_CENTS = 100       // допуск слоя ±1 полутон, не меняется
const N_MIN = 3             // строгое большинство окна 2·HALF_WIN+1 = 5
const DEPTH_MAX = 0.5       // инвариант слоя: воздержание при апериодичности
const OCTAVE_CENTS = 1200

const hzOf = (cents: number): number => 440 * Math.pow(2, (cents / 100 - 69) / 12)
/** Верхняя середина, как в a8-smoothing.ts: при чётном n бо́льшая оценка ⇒ меньше подъёмов. */
const median = (a: readonly number[]): number => {
  const s = a.slice().sort((x, y) => x - y)
  return s[s.length >> 1] as number
}

export function D(f: Frame, ctx: DCtx): DResult {
  const no = (reason: DReason, n = 0, rCMed: number | null = null): DResult =>
    ({ action: 'abstain', deltaCents: 0, rCMed, n, reason })

  if (f.source !== 'ref') return no('not-ref')
  if (f.f0Cents === null || !Number.isFinite(f.f0Cents)) return no('no-pitch')
  if (f.unconfirmed) return no('unconfirmed')
  if (f.vetoReason !== null) return no('veto')
  if (!(f.conf >= ctx.confFloor)) return no('low-conf')
  if (f.creak) return no('creak')
  if (f.depth !== null && f.depth > DEPTH_MAX) return no('depth')
  if (f.octUp) return no('oct-up')            // полулаг уже поднят: второй подъём = +24
  if (f.kStar !== null) return no('kstar-set') // октава установлена ⇒ D∘D ≡ D
  if (!Number.isFinite(ctx.theta) || !(ctx.theta > 0)) return no('no-theta')
  const c0 = f.f0Cents
  if (ctx.i < 0 || ctx.i >= ctx.cents.length || ctx.cents[ctx.i] !== c0) return no('grid')
  const upHz = hzOf(c0) * 2
  if (!(upHz >= F_MIN_HZ && upHz <= F_MAX_HZ)) return no('range')

  const vals: number[] = []
  for (let k = ctx.i - HALF_WIN; k <= ctx.i + HALF_WIN; k += 1) {
    if (k < 0 || k >= ctx.rC.length) continue
    const r = ctx.rC[k]
    const c = ctx.cents[k]
    if (r === null || r === undefined || c === null || c === undefined) continue
    if (!Number.isFinite(r) || !Number.isFinite(c)) continue
    if (!(r > 0)) continue                    // rC == 0 — нет энергии, а не призрак
    if (Math.abs(c - c0) > TOL_CENTS) continue
    vals.push(r)
  }
  if (vals.length < N_MIN) return no('no-evidence', vals.length)
  const m = median(vals)
  if (m < ctx.theta) {
    return { action: 'lift', deltaCents: OCTAVE_CENTS, rCMed: m, n: vals.length, reason: 'ghost' }
  }
  return { action: 'established', deltaCents: 0, rCMed: m, n: vals.length, reason: 'tone' }
}
