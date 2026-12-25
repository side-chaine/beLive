// Пич_Визуал · right half of the rehearsal screen.
// Разметка границ: слева половина ровно 50 % — плашка с текстом (RehearsalLyrics),
// справа половина ровно 50 % — питч (сверху) и ИИ-коуч Билли (снизу).
// Всё содержимое здесь ПОКА статичное: это макет, живых кнопок нет.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import styles from './RehearsalRail.module.css'
import { PitchCanvas, type PitchVizStatus } from './pitchviz/PitchCanvas'
import type { Frame, PresentationMode, TemporalCompatibility, VoiceFrame, ZoomLevel } from './pitchviz/contract'
import { adaptPayload, type PitchVizData, type Plaque } from './pitchviz/contract'
import { makeFixture } from './pitchviz/fixtures'
import { useAudioStore } from '../stores/audio.store'
import { usePlateStore } from '../stores/plate.store'
import { useLivePitchFeed } from './pitchviz/useLivePitchFeed'
import { PitchFullscreen } from './pitchviz/PitchFullscreen'
import { createSessionViewport, type SessionViewport } from './pitchviz/session-viewport'
import { perfLayout } from '../sandbox702/pitchline/perf-probe'
import { type F1ReferenceInput } from '../sandbox702/pitchline/f1-source'
import { useF1Precompute } from '../sandbox702/pitchline/f1-precompute.service'
import { useScaleLadderView } from './pitchviz/useScaleLadderView'
import { useTrackStore } from '../stores/track.store'
import { DEV_DIAGNOSTICS, diagnosticHas, diagnosticParam, diagnosticValue } from '../sandbox702/pitchline/dev-diagnostics'

export interface TrackUrlsReady {
  trackId: string
  generation: number
  instrumentalUrl: string | null
  vocalsUrl: string | null
}

export type { PresentationMode, TemporalCompatibility }

/**
 * T2.3: единственное место решения «что показать» — эталон, голос, оба или пусто.
 * Чистая функция: данные о готовности приходят снаружи, сама она ничего не читает.
 */
export function resolvePresentation(input: {
  referenceReady: boolean
  referenceFailed: boolean
  voiceReady: boolean
  voiceFailed: boolean
  temporalCompatibility: TemporalCompatibility
  splitExplicit?: boolean
}): PresentationMode {
  const ref = input.referenceReady ? 'ready' : input.referenceFailed ? 'failed' : 'missing'
  const voice = input.voiceReady ? 'ready' : input.voiceFailed ? 'failed' : 'missing'
  if (ref === 'ready' && voice === 'ready') return input.splitExplicit === true ? 'split' : 'shared'
  if (ref === 'ready') return 'reference-only'
  if (voice === 'ready') return 'voice-only'
  return 'empty'
}

export type PitchSurface = 'compact' | 'wholeSong' | 'practiceFullscreen'

/** T3.1: ровно одна активная поверхность. latest explicit user action wins;
 *  при неустановимом порядке — безопасный fallback в compact. */
export function normalizeSurface(input: {
  wholeSong: boolean
  practiceFullscreen: boolean
  lastExplicit: PitchSurface | null
}): PitchSurface {
  if (!input.wholeSong && !input.practiceFullscreen) return 'compact'
  if (input.wholeSong && !input.practiceFullscreen) return 'wholeSong'
  if (!input.wholeSong && input.practiceFullscreen) return 'practiceFullscreen'
  return input.lastExplicit === 'wholeSong' || input.lastExplicit === 'practiceFullscreen'
    ? input.lastExplicit
    : 'compact'
}

type PresentationLayers = {
  ref: Frame[]
  voice: VoiceFrame[]
  presentation?: { ref: Frame[]; voice: VoiceFrame[] }
}

/** T2.4 fix: readiness считается по тем же слоям, что рисует Canvas.
 *  presentation, если существует, — единственный источник истины (даже пустой). */
export function presentationFromData(input: {
  live: PresentationLayers | null
  f1Reference: F1ReferenceInput | null
  f1Error: string | null
  temporalCompatibility: TemporalCompatibility
  explicitReferenceReady?: boolean
  splitExplicit?: boolean
}): PresentationMode {
  const pRef = input.live?.presentation?.ref ?? input.live?.ref ?? []
  const pVoice = input.live?.presentation?.voice ?? input.live?.voice ?? []
  return resolvePresentation({
    referenceReady: input.explicitReferenceReady === true || input.f1Reference !== null || pRef.length > 0,
    referenceFailed: !!input.f1Error && input.f1Reference === null,
    voiceReady: pVoice.length > 0,
    voiceFailed: false,
    temporalCompatibility: input.temporalCompatibility,
    splitExplicit: input.splitExplicit,
  })
}

