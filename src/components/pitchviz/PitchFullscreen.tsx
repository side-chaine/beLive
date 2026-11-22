// Пич_Визуал · обзор на весь экран: вся картина партии в одну ширину.
// Смысл — увидеть рисунок сверху: где регистр ниже (речитатив), где выше (припев),
// и где движок вообще не судит. Это инструмент калибровки, не «ещё один график».
import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import styles from './PitchFullscreen.module.css'
import { PitchCanvas } from './PitchCanvas'
import type { PitchVizData } from './contract'

interface Props {
  data: PitchVizData | null
  getNow: () => number
  getDur: () => number
  onClose: () => void
  /** куда поставить фокус (переход в «строку» на этом времени) */
  onFocus: (t: number) => void
}

export function PitchFullscreen({ data, getNow, getDur, onClose, onFocus }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') { onClose() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Границы обзора: весь трек, если известна длительность, иначе весь накопленный контур.
  const span = useMemo((): [number, number] => {
    const sr = data?.meta.sr ?? 44100
    const frames = data?.ref ?? []
    const last = frames.length > 0 ? frames[frames.length - 1].tContent / sr : 0
    const dur = getDur()
    const t1 = Math.max(dur, last, 1)
    return [-0.3, t1 + 0.3]
  }, [data, getDur])

  const refCount = data?.ref.length ?? 0
  const voiced = data ? data.ref.filter((f) => f.f0Cents !== null).length : 0
  const liveOnly = data?.meta.live === true

  // Портал в body: у рейла стоит backdrop-filter, а он делает предка containing block
  // для position: fixed — без портала обзор сжимался до ширины колонки (934 px).
  const node = (
    <div className={styles.wrap} role="dialog" aria-label="Пич: весь трек">
      <div className={styles.head}>
        <b className={styles.title}>Пич · вся партия</b>
        <span className={styles.meta}>
          {voiced === 0 && liveOnly && refCount > 0
            ? 'считаю контур стема… пока идёт живой поток'
            : refCount > 0 ? `${voiced} озвученных из ${refCount} кадров` : 'кадров нет'}
          {liveOnly ? ' · живой поток' : ''}
        </span>
        <span className={styles.hint}>клик по полотну — фокус на этом месте · Esc закрыть</span>
        <button type="button" className={styles.close} onClick={onClose} title="Закрыть (Esc)">✕</button>
      </div>
      <div
        className={styles.body}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          const x = (e.clientX - box.left) / box.width
          const t = span[0] + x * (span[1] - span[0])
          onFocus(Math.max(0, t))
        }}
      >
        <PitchCanvas
          level="block"
          data={data ?? undefined}
          forceWindow={span}
          getNow={getNow}
          getDur={getDur}
        />
      </div>
      <div className={styles.foot}>
        {liveOnly
          ? 'вперёд данных нет: живой поток знает только то, что уже проиграно — предрасчёт контура у 902 (P1)'
          : 'полный контур: вся партия в одной ширине'}
      </div>
    </div>
  )
  return typeof document === 'undefined' ? node : createPortal(node, document.body)
}
