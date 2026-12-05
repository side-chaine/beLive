// Пич_Визуал · right half of the rehearsal screen.
// Разметка границ: слева половина ровно 50 % — плашка с текстом (RehearsalLyrics),
// справа половина ровно 50 % — питч (сверху) и ИИ-коуч Билли (снизу).
// Всё содержимое здесь ПОКА статичное: это макет, живых кнопок нет.
import { useEffect, useState } from 'react'
import styles from './RehearsalRail.module.css'
import { PitchCanvas, type PitchVizStatus } from './pitchviz/PitchCanvas'
import type { ZoomLevel } from './pitchviz/contract'
import { useAudioStore } from '../stores/audio.store'
import { useLivePitchFeed } from './pitchviz/useLivePitchFeed'
import { PitchFullscreen } from './pitchviz/PitchFullscreen'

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

    const apply = () => {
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

    apply()
    const ro = new ResizeObserver(apply)
    ;[document.querySelector('[data-wagon-train-wrapper]'), document.querySelector('[data-bl-deck]')]
      .forEach((el) => { if (el) {ro.observe(el)} })
    const mo = new MutationObserver(apply)
    mo.observe(html, { attributes: true, attributeFilter: ['style'] })
    window.addEventListener('resize', apply)

    return () => {
      ro.disconnect()
      mo.disconnect()
      window.removeEventListener('resize', apply)
      html.style.removeProperty('--pviz-col-top')
      html.style.removeProperty('--pviz-col-bot')
    }
  }, [])
}

export function RehearsalRail() {
  useColumnMetrics()

  const [level, setLevel] = useState<ZoomLevel>('line')
  const [status, setStatus] = useState<PitchVizStatus | null>(null)
  // Обзор всей партии: нужен, чтобы видеть рисунок на расстоянии и калибровать движок.
  const [wholeSong, setWholeSong] = useState(false)

  // Данные: живой питч из того же стора, что питает Док (вокальный тап стема).
  // Чужой файл (BTH-экспорт) больше НЕ подставляется по умолчанию — именно он рисовал
  // пение другой песни в конце трека владельца. Файл остаётся только по явному ?pvizSrc=.
  const q = new URLSearchParams(window.location.search)
  const live = useLivePitchFeed()
  const src = q.get('pvizSrc') ?? undefined
  // Явный источник (файл 902 или фикстура) главнее живого потока: иначе стор бриджа
  // молча перебивает то, что человек попросил открыть руками. Правило владельца:
  // никаких данных по умолчанию — значит и никакой подмены явного выбора.
  const explicit = !!src || q.has('pvizFix')
  // Время берём у ТРАНСПОРТА: V3StatePublisher тикает 60 Гц в useAudioStore.
  // На паузе время стоит — значит и полотно стоит. Демо-клок только по явному флагу.
  // Эталон партии из TON·LAB без живого голоса показываем демо-клоком: транспорт
  // стоит, а пролистать сыгранное надо — иначе полотно выглядело бы «мёртвым».
  const demo = q.get('pvizDemo') === '1'
    || (live?.meta.tonRef === true && live.voice.length === 0)

  return (
    <aside className={styles.rail} data-rail="pitch-billy">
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
            demoClock={demo}
            getNow={() => useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
            onStatus={setStatus}
          />
          <div className={styles.zoomFloat} aria-label="Пич: zoom">
            <button type="button" aria-label="Приблизить"
              onClick={() => { setLevel(level === 'block' ? 'line' : 'word') }}>+</button>
            <button type="button" aria-label="Отдалить"
              onClick={() => { setLevel(level === 'word' ? 'line' : 'block') }}>−</button>
          </div>
        </div>
        {wholeSong && (
          <PitchFullscreen
            data={live}
            getNow={() => useAudioStore.getState().currentTime}
            getDur={() => useAudioStore.getState().duration}
            onClose={() => { setWholeSong(false) }}
            onFocus={() => { setWholeSong(false); setLevel('line') }}
          />
        )}
      </section>


    </aside>
  )
}