/** C-01: explicit → valid F1 → permitted fallback → none.
 *  Explicit status участвует; explicit error терминален (без F1/live). */
export function referenceArbitration(input: {
  explicitSelected: boolean
  explicitStatus: 'idle' | 'loading' | 'error'
  explicitReady: boolean
  f1Ready: boolean
}): { allowF1: boolean; referenceReady: boolean } {
  if (input.explicitSelected) {
    if (input.explicitStatus === 'error') return { allowF1: false, referenceReady: false }
    if (input.explicitReady) return { allowF1: false, referenceReady: true }
    return { allowF1: false, referenceReady: false }
  }
  return { allowF1: true, referenceReady: input.f1Ready }
}

function readTrackUrlsReady(): TrackUrlsReady | null {
  if (typeof window === 'undefined') return null
  const ready = (window as unknown as { __belive?: { trackUrlsReady?: TrackUrlsReady | null } }).__belive?.trackUrlsReady
  if (!ready || typeof ready.trackId !== 'string' || typeof ready.generation !== 'number') return null
  return ready
}

export function useActiveVocalsUrl(trackId: string): string | null {
  const [ready, setReady] = useState<TrackUrlsReady | null>(() => readTrackUrlsReady())

  useEffect(() => {
    const accept = (next: TrackUrlsReady | null): void => {
      if (!next || next.trackId !== trackId) return
      setReady((prev) => {
        if (prev && prev.trackId === next.trackId && prev.generation > next.generation) return prev
        if (typeof next.vocalsUrl !== 'string' || next.vocalsUrl.length === 0) return next
        if (!prev || prev.trackId !== next.trackId) return next
        if (prev.generation === next.generation && prev.vocalsUrl === next.vocalsUrl) return prev
        return next
      })
    }
    accept(readTrackUrlsReady())
    const onReady = (event: Event): void => {
      accept((event as CustomEvent<TrackUrlsReady>).detail)
    }
    window.addEventListener('belive:track-urls-ready', onReady)
    return () => window.removeEventListener('belive:track-urls-ready', onReady)
  }, [trackId])

  if (!ready || ready.trackId !== trackId) return null
  return typeof ready.vocalsUrl === 'string' && ready.vocalsUrl.length > 0 ? ready.vocalsUrl : null
}

export function useF1Reference(
  trackId: string,
  activeVocalsUrl: string | null,
): { f1Reference: F1ReferenceInput | null; f1Loading: boolean; f1Error: string | null; f1Progress: number } {
  const pre = useF1Precompute()
  const currentGeneration = readTrackUrlsReady()?.generation
  const identityUrlOk = pre.reference ? pre.reference.identity.url === activeVocalsUrl : true
  const generationOk = currentGeneration === undefined ? pre.generation > 0 : pre.generation === currentGeneration
  const active = !!trackId && !!activeVocalsUrl && pre.trackId === trackId && pre.generation > 0 && generationOk && identityUrlOk

  return {
    f1Reference: active ? pre.reference : null,
    f1Loading: active && pre.status === 'loading',
    f1Error: active ? pre.error : null,
    f1Progress: active ? pre.progress : 0,
  }
}

function makeFixturePayload(): { data: PitchVizData; plaques: Plaque[] } {
  const fx = makeFixture()
  const toFrame = (s: { t: number; cents: number | null; conf: number; source?: string; unconfirmed?: boolean }): Frame => ({
    tContent: Math.round(s.t * 44100), f0Cents: s.cents, source: s.cents === null ? 'none' : 'ref',
    unconfirmed: s.unconfirmed === true, conf: s.conf, depth: null, rms: 0,
    octUp: false, kStar: null, vetoReason: s.cents === null ? 'no-ref' : null, creak: false, residue: false,
  })
  return {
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
  }
}

