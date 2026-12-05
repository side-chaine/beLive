// Пич_Визуал · полотно питча. Встаёт внутрь .plot вместо <PitchSketch />.
// Геометрию колонки НЕ считает: host заполняет .plot, canvas — DPR-aware, ResizeObserver.
// Без импортов движка, без записи в сторы, без any. Данные — пропсы или fetch(src).
import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './PitchCanvas.module.css'
import { adaptPayload, type Frame, type PitchVizData, type Plaque, type VoiceFrame, type ZoomLevel } from './contract'
import { anchorWindow, buildNotes, isEnd, QUANT_PORT, type SegFrame } from './notes'
import { paintNotes, type NoteDrawn } from './notes-render'
import { runNoteChecks } from './note-checks'
import { makeFixture } from './fixtures'
import {
  billyState, cursorTime, fmt, frameAt, honestRange, splitSegments,
  stepSec, styleOf, tSec, voiceStyleOf, windowFor,
  type DrawnRecord, type Style,
} from './core'
import { a8Probe, applyA8ToFrames, type A8Stats } from './a8-smoothing'
import { applyOctaveConsistency, octaveOffsets, octaveProbe, OCTAVE_DEFAULTS, type OctaveOptions, type OctaveStats } from './octave-consistency'
import { getA8RawSource } from './a8-raw-source'
import { createP0JitterProbe, installP0JitterProbe, type P0JitterProbe } from './p0-jitter-probe'
import { buildCoverageMap, soloPixelCounts } from './p0-coverage-probe'
import { blendContours } from './blend-contours'
import { interpolateQuantizedFrames } from './a8-interpolate'
import { buildR43Diagnostics, r43SyntheticControls, type R43DiagnosticsInput } from './r43-diagnostics'
import { usePitchVizStore } from '../../stores/pitchViz.store'

export interface PitchVizStatus { badge: string; tag: string; billy: string; plaques: Plaque[] }

interface Props {
  level: ZoomLevel
  /** URL JSON (legacy-экспорт 902 или v1-payload), same-origin */
  src?: string
  /** либо готовые данные из интеграции */
  data?: PitchVizData
  /** транспортный клок, read-only; wiring — на стороне интеграции */
  getNow?: () => number
  /** длительность трека для детекта конца в живом потоке (пропс, не импорт стора) */
  getDur?: () => number
  /** жёсткое окно (фуллскрин «весь трек»): перебивает уровни зума */
  forceWindow?: [number, number]
  /** явный демо-клок (плашка), не транспорт */
  demoClock?: boolean
  onStatus?: (s: PitchVizStatus) => void
}

// Палитра md1 §6. Токены src/theme не сверены («не установлено»).
const C = {
  ref: '#FFB020', voice: '#60A5FA', creak: '#C084FC',
  seam: 'rgba(255,140,0,.07)', seamEdge: 'rgba(255,140,0,.30)',
  text2: 'rgba(255,255,255,.62)', grid: 'rgba(255,255,255,.06)',
}
interface View { w0: number; w1: number; lo: number; hi: number }
interface A8Cache { current: { key: string; frames: Frame[]; stats: A8Stats } | null }
const sr2 = (p: { data: PitchVizData }): number => p.data.meta.sr

