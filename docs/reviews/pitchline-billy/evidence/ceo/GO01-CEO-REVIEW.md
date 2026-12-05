# MP-002 · GPT_11 independent follow-up review of 702 GO-01

**Scope:** review of the GO-01 console plan pasted by the owner; no browser session run, no beLive source changed, no implementation GO.

## Executive decision

**Do not run the current §5.3 / §5.4 clock interpretation unchanged.** The sampling plan is useful, but the regression labels and expected relationships contain both a unit-scale error and a derivative-direction error. A run could produce valid numbers and still be judged against the wrong expected values.

The GO-01 browser baseline remains the correct next evidence-gathering step after those calculations are corrected. It must remain owner-run and read-only.

## 1. Confirmed regression issues in the supplied GO-01 script

The sample objects store:

- `perf` in milliseconds (`performance.now()`),
- `ctx`, `tr`, `tsCtx` in seconds,
- `tsPerf` in milliseconds (`getOutputTimestamp().performanceTime`).

The existing `fit(ax, ay)` uses `x = p[ax]`, `y = p[ay]` without unit normalization. Therefore:

| Existing expression | What it computes | Expected value when clocks advance at 1:1 | Correct interpretation |
|---|---|---:|---|
| `fit('perf','ctx')` | `d(ctx seconds)/d(perf milliseconds)` | about `0.001` | not `1` until `perf` is converted to seconds |
| `fit('perf','tr')` | `d(transport seconds)/d(perf milliseconds)` | about `rate / 1000` | not `rate` until `perf` is converted to seconds |
| `fit('ctx','tr')` | `d(transport seconds)/d(ctx seconds)` | depends on calibration and effective rate | this is the direct source→transport slope |
| `fit('tsPerf','tsCtx')` | `d(ctx seconds)/d(output performance milliseconds)` | about `0.001` | not `1000`; normalized to seconds it is about `1` |

### Derivative direction is also reversed in §5.4

The code `fit('perf','ctx')` computes `ctxPerPerf = d(ctx)/d(perf)`, because the first argument is X and the second is Y.

But the mapping derivation requires:

`transportPerCtx = effectiveRate * perfPerCtx`

where `perfPerCtx = d(perf)/d(ctx)`.

So, after all axes have been normalized to seconds:

`transportPerCtx = transportPerPerf / ctxPerPerf`

It is **not** `rate * ctxPerPerf` as the supplied §5.4 table currently states.

The safer outputs to calculate explicitly are:

- `ctxPerPerf = fit(perfSeconds, ctxSeconds)`;
- `perfPerCtx = fit(ctxSeconds, perfSeconds)`;
- `transportPerPerf = fit(perfSeconds, transportSeconds)`;
- `transportPerCtx = fit(ctxSeconds, transportSeconds)`.

Then cross-check `transportPerCtx ≈ transportPerPerf * perfPerCtx`. The direct `transportPerCtx` regression is the quantity the Bridge ultimately needs for a context-domain timestamp.

## 2. Corrected regression helper

Use explicit unit normalization and centered OLS. Centering avoids unnecessary precision loss from regressing on large absolute `performance.now()` values.

```js
const toSeconds = {
  perf: v => v / 1000,
  ctx: v => v,
  tr: v => v,
  tsPerf: v => v / 1000,
  tsCtx: v => v,
};

const fit = (rows, xKey, yKey) => {
  const points = rows
    .map(p => [toSeconds[xKey](p[xKey]), toSeconds[yKey](p[yKey])])
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = points.length;
  if (n < 2) return { n, note: 'NOT AVAILABLE: fewer than two finite pairs' };
  const meanX = points.reduce((s, p) => s + p[0], 0) / n;
  const meanY = points.reduce((s, p) => s + p[1], 0) / n;
  const den = points.reduce((s, p) => s + (p[0] - meanX) ** 2, 0);
  if (den === 0) return { n, note: 'NOT AVAILABLE: X has no spread' };
  const slope = points.reduce((s, p) => s + (p[0] - meanX) * (p[1] - meanY), 0) / den;
  const residuals = points.map(([x, y]) => y - (meanY + slope * (x - meanX)));
  return {
    n,
    slope,
    meanAbsResidualMs: residuals.reduce((s, e) => s + Math.abs(e), 0) / n * 1000,
    maxAbsResidualMs: Math.max(...residuals.map(Math.abs)) * 1000,
  };
};

window.__go01Clock = (() => {
  const rows = window.__go01Pairs.filter(x =>
    x.state === 'running' && x.loop === false &&
    Number.isFinite(x.perf) && Number.isFinite(x.ctx) && Number.isFinite(x.tr)
  );
  const outputRows = rows.filter(x =>
    Number.isFinite(x.tsPerf) && Number.isFinite(x.tsCtx)
  );
  const P = rows.map(x => x.perf / 1000 - x.ctx);
  const ctxPerPerf = fit(rows, 'perf', 'ctx');
  const perfPerCtx = fit(rows, 'ctx', 'perf');
  const transportPerPerf = fit(rows, 'perf', 'tr');
  const transportPerCtx = fit(rows, 'ctx', 'tr');
  const outputCtxPerPerf = fit(outputRows, 'tsPerf', 'tsCtx');
  const factorizationExpected = Number.isFinite(transportPerPerf.slope) && Number.isFinite(perfPerCtx.slope)
    ? transportPerPerf.slope * perfPerCtx.slope : null;
  const factorizationObserved = Number.isFinite(transportPerCtx.slope)
    ? transportPerCtx.slope : null;
  return {
    n: rows.length,
    Pfirst: P[0] ?? null,
    Plast: P[P.length - 1] ?? null,
    PspreadMs: P.length ? (Math.max(...P) - Math.min(...P)) * 1000 : null,
    ctxPerPerf,
    perfPerCtx,
    transportPerPerf,
    transportPerCtx,
    outputCtxPerPerf,
    factorizationExpected,
    factorizationObserved,
  };
})();
window.__go01Clock
```