/** T5.1: explicit loader живёт в session owner. loadEpoch инвалидирует старые ответы. */
export function useExplicitPayload(src: string | undefined, fixFlag: boolean): {
  payload: { data: PitchVizData; plaques: Plaque[] } | null
  load: 'idle' | 'loading' | 'error'
} {
  const key = src ?? (fixFlag ? '__fixture__' : null)
  // Committed request identity: обновляется ТОЛЬКО в layout-эффекте (после commit),
  // поэтому отброшенный concurrent render не может её изменить.
  const requestIdRef = useRef(0)
  const committedRequestRef = useRef(0)
  const [entry, setEntry] = useState<{ requestId: number; key: string | null; payload: { data: PitchVizData; plaques: Plaque[] } | null }>(
    { requestId: 0, key: null, payload: null },
  )
  const [load, setLoad] = useState<'idle' | 'loading' | 'error'>('idle')
  const epochRef = useRef(0)
  useLayoutEffect(() => {
    requestIdRef.current += 1
    committedRequestRef.current = requestIdRef.current
  }, [key])
  useEffect(() => {
    const requestId = requestIdRef.current
    const epoch = ++epochRef.current
    if (key === null) { setEntry({ requestId, key: null, payload: null }); setLoad('idle'); return }
    setEntry({ requestId, key, payload: null })
    if (key === '__fixture__') { setEntry({ requestId, key, payload: makeFixturePayload() }); setLoad('idle'); return }
    const ac = new AbortController()
    setLoad('loading')
    fetch(src as string, { signal: ac.signal })
      .then((r) => r.json())
      .then((j: unknown) => {
        if (epoch !== epochRef.current || requestId !== requestIdRef.current) return
        const p = adaptPayload(j)
        if (!p) { setLoad('error'); return }
        setEntry({ requestId, key, payload: p }); setLoad('idle')
      })
      .catch(() => { if (epoch === epochRef.current && !ac.signal.aborted) setLoad('error') })
    return () => ac.abort()
  }, [key])
  return {
    payload: entry.key === key && entry.requestId === committedRequestRef.current ? entry.payload : null,
    load,
  }
}

/** T4.3: одна resolved Reference-модель для всех поверхностей. */
export function surfaceModels(input: {
  explicit: boolean
  explicitPayload: { data: PitchVizData; plaques: Plaque[] } | null
  live: PitchVizData | null
}): {
  compact: { explicitPayload?: { data: PitchVizData; plaques: Plaque[] } | null; data?: PitchVizData }
  fullscreen: { explicitPayload?: { data: PitchVizData; plaques: Plaque[] } | null; data?: PitchVizData }
} {
  const resolved = input.explicit ? input.explicitPayload : undefined
  const data = input.explicit ? undefined : (input.live ?? undefined)
  return {
    compact: { explicitPayload: resolved, data },
    fullscreen: { explicitPayload: resolved, data },
  }
}

export interface SessionPitchModelInput {
  explicit: boolean
  explicitPayload: { data: PitchVizData; plaques: Plaque[] } | null
  explicitLoad: 'idle' | 'loading' | 'error'
  live: PitchVizData | null
  f1Reference: F1ReferenceInput | null
  f1Error: string | null
  temporalCompatibility: TemporalCompatibility
  splitExplicit?: boolean
}

export interface SurfacePitchModel {
  explicitPayload?: { data: PitchVizData; plaques: Plaque[] } | null
  data?: PitchVizData
  f1Reference: F1ReferenceInput | null
  f1Error: string | null
  presentationMode: PresentationMode
}

/** C-01 closure: арбитраж + presentation + surface в одной точке, без дрейфа между компонентом и тестом. */
export function sessionPitchModel(input: SessionPitchModelInput): { compact: SurfacePitchModel; fullscreen: SurfacePitchModel } {
  const arb = referenceArbitration({
    explicitSelected: input.explicit,
    explicitStatus: input.explicitLoad,
    // null и undefined одинаково означают «нет payload»
    explicitReady: input.explicitPayload != null,
    f1Ready: input.f1Reference !== null,
  })
  const f1ForCanvas = arb.allowF1 ? input.f1Reference : null
  const f1Error = arb.allowF1 ? input.f1Error : null
  const presentationMode = presentationFromData({
    live: input.live,
    f1Reference: f1ForCanvas,
    f1Error,
    temporalCompatibility: input.temporalCompatibility,
    explicitReferenceReady: arb.referenceReady,
    splitExplicit: input.splitExplicit,
  })
  const base = surfaceModels({ explicit: input.explicit, explicitPayload: input.explicitPayload, live: input.live })
  return {
    compact: { ...base.compact, f1Reference: f1ForCanvas, f1Error, presentationMode },
    fullscreen: { ...base.fullscreen, f1Reference: f1ForCanvas, f1Error, presentationMode },
  }
}