export function PitchCanvas({ level, src, data, getNow, getDur, forceWindow, demoClock, onStatus }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const cvRef = useRef<HTMLCanvasElement | null>(null)
  const [payload, setPayload] = useState<{ data: PitchVizData; plaques: Plaque[] } | null>(data ? { data, plaques: [] } : null)
  const [load, setLoad] = useState<'idle' | 'loading' | 'error'>(data ? 'idle' : src ? 'loading' : 'idle')
  const [clean, setClean] = useState(false)

  const propsRef = useRef({ level, getNow, getDur, forceWindow, demoClock })
  propsRef.current = { level, getNow, getDur, forceWindow, demoClock }
  const payRef = useRef(payload)
  payRef.current = payload
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 })
  const viewRef = useRef<View | null>(null)
  const targetRef = useRef<View | null>(null)
  const animRef = useRef(1)
  const nowRef = useRef(0)
  const hoverRef = useRef<{ x: number; y: number } | null>(null)
  const drawnRef = useRef<DrawnRecord>({ edges: [], runs: [], voiceC: [] })
  const notesRef = useRef<NoteDrawn[]>([])
  const rawFlag = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).has('pvizRaw')
  const fixFlag = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).has('pvizFix')
  const fixFlagRef = useRef(fixFlag)
  // A8 — только песок: ?a8=1. Поведение без флага не меняется.
  const a8Flag = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('a8') === '1'
  const a8FlagRef = useRef(a8Flag)
  // SH1 — песочный октавный фильтр: ?oct=1, второй ярус ?octTier=1 (по умолчанию выключен).
  const octParams = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search) : null
  const octFlag = !!octParams && octParams.get('oct') === '1'
  const octTierFlag = !!octParams && octParams.get('octTier') === '1'
  // ?octDebug=1 — только диагностика: метки сложенных/оставленных октавных залпов.
  const octDebugFlag = octFlag && !!octParams && octParams.get('octDebug') === '1'
  const soloFlag = !!octParams && octParams.get('solo') === 'vocal'
  const a8CacheRef = useRef<{ key: string; frames: Frame[]; stats: A8Stats } | null>(null)
  // Сырые кадры бриджа — скользящее окно. Держим read-only снапшот, чтобы
  // сиреневый A8-слой не пропадал на паузе/seek, не меняя канон и стор.
  const a8RawSnapRef = useRef<{ key: string; byT: Map<number, Frame> } | null>(null)
  // R4.3 — read-only diagnostics. Ни один кадр не меняется, только вход для __pvizR43().
  const r43InputRef = useRef<R43DiagnosticsInput>({
    rawVals: [], decisionVals: [], widthPx: 0, heightPx: 0,
    spanSec: 1, rangeCents: 1200, dtSec: 1024 / 44100, foldsOn: true,
    source: 'none', offlineStatus: 'idle', offlineFrames: 0,
  })
  const dirtyRef = useRef(true)
  // Вертикальный диапазон держим с гистерезисом: иначе при каждом новом кадре
  // honestRange меняется на полутон, и всё полотно «дышит» — это и видно как дёрганье.
  const rangeHoldRef = useRef<{ lo: number; hi: number; since: number } | null>(null)
  const hatchRef = useRef<CanvasPattern | null>(null)
  const statusKeyRef = useRef('')
  const reducedRef = useRef(false)
  const jitterRef = useRef<P0JitterProbe | null>(null)

  useEffect(() => { reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches }, [])

  // A8 raw-слой: поднимаем офлайн-контур стема один раз и следим за сменой трека.
  // Не пишет в сторы, не трогает замок useLivePitchFeed.
  useEffect(() => {
    if (!a8Flag) { return }
    const tick = (): void => { getA8RawSource().ensure() }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => { window.clearInterval(id) }
  }, [a8Flag])

  useEffect(() => {
    if (data) { setPayload({ data, plaques: [] }); setLoad('idle'); return }
    if (!src) {
      // фикстура — ТОЛЬКО по явному флагу, никогда по умолчанию
      if (fixFlag) {
        const fx = makeFixture()
        const toFrame = (s: { t: number; cents: number | null; conf: number; source?: string; unconfirmed?: boolean }): Frame => ({
          tContent: Math.round(s.t * 44100), f0Cents: s.cents, source: s.cents === null ? 'none' : 'ref',
          unconfirmed: s.unconfirmed === true, conf: s.conf, depth: null, rms: 0,
          octUp: false, kStar: null, vetoReason: s.cents === null ? 'no-ref' : null, creak: false, residue: false,
        })
        setPayload({
          data: {
            meta: { contract: 'v1', stemSha: 'fixture', analyzerSha: 'fixture', sr: 44100,
              hopSamples: 1024, frameSamples: 2048, confFloor: 0.5, unitsSha: 'fixture',
              seamClock: 'tContent', lagFrames: 0, draw: { jumpCents: 300, confirm: 3, nMin: 6, shareMax: 0.2 } },
            ref: fx.ref.map(toFrame),
            voice: fx.voice.map(toFrame) as unknown as VoiceFrame[],
            seams: [],
            units: null,
          },
          plaques: [{ kind: 'amber', text: 'фикстура · проверка формы, не данные трека' }],
        })
        setLoad('idle')
      }
      return
    }
    const ac = new AbortController()
    setLoad('loading')
    fetch(src, { signal: ac.signal })
      .then((r) => r.json())
      .then((j: unknown) => {
        const p = adaptPayload(j)
        if (!p) { setLoad('error'); return }
        // стартовая точка — первый озвученный кадр: иначе демо-клок начинает
        // с интро, где «не сужу» на всю ширину, и полотно выглядит пустым
        const firstVoiced = p.data.ref.find((f) => f.f0Cents !== null)
        nowRef.current = firstVoiced ? firstVoiced.tContent / p.data.meta.sr : 0
        setPayload(p); setLoad('idle')
      })
      .catch(() => { if (!ac.signal.aborted) { setLoad('error') } })
    return () => { ac.abort() }
  }, [src, data])

  const resize = useCallback(() => {
    const host = hostRef.current
    const cv = cvRef.current
    if (!host || !cv) { return }
    const r = host.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    sizeRef.current = { w: Math.max(10, r.width), h: Math.max(10, r.height), dpr }
    cv.width = Math.round(r.width * dpr)
    cv.height = Math.round(r.height * dpr)
    // p0-coverage-probe reads pixels every frame under ?s702=1. Under the default
    // context Chrome falls back to repeated GPU readback and warns; opt in once
    // at context creation so the probe stays cheap.
    const ctx = cv.getContext('2d', { willReadFrequently: true })
    if (!ctx) { return }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const tile = document.createElement('canvas')
    tile.width = 7; tile.height = 7
    const g = tile.getContext('2d')
    if (g) {
      g.strokeStyle = C.seam; g.lineWidth = 2.5; g.beginPath()
      g.moveTo(0, 7); g.lineTo(7, 0); g.moveTo(-3.5, 3.5); g.lineTo(3.5, -3.5)
      g.moveTo(3.5, 10.5); g.lineTo(10.5, 3.5); g.stroke()
      hatchRef.current = ctx.createPattern(tile, 'repeat')
    }
    dirtyRef.current = true
  }, [])

  useEffect(() => {
    resize()
    const host = hostRef.current
    if (!host || typeof ResizeObserver === 'undefined') { return }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    return () => { ro.disconnect() }
  }, [resize])

  // статус → бейдж / строка Билли / плашки (только при смене, не каждый кадр)
  useEffect(() => {
    const p = payRef.current
    const extra: Plaque[] = []
    if (!p) {
      extra.push({ kind: 'amber', text: 'данные не подключены: полотно показывает только сетку и швы' })
    } else {
      if (!propsRef.current.getNow && !propsRef.current.demoClock) {
        extra.push({ kind: 'amber', text: 'время не подключено: курсор стоит на первом озвученном кадре' })
      }
      if (propsRef.current.demoClock) { extra.push({ kind: 'amber', text: 'демо-клок, не транспорт' }) }
      if (a8FlagRef.current) { extra.push({ kind: 'amber', text: 'A8 песок: гистерезис вибрато включён' }) }
      if (!p.data.units || p.data.units.words.length === 0) {
        extra.push({ kind: 'amber', text: 'чип «слово» = окно 1,5 с, не слово' })
      }
    }
    const bs = p ? billyState(p.data, nowRef.current) : null
    const badge = !p
      ? 'макет · данные не подключены'
      : p.data.meta.writer === 'bridge' && p.data.ref.length === 0
        ? `bridge · ${p.data.bridge?.status ?? p.data.meta.bridge?.state ?? 'кадров нет'}`
      : p.data.meta.stemSha === 'fixture'
        ? 'фикстура · проверка формы'
        : p.data.meta.contract === 'legacy-902'
          ? 'legacy · unconfirmed неизвестен'
          : p.data.meta.tonRef === true
            ? 'тон · эталон партии'
            : p.data.meta.stemRef === true
              ? `v1 · эталон стема${p.data.voice.length > 0 ? ' + голос' : ', голоса нет'}`
              : p.data.voice.length > 0 ? 'v1 · ref+голос' : 'v1 · без голоса'
    const key = badge + (bs ? bs.tag + bs.txt : '')
    if (key !== statusKeyRef.current) {
      statusKeyRef.current = key
      onStatus?.({
        badge, tag: bs?.tag ?? 'none',
        billy: bs?.txt ?? 'Здесь эталона нет — веду текст, не сужу.',
        plaques: [...(p?.plaques ?? []), ...extra],
      })
    }
  }, [payload, level, onStatus])

  useEffect(() => {
    let raf = 0
    let last = 0
    const loop = (ts: number): void => {
      raf = requestAnimationFrame(loop)
      const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0
      last = ts
      const p = payRef.current
      const cv = cvRef.current
      if (!cv) { return }
      const ctx = cv.getContext('2d', { willReadFrequently: true })
      if (!ctx) { return }
      const { w: W, h: H } = sizeRef.current
      if (p) {
        const t0 = p.data.ref.length > 0 ? tSec(p.data, p.data.ref[0]) : 0
        const t1 = p.data.ref.length > 0 ? tSec(p.data, p.data.ref[p.data.ref.length - 1]) : 1
        const gn = propsRef.current.getNow
        if (gn) {
          const t = gn()
          // транспорт на нуле (ещё не играли) — показываем первый озвученный кадр,
          // иначе окно попадает на интро, где «не сужу» на всю ширину
          if (t <= 0.001) {
            const fv = p.data.ref.find((f) => f.f0Cents !== null)
            nowRef.current = fv ? fv.tContent / sr2(p) : t
          } else { nowRef.current = t }
          dirtyRef.current = true
        }
        else if (propsRef.current.demoClock) {
          nowRef.current += dt
          if (nowRef.current > t1) { nowRef.current = t0 }
          dirtyRef.current = true
        } else if (nowRef.current === 0) {
          const fv = p.data.ref.find((f) => f.f0Cents !== null)
          nowRef.current = fv ? tSec(p.data, fv) : t0
        }
        // Якорь окна: есть контур вперёд — курсор на 40 %; только прошлое — на 85 %.
        // Единицы от 902 уточнят span строки/блока.
        const tMax = p.data.ref.length > 0 ? tSec(p.data, p.data.ref[p.data.ref.length - 1]) : 0
        const spanLvl = propsRef.current.level === 'word' ? 1.5 : propsRef.current.level === 'line' ? 8 : 40
        // если 902 отдал единицы — окно берём по НАСТОЯЩИМ границам строк/блоков,
        // иначе временное окно с якорем 40/85 %
        // 902 отдаёт units в СЕКУНДАХ транспорта (unitsClock: 'transport'), а windowFor
        // внутри сравнивает сэмплы — приводим к сэмплам здесь, в одном месте.
        const u = p.data.units
        const hasUnits = !!(u && ((u.lines?.length ?? 0) > 0))
        const toSamples = p.data.meta.unitsClock === 'transport'
        const unitsS = hasUnits && u
          ? {
              words: u.words.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
              phrases: u.phrases.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
              lines: u.lines.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
              blocks: u.blocks.map((sp) => [sp[0] * p.data.meta.sr, sp[1] * p.data.meta.sr] as [number, number]),
            }
          : null
        void toSamples
        const forced = propsRef.current.forceWindow
        const w = forced
          ? [forced[0], forced[1]] as [number, number]
          : unitsS
            ? windowFor(propsRef.current.level, nowRef.current, { ...p.data, units: unitsS })
            : anchorWindow(nowRef.current, tMax, spanLvl,
                // Курсор слева, только если впереди ДЕЙСТВИТЕЛЬНО есть кадры:
                // пустое будущее справа не должно занимать полотно, но и обещать
                // «вперёд всё известно» курсором по центру нельзя.
                p.data.ref.some((f) => tSec(p.data, f) > nowRef.current + 0.5) ? 0.4 : 0.18)
        const wide = [w[0] - 5, w[1] + 1]
        const range = honestRange(p.data.ref.filter((f) => tSec(p.data, f) >= wide[0] && tSec(p.data, f) <= wide[1]))
        // Диапазон: округляем до полутона (200 ¢) и держим — расширяем сразу, сужаем неохотно.
        if (range) {
          const q = 200
          const lo = Math.floor(range[0] / q) * q
          const hi = Math.ceil(range[1] / q) * q
          const hold = rangeHoldRef.current
          const nowMs = performance.now()
          if (!hold) { rangeHoldRef.current = { lo, hi, since: nowMs } }
          else if (lo < hold.lo || hi > hold.hi) {
            rangeHoldRef.current = { lo: Math.min(lo, hold.lo), hi: Math.max(hi, hold.hi), since: nowMs }
          } else if ((lo > hold.lo + 200 || hi < hold.hi - 200) && nowMs - hold.since > 900) {
            rangeHoldRef.current = { lo, hi, since: nowMs }
          }
        }
        const rHeld = rangeHoldRef.current
        const target: View = {
          w0: w[0], w1: w[1],
          lo: rHeld ? rHeld.lo : (range ? range[0] : 5000),
          hi: rHeld ? rHeld.hi : (range ? range[1] : 7000),
        }
        const cur = targetRef.current
        if (!cur || cur.w0 !== target.w0 || cur.w1 !== target.w1 || cur.lo !== target.lo || cur.hi !== target.hi) {
          targetRef.current = target
          animRef.current = reducedRef.current ? 1 : 0
          if (!viewRef.current || reducedRef.current) { viewRef.current = target }
          dirtyRef.current = true
        }
        const view = viewRef.current
        const tg = targetRef.current
        if (animRef.current < 1 && view && tg) {
          animRef.current = Math.min(1, animRef.current + dt / 0.18)
          const k = 1 - Math.pow(1 - animRef.current, 3)
          viewRef.current = {
            w0: view.w0 + (tg.w0 - view.w0) * k,
            w1: view.w1 + (tg.w1 - view.w1) * k,
            lo: view.lo + (tg.lo - view.lo) * k,
            hi: view.hi + (tg.hi - view.hi) * k,
          }
          dirtyRef.current = true
        }
      }
      if (!dirtyRef.current) { return }
      dirtyRef.current = false
      draw(ctx, W, H, p, viewRef.current, nowRef.current, hoverRef.current, hatchRef.current,
        drawnRef, notesRef.current, rawFlag, propsRef.current.getDur ? propsRef.current.getDur() : 0,
        !!propsRef.current.forceWindow, a8Flag, a8CacheRef, a8RawSnapRef, octFlag, octTierFlag, octDebugFlag, jitterRef, soloFlag,
        (i) => { r43InputRef.current = i })
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf) }
  }, [])

  // приёмочный зонд — только под песочным флагом, в проде окна нет.
  // ВАЖНО: слой 902 ставит data-s702 на <html> ПОСЛЕ маунта полотна,
  // поэтому подписка на атрибут, а не одноразовая проверка.
  useEffect(() => {
    const install = (): void => {
      const w = window as unknown as Record<string, unknown>
      setClean(document.documentElement.dataset.s702 === 'on')
      if (document.documentElement.dataset.s702 === 'on') {
        if (!jitterRef.current) {
          jitterRef.current = createP0JitterProbe(() => ({
            W: sizeRef.current.w,
            view: viewRef.current,
            target: targetRef.current,
            zoom: propsRef.current.level,
            renderClock: propsRef.current.getNow ? 'transport' : 'perf',
            rate: 1,
            isPlaying: !!propsRef.current.getNow,
            sessionId: payRef.current?.data.meta.stemSha ?? 'unknown',
            storeTime: nowRef.current,
            anchorEpoch: 0,
            mode: propsRef.current.level,
            refLength: payRef.current?.data.ref.length ?? 0,
          }))
          installP0JitterProbe(jitterRef.current)
        }
        // W4 guard: diagnostic object exists before the first A8 draw, so
        // `__pvizA8.raw.offline.*` cannot throw during page load.
        if (a8Flag && !w.__pvizA8) {
          w.__pvizA8 = {
            raw: {
              source: 'pending', frames: 0, snapshot: 0, liveWindow: 0,
              offline: { status: 'idle', progress: 0, frames: 0, key: null, error: null },
              gate: 'no-data', hopSec: 1024 / 44100,
            },
          }
        }
        w.__pviz = {
          selfTest: () => selfTest(payRef.current, drawnRef.current, nowRef.current, hostRef.current, notesRef.current, fixFlagRef.current),
          geometry: () => hostRef.current?.getBoundingClientRect().toJSON() ?? null,
          a8: () => w.__pvizA8 ?? null,
          oct: () => w.__pvizOct ?? null,
          r43: () => w.__pvizR43 ?? null,
          jitter: () => jitterRef.current?.exportJSON() ?? null,
          injectOffset: (px: number) => jitterRef.current?.injectOffset(px),
        }
        // R4.3 — только чтение уже посчитанных A8-кадров. Никакой записи в canvas.
        w.__pvizR43 = {
          ready: () => r43InputRef.current.decisionVals.some((v) => v !== null),
          snapshot: () => buildR43Diagnostics(r43InputRef.current),
          selftest: () => r43SyntheticControls(),
          input: () => ({
            raw: r43InputRef.current.rawVals.length,
            decision: r43InputRef.current.decisionVals.length,
            rawVoiced: r43InputRef.current.rawVals.filter((v) => v !== null).length,
            decisionVoiced: r43InputRef.current.decisionVals.filter((v) => v !== null).length,
            widthPx: r43InputRef.current.widthPx,
            heightPx: r43InputRef.current.heightPx,
            spanSec: r43InputRef.current.spanSec,
            rangeCents: r43InputRef.current.rangeCents,
            dtSec: r43InputRef.current.dtSec,
            foldsOn: r43InputRef.current.foldsOn,
            source: r43InputRef.current.source,
            offlineStatus: r43InputRef.current.offlineStatus,
            offlineFrames: r43InputRef.current.offlineFrames,
          }),
          status: () => ({
            ready: r43InputRef.current.decisionVals.some((v) => v !== null),
            input: {
              raw: r43InputRef.current.rawVals.length,
              decision: r43InputRef.current.decisionVals.length,
              rawVoiced: r43InputRef.current.rawVals.filter((v) => v !== null).length,
              decisionVoiced: r43InputRef.current.decisionVals.filter((v) => v !== null).length,
              source: r43InputRef.current.source,
              offlineStatus: r43InputRef.current.offlineStatus,
              offlineFrames: r43InputRef.current.offlineFrames,
            },
          }),
        }
      } else {
        delete w.__pviz
        delete w.__pvizR43
      }
    }
    install()
    const mo = new MutationObserver(install)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-s702'] })
    return () => {
      mo.disconnect()
      delete (window as unknown as Record<string, unknown>).__pviz
      delete (window as unknown as Record<string, unknown>).__pvizR43
    }
  }, [])

  const plaques = (payload?.plaques ?? []).filter(
    (p, i, a) => a.findIndex((q) => q.text === p.text) === i,
  )
  return (
    <div
      className={styles.host}
      ref={hostRef}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        hoverRef.current = { x: e.clientX - r.left, y: e.clientY - r.top }
        dirtyRef.current = true
      }}
      onPointerLeave={() => { hoverRef.current = null; dirtyRef.current = true }}
    >
      <canvas ref={cvRef} className={styles.canvas} role="img" aria-label="Полотно питча: контур эталона и голос, швы «не сужу»" />
      {!clean && load === 'loading' && <div className={styles.center}>загрузка контура…</div>}
      {!clean && load === 'error' && (
        <div className={styles.centerRed}>контур не загружен или не разобран — полотно пустое, это не поломка вида</div>
      )}
      {!clean && !payload && load === 'idle' && (
        <div className={styles.center}>здесь будет контур эталона и твой голос · данные не подключены</div>
      )}
      {!clean && <div className={styles.plaques} aria-live="polite">
        {plaques.map((p) => <span key={p.text} className={p.kind === 'red' ? styles.plaqueRed : styles.plaque}>{p.text}</span>)}
      </div>}
    </div>
  )
}

