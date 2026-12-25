// Пич_Визуал · обзор на весь экран: вся картина партии в одну ширину.
// Смысл — увидеть рисунок сверху: где регистр ниже (речитатив), где выше (припев),
// и где движок вообще не судит. Это инструмент калибровки, не «ещё один график».
// 702_1 sandbox addition (OWNER GO 2026-12-18 18:32): bottom ms timeline + bounce markers/series + JSON export.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import styles from './PitchFullscreen.module.css'
import { PitchCanvas } from './PitchCanvas'
import { PitchTimeline } from './PitchTimeline'
import { analyzeOctaveBounces, buildBounceExport } from '../../sandbox702/pitchline/octave-bounce-analyzer'
import { useScaleLadderView } from './useScaleLadderView'
import type { PitchVizData, Plaque, PresentationMode, ZoomLevel } from './contract'
import type { F1ReferenceInput } from '../../sandbox702/pitchline/f1-source'
import type { SessionViewport } from './session-viewport'

interface Props {
  data: PitchVizData | null
  explicitPayload?: { data: PitchVizData; plaques: Plaque[] } | null
  f1Reference?: F1ReferenceInput | null
  f1Loading?: boolean
  f1Error?: string | null
  getNow: () => number
  getDur: () => number
  onClose: () => void
  mode?: 'whole' | 'practice'
  level?: ZoomLevel
  onLevel?: (level: ZoomLevel) => void
  presentationMode?: PresentationMode
  /** T4.1: общий сессионный вьюпорт с рейлом — единственный счётчик окна */
  viewport?: SessionViewport
}

