# GPT11 CURRENT HANDOFF

This is the single compact current-state snapshot for GPT_11 continuity. A new GPT_11 session starts here, then reads the latest records in `GPT11-SESSION-JOURNAL.md`, then follows only the needed links from `GPT11-EVIDENCE-INDEX.md`.

This file is replaceable. It is not a journal. Do not rewrite history here.

---

## 0. Control block

```yaml
handoff_id: GPT11-HANDOFF-2026-12-05-2315
generated_at_iso: 2026-12-05T23:15:11+03:00
reconciled_at_iso: 2026-12-05T23:26:02+03:00
refreshed_at_iso: 2026-12-06T00:43:43+03:00
generated_by: 702
valid_as_of_branch: review/pitchline-billy-gpt11-gwen5
code_snapshot_sha: 49b51464626dfc076ee69f3bd5ae0e969c1460b8
previous_evidence_tip_sha: bdb6aca4102f44702eecae9a05fc5c6a3820bfea
handoff_publication_commit_sha: 086578b0021dcd5bccd028a78b57e19b4744cfa4
first_reconciliation_commit_sha: 77c0ad08342c9d810317cb496b312d6899b74175
last_verified_tip_sha: 77c0ad08342c9d810317cb496b312d6899b74175
tip_verification_rule: this file is a snapshot, not a live pointer; run git rev-parse HEAD before trusting the current branch tip
review_snapshot_sha: 49b51464626dfc076ee69f3bd5ae0e969c1460b8
production_base_sha: a1072dc02cb6fe7c4099103a42981b974a8305aa
checkpoint_id: GPT11-GWEN6-PREP-2026-12-06-0043
previous_checkpoint_id: GPT11-PUBLICATION-2026-12-05-2319
source_message_sha256: 5ab9fb9b2336d1038c5b9daf6d38bcd3fd54751f24e2b6b6ad666b770a8637cb
branch_tip_sha: 77c0ad08342c9d810317cb496b312d6899b74175
snapshot_sha: 49b51464626dfc076ee69f3bd5ae0e969c1460b8
verification_status: CONFIRMED
next_checkpoint_expected: after Gwen6 Repository Access Preflight result
```

---

## 1. Current GPT_11 task

GPT_11 is establishing a rolling handoff system for sequential sessions. The goal is not to predict context exhaustion. The goal is to keep the current state continuously saved so that a fresh session can recover quickly from the three handoff documents.

Three handoff documents were published at `086578b0021dcd5bccd028a78b57e19b4744cfa4` and reconciled at `77c0ad08342c9d810317cb496b312d6899b74175`. Current task is Gwen6 preparation: verify that Gwen6 can read pinned sources, then design the Plaque Scene Architecture, mechanics, animations and Billy interactions. Web Dev should be used as Plaque Lab, not as proof of repository access. No implementation GO.

---

## 2. Active branch purpose

- Branch: `review/pitchline-billy-gpt11-gwen5`
- Purpose: shared review source for GPT_11 and Gwen5 on PitchLine + Billy + Plaque.
- Status: review only.
- Forbidden: merge, deploy, production release, code changes.
- Production base remains `a1072dc02cb6fe7c4099103a42981b974a8305aa`.
- PitchLine snapshot remains `49b51464626dfc076ee69f3bd5ae0e969c1460b8`.

---

## 3. Commit identities

| Item | Value |
|---|---|
| Branch | `review/pitchline-billy-gpt11-gwen5` |
| Previous evidence tip | `bdb6aca4102f44702eecae9a05fc5c6a3820bfea` |
| Baseline author | `702 <702@belive.local>` |
| Baseline date | `2026-12-05 17:33:53 +0300` |
| Baseline subject | `docs(review): add GO-01 observed clock analysis` |
| Handoff publication commit | `086578b0021dcd5bccd028a78b57e19b4744cfa4` |
| Publication subject | `docs(review): publish GPT11 rolling handoff documents` |
| Review snapshot | `49b51464626dfc076ee69f3bd5ae0e969c1460b8` |
| Production base | `a1072dc02cb6fe7c4099103a42981b974a8305aa` |
| Original dirty tree SHA | `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd` |

