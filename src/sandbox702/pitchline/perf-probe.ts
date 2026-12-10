// DEV-only performance probe for PitchLine.
// Every export is a no-op unless import.meta.env.DEV and ?perf=<tag> is present.
// No store writes, no DOM mutations, no canvas reads.
import { useAudioStore } from '../../stores/audio.store'

const DEV = import.meta.env.DEV === true
const params = DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
const wanted = params?.get('perf') ?? ''
export const PERF_ON = DEV && wanted !== ''
const CAP = 5000

const rafTs: number[] = []
const drawMs: number[] = []
const tickTs: number[] = []
const clockTs: number[] = []
const longTasks: number[] = []

let tag = ''
let startedAt = 0
let ownerTag = ''
let currentTag = ''
let rafFrames = 0
let drewFrames = 0
let retargets = 0
let animRestarts = 0
let layoutCalls = 0
let loopSum = 0
let loopN = 0
let loopMax = 0
let stopTimer = 0
let unsubscribe: (() => void) | null = null
let observer: PerformanceObserver | null = null

export interface PerfStats { n: number; p50: number; p95: number; max: number }

export interface PerfSnapshot {
  tag: string
  durationSec: number
  rafFrames: number
  fps: number
  rafIntervalMs: PerfStats
  drewFrames: number
  dirtyRatio: number
  drawMs: PerfStats
  retargets: number
  retargetsPerSec: number
  animRestarts: number
  animRestartsPerSec: number
  ticks: number
  tickIntervalMs: PerfStats
  clockUpdates: number
  clockIntervalMs: PerfStats
  longTasks: number
  longTaskMaxMs: number
  layoutCalls: number
  layoutPerSec: number
  loopPointsAvg: number
  loopPointsMax: number
  dpr: number
}

function push(arr: number[], v: number): void {
  if (arr.length >= CAP) arr.shift()
  arr.push(v)
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * p)))
  return sorted[i] as number
}

function stats(arr: number[]): PerfStats {
  if (arr.length === 0) return { n: 0, p50: 0, p95: 0, max: 0 }
  const s = [...arr].sort((a, b) => a - b)
  return { n: s.length, p50: quantile(s, 0.5), p95: quantile(s, 0.95), max: s[s.length - 1] as number }
}

function diffs(arr: number[]): number[] {
  const out: number[] = []
  for (let i = 1; i < arr.length; i += 1) out.push((arr[i] as number) - (arr[i - 1] as number))
  return out
}

function round(v: number): number {
  return Math.round(v * 100) / 100
}

function resetBuffers(): void {
  rafTs.length = 0
  drawMs.length = 0
  tickTs.length = 0
  clockTs.length = 0
  longTasks.length = 0
  rafFrames = 0
  drewFrames = 0
  retargets = 0
  animRestarts = 0
  layoutCalls = 0
  loopSum = 0
  loopN = 0
  loopMax = 0
}

export function perfStart(nextTag: string): void {
  if (!PERF_ON) return
  if (wanted !== '1' && wanted !== 'any' && wanted !== nextTag) return
  if (startedAt > 0) return
  resetBuffers()
  tag = nextTag
  ownerTag = nextTag
  startedAt = performance.now()
  unsubscribe = useAudioStore.subscribe((state, prev) => {
    if (state.currentTime !== prev.currentTime) push(clockTs, performance.now())
  })
  try {
    observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) push(longTasks, entry.duration)
    })
    observer.observe({ entryTypes: ['longtask'] })
  } catch {
    observer = null
  }
  stopTimer = window.setTimeout(() => { perfStop() }, 30000)
}

export function perfMatches(nextTag: string): boolean {
  if (!PERF_ON) return false
  if (wanted === '1' || wanted === 'any') return true
  return wanted === nextTag
}

export function perfEnter(nextTag: string): void {
  currentTag = nextTag
}

export function perfLeave(): void {
  currentTag = ''
}

export function perfRaf(ts: number): void {
  if (!PERF_ON || startedAt <= 0) return
  push(rafTs, ts)
  rafFrames += 1
}

export function perfDrew(): void {
  if (!PERF_ON || startedAt <= 0) return
  drewFrames += 1
}

export function perfDraw(ms: number): void {
  if (!PERF_ON || startedAt <= 0) return
  push(drawMs, ms)
}

