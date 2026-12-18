# CEO-EVIDENCE-VERDICT-CONTRACT-v0
**beLive · Design-only architecture contract · 2026-12-19**

Owner: Никита  
Architect: GPT-11  
Status: CEO ACCEPT — design proposal for cross-review; NOT implementation authorization  
Scope: Future evidence architecture for F1 / multi-pitch / voice-role / line tracking.  
Out of scope: code, runtime, F1/R2 changes, resolver, operator, EXP execution, D0, thresholds, production UI implementation.

---

## 0. Executive rule

beLive must preserve the distinction between:

1. What the signal contains — observations.
2. Which pitch hypotheses are acoustically plausible — candidates.
3. What evidence is available for a frame/event — evidence.
4. What the system is willing to claim — verdict.
5. Whether an event belongs to a continuing musical line — a separate line diagnostic.

No downstream layer may silently rewrite an upstream layer. A verdict must reference the evidence that supports it. A UI component must not turn an uncertain or abstained result into a confident musical statement.

**Core invariant: measured pitch ≠ real musical note ≠ lead voice ≠ continuation of the same line.**

Abstain is a valid outcome. It is not an error state to hide, and it is not equivalent to ARTIFACT, OTHER, or UNKNOWN.

## 1. Layer model

### 1.1 RawObservation

Purpose: immutable record of source material and direct measurements before semantic interpretation.

A RawObservation may represent a PCM asset, analysis frame, time window, or detector output. Its granularity must be explicit.

Required identity/provenance:
- observation_id
- asset_id; source_kind: mic / vocal_stem / instrumental_stem / synthetic / reference / other
- asset_sha256 and, where applicable, pcm_sha256
- decoder_id, decoder_version, decoder_build
- sample_rate, channel_count, sample_count, duration_samples
- channel_policy and any downmix matrix / selection policy
- frame_length_samples, hop_length_samples, window_function
- timebase_id, frame_index, start_sample, end_sample
- analysis_tool, analysis_version, options_sha256
- created_at and deterministic-run identifier

Payload examples: RMS, spectral magnitudes, spectral flux, ACF/CMND samples, raw detector output, raw voiced/confidence flags.

Rules:
- Store raw values and units; do not store only normalized or rounded display values.
- Missing is null with a reason where known, never silently converted to zero.
- Preserve channel-level observations when stereo may contain distinct voices.
- Never attach LEAD/BACKING/DOUBLE labels here.
- Never overwrite observations with stabilized, corrected, or UI-smoothed values.
- Every transformation creates a new derived record with parent references and transform version.

### 1.2 PitchCandidates

Purpose: represent zero or more acoustically plausible pitch hypotheses for a frame/window.

A candidate is a hypothesis, not a verdict and not a voice identity. Cardinality is **0..N**.

Each candidate should carry:
- candidate_id, observation_id
- f0_hz, midi_float, optional cents relative to a named reference
- candidate rank only as an ordering within the same frame, not a quality truth
- detector / estimator identity and version
- periodicity evidence: ACF/CMND values and exact lag/period definitions
- harmonic/subharmonic support observations
- local stability and uncertainty interval where measurable
- candidate_origin: detector / harmonic alternative / model hypothesis / synthetic
- candidate_status: available / invalid / missing / pruned, plus reason
- parent observation IDs and computation provenance

Rules:
- A strong spectral peak is not automatically a fundamental.
- A candidate does not establish that a musical note occurred.
- A candidate does not establish LEAD, BACKING, DOUBLE, or line membership.
- Candidate generation and candidate selection are separate operations.
- Any pruning must be recorded, including policy/version and removed candidate IDs.
- Candidate scores from different estimators are not comparable unless calibrated.
- Zero candidates is allowed; one candidate is not assumed; multiple candidates must not be collapsed merely to satisfy a single-F0 consumer.

### 1.3 FrameEvidence

Purpose: assemble evidence for a defined frame or event without issuing the final semantic claim.

