# CEO-HARM1-DECISION-PREREG
**beLive · Decision pre-registration for EXP-01c · 2026-12-19**

Owner: Никита  
Architect: GPT-11  
Status: CEO ACCEPT — decision rules registered before EXP-01c results  
Mode: design / preregistration only  
Execution: NOT AUTHORIZED  
Code/config/F1/R2/defaults: MUST NOT CHANGE

---

## 0. Purpose

Pre-register how CEO will interpret a controlled harm0 vs harm1 comparison so that the result cannot be rationalized after observing the outputs.

The tested factor is only the harmonic preference mechanism represented by preferHarmonicOctave (the exact implementation identity and call sites must be verified in the EXP-01c prereg). All other inputs and processing stages must be held constant.

This document does not declare harm0 or harm1 correct. It does not grant permission to run EXP-01c.

## 1. Definitions and interpretation boundary

- harm1: current/configured harmonic preference enabled.
- harm0: same pipeline with that preference disabled.
- down-ctx: candidate down events classified as context/continuity rather than independently confirmed new lower notes, under frozen event definitions.
- real-down candidate set: the seven named events below, **predeclared candidates for independent OWNER adjudication**, not ground-truth labels:
  - Creep E27
  - Back To Black E8, E13, E17, E30, E35, E38
- up-events: separately tracked upward event set; do not pool with down events.
- raw: detector output before stabilization.
- stabilized: output after the exact frozen stabilize path.
- contour: derived display/event representation; not the raw measurement.

The seven candidate events must not be called confirmed real down until independent OWNER annotation is complete. Their names are frozen here to prevent post-hoc selection, not to pre-judge the labels.

## 2. Experimental validity requirements

Before comparing outcomes, the prereg must establish:

1. Identical source asset and PCM SHA for harm0 and harm1.
2. Identical decoder/build, sample rate, channels, channel policy, frame length, hop, window, and timebase.
3. Identical detector version and every option except the single harmonic preference switch.
4. Identical stabilization implementation and options.
5. Identical contour construction and event extraction.
6. Deterministic run IDs and output manifests for both arms.
7. No reference MIDI, MorningDaw labels, OWNER labels, or post-hoc event selection used as input to either arm.
8. Event matching is defined before results, with unmatched events retained as created/removed rather than silently paired.
9. Raw, stabilized, and contour outputs are reported separately.
10. Exact source line(s) where preferHarmonicOctave acts are identified; if the toggle changes more than one behavior, narrow the causal claim accordingly.

If any condition fails, the comparison is NOT-VERIFIABLE or STOP, not a valid causal finding.

## 3. Pre-registered outcome matrix

### Outcome A — harm0 removes many down-ctx events and preserves the seven real-down candidates

Observed pattern: Relative to harm1, harm0 materially reduces down-ctx events while the seven predeclared candidate events remain present and materially equivalent in the relevant raw/stabilized/contour representations.

Permitted interpretation:
- The harmonic preference mechanism is implicated in producing or preserving some down-ctx behavior.
- The mechanism may be a candidate for a later conditional gate or context-sensitive policy.
- The seven candidate events appear not to require harm1 under this comparison, pending independent OWNER labels.

Not permitted:
- “harm1 is bad.”
- “harm0 is correct.”
- “All down-ctx events are false.”
- “The seven candidates are confirmed real notes.”
- Changing the default or deleting the mechanism.

**Decision:** FINDING. Keep current default unchanged. After EXP-03R OWNER adjudication, consider a separate design proposal for a narrowly scoped gate. No gate is designed or implemented by this prereg.

### Outcome B — harm0 removes both down-ctx events and one or more of the seven real-down candidates

Observed pattern: harm0 reduces down-ctx but also removes, shifts, or materially degrades one or more predeclared candidate events.

Permitted interpretation:
- The harmonic mechanism contributes to detection/selection of those events.
- Whether that contribution preserves real notes or creates false notes is unresolved until independent OWNER adjudication.
- The mechanism exhibits a sensitivity/specificity trade-off that must be quantified.

Not permitted:
- Claiming harm1 creates genuine notes.
- Claiming harm0 deletes genuine notes.
- Using detector confidence, MorningDaw, or spectral plausibility as a substitute for OWNER labels.
- Choosing whichever arm has fewer down events.

**Decision:** FINDING. No default change. Wait for EXP-03R labels and cross-review. If labels remain uncertain, preserve UNKNOWN/ABSTAIN; do not resolve by majority vote over acoustic features.

### Outcome C — harm0 does not materially change down events

Observed pattern: The pre-registered event comparison finds no material change in down-ctx or candidate down events between harm0 and harm1 within the declared sensitivity.

Permitted interpretation:
- This tested harmonic preference switch is not shown to be the cause of the observed down-event behavior under the tested pipeline and tracks.
- Investigate other stages, especially raw detector behavior, cycle alternation, and stabilization, in a separate preregistered experiment (R3 or equivalent).

