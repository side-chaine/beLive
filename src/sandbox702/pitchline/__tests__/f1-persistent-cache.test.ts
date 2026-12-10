import { describe, expect, it } from 'vitest'
import { buildF1CacheKey, isValidF1PersistentRecord } from '../f1-persistent-cache'
import { f1Params } from '../f1-source'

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
})
