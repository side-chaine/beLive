# USER MAP · beLive

**Owner of structure:** 702_1
**Producer:** 006 Diagnostic Supervisor
**Status:** scaffold prepared; content pending TASK-003
**Authority:** DOCUMENT ONLY. No code, config, Git, Pilot, Matrix or overnight actions.

---

## Purpose

The USER MAP is a verified product documentation base for CEO, Center, Gwen and 702_1.

It answers:

- what screen exists;
- what it is for;
- what controls are visible;
- what happens after interaction;
- what states are possible;
- what was expected;
- what was observed;
- which anomalies were found;
- which claims are confirmed.

This is a map of the real product, not a detector evidence set.

---

## Two-track separation

| track | scope | artifact |
|---|---|---|
| TRACK A | UI and user mechanics | `USER-MAP/` |
| TRACK B | engine experiments | F0-A / F0-B / future research folders |

An octave jump observed on a screenshot is only a UI observation. It becomes an engine finding only after raw data, reference, estimand and independent verification.

---

## Folder structure

```text
00-CATALOG
01-REHEARSAL
02-TRANSPORT
03-TRACKMAP
04-DOCKS
05-PITCHLINE
06-AI-COACH
07-MODES
08-SETTINGS
09-ANOMALIES
MASTER-INDEX.md
README.md
```

---

## Required fields per screen

```markdown
## SCREEN · <id>

Screenshot: <path> · sha256:<hash>
Purpose: <what this screen is for>
Controls: <buttons, toggles, fields>
Interaction: <what happens after each action>
State: <possible states>
Expected: <expected behavior>
Observed: <actual behavior>
Anomalies: <IDs or none>
Confidence: CONFIRMED | NOT-VERIFIED
Evidence: <screenshots, DOM, console, steps>
Limitations: <what was not checked>
```

---

## Classification rules

Do not mix these categories:

| category | example |
|---|---|
| functional anomaly | button exists but does nothing or crashes |
| UX observation | control works, but placement is inconvenient |
| usability issue | purpose of control is unclear |
| NOT-VERIFIED | internal mechanism is unknown |

Each category must be labelled explicitly.
