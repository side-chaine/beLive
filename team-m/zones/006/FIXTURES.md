# VISUAL FIXTURES · P19

## Synthetic fixtures

| State | File | Purpose |
|---|---|---|
| report-ready | `fixture-report-ready.png` | форма отчёта |
| error | `fixture-error.png` | ошибка доставки |
| waiting | `fixture-waiting.png` | permission-wait |

Synthetic fixtures — визуальные, не live data. Явно помечены в `state-fixtures.json`.

## Live states

| State | Status |
|---|---|
| default | live captured |
| working | live captured |
| no-session | live captured |
| active-assignment | live captured |
| report-ready | live captured (MO-release) |

## Dev-only StepCard fixture

```text
team-m/RUNS/P14-A3/
  run.json
  events.jsonl
  ROADMAP.json
```

Активируется только:

```text
import.meta.env.DEV && ?fixtureRun=P14-A3
```

Боевой PULSE без query fixture не показывает.

## Run

```bash
node team-m/zones/006/capture-fixtures.mjs
node team-m/zones/006/capture-states.mjs
node team-m/zones/006/capture-visual.mjs
```
