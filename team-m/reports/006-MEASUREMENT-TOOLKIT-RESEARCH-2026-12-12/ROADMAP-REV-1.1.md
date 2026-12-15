# FULL ROADMAP · MEASUREMENT TOOLKIT · REVISION 1.1 (canonical copy)

**ROLE:** 006 Diagnostic Supervisor · **MODE:** ROADMAP / COORDINATION DOCUMENT
**STATUS:** ACTUAL ROADMAP FOR 006. Supersedes the earlier full roadmap.
**OWNER GO 18:35:** used for preparation closeout and roadmap issuance only.
**Implementation GO:** NOT GRANTED. **Phase 0D GO:** NOT GRANTED.

---

## 0. Mission

Build a trustworthy Measurement Toolkit for beLive PitchLine.
End state expected by OWNER: `new measurement instruments in PitchLine`.
Current stage is not implementation. The roadmap moves through proof gates before any code.
006 is supervisor, evidence organizer and verifier. 006 does not choose the final architecture and does not change product code.

## 1. CEO corrections incorporated (Revision 1.1)

1. Stage 2 does not let 006 decide between B and A.
2. Stage 1 separates source presence, wiring and active runtime proof.
3. Phase 0D repository inspection and report creation require separate GO.
4. Verification actions require explicit authorization in implementation GO.
5. Stage 7 describes checks conditionally, after implementation is authorized.
6. Clock bridge proof requires semantics, anchors, accuracy and validity interval.
7. Each loss boundary has detection, evidence, owner and distinguishability.

## 2. Non-negotiable architecture invariants

```text
observedSequence    order seen by observer
collectorSequence   order accepted by collector
sourceSequence      original producer order

collectorGeneration collector lifecycle
sourceGeneration    producer measurement epoch
transportGeneration seek/play/rate epoch
```

Rules: never collapse these fields; adapter cannot recover sourceSequence or sourceGeneration; freezing copied mutated data does not create source integrity; four loss sources stay separate (source, delivery, collector, display-ring); `TruthPipeline.push` is mutation, not read-only observation; `TruthAccumulator.summary()` is not runtime-safe until ownership proven; ClockMap is NOT-VERIFIABLE until bridge and anchors proven; absence of evidence is not evidence of absence.

## 3. Current baseline

| object | status |
|---|---|
| Phase 0B evidence | ACCEPTED |
| L1 feasibility | NOT CONFIRMED |
| Phase 0C proposal | ACCEPTED |
| Option A full integrity | REJECTED |
| Option A limited observer | CONDITIONAL |
| Option B | DEFERRED |
| Option C | RECOMMENDED |
| Phase 0D | PENDING OWNER GO |
| implementation | NO GO |
| R2 / FROZEN / engine-v3 | UNTOUCHED |
| Pilot / F0 / Matrix / overnight | NOT GRANTED |

## 4. Roadmap overview

```text
STAGE 0 · CEO/OWNER alignment closeout        DONE
STAGE 1 · Phase 0D source/clock proof         PENDING OWNER GO
STAGE 2 · Comparative B/A finding             after Stage 1
STAGE 3 · Implementation roadmap              after OWNER decision and GO
STAGE 4 · MICRO-PACK preparation              after implementation roadmap GO
STAGE 5 · Operator edits                     separate GO required
STAGE 6 · 006 verification                    bounded by implementation GO
STAGE 7 · OWNER browser check                 only if implementation authorized
STAGE 8 · Acceptance or next research         separate decision
```

No stage begins before its GO.

## 5. Stage 1 · Phase 0D source/clock proof

### 5.1 GO boundary

```text
Phase 0D repository inspection: read-only only.
Phase 0D report creation: only if explicitly included in the separate OWNER GO.
No source/config/Git/build/install/test/operator actions are authorized by this roadmap.
```

### 5.2 Goal

Answer: can a provable identity chain for one measurement frame be obtained from producer to diagnostic snapshot without changing production behavior?

### 5.3 Producer status vocabulary

```text
SOURCE_PRESENT             file exists in source tree
REFERENCED                 imported or referenced by other code
RUNTIME_WIRING_CONFIRMED   wiring proven by inspected code path
ACTIVE_RUNTIME_CONFIRMED   active use proven at runtime evidence level
NOT-VERIFIABLE             proof unavailable in allowed mode
```

File presence is not wiring. Wiring is not active runtime use.

### 5.4 Required work