---

## 4. Latest OWNER decisions

Only explicitly confirmed Nikita decisions belong here. Every entry has a raw source SHA.

| Decision | Status | Source |
|---|---|---|
| F1 (`buildContour`) is the current target detector/processor of PitchLine | OWNER CONFIRMED | Nikita, 2026-12-05 22:07:45 GMT+3, `source_message_sha256=aecc26bc41c8b58a8c43e68fb078becda4e054f3951933e7cbbf7f43f52e036d` |
| Blue is vocal/reference color (`C.voice`); orange is rehearsal/user voice | OWNER CONFIRMED | Nikita, 2026-12-05 22:18:26 GMT+3, `source_message_sha256=8ecb9113857b974d50df15c8bff2910531b275881f41ac54cb79754bae515358` |
| One visible product line; target/F1 line is blue | OWNER CONFIRMED | same 22:18 source |
| Old Pitch/duplicate detectors are removed only after F1 safely becomes the note source | OWNER CONFIRMED | same 22:18 source |
| F1 first feeds keyboard and PitchLine through one note-event stream; only then duplicate analyzers are deactivated | OWNER CONFIRMED | same 22:18 source |
| Dock tab `Notes` becomes `Key`; keyboard stays; `PianoRoll` canvas/note pills are removed from default product view | OWNER CONFIRMED | 22:07 source |
| TON-LAB becomes an instrument inside `Key`, not a second pitch detector | OWNER CONFIRMED | 22:18 source |
| Plaque is the key scene object and requires full atomic mechanics/animation work | OWNER CONFIRMED | Nikita, 2026-12-05 22:44:31 GMT+3, `source_message_sha256=d898a652de225da57f5d2bc518f044f36b181784cbd5e3e6b55e9805a8e6bb24` |
| A future Plaque agent is planned as Gwen6 for animations, mechanics and Plaque-Billy interaction | OWNER CONFIRMED as direction | same 22:44 source |
| Implementation GO for the reform | ABSENT | no OWNER GO in available material |
| Gwen6 final prompt scope | OPEN | atoms collected; prompt not finalized |

---

## 5. CURRENT IMPLEMENTATION - CONFIRMED

This is what actually exists in code at snapshot `49b5146`. These paths coexist today; the migration is not done.

```text
Legacy PitchCanvas path
  live store ref/voice
    -> splitSegments() / buildNotes()
    -> PitchCanvas live line and note blocks

LineV2Layer old diagnostic lane
  offline A8 frames from getA8RawSource()
    -> inline old lane
    -> gap/conf-based runs, no note quantization

LineV2Layer F1 lane
  same offline A8 frames
    -> buildContour()
    -> experimental F1 segments and notes

PianoRoll / useUpcomingNotes path
  vocal stem windowed analysis
    -> note pills above keyboard
    -> duplicate note producer

TON-LAB
  external iframe
    -> beLive.noteEvents@1
    -> reference part for testing
```

Plaque today is `RehearsalLyrics.tsx` + slot matrix + preview-line travel. Billy receives `activeLineIndex`; verdict-to-Billy is not implemented.

---

## 5A. OWNER-APPROVED TARGET ARCHITECTURE - NOT IMPLEMENTED

This is the approved destination, not the current app state. Do not read it as completed migration.

```text
one A8 cache
  -> F1 buildContour as the single product detector
  -> one normalized note-event stream
       -> PitchLine / Billy
       -> Key keyboard
       -> TON-LAB as reference source only
```

Rules:

- F1 first becomes the source of note events for keyboard and PitchLine.
- Only after that successful connection are duplicate analyzers deactivated.
- TON-LAB is an instrument/reference source, not a second detector.
- `Notes` becomes `Key`; keyboard stays; `PianoRoll` note pills/canvas leave the default product view.
- One visible product line; F1 target line is blue `C.voice`; orange stays rehearsal/user voice.

