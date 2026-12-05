# MP-002 · CEO Independent Clock Model Review

**Mode:** READ-ONLY architecture review + independent executable model  
**Repository:** `side-chaine/beLive`  
**Remote source revision actually inspected:** public `main` at `a1072dc02cb6fe7c4099103a42981b974a8305aa`  
**Latest local sandbox revision reported by 702:** `pitch-a8-sandbox` / `f8f33c357d8055f52797c6b3b4123863d9594c33` — not present in public GitHub refs, so not directly inspected here  
**Repository changes:** none  
**Independent model tests:** 10 passed / 10  

## 1. Executive decision

**A single affine ClockMap with slope `1` is not a valid general mapping from AudioContext time to track position.** It is valid only while the effective playback rate is exactly `1.0`, the mapping epoch remains continuous, and no loop wrap or transport discontinuity occurs.

The correct model is a **piecewise timeline ledger**. Each segment records the source-clock interval and the effective transport behavior valid during that interval. A frame must be mapped using its *capture timestamp* and clock identity, not the message-delivery time or whatever generation happens to be current when the message arrives.

Do not implement this as a broad rewrite of `HybridClock` or `TransportV3`. First materialize the mapping contract and prove it with deterministic tests; then make the smallest adapter/bridge change that satisfies it.

## 2. Evidence inspected

The public `main` revision above contains these exact source blobs:

| File | Blob SHA | Finding relevant to MP-002 |
|---|---|---|
| `src/audio/engine-v3/core/HybridClock.ts` | `e67b94e7adbfff84f5600206a8ff290e81c77314` | Master position is based on `performance.now()`, scaled by `_playbackRate`; loop wraps `currentTime` into `[loopStart, loopEnd)` |
| `src/audio/engine-v3/core/TransportV3.ts` | `1a366dc49ee3e481054ee8ad9829c78ca5e7d749` | `setPlaybackRate()` updates `HybridClock` immediately, dispatches `ratechange`, then queues the Pipeline update through `RateThrottler` |
| `src/audio/engine-v3/services/RateThrottler.ts` | `62460533e0a8b17239f076462d43220c9daab1b2` | Pipeline rate apply is throttled to a 50 ms minimum interval using `requestAnimationFrame` |
| `src/audio/engine-v3/__tests__/HybridClock.test.ts` | `68dc84fa7541c9a5e5b92a370a4bafe7d0ac112e` | Tests rate scaling when set before playback; no active-playback rate-transition/loop-iteration assertions in the inspected test file |
| `src/audio/engine-v3/__tests__/TransportV3.test.ts` | `70b86b0d476c27da38963ea78043ae299641bd1d` | Covers seek race and pause semantics; no loop-cycle provenance assertion in the inspected test file |

Direct source URLs:

- https://github.com/side-chaine/beLive/blob/a1072dc02cb6fe7c4099103a42981b974a8305aa/src/audio/engine-v3/core/HybridClock.ts
- https://github.com/side-chaine/beLive/blob/a1072dc02cb6fe7c4099103a42981b974a8305aa/src/audio/engine-v3/core/TransportV3.ts
- https://github.com/side-chaine/beLive/blob/a1072dc02cb6fe7c4099103a42981b974a8305aa/src/audio/engine-v3/services/RateThrottler.ts

**Scope warning:** `main` is not the exact unpublished `pitch-a8-sandbox` workspace. Findings about `PitchVizBridge`, `ClockMap`, and `LiveMsg` below that came from the supplied 702 MP-002 reports are labeled as report-derived, not as source re-verification.

## 3. Verified mathematical failure: slope 1

The current MP-002 report describes the bridge map as:

```text
transport = transportAnchor + (ctxTime - ctxAnchor) - latencySec
```

Its derivative is:

```text
d(transport) / d(ctxTime) = 1
```

But playback at effective rate `r` requires:

```text
d(transport) / d(ctxTime) = r * d(performanceTime) / d(ctxTime)
```

If both clocks are running at approximately the same rate, the required slope is approximately `r`, not always `1`.

| Effective rate | Elapsed source time | Correct track advance | Slope-1 result | Mapping error |
|---:|---:|---:|---:|---:|
| 0.50x | 120 s | 60 s | 120 s | +60 s |
| 0.80x | 120 s | 96 s | 120 s | +24 s |
| 1.00x | 120 s | 120 s | 120 s | 0 s |
| 1.25x | 120 s | 150 s | 120 s | −30 s |

This is not a small drift correction problem. It is a wrong model whenever the playback rate differs from 1.0.

### Required correction

Do not hardcode a unit slope. The map must use the **effective rate for the specific source-time interval**. Because the transport clock is `performance.now()`-anchored while mic samples are AudioContext-timestamped, the final slope is formally:

```text
slope = effectivePlaybackRate * d(performanceTime) / d(contextTime)
```