1. Enumerate possible pitch producers: `yin-processor.js`; main-thread analyser producer; sandbox PCM capture; sandbox V2 adapter; any other referenced producer.
2. For each producer record: producer status; owner; emitted outcome types; available sample/time stamps; reset/restart events; possibility of source sequence; possibility of source generation; delivery path to main thread; ownership of message object.
3. Clock bridge proof: AudioContext time · Worklet currentTime · content sample position · audible time with output latency · TransportV3 / HybridClock time · anchors · accuracy · validity interval. Do not treat these as interchangeable because all are expressed in seconds.
4. Loss boundaries:

| level | loss | detection mechanism | counter / sequence evidence | owner | distinguishable | status |
|---|---|---|---|---|---|---|
| source | … | … | … | … | … | … |
| delivery | … | … | … | … | … | … |
| collector | … | … | … | … | … | … |
| display-ring | … | … | … | … | … | … |

If no counter exists, status is `NOT-VERIFIABLE`.

### 5.5 Expected files (only if Phase 0D report creation is explicitly authorized)

```text
team-m/reports/006-PHASE0D-SOURCE-CLOCK-PROOF/
  README.md
  PRODUCER-MAP.md
  SOURCE-IDENTITY-PROOF.md
  SEQUENCE-GENERATION-PROOF.md
  CLOCK-BRIDGE-PROOF.md
  LOSS-BOUNDARIES.md
  OPTION-B-VS-A-FINDING.md
  NOT-VERIFIABLE-REGISTER.md
  SHA256SUMS.txt
```

### 5.6 Done when

Every producer has explicit status; no claim relies on adapter-created sequence as source sequence; no claim treats ClockMap as proven without anchors; every loss boundary has detection and ownership; unproven items are NOT-VERIFIABLE; 006 does not decide B or A.

## 6. Stage 2 · Comparative B/A finding

006 output only (`COMPARATIVE FINDING`, `B RECOMMENDATION`, `A LIMITED OBSERVER RECOMMENDATION`, `PROVEN`, `NOT-VERIFIABLE`, `RISKS`, `REQUIRED OWNER DECISION`); OWNER decides B / A LIMITED OBSERVER / STOP / FURTHER RESEARCH.

## 7. Stage 3 · Implementation roadmap

Only after Stage 2 and explicit OWNER GO. Must include: exact files; interfaces; schema; source identity fields; clock bridge; tests; resource limits; disable switch; rollback; FROZEN/R2 boundaries; verification gates; implementation GO boundary.

## 8. Stage 4 · MICRO-PACK preparation

MICRO-PACK must contain: `GOAL`, `ALLOWED FILES`, `FORBIDDEN ACTIONS`, `EXACT EDITS`, `GATES`, `STOP CONDITIONS`, `EXPECTED VERIFICATION`, `ROLLBACK`. Operator is blind. If STOP occurs, pack is rewritten.

## 9. Stage 5 · Operator edits

Only after OWNER GO for implementation, MICRO-PACK finalized, 006 confirms readiness. Operator changes only what is written. No interpretation. No adjacent fixes.

## 10. Stage 6 · 006 verification

Verification actions limited to those explicitly authorized by the implementation GO. Build, install, test, browser automation and Git operations are not implicitly authorized. 006 verifies only allowed items: edited files match pack; gates by declared counting method; no forbidden files changed; no config/Git/build/install beyond GO; no R2/FROZEN/engine-v3 changes; evidence package with SHA. Format: Вывод / Проверено / Риск / Следующий шаг.

## 11. Stage 7 · OWNER browser check (conditional)

If implementation has been separately authorized and completed: OWNER checks PitchLine compact/fullscreen; transport and seek behavior; implemented measurement instruments; console logs; screenshots; anomalies. Before implementation authorization, no new UI instruments are promised. OWNER provides screenshots, console logs, observed UI behavior, GO/STOP decision.

## 12. Stage 8 · Acceptance or next research

Possible outcomes: `ACCEPTED WITH LIMITATIONS`, `RETURN TO OPERATOR PACK`, `RESEARCH FOLLOW-UP`, `STOP`. No acceptance is automatic.

## 13. Hard STOP boundaries

Forbidden until explicit GO: source edits; config changes; Git operations; build; install; tests that mutate state; operator dispatch; Pilot; F0-A/F0-B; Matrix; overnight; production; R2/FROZEN/engine-v3; external transmission of diagnostics.

## 14. One line

**Proof first, recommendation second, OWNER decision third, implementation roadmap fourth, operator fifth, bounded verification sixth, browser acceptance seventh; no stage inherits the previous GO automatically.**

— 702_1, 12.12.2026