Not permitted:
- “harm1 has no effect anywhere.”
- “The stabilizer is therefore the cause.”
- Combining this result with a different decoder or altered options and still calling it the same experiment.

**Decision:** FINDING. Harmonic mechanism not implicated by this probe; next causal question is a separately preregistered raw-vs-stabilize analysis. No code change.

### Outcome D — harm0/harm1 materially changes upward events

Observed pattern: Up-event set changes beyond predeclared matching tolerance, whether or not down-events change.

Permitted interpretation:
- The harmonic preference switch has a direction-asymmetric or broader effect requiring separate analysis.
- Upward changes must be reported independently, with raw/stabilized/contour provenance.

Not permitted:
- Folding up-event changes into the down-event conclusion.
- Assuming symmetry between upward and downward octave behavior.
- Retuning thresholds or changing the primary outcome after seeing the result.

**Decision:** FINDING and open a separate up-event question. The down-event conclusion remains whatever the predeclared down analysis supports; no pooled “overall improvement” claim.

### Outcome E — harm0/harm1 changes raw rows but not stabilized/contour events, or vice versa

Permitted interpretation:
- The effect is stage-localized.
- If raw changes disappear after stabilization, report that stabilization absorbs the detector difference.
- If raw is unchanged but later outputs differ, investigate the exact downstream transform and identity; do not attribute the change to the detector.

**Decision:** FINDING if provenance and parity are valid; otherwise NOT-VERIFIABLE. Do not collapse stages into one event count.

### Outcome F — parity, provenance, or determinism fails

Examples: source/PCM SHA differs; options differ beyond the single toggle; decoder differs; event matching is ambiguous or changes after unblinding; Tier A parity fails; raw/stabilized outputs cannot be tied to the same input identity.

**Decision:** STOP or NOT-VERIFIABLE, depending on whether protocol was violated or required source is unavailable. No causal conclusion.

## 4. Primary and secondary outcomes

**Primary outcome:** paired change in the predeclared down-ctx event set between harm0 and harm1, measured separately at raw, stabilized, and contour stages.

**Protected candidate outcome:** retention and measurement stability of the seven named candidate down events. This is a tracking outcome, not a ground-truth score until OWNER adjudication.

**Secondary outcomes:**
- changes in all other down events;
- changes in upward events;
- created / removed / shifted / unchanged event counts;
- per-track and per-event results;
- raw detector value changes, including midiF, confidence, voiced state, and available harmonic evidence;
- stabilization effects;
- contour segmentation effects;
- runtime/performance, if measured under a fixed protocol.

No single aggregate count may replace the paired event-level table.

## 5. Statistical and reporting rules

- Report event-level paired outcomes and per-track summaries.
- Treat events within one track/physical episode as dependent; do not claim 113 independent samples.
- Do not select a threshold or matching tolerance after viewing results.
- Show unmatched events explicitly.
- Report absolute counts and denominators.
- If sample size is too small for a stable estimate, say so.
- No post-hoc subgroup definition.
- No post-hoc reclassification of the seven candidate events.
- Do not use the result to train/tune a classifier on the same set and then report the same set as evaluation.

## 6. Labels and authority

EXP-01c is a detector-mechanism comparison, not a truth-labeling experiment.

Truth adjudication is separate:
- EXP-03R provides the independent annotation process.
- OWNER labels remain authoritative for the designated observation set.
- Gwen_2 reviews statistical/annotation validity.
- 702_1 checks package integrity and protocol compliance.
- CEO interprets combined evidence.
- Никита retains final authority and implementation GO.

MorningDaw, pseudo-reference, detector confidence, spectral peak prominence, ACF/CMND, and harmonic energy cannot independently certify LEAD or REAL_PITCH.

## 7. Result vocabulary

Allowed:
- FINDING
- NOT-VERIFIABLE
- STOP
- NO MATERIAL EFFECT DETECTED UNDER THIS PROBE (as a bounded finding)

Not allowed for this exploratory probe:
- PASS meaning “harm0/harm1 correctly identifies real notes”
- “harm1 is good/bad”
- “harm0 is ground truth”
- “down events fixed”
- “resolver ready”
- “production safe”

## 8. Required report format

1. Input identity and source/PCM SHA.
2. Tier A/B designation and decoder/build.
3. Single changed option and exact implementation site.
4. Raw parity result.
5. Event matching protocol and preregistration SHA.
6. Raw-stage paired table.
7. Stabilized-stage paired table.
8. Contour-stage paired table.
9. Seven candidate events individually listed, without truth labels unless OWNER labels are already independently frozen.
10. Up-event changes, separately.
11. Confounds, missingness, and deviations.
12. Result classification under Section 3.
13. Explicit statement: no code/default/threshold change authorized.

---

**CEO disposition:** ACCEPT as pre-registered decision framework for EXP-01c. EXP-01c remains NOT AUTHORIZED. No code, config, F1/R2, preferHarmonicOctave, D0, resolver, or operator changes authorized.