The product triad remains: **PitchLine + Billy + Plaque**. Implementation GO is absent.

---

## 5B. PLAQUE SCENE ARCHITECTURE - PROPOSED BY CEO, NOT IMPLEMENTED

Plaque should become the visual owner of the rehearsal scene, but not the owner of truth for other domains.

```text
DATA SOURCES
  F1 NoteEvent | WordSync | Lyrics markers | Billy verdict | Audio stems / Trigger

SIGNAL ADAPTERS
  normalize time, source, confidence, event type

PLAQUE
  Slot Layout       -> blocks, lines, words, preview
  Pitch Layer       -> reference, note events, key
  Billy Layer       -> verdict, focus, cue
  Trigger Layer     -> stem hits, envelopes, impulses
  Style Profiles    -> visual families
  Motion System     -> transitions, choreography, reduced motion

RENDERED REHEARSAL SCENE
```

Rules:

- Content, events, visual reactions and animations are separate concerns.
- CSS animation must not decide which block is active.
- Audio stems must not drive lyric time.
- Continuous energy should use CSS variables / scheduler, not full React re-render per audio frame.
- `initAudioReactiveEvents` and `initStemReactiveEvents` are registered in runtime, but full stem-trigger events are not yet available.
- Gwen6 must distinguish proven code facts from proposed scene architecture.

---

## 6. Confirmed technical facts

| Fact | Status | Source |
|---|---|---|
| Review branch tip and SHAs match CEO table | CONFIRMED | `git rev-parse`, `git log -1` |
| 17 untracked `Zone.Identifier` artifacts exist; no tracked modifications | CONFIRMED | `git status --porcelain` |
| F1 is `buildContour` in `src/sandbox702/pitchline/buildContour.ts` | CONFIRMED | snapshot `49b5146` |
| Legacy PitchCanvas uses live store and `splitSegments/buildNotes` | CONFIRMED | snapshot `49b5146` |
| LineV2Layer old lane and F1 lane both read A8 frames | CONFIRMED | `LineV2Layer.tsx`, `a8-raw-source.ts` |
| LIVE fixture `48e7ffbe...` has `voiceVoiced=1034`, `sourceVoice=1034`, `refVoiced=0` | OBSERVED: `refVoiced=0` in immutable LIVE fixture; root cause OPEN | fixture local verification |
| A8 fixture `7f29377e...` has 18,583 frames, measured hop 21 ms | CONFIRMED | fixture local verification |
| Run N/C/S complete; Run C is differential, not parity | CONFIRMED | `702-MP002-RUN-N-C-S-REPORT.md` |
| Run S matrix corrected with explicit `source/residue` fields | CONFIRMED | `702-MP002-RUN-S-ADMISSION-MATRIX-CORRECTION.md` |
| Terminal `hopSec=1s` false pass proven synthetically; not observed on full A8 fixture | CONFIRMED | correction report + Gwen5 review |
| `midiF` vs `midi` is a confirmed source mechanism; effect size unknown | CONFIRMED mechanism / OPEN impact | evidence reconciliation |
| Delivery-time `generation` confirmed; capture-time generation NOT AVAILABLE | CONFIRMED / NOT AVAILABLE | Bridge source audit |
| Slot matrix living doc is `docs/architecture/slot-matrix.md`; tombstone v2.2 is historical | CONFIRMED | docs/code scout |
| Preview line uses `GROW/TRAVEL/DISSOLVE/ENTER`, travel target `containerHeight`, one reflow | CONFIRMED | `RehearsalLyrics.tsx`, `measure-next-block.ts` |
| Billy receives `activeLineIndex`; bridge writes CSS vars; no verdict-to-Billy path in app | CONFIRMED | Billy source scout |
| `data-sync`, `data-w`, `PlaqueSlot`, verdict-to-Billy are prototype/gap, not app reality | CONFIRMED | plaque atom inventory |