The context/performance conversion is valid only within a running AudioContext epoch. Break and recalibrate it after suspend/interruption/resume or AudioContext replacement; do not extrapolate one affine fit across those transitions.

## 4. Loop wrap destroys unique provenance

In inspected `HybridClock.getCurrentTime()`, once `raw >= loopEnd`, the returned position is wrapped into the loop interval. The loop cycle number is not returned by that method.

Example: loop `[10, 20)`, start at 15 seconds, rate 1x.

- At elapsed 2 s: raw position 17, displayed position 17, cycle 0.
- At elapsed 12 s: raw position 27, displayed position 17, cycle 1.

Both measurements produce `currentTime === 17`. Position alone cannot identify which pass generated the frame. This is an information-loss problem, not a tolerance problem.

### Required correction

The mapping result must carry both:

```ts
interface MappedTransportTime {
  trackPositionSec: number;       // wrapped/display position
  unwrappedPositionSec: number;   // monotonic position across loop passes
  loopIteration: number;          // pass identity
  transportSegmentId: string;
}
```

A consumer may display only `trackPositionSec`, but scoring/history/diagnostics must retain the iteration identity. On seek, loop enable/disable, or loop-boundary change, start a new transport segment while preserving the source-clock history needed for delayed frames.

## 5. Rate-request vs rate-actually-applied race

In inspected `TransportV3.setPlaybackRate()`:

1. `HybridClock.setPlaybackRate(rate)` runs synchronously.
2. `ratechange` is dispatched synchronously.
3. Pipeline application is queued through `RateThrottler`.

`RateThrottler` enforces a 50 ms minimum interval between applications. Therefore the master clock can use a new rate while the actual playback pipeline is still using the previous rate.

Example: audio is still at 1.0x for 50 ms, while the clock immediately uses 0.8x:

```text
phase error = (1.0 - 0.8) * 0.050 = 0.010 s = 10 ms
```

That error remains as a phase offset after both rates become equal again. A drag gesture with several changing values can create a more complex accumulated offset.

### Required correction

Distinguish **requested rate** from **effective/applied rate**. The mapping ledger must open a new rate segment at the time the audio engine actually applies the rate, not at slider-change/request time. The apply path should expose an effective-time boundary (ideally `ctx.currentTime`/a scheduled audio boundary plus its associated performance-time pair).

Do not simply move every clock update to a delayed callback without considering UI semantics. Keep the UI request state separate from the transport's audible/effective timeline.

## 6. Capture timestamp, not receive timestamp

The 702 report describes a `PitchVizBridge` risk: a message may be captured before a reanchor but delivered after it, and the receiver may attach the current generation at delivery.

That creates false provenance. A frame from before a seek can be labeled as belonging to the new mapping epoch. Filtering by generation equality cannot repair this because the wrong generation was assigned in the first place.

### Required correction

For each frame, retain at minimum:

```ts
interface SourceStamp {
  clockDomain: 'audio-context' | 'performance';
  contextInstanceId: string;       // unique for an AudioContext lifetime
  sourceTimeSec: number;           // capture/support timestamp, not receive time
  captureSeq: number;
}
```

Resolve the transport segment by `(contextInstanceId, sourceTimeSec)` against retained half-open intervals `[start, end)`. A timestamp exactly on a segment boundary belongs to the new segment. `receivedAt` can remain telemetry but must not be the basis for musical-time mapping.

If the worklet cannot know the bridge's mapping generation, that is fine: do not force the generation into the worklet. Use the source timestamp plus context identity to select the correct retained segment at the bridge.

## 7. Clock domains must be explicit

From the supplied 702 report (not re-read from the unpublished sandbox):

- Mic frames are timestamped in AudioContext/content time.
- Reference analyser frames use `performance.now()` time.
- Unvoiced messages omit their source timestamp and the bridge currently fills in `ac.currentTime` at receipt.

Those timestamps are not interchangeable. An unvoiced frame must not receive a fabricated timestamp at MessagePort delivery. The source adapter must include its own timestamp and domain in the payload, including `no_pitch`/`silence` states.

Two valid design choices:

1. Normalize every source into one canonical monotonic domain using a measured, piecewise context↔performance calibration; or
2. Keep each source domain explicit and require a domain-specific mapper before any comparison.

For beLive, I recommend option 1 at the bridge boundary because both vocal and reference contours ultimately need a common time axis. Retain the original source stamp for diagnostics and replay.

Calibration should use bracketed samples (performance time before/after reading context time, midpoint as the pair time) and retain residual/quality diagnostics. Never use one context↔performance offset across a suspension, interruption, or context replacement.

## 8. Proposed data contract

This is the contract to test before implementation. Names may change to fit existing types; semantics must not.