Required fields:
- evidence_id, scope: frame / run / event / phrase
- observation_refs[], candidate_refs[]
- time_start, time_end, timebase_id
- raw_measurements and derived_measurements kept distinct
- reference_context with provenance and role: actual reference / pseudo-reference / none
- signal_conditions: onset/transition, overlap, clipping, noise, support length, channel ambiguity
- evidence_builder_version, options_sha256, input_manifest_sha256
- limitations[] and missing_evidence[]

Evidence may include acoustic support for candidate periods, competing period hypotheses, local continuity, event/context contrast, onset/transition indicators, multiple simultaneous candidates, and reference agreement only when a genuine reference exists and is explicitly identified.

Rules:
- Evidence may support multiple competing hypotheses.
- Evidence must preserve conflicts; it must not average contradictions away.
- MorningDaw or any pseudo-reference is contextual evidence only, not ground truth.
- No reference available is NOT_AVAILABLE, not zero overlap or a negative label.
- FrameEvidence is not itself a pass/fail, correctness score, or user-facing claim.

### 1.4 Verdict

Purpose: issue a versioned, auditable semantic decision from a specific FrameEvidence object.

Every Verdict must include:
- verdict_id, evidence_id, verdict_policy_id, verdict_policy_version
- decision_state: DECIDED / ABSTAIN / NOT_EVALUATED
- the three independent semantic dimensions below
- per-dimension confidence and calibration metadata
- evidence_note, abstain_reasons[], limitations[]
- issued_at, deterministic-run ID, provenance links

#### Independent dimensions

**A. pitch_status**
- REAL_PITCH: evidence supports a real periodic pitch component/event.
- ARTIFACT: evidence supports that the apparent pitch event is a measurement/detection artifact.
- UNCERTAIN: evidence is insufficient or conflicting.

This dimension does not state whether the pitch belongs to the lead singer.

**B. voice_role**
- LEAD
- BACKING
- DOUBLE — primarily unison/octave doubling of another vocal line
- MULTIPLE — simultaneous roles/components cannot honestly be reduced to one
- UNKNOWN

Role is independent of pitch reality. A real backing note is validly REAL_PITCH + BACKING. A real note can have UNKNOWN role.

**C. musical_event**
- NOTE
- REGISTER_SHIFT
- TRANSITION
- OTHER
- UNKNOWN

A real pitch may be a transition or register shift rather than a new note. Do not infer event type solely from pitch direction or duration.

#### Confidence

Confidence is a **vector**, not one global scalar:
- confidence.pitch_status
- confidence.voice_role
- confidence.musical_event

Each confidence entry includes:
- numeric value only if the producing method defines it;
- method/model/version;
- calibration dataset/version or NOT_CALIBRATED;
- uncertainty/interval where available.

A detector confidence is not a calibrated probability that the event is a lead note. Do not rename raw confidence to probability.

#### Abstention

Abstention is explicit and must be dimension-specific:
- Each semantic dimension carries its own decision state: DECIDED / ABSTAIN / NOT_EVALUATED.
- The Verdict also carries an overall decision_state, derived by a versioned policy; it must not erase the per-dimension states.
- An affected dimension is marked UNCERTAIN (pitch_status or musical_event) or UNKNOWN (voice_role), with an explicit abstain reason.
- Preserve dimensions that can be decided independently. Example: pitch_status=REAL_PITCH may be DECIDED while voice_role=UNKNOWN is ABSTAIN.
- Do not mark the whole Verdict ABSTAIN merely because one dimension abstained if other dimensions have valid independent decisions.

Canonical reasons:
- PERIOD_DOUBLING_AMBIGUITY
- COMPETING_PITCH_HYPOTHESES
- INSUFFICIENT_SUPPORT
- ONSET_OR_TRANSITION
- OVERLAP_UNRESOLVED
- ROLE_NOT_IDENTIFIABLE
- REFERENCE_UNAVAILABLE
- PROVENANCE_INCOMPLETE
- OUT_OF_DISTRIBUTION
- CONFLICTING_EVIDENCE

Important distinction:
- ARTIFACT is a positive claim that the apparent event is an artifact.
- ABSTAIN means the system does not know which claim is justified.
- UNKNOWN is a semantic field value, not a substitute for missing provenance.
- NOT_EVALUATED means no decision was attempted.

