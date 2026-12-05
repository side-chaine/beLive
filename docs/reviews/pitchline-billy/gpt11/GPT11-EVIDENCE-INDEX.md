# GPT11 EVIDENCE INDEX

Navigation layer for GPT_11 sessions. Do not duplicate report bodies. Do not compete with the canonical repository index.

Canonical full evidence index: `../evidence/EVIDENCE-INDEX.md`  
Canonical review baseline: `../REVIEW-BASELINE.md`

This file answers: which evidence exists, where it is, how it is identified, and what it is for.

---

## 0. Current handoff documents

| # | class | path | sha256 | source | verdict | owner-decision ref | freshness | note |
|---:|---|---|---|---|---|---|---|---|
| 1 | handoff-doc | `gpt11/GPT11-CURRENT-HANDOFF.md` | `3106278e1f9c888aede16e77b1d22e5232b9e8cd55cc1c08c300b9706b403fde` | 702 | CONFIRMED | GPT11-GWEN6-PREP-2026-12-06-0043 | CURRENT | replaceable snapshot; last_verified_tip 77c0ad |
| 2 | journal-entry | `gpt11/GPT11-SESSION-JOURNAL.md` | `661bd037a48107a76f95049e0c907dec99b0ea4354b0b232698cbc5d2ffad0fc` | 702 | CONFIRMED | 22:07 / 22:18 / 22:44 OWNER + CEO Gwen6 prompt | CURRENT | append-only; latest entry = Gwen6 prep refresh |
| 3 | handoff-doc | `gpt11/GPT11-EVIDENCE-INDEX.md` | NOT RECORDED | 702 | CONFIRMED | GPT11-HANDOFF-2026-12-05-2315 | CURRENT | self-reference not stored; use external manifest if needed |

---

## 1. Canonical review documents

| # | class | path | sha256 | source | verdict | owner-decision ref | freshness | note |
|---:|---|---|---|---|---|---|---|---|
| 4 | architecture-doc | `REVIEW-BASELINE.md` | `d13e54efc5b0cc80fc2df1e758a9800f4ad13d56b717426309e95a66cd3b0fa6` | 702/GPT11/Gwen5 review setup | CONFIRMED | OWNER GO 05.12 | CURRENT | branch purpose, SHAs, dependency maps |
| 5 | evidence-index | `evidence/EVIDENCE-INDEX.md` | `a31afbbaa7d77bbf2f5654c46fbc1e16e5e58a15d841bf3696c7f04564f7dde1` | 702 | CONFIRMED | review evidence commit | CURRENT | canonical full SHA-256 table; do not copy |

---

## 2. CEO / OWNER decision sources

| # | class | path / source | sha256 | source | verdict | owner-decision ref | freshness | note |
|---:|---|---|---|---|---|---|---|---|
| 6 | owner-decision | transcript user message 2026-12-05 22:07:45 GMT+3 | `aecc26bc41c8b58a8c43e68fb078becda4e054f3951933e7cbbf7f43f52e036d` | Nikita | OWNER CONFIRMED | F1 target / Notes to Key / Ton in Key | CURRENT | raw statement in journal |
| 7 | owner-decision | transcript user message 2026-12-05 22:18:26 GMT+3 | `8ecb9113857b974d50df15c8bff2910531b275881f41ac54cb79754bae515358` | Nikita | OWNER CONFIRMED | one line / blue F1 / orange user / sequence | CURRENT | raw statement in journal |
| 8 | owner-decision | transcript user message 2026-12-05 22:44:31 GMT+3 | `d898a652de225da57f5d2bc518f044f36b181784cbd5e3e6b55e9805a8e6bb24` | Nikita | OWNER CONFIRMED as direction | Plaque / Gwen6 | CURRENT | final Gwen6 prompt OPEN |
| 9 | ceo-checkpoint | 2026-12-05 23:15:11 GMT+3 CEO checkpoint quote | `0c0567f8d0934cea0f57676ac7d0b9e497a0ae59dd2ccc20785da957f28e4efd` | GPT_11 / CEO | CONFIRMED | GPT11-HANDOFF-2026-12-05-2315 | CURRENT | raw statement in journal |
| 10 | owner-go | user selection `Да, публикуй` | NOT AVAILABLE as standalone SHA | Nikita | OWNER CONFIRMED | publish three handoff docs | CURRENT | GO recorded in session action |
| 10a | ceo-checkpoint | CEO Gwen6 prompt, 2026-12-06 00:43 | `5ab9fb9b2336d1038c5b9daf6d38bcd3fd54751f24e2b6b6ad666b770a8637cb` | GPT_11 / CEO | ACCEPTED with 702 corrections | Gwen6 prep refresh | CURRENT | raw statement in journal |
| 10b | ceo-report | `C:/Users/nikit/Downloads/702-GWEN6-CEO-BRIEF-WITH-FULL-PLAQUE-ATOMS.md` | `214b1ca828ef9ba21def0c3524855030e3b370c5d76662bca96d33c4cdaf9cbb` | 702 | CONFIRMED | Gwen6 brief | CURRENT | Downloads-only; transfer required for Gwen6 |

