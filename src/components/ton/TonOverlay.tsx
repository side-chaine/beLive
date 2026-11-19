// Пич_Визуал · оверлей ТОН·LAB (тон-генератор Гвен) поверх приложения.
// Пока это iframe на автономную страницу: её код не портируем, работает как есть.
// Позже переедет в React-компонент — контракт событий (noteEvents) уже описан в панели.
import { useEffect } from 'react'
import { parseTonRef, useTonStore } from '../../features/tone/ton.store'
import styles from './TonOverlay.module.css'

export function TonOverlay() {
  const open = useTonStore((s) => s.open)
  const close = useTonStore((s) => s.closeTon)
  const setRef = useTonStore((s) => s.setRef)

  // Мост TON·LAB → Пич: строка «→ в Пич» в панели присылает beLive.noteEvents@1.
  // Чужой или битый payload не пускаем: только схема + непустые notes.
  useEffect(() => {
    const onMsg = (e: MessageEvent): void => {
      const d = e.data as { type?: unknown; payload?: unknown } | null
      if (!d || typeof d !== 'object' || d.type !== 'beLive.noteEvents') { return }
      const ref = parseTonRef(d.payload)
      if (!ref) { return }
      setRef(ref)
      useTonStore.getState().closeTon()
    }
    window.addEventListener('message', onMsg)
    return () => { window.removeEventListener('message', onMsg) }
  }, [setRef])

  useEffect(() => {
    if (!open) { return }
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') { close() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [open, close])

  // отладочный крючок для приёмки (как __pviz): видно, что дошло от TON·LAB.
  // Ставим сразу, если песочница запрошена URL: слой 902 включает data-s702
  // позже, чем монтируется оверлей, и по атрибуту крючок бы не появился.
  useEffect(() => {
    if (typeof window === 'undefined') { return }
    const asked = new URLSearchParams(window.location.search).has('s702')
      || document.documentElement.dataset.s702 === 'on'
    if (!asked) { return }
    const w = window as unknown as Record<string, unknown>
    w.__ton = {
      ref: () => useTonStore.getState().ref,
      clear: () => setRef(null),
    }
  }, [setRef])

  if (!open) { return null }
  return (
    <div className={styles.backdrop} role="dialog" aria-label="Тон-генератор">
      <div className={styles.panel}>
        <div className={styles.bar}>
          <b className={styles.title}>Тон · генератор партий для проверки Пич</b>
          <span className={styles.hint}>Space сустейн · ↑↓ октава · ←→ транспон · Esc закрыть</span>
          <button type="button" className={styles.close} onClick={close} title="Закрыть">✕</button>
        </div>
        <iframe
          className={styles.frame}
          src={`${import.meta.env.BASE_URL}tone/tonlab.html`}
          title="TON·LAB"
        />
      </div>
    </div>
  )
}
