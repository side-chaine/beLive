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
const sr2 = (p: { data: PitchVizData }): number => p.data.meta.sr

export function PitchCanvas({ level, src, data, getNow, getDur, forceWindow, demoClock, onStatus }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const cvRef = useRef<HTMLCanvasElement | null>(null)
  const [payload, setPayload] = useState<{ data: PitchVizData; plaques: Plaque[] } | null>(data ? { data, plaques: [] } : null)
  const [load, setLoad] = useState<'idle' | 'loading' | 'error'>(data ? 'idle' : src ? 'loading' : 'idle')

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
  const dirtyRef = useRef(true)
  // Вертикальный диапазон держим с гистерезисом: иначе при каждом новом кадре
  // honestRange меняется на полутон, и всё полотно «дышит» — это и видно как дёрганье.
  const rangeHoldRef = useRef<{ lo: number; hi: number; since: number } | null>(null)
  const hatchRef = useRef<CanvasPattern | null>(null)
  const statusKeyRef = useRef('')
  const reducedRef = useRef(false)

  useEffect(() => { reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches }, [])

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
    const ctx = cv.getContext('2d')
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
      if (!p.data.units || p.data.units.words.length === 0) {
        extra.push({ kind: 'amber', text: 'чип «слово» = окно 1,5 с, не слово' })
      }
    }
    const bs = p ? billyState(p.data, nowRef.current) : null
    const badge = !p
      ? 'макет · данные не подключены'
      : p.data.meta.writer === 'bridge' && p.data.ref.length === 0
        ? `bridge · ${p.data.meta.bridge?.state ?? 'кадров нет'}`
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
      const ctx = cv.getContext('2d')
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
        drawnRef, notesRef.current, rawFlag, propsRef.current.getDur ? propsRef.current.getDur() : 0)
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
      if (document.documentElement.dataset.s702 === 'on') {
        w.__pviz = {
          selfTest: () => selfTest(payRef.current, drawnRef.current, nowRef.current, hostRef.current, notesRef.current, fixFlagRef.current),
          geometry: () => hostRef.current?.getBoundingClientRect().toJSON() ?? null,
        }
      } else {
        delete w.__pviz
      }
    }
    install()
    const mo = new MutationObserver(install)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-s702'] })
    return () => { mo.disconnect(); delete (window as unknown as Record<string, unknown>).__pviz }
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
      {load === 'loading' && <div className={styles.center}>загрузка контура…</div>}
      {load === 'error' && (
        <div className={styles.centerRed}>контур не загружен или не разобран — полотно пустое, это не поломка вида</div>
      )}
      {!payload && load === 'idle' && (
        <div className={styles.center}>здесь будет контур эталона и твой голос · данные не подключены</div>
      )}
      <div className={styles.plaques} aria-live="polite">
        {plaques.map((p) => <span key={p.text} className={p.kind === 'red' ? styles.plaqueRed : styles.plaque}>{p.text}</span>)}
      </div>
    </div>
  )
}

function draw(
  ctx: CanvasRenderingContext2D, W: number, H: number,
  p: { data: PitchVizData; plaques: Plaque[] } | null, view: View | null, now: number,
  hover: { x: number; y: number } | null, hatch: CanvasPattern | null,
  drawnRef: { current: DrawnRecord }, notesOut: NoteDrawn[], rawOn: boolean,
  dur = 0,
): void {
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
      ctx.fillText(noteOf(midi * 100), 4, y - 6)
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
    ctx.fillText(lblT, Math.min(W - 26, Math.max(2, x - 11)), H - 5)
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
  const rf = inWin(d.ref)
  const vf = inWin(d.voice)
  const fpp = (view.w1 - view.w0) / st / W
  // Если ВСЕ кадры эталона unconfirmed (legacy-экспорт), пунктир не различает ничего:
  // он одинаков у всех кадров и превращает контур в «пыль». Тогда рисуем линию,
  // а смысл «данные не подтверждены» несёт бейдж в шапке.
  const refAllUnknown = d.ref.length > 0 && d.ref.every((f) => f.unconfirmed || f.f0Cents === null)

  const paint = <T extends { tContent: number; f0Cents: number | null }>(
    frames: T[], track: 'ref' | 'voice', color: string, width: number,
    styleFn: (f: T) => Style,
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
      for (const [x, e] of cols) { ctx.fillRect(x, Y(e[1]), 1, Math.max(1, Y(e[0]) - Y(e[1]))) }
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
          ctx.stroke()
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
    for (const f of dots) {
      ctx.beginPath()
      ctx.arc(X(f.tContent / sr), Math.min(H - 2, Math.max(2, Y(f.f0Cents as number))), 2.4, 0, 6.283)
      ctx.fill()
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
  const bridgeDetail = d.meta.bridge?.detail
  if (d.ref.length === 0 && bridgeDetail) {
    ctx.fillStyle = C.text2
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
    ctx.fillText(bridgeDetail, 10, H / 2)
  }
  if (isEnd(now, tMaxNow)) {
    ctx.fillStyle = C.text2
    ctx.fillText('трек закончился — данных нет', 10, H / 2)
  } else {
    const spanSec = view.w1 - view.w0
    // Швы объявлены движком (902, maskId) ⇒ рисуем только их. Иначе шов был бы
    // нарисован дважды: из провалов buildNotes и из d.seams — двойная штриховка.
    const ownSeams = !!d.meta.maskId
    const clip: [number, number] = [view.w0, view.w1]
    paintNotes(ctx, { W, H, X, Y }, buildNotes(toSeg(wideRef)), C.ref, 'ref', ownSeams ? null : hatch, notesOut, spanSec, clip)
    if (wideVoice.length > 0) {
      paintNotes(ctx, { W, H, X, Y }, buildNotes(toSeg(wideVoice)), C.voice, 'voice', ownSeams ? null : hatch, notesOut, spanSec, clip)
    }
    if (rawOn) {
      paint(rf, 'ref', C.ref, 1, (f) => styleOf(f, 'ref', d.meta.confFloor))
      paint(vf, 'voice', C.voice, 1, (f) => voiceStyleOf(f as VoiceFrame, d.meta.confFloor))
    }
  }
  if (tMaxNow <= now + 0.5) {
    ctx.fillStyle = C.text2
    ctx.fillText('контур вперёд: жду 902', Math.max(8, W - 150), 12)
  }
  // Самодиагноз живого потока: кадры есть, но в окно не попали — почти всегда чужой клок
  // (так и было: кадры штамповались временем AudioContext вместо транспорта).
  if (d.meta.live === true && d.ref.length > 5
    && !d.ref.some((f) => f.f0Cents !== null && f.tContent / sr >= view.w0 && f.tContent / sr <= view.w1)) {
    ctx.fillStyle = C.text2
    ctx.fillText('кадры есть, но вне окна — клок', 10, H - 20)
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
    ctx.fillText(fmt(ct), Math.min(W - 34, cx + 6), 12)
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
    lines.forEach((l, i) => { ctx.fillText(l, Math.min(W - 106, hover.x + 12), 18 + i * 14) })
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
