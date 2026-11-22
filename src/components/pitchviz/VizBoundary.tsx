// Пич_Визуал · предохранитель. Живой писатель (бридж 902) может отдать неполную meta,
// и любой такой сюрприз не имеет права утащить в чёрный экран всё приложение —
// именно это случилось 19.11 (TypeError: reading 'nMin' в billyState).
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { failed: boolean; msg: string }

export class VizBoundary extends Component<Props, State> {
  state: State = { failed: false, msg: '' }

  static getDerivedStateFromError(err: unknown): State {
    return { failed: true, msg: err instanceof Error ? err.message : String(err) }
  }

  componentDidCatch(err: Error, info: ErrorInfo): void {
    // честно в консоль: полотно упало, приложение живо
    console.error('[pviz] полотно упало, приложение продолжает работу:', err.message, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.failed) { return this.props.children }
    return (
      <div
        role="alert"
        data-pviz-failed="true"
        style={{ position: 'fixed', right: 12, top: 96, zIndex: 5, maxWidth: 420,
          padding: '10px 12px', borderRadius: 12, background: 'rgba(20,12,8,.95)',
          border: '1px solid rgba(255,140,0,.45)', color: '#ffe3ad',
          font: '12px/1.45 ui-sans-serif, system-ui, sans-serif' }}
      >
        <b>Пич не смог отрисоваться</b>
        <div style={{ opacity: .75, marginTop: 4 }}>{this.state.msg || 'неизвестная ошибка'}</div>
        <div style={{ opacity: .55, marginTop: 6 }}>
          Музыка и остальное приложение работают. Скажи 902 — это их данные или мой вид.
        </div>
      </div>
    )
  }
}
