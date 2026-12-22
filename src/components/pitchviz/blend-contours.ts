// 702 · R4.2 · CENTER blend-contract. Render-only, pure.
// Coverage canon = offline contour. Live frames may change ONLY y (f0Cents).
// All flags (conf/unconfirmed/veto/etc.) are inherited from the offline frame.
export interface BlendFrame {
  tContent: number
  f0Cents: number | null
  conf: number
  unconfirmed?: boolean
  vetoReason?: string | null
  source?: string
}
export interface BlendCounters {
  collisions: number
  nearDuplicates: number
  replaced: number
  added: number
  exact: number
  nearByTolerance: number
}
export interface BlendResult {
  frames: BlendFrame[]
  counters: BlendCounters
}

export function blendContours(
  offline: readonly BlendFrame[],
  live: readonly BlendFrame[],
  hop: number,
  confFloor: number,
): BlendResult {
  const key = (t: number): number => Math.round(t / hop)
  const base = new Map<number, BlendFrame>()
  for (const f of offline) {
    const k = key(f.tContent)
    if (!base.has(k)) { base.set(k, { ...f, source: 'offline' }) }
  }
  const counters: BlendCounters = {
    collisions: 0, nearDuplicates: 0, replaced: 0, added: 0,
    exact: 0, nearByTolerance: 0,
  }
  for (const lf of live) {
    const k = key(lf.tContent)
    let hit: number | null = null
    if (base.has(k)) { hit = k; counters.exact++ }
    else {
      for (let d = -1; d <= 1 && hit === null; d++) {
        if (d !== 0 && base.has(k + d)) { hit = k + d; counters.nearByTolerance++ }
      }
    }
    if (hit === null) {
      base.set(k, { ...lf, source: 'live' })
      counters.added++
      continue
    }
    counters.collisions++
    const of = base.get(hit) as BlendFrame
    const valid = lf.f0Cents !== null && lf.conf >= confFloor && lf.unconfirmed !== true
    if (!valid) { continue }
    // Value only. Flags stay from the offline canon frame.
    base.set(hit, { ...of, f0Cents: lf.f0Cents, source: 'live' })
    counters.replaced++
  }
  const frames = [...base.values()].sort((a, b) => a.tContent - b.tContent)
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i]
    if (b.tContent - a.tContent <= hop
      && a.f0Cents !== null && b.f0Cents !== null
      && a.source !== b.source
      && Math.abs(a.f0Cents - b.f0Cents) > 50) { counters.nearDuplicates++ }
  }
  return { frames, counters }
}