No evidence pattern such as rho2 > rho1, cycle alternation, energy at a subharmonic, octave direction, or short duration may alone force REAL_PITCH, ARTIFACT, or TRUE_LOW.

## 2. Line-joinability — separate diagnostic

Line-joinability answers: **does this event belong to a particular continuing musical line?**

It is not a fourth pitch verdict and must not rewrite pitch_status, voice_role, or musical_event.

Allowed states:
- LOCAL_EVENT: event exists locally; no line relation evaluated.
- LINE_COMPATIBLE: evidence is compatible with a proposed line continuation, but not enough to join.
- LINE_JOINED: a versioned line-tracking policy has joined the event to a specific line.
- OTHER_LINE: evidence supports a different line identity.
- NONE: evaluated and no applicable line relation exists.
- UNKNOWN: insufficient/conflicting evidence.

Required diagnostic fields:
- line_diagnostic_id, event_verdict_refs[]
- line_tracker_id, line_tracker_version
- candidate_line_id (nullable)
- state, confidence with calibration metadata
- join_evidence[], conflicts[], abstain_reasons[]
- provenance_refs[]

Constraints:
- Temporal proximity alone is insufficient.
- Similar pitch alone is insufficient.
- Octave relation alone is insufficient.
- A Series grouping does not establish one physical episode or one line.
- Backing/double overlap may be a separate line, a related line, or MULTIPLE; do not force a join.
- A line tracker may propose a join, but the event Verdict remains immutable.
- Any line join is reversible only by emitting a new versioned diagnostic; never rewrite historical evidence.

## 3. Risk-coverage — separate evaluation object

Risk-coverage measures the trade-off between making claims and abstaining. It is an evaluation object, not a runtime threshold policy.

Required fields:
- evaluation_id, dataset_manifest_sha256, label_manifest_sha256
- model_or_policy_id, version, preregistration SHA
- eligible_count, covered_count, abstained_count
- coverage = covered_count / eligible_count
- abstain_rate = abstained_count / eligible_count
- risk_on_covered with numerator, denominator, error definition
- risk_by_class with counts and uncertainty
- risk_coverage_curve[] with each point's predeclared operating rule
- cluster/stratum information, confidence intervals, missingness, limitations

Rules:
1. Define eligibility and error before unblinding.
2. Report numerator and denominator; percentages alone are insufficient.
3. Cluster dependence by track/physical episode must be respected. Frames from one run are not independent samples.
4. Show per-track/per-class results; aggregate metrics cannot hide a catastrophic subgroup.
5. No threshold selection or tuning on the same 113-event set used for evaluation.
6. If a curve is descriptive only, label it descriptive; do not select a best operating point.
7. With six tracks and 113 events, estimates are exploratory and likely have wide uncertainty. They do not establish generalization, calibrated confidence, production safety, or a universal threshold.

## 4. Boundary with frozen R2 scoring and existing gates

This contract is additive. It does **not** redefine or replace:
- frozen R2 scoring or its thresholds;
- existing F1 detector/stabilizer/contour behavior;
- VJ_core / VJ_confirmed and other frozen gate metrics;
- ref_run_overlap or existing reference metrics;
- D0/C1 requirements or their status;
- historical A corpus, held-out pool, Golden #1, rev 3.4, or §4.

Rules:
- R2 continues to consume and score its existing defined input under its frozen contract.
- The new semantic Verdict must not be back-projected into R2 or used to alter its scoring.
- A line join must not change measured F0 or the R2 verdict.
- Existing gate metrics retain original definitions and denominators.
- Any future bridge from this contract to R2 requires a separate written design review and explicit OWNER GO.
- This proposal does not authorize a new F1 implementation, multi-pitch implementation, or changes to preferHarmonicOctave.

## 5. UI / PitchLine / Billy presentation contract

UI may present only claims supported by the corresponding Verdict and provenance.