---

## 7. Open questions

| Question | Owner | Blocked by |
|---|---|---|
| Final Gwen6 prompt scope | OWNER Nikita / CEO | CEO Gwen6 prompt accepted; Nikita GO pending for final dispatch |
| Can Gwen6 read pinned GitHub sources directly | CEO / 702 | Repository Access Preflight result |
| Which prototype plaque attributes become canon | CEO / Nikita | `data-w`, `data-msgs`, `data-billy`, `data-dots`, `data-channel` decisions |
| Next Line semantics conflict | CEO / 702 | `styles-system.md` says next block; current renderer/CSS suggests next line in block; mark OPEN |
| Whether `near` remains forbidden | CEO | verdict semantics decision |
| Whether line mode ever receives verdict highlight | CEO | P1B neutral-line rule |
| Whether Gwen5 gets byte-level fixtures for independent recheck | Nikita | fixture transfer |
| Whether TON-LAB stays iframe or becomes native React | CEO/OWNER | implementation architecture decision |
| Whether a new note-event contract is approved | CEO | contract design |
| Implementation GO for Plaque/Gwen6/reform | Nikita | explicit GO |

---

## 8. Active defects and risks

| Risk | Status | GO? |
|---|---|---|
| `hopSec=1s` terminal inflation | source defect confirmed | no implementation GO |
| `midiF` not updated by octave classification | mechanism confirmed, impact unknown | no implementation GO |
| F1 ignores `source/residue/unconfirmed` | confirmed rule | no implementation GO |
| `VoiceFrame` field erasure in adapters | confirmed route risk | no implementation GO |
| capture-time generation | NOT AVAILABLE | evidence required |
| LIVE ref empty | OBSERVED: `refVoiced=0` in immutable LIVE fixture; root cause OPEN | no implementation GO |
| duplicate analyzers consuming resources | product decision to retire; not yet implemented | no implementation GO |
| Plaque prototype attributes not in app | GAP | no implementation GO |

---

## 9. Constraints

- READ-ONLY unless explicit GO.
- No production/main changes.
- No deploy.
- No operator.
- No external-agent contact without owner request.
- FROZEN zones stay stopped without OVERRIDE.
- `Zone.Identifier` artifacts are never staged.
- OWNER decisions are never inferred from GPT_11 or 702 text.
- Technical verdicts are not product decisions.

---

## 10. Evidence pointers

- `GPT11-SESSION-JOURNAL.md`
- `GPT11-EVIDENCE-INDEX.md`
- canonical repository index: `../evidence/EVIDENCE-INDEX.md`
- baseline: `../REVIEW-BASELINE.md`
- recent CEO report: `../../../../Downloads/702-GPT11-ROLLING-HANDOFF-SYSTEM-REPORT.md` if available outside repo; otherwise treat as external evidence listed in the GPT11 evidence index
- Plaque atoms: `C:/Users/nikit/Downloads/702-MP002-PLAQUE-ATOM-INVENTORY.md`

---

## 11. Next continuation point

A new GPT_11 session should:

1. Read this CURRENT-HANDOFF completely.
2. Read the latest 3 journal entries.
3. Open only the evidence links needed for the current question.
4. Confirm or challenge the Plaque atom inventory and the CEO-expanded Plaque Scene Architecture.
5. Run or review the Gwen6 Repository Access Preflight before architecture work.
6. Treat Web Dev output as Plaque Lab / Simulation until source access is proven.
7. Await Nikita's decision on final Gwen6 dispatch and prompt scope.
8. Do not assume implementation GO.

---

## 12. Handoff rules reminder

- CURRENT-HANDOFF = replaceable.
- SESSION-JOURNAL = append-only.
- EVIDENCE-INDEX = navigation only.
- Raw OWNER and GPT_11 statements are preserved in journal.
- Corrections are new journal entries with `supersedes`.
- If evidence conflicts with an OWNER decision, mark both and ask Nikita.
