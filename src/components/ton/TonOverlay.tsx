// Пич_Визуал · оверлей ТОН·LAB (тон-генератор Гвен) поверх приложения.
// Пока это iframe на автономную страницу: её код не портируем, работает как есть.
// Позже переедет в React-компонент — контракт событий (noteEvents) уже описан в панели.
import { useEffect } from 'react'
import { useTonStore } from '../../features/tone/ton.store'
import styles from './TonOverlay.module.css'

export function TonOverlay() {
  const open = useTonStore((s) => s.open)
  const close = useTonStore((s) => s.closeTon)

  useEffect(() => {
    if (!open) { return }
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') { close() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [open, close])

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