Expected relationships during the valid GO-01 baseline (track advancing, rate fixed at 1.0, no loop, context running):

- `ctxPerPerf.slope` close to 1;
- `perfPerCtx.slope` close to reciprocal of `ctxPerPerf.slope`;
- `transportPerPerf.slope` close to 1.0;
- `transportPerCtx.slope` close to `transportPerPerf.slope * perfPerCtx.slope`;
- `outputCtxPerPerf.slope` close to 1, when enough valid `getOutputTimestamp()` pairs exist;
- verify `rate` stayed fixed at 1.0 and no AudioContext `statechange`/replacement occurred during the regression window. If a suspend/interruption or context replacement occurs, split the data into separate calibration epochs or repeat the baseline; do not fit across the discontinuity.

Do not invent a pass/fail tolerance before seeing the actual residuals, measurement duration, and browser precision. Report slopes and residuals first.

## 3. GO-01 mic aggregation also needs null-safe per-metric filtering

The proposed `num()` converts missing `'-'` cells to `null`. Later arithmetic such as `null - value` or `null / sr` silently coerces `null` to zero in JavaScript. The current `g` filter does not require every field used by `C`, `D0`, `measureToReceive`, or support checks to be present.

Use a finite-number predicate and filter each derived metric independently. For example:

```js
const finite = v => typeof v === 'number' && Number.isFinite(v);
const Crows = rows.filter(r => finite(r.n) && finite(r.blockStartFrame));
const diffRows = rows.filter(r => finite(r.blockStartFrame) && finite(r.currentFrameAtPost));
const D0rows = rows.filter(r => finite(r.mainCtxNowAtReceive) && finite(r.blockStartFrame) && finite(r.srActual) && r.srActual > 0);
const lateRows = rows.filter(r => finite(r.mainCtxNowAtReceive) && finite(r.contentCenterSec));
```

Also rename `byLiveSource` to `byPitchDecision`: `liveSource` values `ref|blind|none` describe the F0 decision source, not a stream/clock domain. 702 has already documented this semantic correction in its READ-ONLY report.

## 4. RateThrottler correction

702's clarification is accepted:

- `50 ms` is the minimum interval between callback applications, not a fixed delay for every `set()`;
- the first change after construction normally applies on the next animation frame, because `_lastApplyTime` starts at zero;
- later changes apply on the first animation frame at or after the minimum interval has elapsed;
- under foreground 60 Hz conditions, a first change will normally wait between approximately 0 and 16.7 ms; later applications are quantized to frame boundaries around the 50 ms minimum;
- this is not a strict wall-clock upper bound: rAF can be delayed or throttled, particularly in background tabs.

For rate delta `1.0 → 0.8`, a 1/60 s delay corresponds to about 3.33 ms phase difference; a 50 ms delay corresponds to 10 ms. The phase-error equation is valid for a specified delay, but 50 ms must not be presented as the guaranteed delay of the first change.

## 5. `_appliedRate` semantics

702 is right that `_appliedRate` already exists as a private field; a second state field should not be introduced without need.

One qualification: in the inspected callback order, `_appliedRate` is assigned immediately before calling `_pipelineController?.setPlaybackRate(rate)`. A getter would expose the rate passed into the controller callback. That is not automatically proof that the audio render path has reached the effective boundary. Before naming it `effectiveRate` for the mapping contract, trace `IPipelineController.setPlaybackRate()` through to the actual scheduling/render application point.

Preferred eventual telemetry:

- `rateRequested` at UI/request time;
- `rateCommanded` when the throttler callback calls the controller;
- `rateEffective` at the audio engine's actual effective boundary, with its timestamp in a declared clock domain.

If the downstream setter is proven synchronous and immediate, `rateCommanded` may be sufficient. Otherwise it is not.

## 6. Corrected independent model

The original Python model silently assumed `d(performanceSeconds)/d(sourceSeconds) = 1`. That contradicted the report's own formula.

The revised model in this folder has an explicit `performance_per_source_second` calibration and uses:

`sourceToTransportSlope = effectiveRate * performancePerSourceSecond`

It also includes loop-cycle identity, half-open segment selection, context identity, capture-time selection, calibration residual retention, invalid-calibration rejection, separate latency-unit calculations, and rate-apply delay examples.

Command:

```bash
python -m unittest -v
```

Result: **16/16 model tests passed**. These are independent mathematical/model tests only; they are not browser observations and do not prove beLive runtime behavior.

## 7. CEO recommendation / current gate

1. 702 corrects GO-01 §5.3 / §5.4 units and derivative direction; corrects null-safe aggregation; keeps all work READ-ONLY.
2. 702 traces `_appliedRate` through the actual pipeline setter and records whether the callback time is the effective boundary. This is source inspection, not a request to change code.
3. Nikita runs the corrected GO-01 once the document is updated.
4. GPT_11 independently checks the observed numbers and residuals.
5. Only then define the final mapping contract and its acceptance tests.

**No implementation GO. No GitHub push GO. No changes to the beLive workspace.**