---

## 3. Recent CEO-facing reports

These files are in `C:/Users/nikit/Downloads` and are not copied into the review branch by this handoff.

| # | class | path | sha256 | source | verdict | owner-decision ref | freshness | note |
|---:|---|---|---|---|---|---|---|---|
| 11 | ceo-report | `C:/Users/nikit/Downloads/702-GPT11-ROLLING-HANDOFF-SYSTEM-REPORT.md` | `6d6092b14938da15cc63e07d527d0b4ab07b483320c507815f270ba214690380` | 702 | CONFIRMED | handoff design | CURRENT | source for three-doc structure |
| 12 | ceo-report | `C:/Users/nikit/Downloads/702-MP002-PLAQUE-ATOM-INVENTORY.md` | `7cdbc4973c04abad051dad6e26c45bac376550299fe3ee40419c4ea4f41237f0` | 702 | CONFIRMED | Gwen6 context prep | CURRENT | atom inventory only, not final prompt |
| 13 | ceo-report | `C:/Users/nikit/Downloads/702-MP002-PITCHLINE-KEY-REFORM-PLAN-FOR-CEO.md` | `571140fdf224060a2b98130663329005b62be1dc0f78ea4d507b4878e7d7f12b` | 702 | CONFIRMED | reform plan | CURRENT | no implementation GO |
| 14 | ceo-report | `C:/Users/nikit/Downloads/702-MP002-EVIDENCE-RECONCILIATION.md` | `f2716d914309e02bb74092a9cbe24b893d26e403aad512e9d5d3cd472f829de9` | 702 | CONFIRMED | MP-002 closeout evidence | CURRENT | five CEO closeout items |
| 15 | ceo-report | `C:/Users/nikit/Downloads/702-MP002-RUN-N-C-S-REPORT.md` | `215a6d2f34ffa8ba7c0a83fcaa2a734664e1157028b0cfc59ee7537304ba2baf` | 702 | CONFIRMED | Run N/C/S | CURRENT | differential, not parity |
| 16 | ceo-report | `C:/Users/nikit/Downloads/702-MP002-RUN-S-ADMISSION-MATRIX-CORRECTION.md` | `648233e0696ac0e7ebde70b792a6197874287e44d21c069fef736d9e967a803b` | 702 | CONFIRMED | Run S correction | CURRENT | corrected admission matrix |
| 17 | ceo-report | `C:/Users/nikit/Downloads/702-MP002-GWEN5-INDEPENDENT-RUN-REVIEW-ANALYSIS.md` | `207b7849a79c28366278437d98ab99cc9f73cbbe867fa11ce193330158039288` | 702 | CONFIRMED | Gwen5 review analysis | CURRENT | does not replace Gwen5 byte recheck |

---

## 4. Fixtures

| # | class | path | sha256 | source | verdict | owner-decision ref | freshness | note |
|---:|---|---|---|---|---|---|---|---|
| 18 | fixture | `C:/Users/nikit/Downloads/mp002-live-fixture-48e7ffbe9aa1.json` | `48e7ffbe9aa17ab286260a1764eac6269da184a2ba9cd127958ada3e2eed947e` | owner browser | CONFIRMED | GO-01 capture | IMMUTABLE | `voiceVoiced=1034`, `refVoiced=0` |
| 19 | fixture | `C:/Users/nikit/Downloads/mp002-a8-fixture-7f29377e45de.json` | `7f29377e45de5769f639b035a4f8214fe133126cb819f3d791ea99cc2562ce21` | owner browser | CONFIRMED | A8 capture | IMMUTABLE | 18,583 frames, hop 21 ms |
| 20 | fixture | `C:/Users/nikit/Downloads/go01-fixture-7e1d4e81df98.json` | `7e1d4e81df9830894499d6bf29c6aef0d8a36b72971858f960799ab5fc565bbf` | owner browser | CONFIRMED | empty-state evidence | HISTORICAL | empty by pitch; not usable for parity |
| 21 | fixture | `C:/Users/nikit/Downloads/mp002-run-s-synthetic-input-4fb84d401339.json` | `4fb84d4013390f014944fc2e65d6029216423319b3224ac8aee4049cd3310f32` | 702 | CONFIRMED | Run S correction | IMMUTABLE | explicit `source/residue` |

