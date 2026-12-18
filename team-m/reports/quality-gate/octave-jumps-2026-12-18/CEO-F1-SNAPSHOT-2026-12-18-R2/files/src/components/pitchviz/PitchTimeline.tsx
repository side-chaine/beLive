// 702_1 · sandbox timeline for PitchFullscreen (OWNER GO 2026-12-18 18:32, sandbox only).
// Bottom ruler with millisecond labels + octave-bounce markers/series + playhead readout.
// Pure presentational: no app state mutation; click calls onSeek.
import { useEffect, useMemo, useRef, useState } from 'react'
import styles from './PitchTimeline.module.css'
import type { BounceEvent, BounceSeries } from '../../sandbox702/pitchline/octave-bounce-analyzer'

export interface PitchTimelineProps {
  w0: number
  w1: number
  events: readonly BounceEvent[]
  series: readonly BounceSeries[]
  getNow: () => number
  onSeek?: (t: number) => void
}

const STEPS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 20, 30, 60, 120]

function pickStep(span: number): number {
  for (const s of STEPS) if (span / s <= 10) return s
  return 120
}

function fmtTime(t: number, span: number): string {
  const v = Math.max(0, t)
  if (span <= 20) return v.toFixed(3)
  const m = Math.floor(v / 60)
  const s = v - m * 60
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`
}

function fmtClock(t: number): string {
  const v = Math.max(0, t)
  const m = Math.floor(v / 60)
  const s = v - m * 60
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`
}