interface OctRunDebug {
  t0: number
  t1: number
  k: number
  len: number
  mad: number
  action: 'fold-short' | 'fold-tier' | 'kept'
}
interface OctDebug {
  folded: OctRunDebug[]
  longFolded: OctRunDebug[]
  kept: OctRunDebug[]
}
const octDebugEmpty = (): OctDebug => ({ folded: [], longFolded: [], kept: [] })
const octMedian = (a: readonly number[]): number => {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[s.length >> 1] : 0
}
const octMad = (a: readonly number[]): number => {
  const m = octMedian(a)
  return octMedian(a.map((v) => Math.abs(v - m)))
}
/** Render-only разбор залпов для ?octDebug=1. Не трогает модуль Питча и входные кадры. */
function octRunDebug(frames: readonly Frame[], opts: OctaveOptions, sr: number): OctDebug {
  const out = octDebugEmpty()
  if (frames.length === 0) return out
  const shortRun = Math.max(1, Math.round(opts.shortRun ?? OCTAVE_DEFAULTS.shortRun))
  const longSpread = Number.isFinite(opts.longRunSpread)
    ? (opts.longRunSpread as number) : Number.POSITIVE_INFINITY
  const { offsets, solidIndex } = octaveOffsets(frames, opts)
  const cs = solidIndex.map((i) => frames[i].f0Cents as number)
  let i = 0
  while (i < offsets.length) {
    if (offsets[i] === 0) { i++; continue }
    const k = offsets[i]
    let j = i
    while (j < offsets.length && offsets[j] === k) j++
    const len = j - i
    const spread = octMad(cs.slice(i, j))
    const short = len <= shortRun
    const tier = !short && longSpread !== Number.POSITIVE_INFINITY && spread > longSpread
    const run: OctRunDebug = {
      t0: +(frames[solidIndex[i]].tContent / sr).toFixed(2),
      t1: +(frames[solidIndex[j - 1]].tContent / sr).toFixed(2),
      k, len, mad: +spread.toFixed(1),
      action: short ? 'fold-short' : tier ? 'fold-tier' : 'kept',
    }
    if (short) out.folded.push(run)
    else if (tier) out.longFolded.push(run)
    else out.kept.push(run)
    i = j
  }
  return out
}

