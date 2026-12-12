// Пич_Визуал · right half of the rehearsal screen.
// Разметка границ: слева половина ровно 50 % — плашка с текстом (RehearsalLyrics),
// справа половина ровно 50 % — питч (сверху) и ИИ-коуч Билли (снизу).
// Всё содержимое здесь ПОКА статичное: это макет, живых кнопок нет.
import { useEffect, useState } from 'react'
import styles from './RehearsalRail.module.css'
import { PitchCanvas, type PitchVizStatus } from './pitchviz/PitchCanvas'
import type { ZoomLevel } from './pitchviz/contract'
import { useAudioStore } from '../stores/audio.store'
import { usePlateStore } from '../stores/plate.store'
import { useLivePitchFeed } from './pitchviz/useLivePitchFeed'
import { PitchFullscreen } from './pitchviz/PitchFullscreen'
import { perfLayout } from '../sandbox702/pitchline/perf-probe'
import { type F1ReferenceInput } from '../sandbox702/pitchline/f1-source'
import { useF1Precompute } from '../sandbox702/pitchline/f1-precompute.service'
import { useTrackStore } from '../stores/track.store'
import { DEV_DIAGNOSTICS, diagnosticHas, diagnosticParam, diagnosticValue } from '../sandbox702/pitchline/dev-diagnostics'

export interface TrackUrlsReady {
  trackId: string
  generation: number
  instrumentalUrl: string | null
  vocalsUrl: string | null
}

function readTrackUrlsReady(): TrackUrlsReady | null {
  if (typeof window === 'undefined') return null
  const ready = (window as any).__belive?.trackUrlsReady as TrackUrlsReady | null | undefined
  if (!ready || typeof ready.trackId !== 'string' || typeof ready.generation !== 'number') return null
  return ready
}

export function useActiveVocalsUrl(trackId: string): string | null {
  const [ready, setReady] = useState<TrackUrlsReady | null>(() => readTrackUrlsReady())

  useEffect(() => {
    const accept = (next: TrackUrlsReady | null): void => {
      if (!next || next.trackId !== trackId) return
      if (typeof next.vocalsUrl !== 'string' || next.vocalsUrl.length === 0) return
      setReady((prev) => {
        if (!prev || prev.trackId !== next.trackId) return next
        if (prev.generation > next.generation) return prev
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
  const active = !!trackId && !!activeVocalsUrl && pre.trackId === trackId && pre.generation > 0

  return {
    f1Reference: active ? pre.reference : null,
    f1Loading: active && pre.status === 'loading',
    f1Error: active ? pre.error : null,
    f1Progress: active ? pre.progress : 0,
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
  // Обзор всей партии: нужен, чтобы видеть рисунок на расстоянии и калибровать движок.
  const [wholeSong, setWholeSong] = useState(false)
  const [practiceFullscreen, setPracticeFullscreen] = useState(false)

  // Данные: живой питч из того же стора, что питает Док (вокальный тап стема).
  // Чужой файл (BTH-экспорт) больше НЕ подставляется по умолчанию — именно он рисовал
  // пение другой песни в конце трека владельца. Файл остаётся только по явному ?pvizSrc=.
  const q = new URLSearchParams(window.location.search)
  const live = useLivePitchFeed()
  const trackId = useTrackStore((s) => s.currentTrack?.id ?? '')
  const activeVocalsUrl = useActiveVocalsUrl(trackId)
  const { f1Reference, f1Loading, f1Error, f1Progress } = useF1Reference(trackId, activeVocalsUrl)
  const src = diagnosticValue(DEV_DIAGNOSTICS, q, 'pvizSrc')
  // Явный источник (файл 902 или фикстура) главнее живого потока: иначе стор бриджа
  // молча перебивает то, что человек попросил открыть руками. Правило владельца:
  // никаких данных по умолчанию — значит и никакой подмены явного выбора.
  const explicit = !!src || diagnosticHas(DEV_DIAGNOSTICS, q, 'pvizFix')
  // Время берём у ТРАНСПОРТА: V3StatePublisher тикает 60 Гц в useAudioStore.
  // На паузе время стоит — значит и полотно стоит. Демо-клок только по явному флагу.
  // Эталон партии из TON·LAB без живого голоса показываем демо-клоком: транспорт
  // стоит, а пролистать сыгранное надо — иначе полотно выглядело бы «мёртвым».
  const demo = diagnosticParam(DEV_DIAGNOSTICS, q, 'pvizDemo')
    || (live?.meta.tonRef === true && live.voice.length === 0)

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
            <button type="button" className={styles.zchip} onClick={() => { setWholeSong(true) }}
              title="Вся партия в одну ширину: рисунок на расстоянии, калибровка">весь трек</button>
          </div>
          <div className={styles.legend}>
            <span><i className={styles.swRef} />эталон</span>
            <span><i className={styles.swVoice} />твой голос</span>
            <span><i className={styles.swHatch} />не сужу</span>
          </div>
        </div>
        <div className={styles.plot}>
          <PitchCanvas
            level={level}
            src={src}
            data={explicit ? undefined : (live ?? undefined)}
            f1Reference={f1Reference}
            f1Loading={f1Loading}
            f1Error={f1Error}
            demoClock={demo}
            perfTag="compact"
            paused={wholeSong || practiceFullscreen}
            getNow={() => (window as any).__belive?.transport?.currentTime ?? useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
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
              onClick={() => { setPracticeFullscreen(true) }}>⛶</button>
          </div>
        </div>
        {wholeSong && (
          <PitchFullscreen
            data={live}
            f1Reference={f1Reference}
            f1Loading={f1Loading}
            f1Error={f1Error}
            getNow={() => (window as any).__belive?.transport?.currentTime ?? useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
            onClose={() => { setWholeSong(false) }}
            onFocus={() => { setWholeSong(false); setLevel('line') }}
          />
        )}
        {practiceFullscreen && (
          <PitchFullscreen
            data={live}
            f1Reference={f1Reference}
            f1Loading={f1Loading}
            f1Error={f1Error}
            getNow={() => (window as any).__belive?.transport?.currentTime ?? useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
            onClose={() => { setPracticeFullscreen(false) }}
            onFocus={() => { setPracticeFullscreen(false); setLevel('line') }}
            mode="practice"
            level={level}
            onLevel={setLevel}
          />
        )}
      </section>


    </aside>
  )
}
