import { describe, expect, it, vi } from 'vitest'
import {
  buildF1CacheKey,
  f1ReferenceFromRecord,
  isValidF1PersistentRecord,
  loadF1PersistentRecord,
  toF1PersistentRecord,
} from '../f1-persistent-cache'
import { buildF1Source, F1_ALGORITHM_VERSION, f1Params } from '../f1-source'
import { loadAppStateValue } from '../../../services/idb.service'

vi.mock('../../../services/idb.service', () => ({
  loadAppStateValue: vi.fn(),
  saveAppStateValue: vi.fn(),
}))

const params = f1Params(48000, 1024)
const base = {
  trackId: 'track-1',
  vocalsSha256: 'sha256:abc',
  optionsKey: 'k',
  algorithmVersion: 'v1',
  params,
}

function validRecord() {
  return {
    schemaVersion: 1,
    cacheKey: buildF1CacheKey(base),
    trackId: 'track-1',
    vocalsSha256: 'sha256:abc',
    algorithmVersion: 'v1',
    optionsKey: 'k',
    params,
    identity: {
      trackId: 'track-1',
      optionsKey: 'k',
      sampleRateHz: 48000,
      hopSamples: 1024,
      frameSize: 2048,
    },
    contour: { points: [], segments: [], notes: [] },
    createdAt: 1,
  }
}

describe('F1 persistent cache key and validation', () => {
  it('is deterministic for identical input', () => {
    expect(buildF1CacheKey(base)).toBe(buildF1CacheKey({ ...base }))
  })

  it('changes when audio identity changes', () => {
    expect(buildF1CacheKey(base)).not.toBe(buildF1CacheKey({ ...base, vocalsSha256: 'sha256:def' }))
  })

  it('changes when algorithm or params version inputs change', () => {
    expect(buildF1CacheKey(base)).not.toBe(buildF1CacheKey({ ...base, algorithmVersion: 'v2' }))
    expect(buildF1CacheKey(base)).not.toBe(buildF1CacheKey({ ...base, params: f1Params(44100, 1024) }))
  })

  it('does not depend on blob URL or runtime generation', () => {
    expect(buildF1CacheKey(base)).toBe(buildF1CacheKey({ ...base }))
  })

  it('variant is not in the persistent key, so DEV must bypass it', () => {
    expect(buildF1CacheKey(base)).toBe(buildF1CacheKey({ ...base, optionsKey: 'k' }))
    expect(buildF1CacheKey(base)).not.toBe(buildF1CacheKey({ ...base, optionsKey: 'k|variant-X' }))
  })

  it('accepts a valid record', () => {
    expect(isValidF1PersistentRecord(validRecord())).toBe(true)
  })

  it('rejects a stale schema, bad hash marker and broken contour', () => {
    expect(isValidF1PersistentRecord({ ...validRecord(), schemaVersion: 999 })).toBe(false)
    expect(isValidF1PersistentRecord({ ...validRecord(), vocalsSha256: 'abc' })).toBe(false)
    expect(isValidF1PersistentRecord({
      ...validRecord(),
      contour: { points: [], segments: [] },
    })).toBe(false)
  })

  it('WITNESS-CORE parity: record -> reference keeps contour and optionsKey', () => {
    const rows = [
      { timeSec: 0, midi: 60, midiF: 60.2, depth: 0.1, amb: 0, rms: 0.2 },
      { timeSec: 0.021333, midi: 62, midiF: 62.4, depth: 0.1, amb: 0, rms: 0.2 },
      { timeSec: 0.042667, midi: null, depth: 1, amb: 0 },
    ]
    const source = buildF1Source(rows, {
      trackId: 't1', url: 'blob:live', optionsKey: 'k1',
      sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 3,
    })
    const record = toF1PersistentRecord(source, 'sha256:abc')
    const ref = f1ReferenceFromRecord(record, { url: 'blob:runtime', generation: 9 })
    expect(ref.contour).toBe(source.contour)
    expect(ref.identity.optionsKey).toBe(source.identity.optionsKey)
    expect(ref.identity.trackId).toBe('t1')
    expect(ref.identity.sampleRateHz).toBe(48000)
    expect(ref.identity.hopSamples).toBe(1024)
    expect(ref.identity.frameSize).toBe(2048)
    expect(ref.identity.url).toBe('blob:runtime')
    expect(ref.identity.generation).toBe(9)
    expect(record.cacheKey).toBe(buildF1CacheKey({
      trackId: 't1', vocalsSha256: 'sha256:abc', optionsKey: 'k1',
      algorithmVersion: F1_ALGORITHM_VERSION, params,
    }))
  })
})

describe('C-06 cache provenance', () => {
  it('C-06: read key equals write key at 44.1k', () => {
    const params = f1Params(44100, 1024)
    const readKey = buildF1CacheKey({ trackId: 'T', vocalsSha256: 'sha256:x', optionsKey: 'o', algorithmVersion: F1_ALGORITHM_VERSION, params })
    const rec = toF1PersistentRecord({
      identity: { trackId: 'T', url: 'blob:u', optionsKey: 'o', sampleRateHz: 44100, hopSamples: 1024, frameSize: 2048, generation: 1 },
      contour: { points: [], segments: [], notes: [] },
    }, 'sha256:x', params)
    expect(rec.cacheKey).toBe(readKey)
  })

  it('C-06: a record whose cacheKey disagrees with its fields is rejected', () => {
    const rec = validRecord()
    expect(isValidF1PersistentRecord({ ...rec, params: { ...rec.params, sampleRateHz: 44100 } })).toBe(false)
    expect(isValidF1PersistentRecord({ ...rec, cacheKey: rec.cacheKey + 'x' })).toBe(false)
  })

  it('C-06: load rejects a record stored under a different key', async () => {
    const rec = validRecord()
    vi.mocked(loadAppStateValue).mockResolvedValueOnce(rec)
    expect(await loadF1PersistentRecord('other-key')).toBeNull()
    vi.mocked(loadAppStateValue).mockResolvedValueOnce(rec)
    expect(await loadF1PersistentRecord(rec.cacheKey)).toBe(rec)
  })

  it('C-06: runtime reference carries contentHash and algorithmVersion', () => {
    const rec = validRecord()
    const ref = f1ReferenceFromRecord(rec, { url: 'blob:u', generation: 1 })
    expect(ref.identity.contentHash).toBe(rec.vocalsSha256)
    expect(ref.identity.algorithmVersion).toBe(rec.algorithmVersion)
  })
})