export function PitchTimeline({ w0, w1, events, series, getNow, onSeek }: PitchTimelineProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const playRef = useRef<HTMLDivElement | null>(null)
  const playLabelRef = useRef<HTMLSpanElement | null>(null)
  const hoverRef = useRef<HTMLSpanElement | null>(null)
  const [width, setWidth] = useState(1000)
  const getNowRef = useRef(getNow)
  getNowRef.current = getNow

  const span = Math.max(0.001, w1 - w0)
  const step = pickStep(span)
  const minorStep = step / 5
  const showMinor = span / minorStep <= 200
  const ticks = useMemo(() => {
    const out: { t: number; pct: number; label: string; major: boolean }[] = []
    const start = Math.ceil(w0 / step) * step
    for (let t = start; t <= w1 + 1e-9; t += step) {
      const tt = Math.abs(t) < 1e-9 ? 0 : t
      out.push({ t: tt, pct: ((tt - w0) / span) * 100, label: fmtTime(tt, span), major: true })
    }
    if (showMinor) {
      const ms = Math.ceil(w0 / minorStep) * minorStep
      for (let t = ms; t <= w1 + 1e-9; t += minorStep) {
        const tt = Math.abs(t) < 1e-9 ? 0 : t
        if (Math.abs(tt / step - Math.round(tt / step)) < 1e-6) continue
        out.push({ t: tt, pct: ((tt - w0) / span) * 100, label: '', major: false })
      }
    }
    return out
  }, [w0, w1, span, step, minorStep, showMinor])

  const visible = useMemo(() => events.filter((e) => e.tEnd >= w0 && e.tStart <= w1), [events, w0, w1])
  const visibleSeries = useMemo(() => series.filter((s) => s.count > 1 && s.end >= w0 && s.start <= w1), [series, w0, w1])

  const placed = useMemo(() => {
    const ROWS = 4
    const rowEnd = new Array<number>(ROWS).fill(-1e9)
    return visible.map((e) => {
      const x0 = ((e.tStart - w0) / span) * 100
      const x1 = ((e.tEnd - w0) / span) * 100
      const text = `${e.tStart.toFixed(3)} ${e.direction === 'down' ? '↓' : '↑'} ${Math.round(e.durationMs)}мс·${e.seriesId}`
      const estPct = ((text.length * 5.4 + 8) / Math.max(200, width)) * 100
      let row = 0
      for (let r = 0; r < ROWS; r += 1) {
        if (x0 >= (rowEnd[r] ?? -1e9) + 0.4) { row = r; break }
        row = r
      }
      rowEnd[row] = Math.max(rowEnd[row] ?? -1e9, x0 + estPct)
      return { e, x0, x1, row, text }
    })
  }, [visible, w0, span, width])

  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setWidth(Math.max(200, el.clientWidth)))
    ro.observe(el)
    setWidth(Math.max(200, el.clientWidth))
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    let raf = 0
    const tick = (): void => {
      const t = getNowRef.current()
      if (Number.isFinite(t) && w1 > w0) {
        const p = Math.max(0, Math.min(1, (t - w0) / span))
        if (playRef.current) playRef.current.style.left = `${p * 100}%`
        if (playLabelRef.current) playLabelRef.current.textContent = `t = ${t.toFixed(3)} s (${fmtClock(t)})`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [w0, w1, span])

  const timeAt = (clientX: number): number => {
    const box = wrapRef.current?.getBoundingClientRect()
    if (!box || box.width <= 0) return w0
    const x = Math.max(0, Math.min(1, (clientX - box.left) / box.width))
    return w0 + x * span
  }

  return (
    <div
      ref={wrapRef}
      className={styles.wrap}
      data-testid="pitch-timeline"
      title="Таймлайн Пичлайна: мс-разметка, маркеры октавных отскоков и серий; клик — фокус на времени"
      onMouseMove={(e) => {
        if (hoverRef.current) hoverRef.current.textContent = `курсор = ${timeAt(e.clientX).toFixed(3)} s`
      }}
      onMouseLeave={() => { if (hoverRef.current) hoverRef.current.textContent = '' }}
      onClick={(e) => { if (onSeek) onSeek(Math.max(0, timeAt(e.clientX))) }}
    >
      <div className={styles.labels}>
        {placed.map(({ e, x0, row, text }) => (
          <div
            key={e.id}
            className={`${styles.evLabel} ${e.direction === 'down' ? styles.evDown : styles.evUp}`}
            style={{ left: `${Math.max(0, Math.min(92, x0))}%`, top: row * 12 }}
            title={`${e.id} · ${e.seriesId} · ${e.source} · ${e.tStart.toFixed(3)}–${e.tEnd.toFixed(3)} s · ${Math.round(e.durationMs)} мс · ${e.frames} кадр. · Δ ${e.deltaSemitones.toFixed(2)} пт`}
          >
            {text}
          </div>
        ))}
      </div>
      <div className={styles.ruler}>
        {ticks.map((tk) => (
          <div
            key={`${tk.major ? 'M' : 'm'}${tk.t}`}
            className={tk.major ? styles.tickMajor : styles.tickMinor}
            style={{ left: `${tk.pct}%` }}
          >
            {tk.major && <span className={styles.tickLabel}>{tk.label}</span>}
          </div>
        ))}
        {visible.map((e) => {
          const x0 = ((e.tStart - w0) / span) * 100
          const x1 = ((e.tEnd - w0) / span) * 100
          return (
            <div
              key={`b${e.id}`}
              className={`${styles.band} ${e.direction === 'down' ? styles.bandDown : styles.bandUp}`}
              style={{ left: `${x0}%`, width: `${Math.max(0.35, x1 - x0)}%` }}
              title={`${e.id} · ${e.tStart.toFixed(3)}–${e.tEnd.toFixed(3)} s · ${Math.round(e.durationMs)} мс`}
            />
          )
        })}
        <div ref={playRef} className={styles.playhead} />
      </div>
      <div className={styles.seriesRow}>
        {visibleSeries.map((s) => {
          const x0 = ((s.start - w0) / span) * 100
          const x1 = ((s.end - w0) / span) * 100
          return (
            <div key={s.id} className={styles.series} style={{ left: `${x0}%`, width: `${Math.max(0.6, x1 - x0)}%` }}>
              <span className={styles.seriesLabel}>{s.id} ×{s.count}</span>
            </div>
          )
        })}
      </div>
      <div className={styles.status}>
        <span ref={playLabelRef} className={styles.playLabel}>t —</span>
        <span ref={hoverRef} className={styles.hoverLabel} />
        <span className={styles.spanLabel}>окно {w0.toFixed(1)}–{w1.toFixed(1)} s · шаг {step < 1 ? `${Math.round(step * 1000)} мс` : `${step} с`}</span>
      </div>
    </div>
  )
}
