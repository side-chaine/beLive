import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AiCoachPanel } from '../AiCoachPanel'
import { useAiCoachStore } from '../ai-coach.store'

describe('AiCoachPanel · HF2', () => {
  beforeEach(() => { useAiCoachStore.setState({ open: true, collapsed: false }) })
  afterEach(cleanup)

  it('Esc не сворачивает панель (document-listener удалён)', () => {
    render(<AiCoachPanel />)
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' })
    expect(useAiCoachStore.getState().collapsed).toBe(false)
  })

  it('шеврон по-прежнему сворачивает панель', () => {
    render(<AiCoachPanel />)
    const chevron = document.querySelector('[aria-label="Свернуть AI Coach"]')
    expect(chevron).not.toBeNull()
    fireEvent.click(chevron as Element)
    expect(useAiCoachStore.getState().collapsed).toBe(true)
  })
})
