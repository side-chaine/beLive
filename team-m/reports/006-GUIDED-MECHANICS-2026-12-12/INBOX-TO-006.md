# INBOX · tasks from 702_1 to 006

Append-only. Read protocol in `INTERACTION-PROTOCOL.md` before acting.

---

## TASK-001 · guided mechanics walkthrough · STATUS: DONE

GOAL: connect to beLive in isolated Playwright, follow OWNER instructions one step at a time and build mechanics evidence.

RESULT: see `REPORT-FOR-702_1.md`, `MECHANICS-CHECKLIST.md`, `steps/RULES.md`.

---

## TASK-002 · mechanics runbook consolidation · STATUS: OPEN

GOAL:

Convert the already collected material into reusable runbook documents. Do not perform new exploratory clicks unless a required fact is missing.

INPUTS:

- `REPORT-FOR-702_1.md`;
- `INDEX.md`;
- `MECHANICS-CHECKLIST.md`;
- `steps/RULES.md`;
- existing `screenshots/`, `dom/`, `console/`, `steps/` artifacts.

ALLOWED ACTIONS:

- read collected artifacts;
- create documents in this folder;
- calculate SHA-256;
- append one OUTBOX report.

FORBIDDEN ACTIONS:

- new UI exploration unless explicitly required for a missing critical fact;
- code/config edits;
- Git, build, operator, tests;
- pilot, matrix, 100 runs;
- selecting best parameters;
- production/account actions;
- deleting failed artifacts.

OUTPUT FILES:

1. `RUNBOOK-BOOTSTRAP.md`
   - exact sequence from empty isolated browser to loaded track in Rehearsal;
   - file chooser path for ZIP import;
   - why drag-drop is forbidden for large ZIPs;
   - how to verify track readiness via `window.__belive`.

2. `MECHANICS-MAP.md`
   - table: action, trigger, selector, precondition, expected state, evidence path, confidence;
   - transport, seek, loop, modes, dock panels, PitchLine fullscreen, diagnostics API.

3. `DIAGNOSTICS-CONTRACT.md`
   - full list of `window.__belive` fields/methods observed;
   - which are read-only;
   - which should not be used for mutation in future tests;
   - how to snapshot them into `dom/`.

4. `ANOMALY-REGISTER.md`
   - IDs A-001...A-015 from your report/RULES;
   - class, evidence, impact on automation, workaround or `BLOCKED`.

5. `READINESS-FOR-F0.md`
   - what is ready for F0-A Delivery Integrity;
   - what is ready for F0-B Metric Validity;
   - what is still missing from 702/OWNER;
   - explicit statement that no Pitch quality conclusion is allowed yet.

DONE WHEN:

- all five files exist;
- each claim has evidence path or is marked NOT-VERIFIED;
- OUTBOX contains `REPORT-002` with SHA of all five files;
- no new UI actions were silently performed.

---

## TASK-002 · CEO QUALITY ADDENDUM · MANDATORY

CEO accepted guided walkthrough as MECHANICS DISCOVERY WITH LIMITATIONS. The five documents must be working contracts, not descriptions.

### Quality criteria

| document | required quality |
|---|---|
| `RUNBOOK-BOOTSTRAP.md` | reproducible initial state; clean isolated browser; ZIP import via file chooser; verification of track readiness; Rehearsal baseline; app/environment version; failure is `SETUP_FAILURE`, not algorithm result |
| `MECHANICS-MAP.md` | only confirmed mechanics with evidence and limitations; no guessed selectors; UI mechanics are not Pitch quality |
| `DIAGNOSTICS-CONTRACT.md` | fields, types, units, optionality, `MISSING` marking, read-only guarantee and proof of no side effects for `window.__belive` |
| `ANOMALY-REGISTER.md` | all A-001…A-015; severity; evidence; status; reproduction steps or `NOT-VERIFIED` |
| `READINESS-FOR-F0.md` | honest readiness assessment; blockers; unverified capabilities; no self-certification; must state that external 009 verification is required before F0-A and that F0-B remains separate |

### Hard CEO rules

- bootstrap is part of the experiment, not preparation;
- UI/Integration evidence, Detector/DSP evidence and Metric Validity evidence are separate;
- drag-drop 106 MB crash is an anomaly; file chooser is proven only for the tested scenario, not all files;
- INBOX/OUTBOX remains: one task, one answer, close, then next;
- 006 must not declare a hypothesis as discovery; it reports data, counterexamples and limitations;
- `READINESS-FOR-F0.md` is not valid as 006 self-confirmation; 009 must audit it;
- no F0-A contract finalization before REPORT-002 and external verification;
- no F0-B implementation before its separate contract;
- OWNER remains sole source of GO-I / GO-G.

---

## CEO REFINEMENTS · ACCEPTED WITH REFINEMENTS · STATUS: ACTIVE POLICY

CEO split all future 006 work into two separate tracks:

```text
TRACK A · USER MAP
  product documentation: screens, mechanics, states, defects, UX observations

TRACK B · ENGINE DIAGNOSTICS
  reproducible experiments, raw evidence, metric validity, detector research
```

They are related but must never be mixed in one verdict.

Rules:

- TASK-002 stays the only OPEN task; it must finish without new UI scenarios;
- TASK-003 USER MAP is accepted as the next standalone documentation task but remains QUEUED until TASK-002 is closed and REPORT-002 exists;
- every USER MAP screen must separate: screenshot, purpose, controls, interaction, state, expected, observed, anomalies, confidence;
- UX criticism must not be mixed with functional defects:
  - broken control = functional anomaly;
  - inconvenient placement = UX observation;
  - unclear purpose = usability issue;
  - unknown internal mechanism = NOT-VERIFIED;
- observation of an octave jump in UI is not proof of an engine error;
- octave events must be classified later as reference octave flip, detector octave flip, stable octave mismatch, unstable reference or missing F0;
- `oct_on_unstable_ref` remains observation-only; no new thresholds, no R2 or production gate changes;
- REFERENCE-MANIFEST is required before metric experiments;
- Metallica — The Unforgiven II is valid for bootstrap and infrastructure pilot only, not for algorithm quality;
- 009 audits final TASK-002 and TASK-003 evidence before any F0 contract;
- no Pilot, 100-run Matrix, overnight, code, config, Git or production actions.
