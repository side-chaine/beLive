import { describe, expect, it } from 'vitest'
import { smoothDisplayRows } from './a8-raw-source'

type Row = {
  timeSec: number
  midi: number | null
  midiF?: number
  depth: number
  amb: number
  octLifted?: boolean
}

const row = (midi: number | null, midiF?: number, octLifted = false): Row => ({
  timeSec: 0, midi, midiF: midiF ?? (midi === null ? undefined : midi), depth: 0, amb: 0, octLifted,
})

describe('a8 display smoothing', () => {
  it('removes short octave spikes from midiF but keeps raw midi', () => {
    const rows = [row(55), row(55), row(43), row(43), row(55), row(55)]
    const out = smoothDisplayRows(rows)
    expect(out.map(r => r.midi)).toEqual([55, 55, 43, 43, 55, 55])
    expect(out.slice(1, 5).map(r => Math.round(r.midiF as number))).toEqual([55, 55, 55, 55])
  })

  it('keeps explicitly lifted frames untouched', () => {
    const rows = [row(79), row(67, 67, true), row(67, 67, true), row(79)]
    const out = smoothDisplayRows(rows)
    expect(out.map(r => r.midiF)).toEqual([79, 67, 67, 79])
  })

  it('does not invent pitch in gaps', () => {
    const rows = [row(55), row(null), row(55)]
    const out = smoothDisplayRows(rows)
    expect(out[1].midiF).toBeUndefined()
  })
})