function draw(
  ctx: CanvasRenderingContext2D, W: number, H: number,
  p: { data: PitchVizData; plaques: Plaque[] } | null, view: View | null, now: number,
  hover: { x: number; y: number } | null, hatch: CanvasPattern | null,
  drawnRef: { current: DrawnRecord }, notesOut: NoteDrawn[], rawOn: boolean,
  dur = 0, wholeMode = false, a8On = false, a8Cache?: A8Cache,
  a8RawSnap?: { current: { key: string; byT: Map<number, Frame> } | null },
  octOn = false, octTier = false, octDebug = false,
  jitter?: { current: P0JitterProbe | null },
  soloOn = false,
  r43Sink?: (i: R43DiagnosticsInput) => void,
): void {
  const drawStart = performance.now()
  ctx.clearRect(0, 0, W, H)
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, 'rgba(255,255,255,.03)')
  grad.addColorStop(1, 'rgba(0,0,0,.12)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)
  drawnRef.current = { edges: [], runs: [], voiceC: [] }
  if (!p || !view) { return }
  const d = p.data
  const sr = d.meta.sr
  const st = stepSec(d)
  const X = (t: number): number => (t - view.w0) / (view.w1 - view.w0) * W
  const Y = (c: number): number => H - 6 - (c - view.lo) / (view.hi - view.lo) * (H - 12)
  const clean = typeof window !== 'undefined' && document.documentElement.dataset.s702 === 'on'
  // 702 · 03.12: в s702 жёлтый эталон по умолчанию скрыт (решение 23.11).
  // В R3-прогоне (?r3=1) он нужен — comparator «спето vs эталон» без него слеп.
  const r3Ref = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('r3') === '1'
  const refInvisible = clean && !r3Ref
  const drawText = (s: string, x: number, y: number): void => { if (!clean) ctx.fillText(s, x, y) }
  // ОСЬ В НОТАХ: полутоновая сетка + подписи каждые 2 полутона (C4, D4, E4…).
  // 100 центов = полутон, 0 центов = C-1 (как midiToCents в проекте).
  const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const noteOf = (cents: number): string => {
    const midi = Math.round(cents / 100)
    return `${NOTE[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
  }
  ctx.font = '9.5px ui-monospace, Menlo, Consolas, monospace'
  ctx.textBaseline = 'middle'
  for (let midi = Math.ceil(view.lo / 100); midi * 100 <= view.hi; midi++) {
    const y = Y(midi * 100)
    const isC = ((midi % 12) + 12) % 12 === 0
    const label = midi % 2 === 0
    ctx.strokeStyle = isC ? 'rgba(255,255,255,.16)' : label ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.045)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
    if (label) {
      ctx.fillStyle = isC ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.42)'
      drawText(noteOf(midi * 100), 4, y - 6)
    }
  }
  // ось времени
  const winSec = view.w1 - view.w0
  const stepT = [0.5, 1, 2, 5, 10, 20].find((t) => winSec / t <= 8) ?? 20
  for (let tt = Math.max(0, Math.ceil(view.w0 / stepT) * stepT); tt <= view.w1; tt += stepT) {
    const x = X(tt)
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(x, H - 12); ctx.lineTo(x, H); ctx.stroke()
    ctx.fillStyle = C.text2
    const lblT = stepT < 1 ? tt.toFixed(1).replace('.', ',') : fmt(tt)
    drawText(lblT, Math.min(W - 26, Math.max(2, x - 11)), H - 5)
  }
  for (const s of d.seams) {
    const a = s.t0 / sr
    const b = s.t1 / sr
    if (b < view.w0 || a > view.w1) { continue }
    const x0 = X(Math.max(a, view.w0))
    const x1 = X(Math.min(b, view.w1))
    const wBand = x1 - x0
    ctx.globalAlpha = winSec > 12 ? 0.45 : 1
    if (hatch && wBand >= 26) {
      // длинный шов — честная штриховка на всю высоту
      ctx.fillStyle = hatch
      ctx.fillRect(x0, 0, wBand, H)
      ctx.strokeStyle = C.seamEdge; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, H); ctx.moveTo(x1, 0); ctx.lineTo(x1, H); ctx.stroke()
    } else if (winSec <= 12) {
      // короткий шов: засечка у нижнего края. На «блоке» засечек сотни и они
      // сбиваются в гребёнку по низу — там шов показывает только длинный штрих.
      ctx.strokeStyle = C.seamEdge; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(x0, H - 8); ctx.lineTo(x0, H - 1); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  const inWin = <T extends { tContent: number }>(fr: T[]): T[] =>
    fr.filter((f) => f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)
  // SH1: октавная согласованность — только песок (?oct=1), до A8 и до main-line.
  // Канон med7nc и входные кадры не мутируются: фильтр возвращает копии.
  const octOpts = {
    confFloor: d.meta.confFloor,
    ...(octTier ? { longRunSpread: 12 } : {}),
  }
  const rfRaw0 = inWin(d.ref)
  const octRes = octOn ? applyOctaveConsistency(rfRaw0, octOpts) : null
  const octMainStats: OctaveStats | null = octRes ? octRes.stats : null
  let octMainDebug: OctDebug | null = null
  if (octDebug) { octMainDebug = octRunDebug(rfRaw0, octOpts, sr) }
  const rfRaw = octRes ? octRes.frames : rfRaw0
  let octRawStats: OctaveStats | null = null
  let octRawDebug: OctDebug | null = null
  let rf = rfRaw
  const vf = inWin(d.voice)
  // A8 raw-слой: не меняет канон и не пишет в стор, только рисует сравнение.
  let a8RawFrames: Frame[] = []
  let a8RawSmoothed: Frame[] = []
  let a8RawStats: A8Stats | null = null
  let a8HopSec = st
  let a8RawSourceName: 'offline' | 'snapshot' | 'live' = 'live'
  let a8OfflineDiag: Record<string, unknown> | null = null
  let a8BlendCount = 0
  let a8BlendDiag: Record<string, number> | null = null
  let a8InterpDiag: Record<string, number> | null = null
  let coverageBase: Frame[] = []
  let coverageMap: Record<string, unknown> | null = null
  let a8RawPreOctFrames: Frame[] = []
  let a8RawStatsSummary: Record<string, number> = {}
  if (a8On) {
    // Диагностика всегда доступна при ?a8=1, даже если кадров в окне нет.
    // Раньше зонд молчал при rfRaw.length === 0 или data-s702 != on —
    // из-за этого было невозможно отличить «флаг не доехал» от «нет данных».
    const plausibleHop = (v: number): boolean => Number.isFinite(v) && v >= 0.005 && v <= 0.1
    const metaHop = d.meta.hopSamples > 0 && d.meta.sr > 0 ? d.meta.hopSamples / d.meta.sr : NaN
    const rawDelta = rfRaw.length > 1 ? rfRaw[1].tContent - rfRaw[0].tContent : NaN
    const sampleHop = Number.isFinite(rawDelta) && d.meta.sr > 0 ? rawDelta / d.meta.sr : NaN
    const msHop = Number.isFinite(rawDelta) ? rawDelta / 1000 : NaN
    const hopSec = plausibleHop(metaHop) ? metaHop
      : plausibleHop(sampleHop) ? sampleHop
        : plausibleHop(msHop) ? msHop : st
    const hopSource = plausibleHop(metaHop) ? 'meta'
      : plausibleHop(sampleHop) ? 'frames-samples'
        : plausibleHop(msHop) ? 'frames-ms' : 'fallback'
    a8HopSec = hopSec
    // Сырой контур из стора движка — до med7nc. Только чтение, только под флагом.
    // Стор — скользящее окно бриджа: на паузе/seek оно пустеет, поэтому держим
    // собственный read-only снапшот по tContent, чтобы сиреневая линия не исчезала.
    const rawStore = usePitchVizStore.getState().ref
    const rawKey = [d.meta.stemSha, d.meta.sr, d.meta.hopSamples].join('|')
    let snap = a8RawSnap?.current
    if (!snap || snap.key !== rawKey) {
      snap = { key: rawKey, byT: new Map<number, Frame>() }
      if (a8RawSnap) { a8RawSnap.current = snap }
    }
    for (const f of rawStore) { snap.byT.set(f.tContent, f) }
    const rawAll = [...snap.byT.values()].sort((a, b) => a.tContent - b.tContent)
    // Никита 23.11: линия обязана быть видна сразу при загрузке трека, а не только
    // в уже посещённых бриджом секундах. Поднимаем наш read-only offline-контур
    // (a8-raw-source.ts) — он не трогает замок useLivePitchFeed и канон med7nc.
    const offline = getA8RawSource()
    a8OfflineDiag = {
      status: offline.status, progress: offline.progress,
      frames: offline.frames.length, key: offline.key, error: offline.error,
      stats: offline.stats,
      voiced: offline.stats.voiced ?? 0,
      nullF0: offline.stats.nullF0 ?? 0,
      octFixes: offline.stats.octFixes ?? 0,
      stabilized: !(typeof location !== 'undefined'
        && new URLSearchParams(location.search).get('a8stab') === '0'),
    }
    const offlineReady = offline.status === 'ready' && offline.frames.length > 0
    // Офлайн-кадры в мс (meta.sr=1000 у живого фида); приводим к временной базе payload.
    const offlineScale = sr === 1000 ? 1 : sr / 1000
    const offlineScaled: Frame[] = offline.frames.map((f) => ({
      ...f, tContent: Math.round(f.tContent * offlineScale),
    }))
    if (offlineReady) {
      // CENTER blend-contract: offline — coverage canon; live меняет ТОЛЬКО y.
      // Ключ ближайшего кадра ±1 hop, флаги наследуются от offline.
      coverageBase = offlineScaled.filter((f) => f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)
      const hopUnits = Math.max(1, hopSec * sr)
      const blended = blendContours(coverageBase, rawAll, hopUnits, d.meta.confFloor)
      a8BlendCount = blended.counters.replaced
      a8BlendDiag = { ...blended.counters }
      if (a8OfflineDiag) {
        (a8OfflineDiag as Record<string, unknown>).blended = a8BlendCount
        ;(a8OfflineDiag as Record<string, unknown>).blend = a8BlendDiag
      }
      a8RawFrames = blended.frames as Frame[]
      a8RawSourceName = 'offline'
    } else {
      coverageBase = []
      a8BlendDiag = null
      a8RawFrames = rawAll.filter((f) => f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)
      a8RawSourceName = a8RawFrames.length > 0 && rawStore.length === 0 ? 'snapshot' : 'live'
    }
    const canonBase = coverageBase.length > 0 ? coverageBase : a8RawFrames
    a8RawPreOctFrames = canonBase.slice()
    const preOctCount = canonBase.length
    // Тот же фильтр применяется к сырому слою ДО A8 — иначе сиреневая линия
    // не увидит октавную правку, а основная увидит.
    const a8RawPreOct = a8RawPreOctFrames
    const octRawRes = octOn ? applyOctaveConsistency(a8RawFrames, octOpts) : null
    octRawStats = octRawRes ? octRawRes.stats : null
    if (octDebug) { octRawDebug = octRunDebug(a8RawPreOct, octOpts, sr) }
    if (octRawRes) { a8RawFrames = octRawRes.frames }
    const sh1Kept = a8RawFrames.length
    const confPass = canonBase.filter((f) => f.f0Cents !== null && f.conf >= d.meta.confFloor).length
    const rawConfs = a8RawPreOctFrames.map((f) => f.conf).filter((v) => Number.isFinite(v))
    a8RawStatsSummary = {
      preOct: a8RawPreOctFrames.length,
      nullF0: a8RawPreOctFrames.filter((f) => f.f0Cents === null).length,
      lowConf: a8RawPreOctFrames.filter((f) => f.conf < d.meta.confFloor).length,
      unconfirmed: a8RawPreOctFrames.filter((f) => 'unconfirmed' in f && f.unconfirmed === true).length,
      confMin: rawConfs.length ? +Math.min(...rawConfs).toFixed(4) : 0,
      confMax: rawConfs.length ? +Math.max(...rawConfs).toFixed(4) : 0,
    }
    if (a8RawFrames.length > 0) {
      const raw = applyA8ToFrames(a8RawFrames, { hopSec, confFloor: d.meta.confFloor })
      a8RawSmoothed = raw.frames
      a8RawStats = raw.stats
      // R4.3: only read already-computed A8 layers. No paint/coverage mutation.
      if (r43Sink) {
        const h = honestRange(d.ref)
        const foldsOn = typeof location === 'undefined'
          || new URLSearchParams(location.search).get('a8octfix') !== '0'
        r43Sink({
          rawVals: a8RawPreOctFrames.map((f) => f.f0Cents),
          decisionVals: a8RawSmoothed.map((f) => f.f0Cents),
          widthPx: W,
          heightPx: H,
          spanSec: Math.max(view.w1 - view.w0, 0.001),
          rangeCents: h ? Math.max(h[1] - h[0], 1) : 1200,
          dtSec: a8HopSec,
          foldsOn,
          source: a8RawSourceName,
          offlineStatus: String(a8OfflineDiag?.status ?? 'none'),
          offlineFrames: Number(a8OfflineDiag?.frames ?? 0),
        })
      }
      const sourceByT = new Map(a8RawPreOctFrames.map((f) => [f.tContent, f]))
      const canonOct = octOn ? applyOctaveConsistency(canonBase, octOpts) : null
      const coverageFrames = canonOct ? canonOct.frames : canonBase
      const afterOctSet = new Set(coverageFrames.map((f) => f.tContent))
      const canonA8 = applyA8ToFrames(coverageFrames, { hopSec, confFloor: d.meta.confFloor })
      const smoothedSet = new Set(canonA8.frames.filter((f) => f.f0Cents !== null).map((f) => f.tContent))
      const disjoint = {
        NO_DATA: 0, LOW_CONF: 0, SH1_FOLD: 0,
        A8_INELIGIBLE: 0, OCCLUDED: 0, VIEW_DROP: 0,
      }
      for (const f of rf) {
        const rawFrame = sourceByT.get(f.tContent)
        if (!rawFrame) { disjoint.NO_DATA++; continue }
        if (rawFrame.f0Cents === null || rawFrame.conf < d.meta.confFloor) { disjoint.LOW_CONF++; continue }
        if (octOn && !afterOctSet.has(rawFrame.tContent)) { disjoint.SH1_FOLD++; continue }
        if (!smoothedSet.has(rawFrame.tContent)) { disjoint.A8_INELIGIBLE++; continue }
      }
      coverageMap = buildCoverageMap({
        stemSha: d.meta.stemSha,
        w0: view.w0, w1: view.w1,
        source: a8RawSourceName,
        hopSec, confFloor: d.meta.confFloor,
        inWindow: rf.length,
        inSource: preOctCount,
        confPass,
        preOct: preOctCount,
        sh1Kept,
        a8Eligible: raw.stats.eligible,
        drawnVisible: a8RawSmoothed.filter((f) => f.f0Cents !== null).length,
        gaps: disjoint,
        rawStats: a8RawStatsSummary,
        ambiguousRuns: octRawDebug
          ? octRawDebug.kept.map((r) => [r.t0, r.t1] as [number, number])
          : [],
      })
    }
    const diagBase = {
      flag: 'a8=1',
      href: typeof location !== 'undefined' ? location.href : null,
      s702: document.documentElement.dataset.s702 ?? null,
      frames: rfRaw.length,
      applied: false,
      reason: rfRaw.length === 0 ? 'no-frames-in-window' : 'ready',
      gate: 'no-op',
      eligible: 0, support: 0, supportRuns: 0, vibMask: 0,
      baseVibMask: 0, snapped: 0, spikeGuard: 0, blocks: 0,
      reject: {
        notRef: 0, nullF0: 0, unconfirmed: 0, lowConf: 0,
        residue: 0, creak: 0, octUp: 0, veto: 0, depth: 0,
      },
      hopSec: +hopSec.toFixed(6),
      hopSource,
    }
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__pvizA8 = diagBase
    }
    if (a8Cache && rfRaw.length > 0) {
      // A8 — render-only. Cache is quantized to 0.1 s so a moving transport
      // does not re-run the O(n·window) mask on every animation frame.
      const q = (v: number): number => Math.round(v * 10) / 10
      const first = d.ref[0], last = d.ref[d.ref.length - 1]
      const key = [
        d.meta.stemSha, d.ref.length,
        first?.tContent ?? 0, first?.f0Cents ?? 'x',
        last?.tContent ?? 0, last?.f0Cents ?? 'x',
        q(view.w0), q(view.w1), d.meta.sr, d.meta.hopSamples, d.meta.confFloor, hopSec,
        octOn ? 'oct1' : 'oct0', octTier ? 'tier1' : 'tier0',
      ].join(':')
      let hit = a8Cache.current
      if (!hit || hit.key !== key) {
        const res = applyA8ToFrames(rfRaw, { hopSec, confFloor: d.meta.confFloor })
        hit = { key, frames: res.frames, stats: res.stats }
        a8Cache.current = hit
      }
      if (typeof window !== 'undefined') {
        const probe = a8Probe(hit.stats)
        ;(window as unknown as Record<string, unknown>).__pvizA8 = {
          ...diagBase,
          ...probe,
          applied: true,
          reason: hit.stats.eligible === 0 ? 'no-eligible-frames' : 'rendered',
          gate: hit.stats.snapped > 0 ? 'active'
            : hit.stats.eligible === 0 ? 'no-eligible' : 'no-op',
        }
      }
      rf = hit.frames
    }
  } else if (typeof window !== 'undefined') {
    const w = window as unknown as Record<string, unknown>
    if (!('__pvizA8' in w)) w.__pvizA8 = null
  }
  if (a8On && typeof window !== 'undefined' && a8RawStats) {
    const w = window as unknown as Record<string, unknown>
    const cur = w.__pvizA8
    if (cur && typeof cur === 'object') {
      const snapTs = a8RawSnap?.current
        ? [...a8RawSnap.current.byT.keys()].sort((a, b) => a - b)
        : []
      const snapshotSpan = snapTs.length > 0
        ? {
          minSec: +(snapTs[0] / d.meta.sr).toFixed(1),
          maxSec: +(snapTs[snapTs.length - 1] / d.meta.sr).toFixed(1),
        }
        : null
      ;(cur as Record<string, unknown>).raw = {
        source: a8RawSourceName,
        frames: a8RawFrames.length,
        snapshot: a8RawSnap?.current?.byT.size ?? 0,
        snapshotSpan,
        liveWindow: usePitchVizStore.getState().ref.length,
        offline: a8OfflineDiag,
        rawStats: a8RawStatsSummary,
        interp: a8InterpDiag,
        layers: {
          sung: 'LIVE-TAP · bridge y-only near playhead',
          loaded: a8RawSourceName === 'offline' ? 'OFFLINE-STAB · full-track midi*100' : 'SNAPSHOT/LIVE',
          raw: clean ? 'hidden in ?s702=1' : 'OFFLINE-RAW · grey diagnostic',
          blend: a8BlendCount,
        },
        ...a8Probe(a8RawStats),
        gate: a8RawStats.snapped > 0 ? 'active'
          : a8RawStats.eligible === 0 ? 'no-eligible' : 'no-op',
        hopSec: +a8HopSec.toFixed(6),
      }
      if (coverageMap) {
        ;(cur as Record<string, unknown>).coverage = () => coverageMap
        ;(cur as Record<string, unknown>).coverageMap = coverageMap
      }
    }
  } else if (a8On && typeof window !== 'undefined') {
    // Диагностика обязана существовать и пока офлайн-контур ещё грузится:
    // иначе `__pvizA8.raw.offline` падает с TypeError именно в момент загрузки.
    const w = window as unknown as Record<string, unknown>
    const cur = (w.__pvizA8 && typeof w.__pvizA8 === 'object')
      ? w.__pvizA8 as Record<string, unknown> : {}
    ;(cur as Record<string, unknown>).raw = {
      source: a8RawSourceName,
      frames: a8RawFrames.length,
      snapshot: a8RawSnap?.current?.byT.size ?? 0,
      liveWindow: usePitchVizStore.getState().ref.length,
      offline: a8OfflineDiag,
      rawStats: a8RawStatsSummary,
      interp: a8InterpDiag,
      layers: {
        sung: 'LIVE-TAP · bridge y-only near playhead',
        loaded: a8RawSourceName === 'offline' ? 'OFFLINE-STAB · full-track midi*100' : 'SNAPSHOT/LIVE',
        raw: clean ? 'hidden in ?s702=1' : 'OFFLINE-RAW · grey diagnostic',
        blend: a8BlendCount,
      },
      gate: 'no-data',
      hopSec: +a8HopSec.toFixed(6),
    }
    w.__pvizA8 = cur
  }
  // S0: coverage method must exist even when A8 produced no frames — otherwise
  // browser cannot distinguish `no data` from `probe not installed`.
  if (a8On && typeof window !== 'undefined') {
    const w = window as unknown as Record<string, unknown>
    const cur = (w.__pvizA8 && typeof w.__pvizA8 === 'object')
      ? w.__pvizA8 as Record<string, unknown>
      : {}
    const fallback = coverageMap ?? buildCoverageMap({
      stemSha: d.meta.stemSha,
      w0: view.w0, w1: view.w1,
      source: a8RawSourceName,
      hopSec: a8HopSec, confFloor: d.meta.confFloor,
      inWindow: rf.length, inSource: 0, confPass: 0, preOct: 0,
      sh1Kept: 0, a8Eligible: 0, drawnVisible: 0,
      ambiguousRuns: [],
    })
    cur.coverage = () => fallback
    cur.coverageMap = fallback
    w.__pvizA8 = cur
  }
  if (typeof window !== 'undefined' && document.documentElement.dataset.s702 === 'on' && !soloOn) {
    ;(window as unknown as Record<string, unknown>).__pvizSolo = {
      verdict: 'WAIT', reason: 'solo=vocal not active',
      vocalPx: null, refPx: null, debugPx: null, seamPx: null, dpr: null,
    }
  }
  if (typeof window !== 'undefined') {
    const w = window as unknown as Record<string, unknown>
    w.__pvizOct = octOn ? {
      flag: 'oct=1',
      tier: octTier ? 'octTier=1' : 'default',
      main: octMainStats ? octaveProbe(octMainStats) : null,
      raw: octRawStats ? octaveProbe(octRawStats) : null,
      ...(octDebug ? {
        debug: {
          legend: { folded: 'fold-short', longFolded: 'fold-tier', kept: 'kept-long' },
          main: octMainDebug,
          raw: octRawDebug,
        },
      } : {}),
    } : null
  }
  const fpp = (view.w1 - view.w0) / st / W
  // Если ВСЕ кадры эталона unconfirmed (legacy-экспорт), пунктир не различает ничего:
  // он одинаков у всех кадров и превращает контур в «пыль». Тогда рисуем линию,
  // а смысл «данные не подтверждены» несёт бейдж в шапке.
  const refAllUnknown = d.ref.length > 0 && d.ref.every((f) => f.unconfirmed || f.f0Cents === null)

  const paint = <T extends { tContent: number; f0Cents: number | null }>(
    frames: T[], track: 'ref' | 'voice', color: string, width: number,
    styleFn: (f: T) => Style, invisible = false,
  ): void => {
    const { segs, dots } = splitSegments(frames, st, d.meta.draw.jumpCents, sr)
    if (fpp > 1) {
      const cols = new Map<number, [number, number]>()
      for (const s of segs) {
        for (const f of s) {
          const x = Math.floor(X(f.tContent / sr))
          const e = cols.get(x) ?? [Infinity, -Infinity]
          e[0] = Math.min(e[0], f.f0Cents as number)
          e[1] = Math.max(e[1], f.f0Cents as number)
          cols.set(x, e)
        }
      }
      ctx.fillStyle = color
      ctx.globalAlpha = track === 'ref' ? 0.14 : 0.12
      if (!invisible) {
        for (const [x, e] of cols) { ctx.fillRect(x, Y(e[1]), 1, Math.max(1, Y(e[0]) - Y(e[1]))) }
      }
      ctx.globalAlpha = 1
    }
    for (const s of segs) {
      let run: T[] = []
      let runStyle: Style | null = null
      const flush = (): void => {
        if (run.length > 1) {
          ctx.strokeStyle = runStyle === 'creak' ? C.creak : color
          ctx.lineWidth = width
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          const dashed = runStyle !== 'solid' && !(track === 'ref' && refAllUnknown)
          ctx.setLineDash(dashed ? [2.5, 2.5] : [])
          ctx.beginPath()
          run.forEach((f, i) => {
            const y = Math.min(H - 2, Math.max(2, Y(f.f0Cents as number)))
            if (i) { ctx.lineTo(X(f.tContent / sr), y) } else { ctx.moveTo(X(f.tContent / sr), y) }
          })
          if (!invisible) ctx.stroke()
          ctx.setLineDash([])
          for (let i = 1; i < run.length; i++) {
            drawnRef.current.edges.push({
              t0: run[i - 1].tContent / sr, t1: run[i].tContent / sr,
              c0: run[i - 1].f0Cents as number, c1: run[i].f0Cents as number,
              style: runStyle as Style, track,
            })
          }
          drawnRef.current.runs.push({ style: runStyle as Style, track, frames: run as unknown as Frame[] })
        }
        run = []
      }
      for (const f of s) {
        const sty = styleFn(f)
        if (sty !== runStyle) { flush(); runStyle = sty }
        run.push(f)
      }
      flush()
    }
    ctx.fillStyle = color
    ctx.globalAlpha = 0.8
    if (!invisible) {
      for (const f of dots) {
        ctx.beginPath()
        ctx.arc(X(f.tContent / sr), Math.min(H - 2, Math.max(2, Y(f.f0Cents as number))), 2.4, 0, 6.283)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
    if (track === 'voice') {
      for (const s of segs) { for (const f of s) { drawnRef.current.voiceC.push([f.tContent, f.f0Cents as number]) } }
    }
  }

  // ЕДИНИЦА РИСОВАНИЯ — НОТА-СОБЫТИЕ (STEP3-3), не кадр. Квантование — порт
  // NoteQuantizer: октавный скачок только после 3 подтверждений, conf<0.5 ⇒ ноты нет.
  // Кадровые линии остались только под ?pvizRaw=1 (отладка), в прод не идут.
  notesOut.length = 0
  // Конец данных. В живом потоке последний кадр — это «сейчас», а не конец трека:
  // сравнивать курсор с ним нельзя, иначе полотно всё время пишет «трек закончился».
  const lastFrameT = d.ref.length > 0 ? d.ref[d.ref.length - 1].tContent / sr : 0
  const tMaxNow = d.meta.live === true
    ? Math.max(lastFrameT + 2, now + 2, dur)
    : lastFrameT
  const toSeg = (fr: readonly (Frame | VoiceFrame)[]): SegFrame[] =>
    fr.map((f) => ({
      t: f.tContent / sr, cents: f.f0Cents, conf: f.conf,
      source: 'source' in f ? f.source : 'ref',
      unconfirmed: 'unconfirmed' in f ? f.unconfirmed : false,
      residue: 'residue' in f ? f.residue : false,
    }))
  // запас ±5 с с ОБЕИХ сторон: нота на краю окна не должна обрезаться в огрызок
  const wideRef = d.ref.filter((f) => f.tContent / sr >= view.w0 - 5 && f.tContent / sr <= view.w1 + 5)
  const wideVoice = d.voice.filter((f) => f.tContent / sr >= view.w0 - 5 && f.tContent / sr <= view.w1 + 5)
  const bridgeDetail = d.bridge?.message ?? d.meta.bridge?.detail
  if (d.ref.length === 0 && bridgeDetail) {
    ctx.fillStyle = C.text2
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
    drawText(bridgeDetail, 10, H / 2)
  }
  if (isEnd(now, tMaxNow)) {
    ctx.fillStyle = C.text2
    drawText('трек закончился — данных нет', 10, H / 2)
  } else {
    const spanSec = view.w1 - view.w0
    // Швы рисует d.seams (движок 902, maskId) — без дублирования из buildNotes.
    const clip: [number, number] = [view.w0, view.w1]
    // 21.11: fullscreen «вся партия» показывает НЕПРЕРЫВНЫЙ контур.
    // buildNotes на 3-минутном окне превращает каждую ноту в 2-пиксельный
    // прямоугольник — это читается как россыпь тиков, а не линия. Рисование
    // кадров (paint) при fpp < 1 даёт сплошную линию по f0.
    const whole = wholeMode && d.ref.length > 200
    // 21.11 (Никита, скрин «та самая кривая»): ЕДИНИЦА РИСОВАНИЯ — КАДР f0.
    // building нот нужен только для учёта (notesOut → self-test/зонд), сам контур
    // рисуется paint() во ВСЕХ режимах: слово/строка/блок/full. Иначе на экране
    // кирпичи и точки, а не непрерывная vocal line. Кирпичи — приглушённый фон.
    // ?s702=1 (Никита 23.11): жёлтый эталонный контур убран — даёт визуальный шум.
    // Считаем его как обычно (drawnRef/selfTest/зонды), но не выводим на канвас.
    if (!soloOn) paint(rf, 'ref', C.ref, whole ? 2 : 2.4, (f) => styleOf(f, 'ref', d.meta.confFloor), refInvisible)
    if (!soloOn && wideVoice.length > 0) {
      paint(vf, 'voice', C.voice, 1.8, (f) => voiceStyleOf(f as VoiceFrame, d.meta.confFloor))
    }
    // Фон: квантованные ноты-кирпичи с пониженной прозрачностью. Учёт (N1/N3/N5)
    // и self-test продолжают читать notesOut — логика приёмки не меняется.
    if (!soloOn) {
      ctx.save()
      ctx.globalAlpha = 0.16
      // В чистом канвасе жёлтые кирпичи эталона не рисуем, но учёт (notesOut) сохраняем.
      paintNotes(ctx, { W, H, X, Y }, buildNotes(toSeg(wideRef)),
        clean ? 'rgba(0,0,0,0)' : C.ref, 'ref', null, notesOut, spanSec, clip)
      if (wideVoice.length > 0) {
        paintNotes(ctx, { W, H, X, Y }, buildNotes(toSeg(wideVoice)), C.voice, 'voice', null, notesOut, spanSec, clip)
      }
      ctx.restore()
    }
    if (a8On && a8RawFrames.length > 0) {
      // Песочный слой сравнения: серый = сырой f0 до med7nc, vocalColor = A8(raw).
      // Никита 23.11: вокал — СИНИЙ. В чистом канвасе (?s702) A8(raw) красим в C.voice.
      // Main-line self-test не трогаем: paint() пишет в drawnRef, поэтому snapshot.
      const vocalColor = clean ? C.voice : C.creak
      // ?a8interp=1 — render-only witness-bounded interpolation of the 100¢ grid.
      // Coverage/counters keep reading a8RawSmoothed; only paint() sees paintFrames.
      const interpOn = typeof location !== 'undefined'
        && new URLSearchParams(location.search).get('a8interp') === '1'
      const interp = interpOn ? interpolateQuantizedFrames(a8RawSmoothed) : null
      a8InterpDiag = interp ? { ...interp.stats, on: 1 } : { on: 0 }
      const paintFrames = interp ? interp.frames : a8RawSmoothed
      const saved: DrawnRecord = {
        edges: drawnRef.current.edges.slice(),
        runs: drawnRef.current.runs.slice(),
        voiceC: drawnRef.current.voiceC.slice(),
      }
      // Чистый канвас (?s702=1): серый OFFLINE-RAW слой убираем — он давал «ошметки».
      if (!clean) paint(a8RawFrames, 'ref', 'rgba(255,255,255,0.22)', 1, (f) => styleOf(f, 'ref', d.meta.confFloor))
      paint(paintFrames, 'ref', vocalColor, 1.7, (f) => styleOf(f, 'ref', d.meta.confFloor))
      drawnRef.current = saved
      ctx.fillStyle = vocalColor
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif'
      drawText(interpOn ? 'OFFLINE-STAB · A8-INTERP' : 'OFFLINE-STAB', 10, 14)
      if (octOn) { drawText(octTier ? 'OCT tier' : 'OCT', 10, 28) }
    }
    if (octOn && octDebug) {
      const drawTicks = (dbg: OctDebug | null, y: number): void => {
        if (!dbg) return
        const marks: [OctRunDebug[], string, number][] = [
          [dbg.kept, 'rgba(255,84,84,.95)', 12],
          [dbg.longFolded, C.creak, 9],
          [dbg.folded, C.voice, 6],
        ]
        for (const mark of marks) {
          ctx.fillStyle = mark[1]
          for (const r of mark[0]) {
            const x0 = Math.max(0, X(r.t0))
            const x1 = Math.min(W, X(r.t1))
            ctx.fillRect(x0, y - mark[2], Math.max(2, x1 - x0), mark[2])
          }
        }
      }
      drawTicks(octMainDebug, H - 14)
      if (a8On) drawTicks(octRawDebug, H - 28)
      const cnt = (dbg: OctDebug | null): string => dbg
        ? 'F' + dbg.folded.length + '/T' + dbg.longFolded.length + '/K' + dbg.kept.length : '—'
      ctx.fillStyle = C.text2
      ctx.font = '10px ui-monospace, Menlo, Consolas, monospace'
      drawText('OCT debug ' + cnt(octMainDebug) + ' · blue folded / violet tier / red kept', 10, 42)
      if (a8On) { drawText('raw ' + cnt(octRawDebug), 10, 56) }
    }
    if (rawOn && !clean) { paint(rfRaw, 'ref', C.ref, 1, (f) => styleOf(f, 'ref', d.meta.confFloor)) }
  }
  if (tMaxNow <= now + 0.5) {
    ctx.fillStyle = C.text2
    drawText('контур вперёд: жду 902', Math.max(8, W - 150), 12)
  }
  // Самодиагноз живого потока: кадры есть, но в окно не попали — почти всегда чужой клок
  // (так и было: кадры штамповались временем AudioContext вместо транспорта).
  if (d.meta.live === true && d.ref.length > 5
    && !d.ref.some((f) => f.f0Cents !== null && f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)) {
    ctx.fillStyle = C.text2
    drawText('кадры есть, но вне окна — клок', 10, H - 20)
  }
  // Диагностика для приёмки: видно, ЧЕЙ это конец — данных, окна или квантования.
  // В консоли: __pvizDraw · рядом __pvizFeed (движок эталона и голоса).
  if (typeof window !== 'undefined'
    && document.documentElement.dataset.s702 === 'on') {
    const confs = wideRef.filter((f) => f.f0Cents !== null).map((f) => f.conf).sort((a, b) => a - b)
    const med = confs.length > 0 ? confs[confs.length >> 1] : 0
    ;(window as unknown as Record<string, unknown>).__pvizDraw = {
      w0: +view.w0.toFixed(2), w1: +view.w1.toFixed(2), now: +now.toFixed(2),
      tMax: +tMaxNow.toFixed(2), endBranch: isEnd(now, tMaxNow),
      refFrames: wideRef.length, refVoiced: confs.length, refConfMed: +med.toFixed(2),
      confFloor: QUANT_PORT.confFloor,
      notesDrawn: notesOut.reduce((a, r) => a + r.notes.length, 0),
      dotsDrawn: notesOut.reduce((a, r) => a + r.dots.length, 0),
      byTrack: notesOut.map((r) => ({ t: r.track, n: r.notes.length, d: r.dots.length })),
    }
  }

  const times = d.ref.map((f) => f.tContent)
  const by = new Map(d.ref.map((f) => [f.tContent, f]))
  const ct = cursorTime(frameAt(times, by, now, sr, st), now, sr)
  const cx = X(ct)
  if (cx >= 0 && cx <= W) {
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 5])
    ctx.beginPath(); ctx.moveTo(cx, 4); ctx.lineTo(cx, H - 4); ctx.stroke(); ctx.setLineDash([])
    const vt = d.voice.map((f) => f.tContent)
    const vb = new Map(d.voice.map((f) => [f.tContent, f]))
    const nv = frameAt(vt, vb, now, sr, st)
    if (nv && nv.f0Cents !== null) {
      const y = Math.min(H - 2, Math.max(2, Y(nv.f0Cents)))
      ctx.save(); ctx.shadowColor = C.voice; ctx.shadowBlur = 10
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, y, 4.2, 0, 6.283); ctx.fill(); ctx.restore()
    }
    ctx.fillStyle = C.text2
    drawText(fmt(ct), Math.min(W - 34, cx + 6), 12)
  }
  if (hover) {
    const t = view.w0 + hover.x / W * (view.w1 - view.w0)
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(hover.x, 0); ctx.lineTo(hover.x, H); ctx.stroke()
    const r = frameAt(times, by, t, sr, st)
    const vt = d.voice.map((f) => f.tContent)
    const vb = new Map(d.voice.map((f) => [f.tContent, f]))
    const v = frameAt(vt, vb, t, sr, st)
    const lines = [
      `${fmt(t)}`,
      r && r.f0Cents !== null ? `эталон ${Math.round(r.f0Cents)}¢` : 'эталон: не сужу',
      v && v.f0Cents !== null ? `голос ${Math.round(v.f0Cents)}¢` : 'голос: нет',
    ]
    ctx.fillStyle = 'rgba(8,10,20,.85)'
    ctx.fillRect(Math.min(W - 110, hover.x + 8), 8, 104, 46)
    ctx.fillStyle = C.text2
    lines.forEach((l, i) => { drawText(l, Math.min(W - 106, hover.x + 12), 18 + i * 14) })
  }
  if (jitter?.current) {
    jitter.current.sample(cx, now, performance.now() - drawStart)
  }
  if (soloOn && typeof window !== 'undefined' && document.documentElement.dataset.s702 === 'on') {
    // CENTER-R42: ядра перепинены под СИНИЙ вокал. Запрещены оранжевый эталон,
    // красные debug-метки и оранжевые тики швов (seam).
    ;(window as unknown as Record<string, unknown>).__pvizSolo = soloPixelCounts(
      ctx,
      {
        vocal: [96, 165, 250], ref: [255, 176, 32],
        debug: [255, 84, 84], seam: [255, 140, 0],
      },
      { line: a8RawSmoothed.some((f) => f.f0Cents !== null), band: false },
      true,
      Math.max(1, Math.round(window.devicePixelRatio || 1)),
    )
  }
  // Никита 23.11: временный фидбэк загрузки офлайн-контура. Только в ?s702,
  // без текста — тонкая полоса по верхней кромке полотна. Не совпадает с
  // hue вокальной линии, чтобы pixel-зонд solo не считал её как вокал.
  if (clean && a8On && a8OfflineDiag) {
    const s = String(a8OfflineDiag.status ?? '')
    if (s !== 'ready' && s !== 'error') {
      const rawP = Number(a8OfflineDiag.progress ?? 0)
      const p = Number.isFinite(rawP) ? Math.max(0, Math.min(100, rawP)) : 0
      const w = p > 0 ? W * p / 100 : 26 + 10 * Math.sin(performance.now() / 180)
      ctx.save()
      ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(0, 0, W, 2)
      ctx.fillStyle = 'rgba(96,165,250,.35)'; ctx.fillRect(0, 0, Math.max(8, w), 2)
      ctx.restore()
    }
  }
}

interface Check { id: string; ok: boolean; nA?: boolean; detail: string }

function selfTest(
  p: { data: PitchVizData } | null, drawn: DrawnRecord, now: number, host: HTMLDivElement | null,
  noted: NoteDrawn[] = [], fixture = false,
): { pass: number; total: number; checks: Check[] } {
  const checks: Check[] = []
  const ok = (id: string, pass: boolean, detail: string): void => { checks.push({ id, ok: pass, detail }) }
  const na = (id: string, detail: string): void => { checks.push({ id, ok: true, nA: true, detail }) }
  if (!p) { na('all', 'данные не подключены'); return { pass: 0, total: 0, checks } }
  const d = p.data
  const sr = d.meta.sr
  const st = stepSec(d)
  // Шов у 902 ≠ «нет высоты». scream (316 шт.) и creak — это «высота есть, цель не та»:
  // внутри лежат кадры с conf 0.96 и +5887 ¢. Поэтому проверяем СТРУКТУРУ швов и то,
  // что ни одна плашка не натянута поверх шва (bug4-no-edge-over-seam ниже).
  // v1r3: причины шва — residue / mix / low-conf / depth / outlier / scream (scream в этих файлах = 0)
  const seamReasons = new Set(['no-ref', 'scream', 'creak', 'low-conf', 'octave',
    'residue', 'mix', 'depth', 'outlier'])
  const seamOk = d.seams.every((s, i) => {
    const r = (s as { reason?: string }).reason ?? ''
    return s.t1 > s.t0 && seamReasons.has(r) && (i === 0 || s.t0 >= d.seams[i - 1].t0)
  })
  const spanS = (d.ref.length > 0 ? d.ref[d.ref.length - 1].tContent : 0) / sr
  const seamShare = d.seams.reduce((a, s) => a + (s.t1 - s.t0), 0) / Math.max(1, spanS * sr)
  ok('seam-clock', seamOk, `швов ${d.seams.length}, ${(seamShare * 100).toFixed(1)} % времени, причины внятные`)
  ok('accept7-no-glue', drawn.edges.every((e) => e.t1 - e.t0 <= st * 1.5 + 1e-9), `рёбер ${drawn.edges.length}`)
  ok('bug4-no-edge-over-seam', drawn.edges.every((e) => !d.seams.some((s) => e.t0 < s.t1 / sr - 1e-9 && e.t1 > s.t0 / sr + 1e-9)), `швов ${d.seams.length}`)
  const ws = (['word', 'line', 'block'] as const).map((l) => {
    const w = windowFor(l, now, d)
    return { l, w, r: honestRange(d.ref.filter((f) => f.tContent / sr >= w[0] && f.tContent / sr <= w[1])) }
  })
  ok('accept11-windows', ws[0].w[0] !== ws[1].w[0] && ws[1].w[0] !== ws[2].w[0], JSON.stringify(ws.map((x) => x.w.map((v) => +v.toFixed(1)))))
  // Проверка «шкалы различны» имеет смысл только если данных хватает на три разных
  // окна. У короткой партии TON·LAB (5 с) все три уровня смотрят одно и то же —
  // это не дефект вида, поэтому n/a, а не ложный провал.
  const haveSpan = d.ref.length > 0 ? d.ref[d.ref.length - 1].tContent / sr : 0
  if (haveSpan < 12) { na('accept11-scales', `трасса ${haveSpan.toFixed(1)} с — короче трёх окон`) }
  else if (ws.filter((x) => x.r).length >= 2) {
    ok('accept11-scales',
      ws[0].r !== null && ws[1].r !== null && ws[2].r !== null && ws[0].r[0] !== ws[1].r[0] && ws[1].r[0] !== ws[2].r[0],
      'шкалы различны')
  } else { na('accept11-scales', 'пустые окна — n/a') }
  ok('accept9-nonum', !/\d+\s*%|точност|уровень/i.test(host?.textContent ?? ''), 'нет процентов/точности/уровней')
  const bs = billyState(d, now)
  ok('accept12-nopraise', bs.state === 'ref' || !/ровно|как надо|держи/i.test(bs.txt), bs.state)
  ok('praise-share', !/держ|вход ровно/i.test(bs.txt) || (bs.share < d.meta.draw.shareMax && bs.n >= d.meta.draw.nMin), `share=${bs.share.toFixed(2)} n=${bs.n}`)
  ok('accept13-scream', bs.state !== 'scream' || /не сужу/.test(bs.txt), bs.tag)
  ok('accept14-phrase-tied', /фразе \d:\d\d|Фраза \d:\d\d/.test(bs.txt) || /не сужу/.test(bs.txt), bs.txt.slice(0, 44))
  const vb = new Map(d.voice.map((f) => [f.tContent, f]))
  const badOct = drawn.voiceC.filter(([tc, c]) => {
    const v = vb.get(tc)
    return v && v.octUp && v.f0Cents !== null && Math.abs(c - v.f0Cents) > 1e-6
  })
  ok('accept10-oct-render', badOct.length === 0, `ложных транспозиций ${badOct.length}`)
  ok('uncertain-not-solid',
    drawn.runs.filter((r) => r.track === 'ref').every((r) => r.style !== 'solid'
      || r.frames.every((f) => f.source === 'ref' && !f.unconfirmed && f.conf >= d.meta.confFloor
        && (f.depth === null || f.depth < 0.5) && !f.residue && !f.creak)),
    'ref-runs')
  ok('no-local-lag', !/-\s*\d/.test(cursorTime.toString()), 'cursorTime без вычитаний')
  const band = drawn.edges.filter((e) => e.track === 'ref')
  if (band.length > 0) {
    const sh = band.filter((e) => {
      const dd = Math.abs(e.c1 - e.c0)
      return dd >= 10 && dd <= 100
    }).length / band.length
    ok('no-median-plateau', sh > 0, `доля 10–100¢ ${sh.toFixed(3)}`)
  } else { na('no-median-plateau', 'нет рёбер') }
  // ── проверки вида на нотах: N1–N6 + порт квантователя ──
  const toSeg2 = (fr: readonly (Frame | VoiceFrame)[]): SegFrame[] =>
    fr.map((f) => ({
      t: f.tContent / sr, cents: f.f0Cents, conf: f.conf,
      source: 'source' in f ? f.source : 'ref',
      unconfirmed: 'unconfirmed' in f ? f.unconfirmed : false,
      residue: 'residue' in f ? f.residue : false,
    }))
  const tMaxS = d.ref.length > 0 ? d.ref[d.ref.length - 1].tContent / sr : 0
  checks.push(...runNoteChecks(noted, toSeg2(d.ref), toSeg2(d.voice), now, tMaxS,
    [now - 4, now + 4], [now - 0.75, now + 0.75], !fixture))
  const pass = checks.filter((c) => c.ok && !c.nA).length
  return { pass, total: checks.length - checks.filter((c) => c.nA).length, checks }
}
