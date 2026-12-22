import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useExplicitPayload } from '../../RehearsalRail'

function deferredJson() {
  let resolve!: (v: unknown) => void
  const promise = new Promise<any>((r) => { resolve = r })
  return { promise, resolve }
}

type Deferred = ReturnType<typeof deferredJson>
const calls: Array<{ url: string; d: Deferred }> = []

const fetchMock = vi.fn((url: string) => {
  const d = deferredJson()
  calls.push({ url, d })
  return Promise.resolve({ json: () => d.promise })
})

const rawPayload = (tag: string) => ({ meta: { source: tag }, reference: [{ t: 0, cents: 100 }] })

const realFetch = globalThis.fetch

beforeEach(() => {
  calls.length = 0
  fetchMock.mockClear()
  globalThis.fetch = fetchMock as unknown as typeof fetch
})

afterEach(() => {
  globalThis.fetch = realFetch
})

describe('T5.1 explicit loader · loadEpoch', () => {
  it('A then B: a late A answer is rejected', async () => {
    const { result, rerender } = renderHook(
      ({ src }: { src: string | undefined }) => useExplicitPayload(src, false),
      { initialProps: { src: 'A' as string | undefined } },
    )
    await waitFor(() => expect(calls.length).toBe(1))
    expect(calls[0].url).toBe('A')
    rerender({ src: 'B' })
    await waitFor(() => expect(calls.length).toBe(2))
    expect(calls[1].url).toBe('B')
    await act(async () => { calls[1].d.resolve(rawPayload('B')) })
    await waitFor(() => expect(result.current.payload?.data.meta.stemSha).toBe('B'))
    await act(async () => { calls[0].d.resolve(rawPayload('A')) })
    expect(result.current.payload?.data.meta.stemSha).toBe('B')
  })

  it('B is accepted', async () => {
    const { result } = renderHook(() => useExplicitPayload('B', false))
    await waitFor(() => expect(calls.length).toBe(1))
    await act(async () => { calls[0].d.resolve(rawPayload('B')) })
    await waitFor(() => expect(result.current.payload?.data.meta.stemSha).toBe('B'))
    expect(result.current.load).toBe('idle')
  })

  it('src=null clears immediately', async () => {
    const { result, rerender } = renderHook(
      ({ src }: { src: string | undefined }) => useExplicitPayload(src, false),
      { initialProps: { src: 'B' as string | undefined } },
    )
    await waitFor(() => expect(calls.length).toBe(1))
    await act(async () => { calls[0].d.resolve(rawPayload('B')) })
    await waitFor(() => expect(result.current.payload).not.toBeNull())
    rerender({ src: undefined })
    expect(result.current.payload).toBeNull()
  })

  it('old payload is unavailable immediately after src change', async () => {
    const { result, rerender } = renderHook(
      ({ src }: { src: string | undefined }) => useExplicitPayload(src, false),
      { initialProps: { src: 'A' as string | undefined } },
    )
    await waitFor(() => expect(calls.length).toBe(1))
    await act(async () => { calls[0].d.resolve(rawPayload('A')) })
    await waitFor(() => expect(result.current.payload?.data.meta.stemSha).toBe('A'))
    rerender({ src: 'B' })
    // без ожидания эффекта/ответа B
    expect(result.current.payload).toBeNull()
  })

  it('src=null hides the payload at render level', async () => {
    const { result, rerender } = renderHook(
      ({ src }: { src: string | undefined }) => useExplicitPayload(src, false),
      { initialProps: { src: 'A' as string | undefined } },
    )
    await waitFor(() => expect(calls.length).toBe(1))
    await act(async () => { calls[0].d.resolve(rawPayload('A')) })
    await waitFor(() => expect(result.current.payload).not.toBeNull())
    rerender({ src: undefined })
    expect(result.current.payload).toBeNull()
  })

  it('A -> B -> A: the first A answer cannot override the second A', async () => {
    const { result, rerender } = renderHook(
      ({ src }: { src: string | undefined }) => useExplicitPayload(src, false),
      { initialProps: { src: 'A' as string | undefined } },
    )
    await waitFor(() => expect(calls.length).toBe(1))
    rerender({ src: 'B' })
    await waitFor(() => expect(calls.length).toBe(2))
    rerender({ src: 'A' })
    await waitFor(() => expect(calls.length).toBe(3))
    await act(async () => { calls[2].d.resolve(rawPayload('A2')) })
    await waitFor(() => expect(result.current.payload?.data.meta.stemSha).toBe('A2'))
    await act(async () => { calls[0].d.resolve(rawPayload('A1')) })
    expect(result.current.payload?.data.meta.stemSha).toBe('A2')
  })

  it('old A does not reappear on A -> B -> A before the new A resolves', async () => {
    const { result, rerender } = renderHook(({ src }) => useExplicitPayload(src, false), { initialProps: { src: 'A' as string | undefined } })
    await waitFor(() => expect(calls.length).toBe(1))
    await act(async () => { calls[0].d.resolve(rawPayload('A1')) })
    await waitFor(() => expect(result.current.payload?.data.meta.stemSha).toBe('A1'))
    rerender({ src: 'B' })
    await waitFor(() => expect(calls.length).toBe(2))
    rerender({ src: 'A' })
    await waitFor(() => expect(calls.length).toBe(3))
    // второй A ещё не ответил: старый A1 не должен быть доступен
    expect(result.current.payload).toBeNull()
  })

  it('the first A cannot be accepted as the second A result', async () => {
    const { result, rerender } = renderHook(({ src }) => useExplicitPayload(src, false), { initialProps: { src: 'A' as string | undefined } })
    await waitFor(() => expect(calls.length).toBe(1))
    rerender({ src: 'B' })
    await waitFor(() => expect(calls.length).toBe(2))
    rerender({ src: 'A' })
    await waitFor(() => expect(calls.length).toBe(3))
    await act(async () => { calls[0].d.resolve(rawPayload('A1')) })
    expect(result.current.payload).toBeNull()
    await act(async () => { calls[2].d.resolve(rawPayload('A2')) })
    await waitFor(() => expect(result.current.payload?.data.meta.stemSha).toBe('A2'))
  })
})