export function perfRetarget(): void {
  if (!PERF_ON || startedAt <= 0) return
  retargets += 1
}

export function perfAnimRestart(): void {
  if (!PERF_ON || startedAt <= 0) return
  animRestarts += 1
}

export function perfTick(): void {
  if (!PERF_ON || startedAt <= 0) return
  push(tickTs, performance.now())
}

export function perfLayout(): void {
  if (!PERF_ON || startedAt <= 0) return
  layoutCalls += 1
}

export function perfLoopPoints(n: number): void {
  if (!PERF_ON || startedAt <= 0 || currentTag !== ownerTag) return
  loopSum += n
  loopN += 1
  if (n > loopMax) loopMax = n
}

export function perfReport(): PerfSnapshot | null {
  if (!PERF_ON || startedAt <= 0) return null
  const durationSec = (performance.now() - startedAt) / 1000
  const rafInterval = stats(diffs(rafTs))
  const tickInterval = stats(diffs(tickTs))
  const clockInterval = stats(diffs(clockTs))
  return {
    tag,
    durationSec: round(durationSec),
    rafFrames,
    fps: durationSec > 0 ? round(rafFrames / durationSec) : 0,
    rafIntervalMs: { n: rafInterval.n, p50: round(rafInterval.p50), p95: round(rafInterval.p95), max: round(rafInterval.max) },
    drewFrames,
    dirtyRatio: rafFrames > 0 ? round(drewFrames / rafFrames) : 0,
    drawMs: { n: drawMs.length, p50: round(stats(drawMs).p50), p95: round(stats(drawMs).p95), max: round(stats(drawMs).max) },
    retargets,
    retargetsPerSec: durationSec > 0 ? round(retargets / durationSec) : 0,
    animRestarts,
    animRestartsPerSec: durationSec > 0 ? round(animRestarts / durationSec) : 0,
    ticks: tickTs.length,
    tickIntervalMs: { n: tickInterval.n, p50: round(tickInterval.p50), p95: round(tickInterval.p95), max: round(tickInterval.max) },
    clockUpdates: clockTs.length,
    clockIntervalMs: { n: clockInterval.n, p50: round(clockInterval.p50), p95: round(clockInterval.p95), max: round(clockInterval.max) },
    longTasks: longTasks.length,
    longTaskMaxMs: longTasks.length > 0 ? round(Math.max(...longTasks)) : 0,
    layoutCalls,
    layoutPerSec: durationSec > 0 ? round(layoutCalls / durationSec) : 0,
    loopPointsAvg: loopN > 0 ? round(loopSum / loopN) : 0,
    loopPointsMax: loopMax,
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio : 0,
  }
}

export function perfStop(): PerfSnapshot | null {
  if (!PERF_ON || startedAt <= 0) return null
  const report = perfReport()
  if (stopTimer) { window.clearTimeout(stopTimer); stopTimer = 0 }
  if (unsubscribe) { unsubscribe(); unsubscribe = null }
  if (observer) { observer.disconnect(); observer = null }
  startedAt = 0
  ownerTag = ''
  currentTag = ''
  if (report) {
    const w = window as unknown as Record<string, unknown>
    w.__perf = report
    // eslint-disable-next-line no-console
    console.log('[perf]', JSON.stringify(report))
  }
  return report
}

export function perfReset(): void {
  if (!PERF_ON) return
  if (stopTimer) { window.clearTimeout(stopTimer); stopTimer = 0 }
  if (unsubscribe) { unsubscribe(); unsubscribe = null }
  if (observer) { observer.disconnect(); observer = null }
  startedAt = 0
  ownerTag = ''
  currentTag = ''
  resetBuffers()
}

if (PERF_ON && typeof window !== 'undefined') {
  const w = window as unknown as Record<string, unknown>
  w.__perfStart = (nextTag?: string) => { perfReset(); perfStart(nextTag ?? 'manual') }
  w.__perfReport = () => {
    const r = perfReport()
    if (r) {
      // eslint-disable-next-line no-console
      console.log('[perf]', JSON.stringify(r))
    }
    return r
  }
  w.__perfStop = () => perfStop()
  w.__perfReset = () => perfReset()
  w.__perfState = () => ({ on: PERF_ON, wanted, owner: ownerTag, current: currentTag, started: startedAt > 0 })
}