// Геометрия правой колонки = РОВНО прямоугольник плашки:
//   верх = низ ряда вагонов (или низ шапки, если вагонов нет),
//   низ  = верх Дока.
// Меряем живые элементы, а не угадываем по переменным: --wagon-train-height
// иногда пустая строка, и calc() с ней молча отбрасывается.
function useColumnMetrics() {
  useEffect(() => {
    const html = document.documentElement
    const px = (v: string) => {
      const n = parseFloat(v)
      return Number.isFinite(n) ? n : 0
    }

    let lastTop = -1
    let lastBot = -1
    let scheduled = 0
    let lastRun = 0

    const apply = () => {
      perfLayout()
      const cs = getComputedStyle(html)
      const headerH = px(cs.getPropertyValue('--react-header-height')) || 54
      const wagonEl = document.querySelector('[data-wagon-train-wrapper]') as HTMLElement | null
      const wagonH = wagonEl && wagonEl.offsetHeight > 0
        ? wagonEl.offsetHeight
        : px(cs.getPropertyValue('--wagon-train-height'))
      const top = headerH + wagonH

      const deckEl = document.querySelector('[data-bl-deck]') as HTMLElement | null
      const bottom = deckEl
        ? deckEl.getBoundingClientRect().top
        : window.innerHeight - (px(cs.getPropertyValue('--bl-deck-height')) || 76)

      // защита от самотриггера: MutationObserver на style реагирует и на наши же
      // записи — без сравнения получается бесконечный цикл
      const t = Math.round(top)
      const b = Math.round(bottom)
      if (t !== lastTop) {lastTop = t; html.style.setProperty('--pviz-col-top', `${t}px`)}
      if (b !== lastBot) {lastBot = b; html.style.setProperty('--pviz-col-bot', `${b}px`)}
    }

    const schedule = () => {
      if (scheduled) { return }
      const wait = Math.max(0, 120 - (performance.now() - lastRun))
      scheduled = window.setTimeout(() => {
        scheduled = 0
        lastRun = performance.now()
        apply()
      }, wait)
    }

    apply()
    const ro = new ResizeObserver(apply)
    ;[document.querySelector('[data-wagon-train-wrapper]'), document.querySelector('[data-bl-deck]')]
      .forEach((el) => { if (el) {ro.observe(el)} })
    // stem-reactive пишет 12 CSS-переменных в <html style> каждый кадр.
    // Прямой apply на каждую запись давал принудительный layout раз в кадр.
    // Троттл 120 мс развязывает наблюдатель и запись, не меняя геометрию.
    const mo = new MutationObserver(schedule)
    mo.observe(html, { attributes: true, attributeFilter: ['style'] })
    window.addEventListener('resize', schedule)

    return () => {
      if (scheduled) { window.clearTimeout(scheduled) }
      ro.disconnect()
      mo.disconnect()
      window.removeEventListener('resize', schedule)
      html.style.removeProperty('--pviz-col-top')
      html.style.removeProperty('--pviz-col-bot')
    }
  }, [])
}