---

## 5. Source blobs at snapshot `49b5146`

| # | class | path | git-blob-sha | source | verdict | owner-decision ref | freshness | note |
|---:|---|---|---|---|---|---|---|---|
| 22 | source-file | `src/sandbox702/pitchline/LineV2Layer.tsx` | `673375a1a040c15bc027e3458b11b13fd9070e4d` | snapshot | CONFIRMED | review base | CURRENT | F1 / old lane |
| 23 | source-file | `src/sandbox702/pitchline/buildContour.ts` | `b52e5af3b92daf52ede040830deb0c7e622bbf72` | snapshot | CONFIRMED | review base | CURRENT | F1 detector |
| 24 | source-file | `src/sandbox702/pitchline/contract.ts` | `e88cb868d846cf327f936e5eb590820ed97fe879` | snapshot | CONFIRMED | review base | CURRENT | F1 params |
| 25 | source-file | `src/components/pitchviz/core.ts` | `eb88c5205afe81b15b726868ef4bb61be8579e9a` | snapshot | CONFIRMED | review base | CURRENT | Legacy `splitSegments` |
| 26 | source-file | `src/components/pitchviz/notes.ts` | `f583cb022be4d4aacf77cf34228ff6fcd8471704` | snapshot | CONFIRMED | review base | CURRENT | Legacy `buildNotes` |
| 27 | source-file | `src/components/pitchviz/PitchCanvas.tsx` | `d9d679929c71ec2c3b237d29c5813851e418ff08` | snapshot | CONFIRMED | review base | CURRENT | canonical LF blob; working tree CRLF is checkout artifact |

---

## 6. Plaque atoms source pointers

| # | class | path | source | verdict | freshness | note |
|---:|---|---|---|---|---|---|
| 28 | architecture-doc | `docs/architecture/slot-matrix.md` | living doc | CONFIRMED | CURRENT | source of truth for slot matrix |
| 29 | architecture-doc | `docs/architecture/slot-matrix-system-v2.2.md` | historical tombstone | HISTORICAL | HISTORICAL | do not use as code truth |
| 30 | prototype | `C:/Users/nikit/Downloads/BILLY-F2B-TEXTPLATE.html` | Gwen4 prototype | PROPOSED | REFERENCE | `data-w/verdict/channel/dots/msgs/billy` vocabulary |
| 31 | source-file | `src/components/RehearsalLyrics.tsx` | snapshot | CONFIRMED | CURRENT | plaque renderer and PS travel |
| 32 | source-file | `src/slot-matrix/compute-slot-matrix.ts` | snapshot | CONFIRMED | CURRENT | slot computation |
| 33 | source-file | `src/slot-matrix/measure-next-block.ts` | snapshot | CONFIRMED | CURRENT | one-reflow shadow measurement |
| 34 | source-file | `src/data/transition-presets.ts` | snapshot | CONFIRMED | CURRENT | five presets |
| 35 | source-file | `src/stores/wordSync.store.ts` | snapshot | CONFIRMED | CURRENT | word/line mode gates |

---

## 6A. Portability status

| Location class | Items | Access rule |
|---|---|---|
| Directly in GitHub review branch | rows 1-5, 22-35 | any GPT_11 session can open by branch/path; use these first |
| Transcript / OWNER source SHAs | rows 6-10 | preserved in `GPT11-SESSION-JOURNAL.md`; reopen corresponding journal entry, not local files |
| Downloads-only CEO reports | rows 11-17 | exist only on Nikita's machine; next GPT session cannot open them; request transfer from Nikita if needed; do not copy blindly |
| Immutable fixtures | rows 18-21 | bytes stay in Downloads with SHA-256; transfer only by OWNER decision; never treat SHA alone as available bytes |
| External prototype | row 30 | Downloads-only; treat as reference vocabulary, not app code |

Rule: a SHA-256 proves identity only when the bytes are available. For rows 11-21, the next GPT session has identity but not portable access.

---

## 7. Do-not-use / caution

| Item | Reason |
|---|---|
| 17 `Zone.Identifier` files | untracked Windows artifacts; never stage |
| `slot-matrix-system-v2.2.md` | historical; wrong MAX lines; stale file names |
| `near` verdict as production state | forbidden by current adapter |
| `flap4Rate` | revoked |
| GPT_11 conclusions labeled as OWNER decisions | not allowed |
| report bodies copied into handoff | not allowed; link only |

---

## 8. Correction rule

If an evidence item is superseded:

- add a new row;
- mark old row `SUPERSEDED`;
- add `supersedes: <old sha/path>` in the journal;
- never edit old report bytes.