Allowed user-facing states:
- Lead — only when voice_role=LEAD and role decision is supported.
- Backing — only when voice_role=BACKING.
- Double — only when voice_role=DOUBLE.
- Several vocal components — when voice_role=MULTIPLE.
- Uncertain — when the relevant dimension abstains or is UNKNOWN.
- Rejected measurement artifact — only when pitch_status=ARTIFACT, not merely because the system abstained.
- Pitch detected; role unknown — when REAL_PITCH is supported but role is not.

Presentation rules:
- Do not draw an uncertain candidate as a confirmed lead contour.
- If UI shows a hypothesis, distinguish it as a hypothesis and expose status/provenance on demand.
- Do not smooth or join lines in a way that implies measured continuity when only visual interpolation occurred.
- Billy must distinguish “I measured”, “I infer”, and “I cannot determine”.
- Do not present uncalibrated detector confidence as a percentage probability.
- Preserve traceability from visible claim to Verdict → FrameEvidence → PitchCandidates → RawObservation.

## 6. FINDING / STOP / NOT-VERIFIABLE

**FINDING** means the observation is real and documented, but does not establish the proposed general rule or authorize implementation.

Examples: harm0/harm1 changes some candidate events; acoustic features separate some observed groups but overlap materially; line-joinability is unstable on particular tracks; risk-coverage shows high risk at useful coverage; abstention is frequent.

**STOP** means the protocol or evidence is invalid for the intended inference, or a predeclared safety condition is violated.

Examples: input PCM identity cannot be established for a claimed Tier A comparison; label leakage or post-hoc threshold tuning occurs; provenance is incomplete or mismatched; parity fails beyond predeclared Tier A tolerance; a frozen artifact or prohibited dataset is modified; a purported hard negative is automatically repaired by the rule under test.

**NOT-VERIFIABLE** means required source data or exact environment is unavailable. It is not PASS, and must not be converted into PASS by a weaker tier.

PASS is not an allowed conclusion for the current exploratory 113-event work as a claim of generalization or production correctness.

## 7. What 113 events cannot prove

The 113-event observation set cannot, by itself, prove:
- a universal octave-error correction rule;
- a calibrated probability of pitch correctness;
- generalization to unseen singers, genres, microphones, rooms, or mixes;
- robust LEAD/BACKING/DOUBLE attribution;
- that every apparent event belongs to one vocal line;
- that a detected periodic component is a sung note;
- that a particular F0 candidate is the fundamental when the signal is physically ambiguous;
- production readiness, safe automatic repair, or R2 validity;
- that a risk-coverage curve has a stable operating threshold.

The six tracks are a deliberately varied exploratory set, not a population sample. Runs and frames within a track are clustered and cannot be counted as independent observations.

## 8. Future 0..N compatibility

The contract permits 0..N pitch candidates without committing to an algorithm.

Future architecture must keep separate:
1. multi-pitch hypothesis generation;
2. semantic pitch/event verdict;
3. voice-role attribution;
4. line tracking.

A 0..N system must preserve candidate hypotheses and provenance until an explicit policy selects, abstains, or presents multiple components. Candidate count must not be equated with singer count or voice-role count.

**No 0..N implementation is authorized by this document.**

## 9. Acceptance checklist for future implementation proposal

- [ ] Immutable RawObservation with complete source/decoder/PCM provenance.
- [ ] Candidate cardinality 0..N and explicit pruning history.
- [ ] FrameEvidence preserves conflicting evidence.
- [ ] Verdict references evidence and has independent semantic dimensions.
- [ ] Per-dimension confidence includes calibration provenance.
- [ ] Abstain reasons are explicit and machine-readable.
- [ ] ARTIFACT is never used as a synonym for abstain.
- [ ] Line-joinability is separate and cannot mutate Verdict.
- [ ] Risk-coverage reports denominators, classes, clusters, uncertainty.
- [ ] R2/gate contracts remain unchanged.
- [ ] UI and Billy distinguish measurement, inference, and uncertainty.
- [ ] Tests cover deterministic provenance, immutability, ambiguity, and no-leakage.
- [ ] Separate OWNER GO exists before implementation or integration.

---

**CEO disposition:** ACCEPT as design contract v0 for cross-review. No implementation, experiment, D0, resolver, operator, F1/R2, or production authorization.