export function RehearsalRail() {
  useColumnMetrics()

  // MP-02: рейка живёт на той же стороне, что и область инструментов.
  // Позиция плашки — единственный источник истины о стороне.
  const platePosition = usePlateStore((s) => s.position)
  const toolSide = platePosition === 'right' ? 'left' : 'right'

  const [level, setLevel] = useState<ZoomLevel>('line')
  const [status, setStatus] = useState<PitchVizStatus | null>(null)
  // T4.1: один сессионный вьюпорт на весь рейл. Живёт вне React, создаётся один раз.
  const viewportRef = useRef<SessionViewport | null>(null)
  if (viewportRef.current === null) viewportRef.current = createSessionViewport()
  // Обзор всей партии: нужен, чтобы видеть рисунок на расстоянии и калибровать движок.
  // T3.1: ровно одна активная поверхность вместо двух независимых булевых.
  const [surface, setSurface] = useState<PitchSurface>('compact')
  const isPlaying = useAudioStore((s) => s.isPlaying)
  const lastExplicitRef = useRef<PitchSurface | null>(null)
  const openSurface = (s: PitchSurface): void => {
    lastExplicitRef.current = s
    setSurface(s)
    viewportRef.current?.requestMode(s === 'wholeSong' ? 'whole' : 'practice', level)
  }
  const closeSurface = (): void => {
    lastExplicitRef.current = 'compact'
    setSurface('compact')
    viewportRef.current?.requestMode('practice', level)
  }

  // Данные: живой питч из того же стора, что питает Док (вокальный тап стема).
  // Чужой файл (BTH-экспорт) больше НЕ подставляется по умолчанию — именно он рисовал
  // пение другой песни в конце трека владельца. Файл остаётся только по явному ?pvizSrc=.
  const q = new URLSearchParams(window.location.search)
  const live = useLivePitchFeed()
  const trackId = useTrackStore((s) => s.currentTrack?.id ?? '')
  const { enabled: ladderOn, toggle: toggleLadder, scale: ladderScale, ladderView } = useScaleLadderView()
  const trackGeneration = readTrackUrlsReady()?.generation ?? 0
  // Смена трека/сессии — полный сброс окна: чужие границы не наследуем.
  useEffect(() => { viewportRef.current?.reset() }, [trackId, trackGeneration])
  // C-05: pin не залипает — Play возвращает следование за курсором.
  useEffect(() => { if (isPlaying) { viewportRef.current?.clearPin() } }, [isPlaying])
  // Поверхность — ярлык вьюпорта; сам по себе он окно не сбрасывает.
  useEffect(() => { viewportRef.current?.setSurface(surface) }, [surface])
  const activeVocalsUrl = useActiveVocalsUrl(trackId)
  const { f1Reference, f1Loading, f1Error, f1Progress } = useF1Reference(trackId, activeVocalsUrl)
  const src = diagnosticValue(DEV_DIAGNOSTICS, q, 'pvizSrc')
  // Явный источник (файл 902 или фикстура) главнее живого потока: иначе стор бриджа
  // молча перебивает то, что человек попросил открыть руками. Правило владельца:
  // никаких данных по умолчанию — значит и никакой подмены явного выбора.
  const explicit = !!src || diagnosticHas(DEV_DIAGNOSTICS, q, 'pvizFix')
  const { payload: explicitPayload, load: explicitLoad } = useExplicitPayload(src, diagnosticHas(DEV_DIAGNOSTICS, q, 'pvizFix'))
  // Время берём у ТРАНСПОРТА: V3StatePublisher тикает 60 Гц в useAudioStore.
  // На паузе время стоит — значит и полотно стоит. Демо-клок только по явному флагу.
  // Эталон партии из TON·LAB без живого голоса показываем демо-клоком: транспорт
  // стоит, а пролистать сыгранное надо — иначе полотно выглядело бы «мёртвым».
  const demo = diagnosticParam(DEV_DIAGNOSTICS, q, 'pvizDemo')
    || (live?.meta.tonRef === true && live.voice.length === 0)

  // Temporal VERIFIED заблокирован до протокола (MTA §5). Единственный источник значения.
  const temporalCompatibility: TemporalCompatibility = 'PROVISIONAL'
  const models = sessionPitchModel({
    explicit, explicitPayload, explicitLoad, live, f1Reference, f1Error, temporalCompatibility,
    splitExplicit: q.has('pvizSplit'),
  })

  return (
    <aside className={styles.rail} data-rail="pitch-billy" data-tool-side={toolSide}>
      <div className={styles.boundary} aria-hidden />

      <section className={styles.pitch}>
        <div className={styles.head}>
          <span className={styles.title}>Питч</span>
          <span className={styles.badge}>{status ? status.badge : 'макет · данные не подключены'}</span>
          <div className={styles.zoom}>
            <button type="button" aria-pressed={level === 'word'}
              className={level === 'word' ? `${styles.zchip} ${styles.zchipOn}` : styles.zchip}
              onClick={() => { setLevel('word') }}>слово</button>
            <button type="button" aria-pressed={level === 'line'}
              className={level === 'line' ? `${styles.zchip} ${styles.zchipOn}` : styles.zchip}
              onClick={() => { setLevel('line') }}>строка</button>
            <button type="button" aria-pressed={level === 'block'}
              className={level === 'block' ? `${styles.zchip} ${styles.zchipOn}` : styles.zchip}
              onClick={() => { setLevel('block') }}>блок</button>
            <button type="button" className={styles.zchip} onClick={() => { openSurface('wholeSong') }}
              title="Вся партия в одну ширину: рисунок на расстоянии, калибровка">весь трек</button>
          </div>
          <div className={styles.legend}>
            <span><i className={styles.swRef} />эталон</span>
            <span><i className={styles.swVoice} />твой голос</span>
            <span><i className={styles.swHatch} />не сужу</span>
          </div>
        </div>
        <div className={styles.plot}>
          <button type="button" onClick={toggleLadder}
            title="Локальный прототип: ступени лада + мятно-синий контур (общий с Fullscreen)"
            style={{ position: 'absolute', top: 6, right: 44, zIndex: 3, background: ladderOn ? 'rgba(16,52,40,.92)' : 'rgba(14,18,26,.88)', color: ladderOn ? '#d8ffef' : 'rgba(238,242,247,.78)', border: ladderOn ? '1px solid rgba(110,231,183,.55)' : '1px solid rgba(255,255,255,.14)', borderRadius: 7, padding: '3px 8px', fontSize: 11, cursor: 'pointer' }}>
            Лад {ladderScale ? ladderScale.label : '—'}: {ladderOn ? 'вкл' : 'выкл'}
          </button>
          <PitchCanvas
            level={level}
            explicitPayload={models.compact.explicitPayload}
            data={models.compact.data}
            f1Reference={models.compact.f1Reference}
            f1Loading={f1Loading}
            f1Error={models.compact.f1Error}
            demoClock={demo}
            perfTag="compact"
            presentationMode={models.compact.presentationMode}
            viewport={viewportRef.current ?? undefined}
            paused={surface !== 'compact'}
            getNow={() => (window as unknown as { __belive?: { transport?: { currentTime?: number } } }).__belive?.transport?.currentTime ?? useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
            scaleLadder={ladderView}
            onStatus={setStatus}
          />
          {f1Loading && activeVocalsUrl && (
            <div className={styles.f1Progress} role="status" aria-live="polite">
              <span>Готовлю карту вокала</span>
              <span className={styles.f1ProgressTrack}>
                <span className={styles.f1ProgressFill} style={{ width: `${Math.round(f1Progress)}%` }} />
              </span>
            </div>
          )}
          <div className={styles.zoomFloat} aria-label="Пич: zoom">
            <button type="button" aria-label="Приблизить"
              onClick={() => { setLevel(level === 'block' ? 'line' : 'word') }}>+</button>
            <button type="button" aria-label="Отдалить"
              onClick={() => { setLevel(level === 'word' ? 'line' : 'block') }}>−</button>
            <button type="button" aria-label="Fullscreen PitchLine" title="Fullscreen PitchLine"
              onClick={() => { openSurface('practiceFullscreen') }}>⛶</button>
          </div>
        </div>
        {surface === 'wholeSong' && (
          <PitchFullscreen
            explicitPayload={models.fullscreen.explicitPayload}
            data={models.fullscreen.data ?? null}
            f1Reference={models.fullscreen.f1Reference}
            f1Loading={f1Loading}
            f1Error={models.fullscreen.f1Error}
            getNow={() => (window as unknown as { __belive?: { transport?: { currentTime?: number } } }).__belive?.transport?.currentTime ?? useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
            onClose={() => { closeSurface() }}
            presentationMode={models.fullscreen.presentationMode}
            viewport={viewportRef.current ?? undefined}
          />
        )}
        {surface === 'practiceFullscreen' && (
          <PitchFullscreen
            explicitPayload={models.fullscreen.explicitPayload}
            data={models.fullscreen.data ?? null}
            f1Reference={models.fullscreen.f1Reference}
            f1Loading={f1Loading}
            f1Error={models.fullscreen.f1Error}
            getNow={() => (window as unknown as { __belive?: { transport?: { currentTime?: number } } }).__belive?.transport?.currentTime ?? useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
            onClose={() => { closeSurface() }}
            mode="practice"
            level={level}
            onLevel={setLevel}
            presentationMode={models.fullscreen.presentationMode}
            viewport={viewportRef.current ?? undefined}
          />
        )}
      </section>


    </aside>
  )
}
