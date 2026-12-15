import { describe, expect, it } from 'vitest'
import { resolvePresentation, presentationFromData, type TemporalCompatibility } from '../../RehearsalRail'

function resolve(
  referenceReady: boolean,
  referenceFailed: boolean,
  voiceReady: boolean,
  voiceFailed: boolean,
  temporalCompatibility: TemporalCompatibility = 'PROVISIONAL',
) {
  return resolvePresentation({
    referenceReady,
    referenceFailed,
    voiceReady,
    voiceFailed,
    temporalCompatibility,
  })
}

describe('resolvePresentation', () => {
  it.each([
    ['ready+ready+VERIFIED → shared', true, false, true, false, 'VERIFIED', 'shared'],
    ['ready+ready+PROVISIONAL → shared', true, false, true, false, 'PROVISIONAL', 'shared'],
    ['ready+ready+UNAVAILABLE → shared', true, false, true, false, 'UNAVAILABLE', 'shared'],
    ['ready+ready+INVALID → shared', true, false, true, false, 'INVALID', 'shared'],
    ['ready+missing → reference-only', true, false, false, false, 'PROVISIONAL', 'reference-only'],
    ['ready+failed → reference-only', true, false, false, true, 'PROVISIONAL', 'reference-only'],
    ['failed+ready → voice-only', false, true, true, false, 'PROVISIONAL', 'voice-only'],
    ['missing+ready → voice-only', false, false, true, false, 'PROVISIONAL', 'voice-only'],
    ['failed+failed → empty', false, true, false, true, 'PROVISIONAL', 'empty'],
    ['missing+missing → empty', false, false, false, false, 'PROVISIONAL', 'empty'],
  ] as const)('%s', (_name, refReady, refFailed, voiceReady, voiceFailed, temporal, expected) => {
    expect(resolve(refReady, refFailed, voiceReady, voiceFailed, temporal)).toBe(expected)
  })

  it('ready+ready+splitExplicit=true → split (explicit option)', () => {
    expect(resolvePresentation({
      referenceReady: true, referenceFailed: false,
      voiceReady: true, voiceFailed: false,
      temporalCompatibility: 'PROVISIONAL', splitExplicit: true,
    })).toBe('split')
  })

  it('ошибка эталона не отменяет готовый голос: referenceFailed + voiceReady → voice-only', () => {
    expect(resolve(false, true, true, false)).toBe('voice-only')
  })

  it('ошибка голоса не отменяет готовый эталон: voiceFailed + referenceReady → reference-only', () => {
    expect(resolve(true, false, false, true)).toBe('reference-only')
  })
})

describe('presentationFromData · T2.4', () => {
  const blind = { tContent: 100, f0Cents: 6000, conf: 0.9, source: 'blind' as const, unconfirmed: true, depth: null, rms: 0.2, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false }
  const moved = { tContent: 100, f0Cents: 6000, conf: 0.9, octUp: false, kStar: null, vetoReason: null, rms: 0.2 }
  const refF = { ...blind, source: 'ref' as const }
  it('blind-only presentation is voice-only, never reference-only', () => {
    const mode = presentationFromData({
      live: { ref: [blind], voice: [], presentation: { ref: [], voice: [moved] } },
      f1Reference: null, f1Error: null, temporalCompatibility: 'PROVISIONAL',
    })
    expect(mode).toBe('voice-only')
  })
  it('falls back to legacy layers only when presentation is absent', () => {
    const mode = presentationFromData({
      live: { ref: [blind], voice: [] },
      f1Reference: null, f1Error: null, temporalCompatibility: 'PROVISIONAL',
    })
    expect(mode).toBe('reference-only')
  })
  it('an existing but empty presentation cannot resurrect legacy blind frames', () => {
    const mode = presentationFromData({
      live: { ref: [blind], voice: [], presentation: { ref: [], voice: [] } },
      f1Reference: null, f1Error: null, temporalCompatibility: 'PROVISIONAL',
    })
    expect(mode).toBe('empty')
  })
  it('reference-only and reference+voice do not regress', () => {
    const refOnly = presentationFromData({
      live: { ref: [], voice: [], presentation: { ref: [refF], voice: [] } },
      f1Reference: null, f1Error: null, temporalCompatibility: 'PROVISIONAL',
    })
    const both = presentationFromData({
      live: { ref: [], voice: [], presentation: { ref: [refF], voice: [moved] } },
      f1Reference: null, f1Error: null, temporalCompatibility: 'PROVISIONAL',
    })
    expect(refOnly).toBe('reference-only')
    expect(both).toBe('shared')
    const bothExplicit = presentationFromData({
      live: { ref: [], voice: [], presentation: { ref: [refF], voice: [moved] } },
      f1Reference: null, f1Error: null, temporalCompatibility: 'PROVISIONAL', splitExplicit: true,
    })
    expect(bothExplicit).toBe('split')
  })
})