```ts
interface ClockCalibrationSegment {
  contextInstanceId: string;
  calibrationId: string;
  sourceDomain: 'audio-context';
  sourceStartSec: number;
  sourceEndSec: number | null;
  performanceStartSec: number;
  performancePerSourceSecond: number;
  maxResidualMs: number;
}

interface TransportMappingSegment {
  transportSegmentId: string;
  contextInstanceId: string;
  performanceStartSec: number;
  performanceEndSec: number | null;
  transportStartUnwrappedSec: number;
  effectiveRate: number; // 0 while paused; actual applied rate while playing
  loopStartSec: number | null;
  loopEndSec: number | null;
  reason: 'play' | 'resume' | 'pause' | 'seek' | 'rate-applied'
        | 'loop-change' | 'context-resume' | 'context-replaced';
}

interface MappedTime {
  transportSegmentId: string;
  unwrappedPositionSec: number;
  trackPositionSec: number;
  loopIteration: number;
}
```

The exact split between context calibration and transport segments can be simplified if the bridge uses one canonical time domain. The invariant is more important than the shape: **every mapping is piecewise, domain-tagged, anchored to effective events, and selected by capture time.**

### Latency contract

Do not keep an untyped `latencySec` field. Say whether a correction is in context/performance time or track time:

- `captureDelayContextSec`: subtract from source context timestamp before context→performance conversion; or
- `transportOffsetSec`: subtract after mapping into track time.

Do not apply the same physical/detector delay twice. The supplied 702 report says `contentCenterOfBlock()` already offsets the mic timestamp for detector lag; the bridge must not silently subtract that lag again.

## 9. Minimum acceptance tests for 702

The independent Python model in this folder validates the mathematical core. The implementation needs corresponding Vitest tests against the real adapter/bridge:

1. **Rate 0.5x / 0.8x / 1.0x / 1.25x:** source timestamp projects with the correct effective slope.
2. **Rate transition:** samples before the effective apply boundary use the old rate segment; samples after it use the new one.
3. **Throttle race:** requested rate changes before actual apply; mapped musical time follows the rate actually heard, not the requested slider value.
4. **Loop identity:** same displayed position on loop pass 0 and pass 1 has different `loopIteration`/unwrapped position.
5. **Delayed MessagePort delivery:** a pre-seek frame received after seek resolves to the old segment by capture timestamp.
6. **Exact boundary:** timestamp at `segmentEnd === next.segmentStart` maps to the new segment only.
7. **Pause/resume:** paused segment has zero slope; resume opens a fresh effective segment.
8. **Context replacement:** identical numeric timestamps from different AudioContext instances never share a mapping segment.
9. **Suspend/interruption:** no context↔performance calibration crosses the suspended interval; resume opens a new calibration segment.
10. **Unvoiced frame:** `no_pitch`/`silence` keeps its actual source timestamp and domain; receive-time fallback is forbidden.
11. **Latency unit:** context-domain delay and transport-domain offset are not interchangeable; no double correction.
12. **History retention:** a reanchor does not erase valid pre-reanchor history still inside the retained data window.

Also test the existing worklet frame-index instrumentation separately: a processor-local `blockIndex` must not be compared as though it were the AudioContext-global `currentFrame`. A false result there is not evidence that the timestamp is invalid.

## 10. Independent executable model results

Command:

```bash
cd MP002-clock-lab
python -m unittest -v
```

Result:

```text
Ran 10 tests in 0.001s
OK
```

The tests cover:

- rate-scaled mapping at 0.5x / 0.8x / 1.0x / 1.25x;
- piecewise rate transition boundaries;
- pause as zero slope;
- loop wrap plus iteration identity;
- delayed pre-seek delivery using capture time;
- separate AudioContext identities;
- quantified slope-1 errors;
- quantified rate-application phase offset.

This is a reference model, not an execution of the beLive runtime. It proves the stated arithmetic and interval-selection behavior; it does not prove how the unpublished sandbox currently behaves in Chrome.

## 11. Handoff to 702

**Requested action:** READ-ONLY source comparison first. Compare this contract against the exact `pitch-a8-sandbox` workspace and report which fields/events already exist, which are absent, and which current assumptions contradict the implementation.

Do not implement yet. Do not touch R2, FROZEN surfaces, production, or the user's dirty working tree. Return:

1. exact file paths + line ranges for current `ClockMap`, Bridge message handling, rate event subscription, loop state, and source timestamp adapters;
2. a table mapping each acceptance test above to an existing test, missing test, or currently impossible-to-observe state;
3. the smallest viable patch boundary and a migration sequence;
4. any contradiction with this report, backed by source/runtime evidence.

Only after that review should Nikita decide whether to issue a GO for the minimal adapter/bridge patch.

---

**CEO conclusion:** Replace the implicit single-slope/current-generation assumption with a timestamp-selected, piecewise mapping ledger that records effective playback rate and loop iteration. This solves the class of errors at the model level; the exact patch boundary remains pending verification against the unpublished `pitch-a8-sandbox` source.