export function PitchFullscreen({ data, explicitPayload, f1Reference, f1Loading, f1Error, getNow, getDur, onClose, mode = 'whole', level = 'block', onLevel, presentationMode, viewport }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const refCount = data?.ref.length ?? 0
  const voiced = data ? data.ref.filter((f) => f.f0Cents !== null).length : 0
  const liveOnly = data?.meta.live === true

  // Локальный прототип «лад и контур»: общий с компактом источник тональности и настроек.
  const { enabled: ladderOn, toggle: toggleLadder, opts: ladderOpts, setOpts, scale, ladderView } = useScaleLadderView()

  const getDurRef = useRef(getDur)
  getDurRef.current = getDur

  const analysis = useMemo(
    () => analyzeOctaveBounces(f1Reference?.contour ?? null),
    [f1Reference],
  )

  // Окно таймлайна = то же окно, что рисует PitchCanvas (viewport), иначе весь трек.
  const [win, setWin] = useState<{ w0: number; w1: number }>(() => ({ w0: 0, w1: Math.max(1, getDur()) }))
  useEffect(() => {
    let raf = 0
    const tick = (): void => {
      const w = viewport?.getWindow() ?? null
      const next = w ? { w0: w.w0, w1: w.w1 } : { w0: 0, w1: Math.max(1, getDurRef.current()) }
      setWin((prev) => (Math.abs(prev.w0 - next.w0) > 0.01 || Math.abs(prev.w1 - next.w1) > 0.01 ? next : prev))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [viewport])

  // Sandbox hook: 006/702_1 читают события из страницы без IDB-дампа.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const w = window as unknown as { __pitchlineAnalyzer?: Record<string, unknown> }
    w.__pitchlineAnalyzer = {
      algorithmVersion: f1Reference?.identity.algorithmVersion ?? null,
      optionsKey: f1Reference?.identity.optionsKey ?? null,
      trackId: f1Reference?.identity.trackId ?? null,
      contentHash: f1Reference?.identity.contentHash ?? null,
      counts: analysis.counts,
      events: analysis.events,
      series: analysis.series,
      exportJSON: () => JSON.stringify(buildBounceExport(analysis, f1Reference?.identity ?? null), null, 2),
    }
    return () => {
      if (w.__pitchlineAnalyzer && w.__pitchlineAnalyzer.trackId === (f1Reference?.identity.trackId ?? null)) {
        delete w.__pitchlineAnalyzer
      }
    }
  }, [analysis, f1Reference])

  const exportBounces = (): void => {
    if (typeof document === 'undefined') return
    const payload = JSON.stringify(buildBounceExport(analysis, f1Reference?.identity ?? null), null, 2)
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pitchline-bounces-${f1Reference?.identity.trackId ?? 'track'}-${Date.now()}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // Портал в body: у рейла стоит backdrop-filter, а он делает предка containing block
  // для position: fixed — без портала обзор сжимался до ширины колонки (934 px).
  const node = (
    <div className={styles.wrap} role="dialog" aria-label="Пич: весь трек">
      <div className={styles.head}>
        <b className={styles.title}>Пич · вся партия</b>
        <span className={styles.meta}>
          {analysis.counts.points > 0
            ? `F1-контур: ${analysis.counts.voiced} озвученных из ${analysis.counts.points} кадров · ${analysis.counts.segments} сегм. · ${analysis.counts.notes} нот`
            : voiced === 0 && liveOnly && refCount > 0
              ? 'считаю контур стема… пока идёт живой поток'
              : refCount > 0 ? `${voiced} озвученных из ${refCount} кадров` : 'кадров нет'}
          {analysis.counts.points > 0 ? ` · отскоков: ${analysis.counts.events} (серий: ${analysis.counts.series})` : ''}
        </span>
        {mode === 'practice' && onLevel && (
          <span style={{ display: 'flex', gap: 6, marginLeft: 12 }}>
            <button type="button" onClick={() => onLevel('word')} title="zoom: word">W</button>
            <button type="button" onClick={() => onLevel('line')} title="zoom: line">L</button>
            <button type="button" onClick={() => onLevel('block')} title="zoom: block">B</button>
          </span>
        )}
        <button type="button" className={styles.export} onClick={toggleLadder} title="Локальный прототип: ступени лада + мятно-синий контур">
          {ladderOn ? 'Лад: вкл' : 'Лад: выкл'}
        </button>
        {analysis.counts.points > 0 && (
          <button type="button" className={styles.export} onClick={exportBounces} title="Экспорт отскоков JSON: мс, длительность, серия, Δ">⤓ JSON</button>
        )}
        <span className={styles.hint}>Esc или ✕ — закрыть</span>
        <button type="button" className={styles.close} onClick={onClose} title="Закрыть (Esc)">✕</button>
      </div>
      <div className={styles.body} data-testid="pitch-fullscreen-body">
        {ladderOn && (
          <div style={{ position: 'absolute', top: 6, right: 14, zIndex: 3, display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(14,18,26,.88)', border: '1px solid rgba(255,255,255,.12)', borderRadius: 8, padding: '4px 8px', fontSize: 11, color: 'rgba(238,242,247,.82)' }}>
            <span>Тональность: {scale ? scale.label : 'не определена'}</span>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>±A {ladderOpts.bandCents}ц</span>
              <input type="range" min={20} max={60} step={2} value={ladderOpts.bandCents}
                onChange={(e) => { setOpts({ bandCents: Number(e.target.value) }) }}
                style={{ width: 64 }} aria-label="Ширина зоны лада в центах" />
            </label>
            <button type="button" onClick={() => { setOpts({ filterBounces: !ladderOpts.filterBounces }) }}
              style={{ background: 'transparent', color: 'inherit', border: '1px solid rgba(255,255,255,.18)', borderRadius: 6, padding: '2px 7px', cursor: 'pointer', font: 'inherit' }}>
              Фильтр: {ladderOpts.filterBounces ? 'вкл' : 'выкл'}
            </button>
            <button type="button" onClick={() => { setOpts({ connectPhrase: !ladderOpts.connectPhrase }) }}
              style={{ background: 'transparent', color: 'inherit', border: '1px solid rgba(255,255,255,.18)', borderRadius: 6, padding: '2px 7px', cursor: 'pointer', font: 'inherit' }}>
              Связки: {ladderOpts.connectPhrase ? 'вкл' : 'выкл'}
            </button>
          </div>
        )}
        <PitchCanvas
          level={mode === 'practice' ? level : 'block'}
          explicitPayload={explicitPayload}
          data={data ?? undefined}
          f1Reference={f1Reference}
          f1Loading={f1Loading}
          f1Error={f1Error}
          getNow={getNow}
          getDur={getDur}
          perfTag={mode}
          presentationMode={presentationMode}
          viewport={viewport}
          wholeSurface={mode === 'whole'}
          scaleLadder={ladderView}
        />
      </div>
      <PitchTimeline
        w0={win.w0}
        w1={win.w1}
        events={analysis.events}
        series={analysis.series}
        getNow={getNow}
      />
      <div className={styles.foot}>
        {liveOnly
          ? 'вперёд данных нет: живой поток знает только то, что уже проиграно — предрасчёт контура у 902 (P1)'
          : `полный контур: вся партия в одной ширине · отскоков: ${analysis.counts.events} (серий: ${analysis.counts.series}) · таймлайн внизу — мс-разметка`}
      </div>
    </div>
  )
  return typeof document === 'undefined' ? node : createPortal(node, document.body)
}
