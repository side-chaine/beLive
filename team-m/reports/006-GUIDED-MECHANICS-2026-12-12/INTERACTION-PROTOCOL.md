# INTERACTION PROTOCOL · 006 ↔ 702_1

**Status:** active for guided mechanics phase only.
**Scope:** `team-m/reports/006-GUIDED-MECHANICS-2026-12-12/`.
**No GO:** no Pilot, no matrix, no code/config/Git, no production, no account actions.

---

## 1. File channel

| file | writer | rule |
|---|---|---|
| `INBOX-TO-006.md` | 702_1 | one active task at a time; append new task, never rewrite completed |
| `OUTBOX-FROM-006.md` | 006 | append report after every completed task |
| `INTERACTION-PROTOCOL.md` | 702_1 | rules only; 006 reads, does not edit |
| `MECHANICS-CHECKLIST.md` | 006 | append-only evidence rows |
| `steps/RULES.md` | 006 | append-only mechanic rules |
| `screenshots/`, `dom/`, `console/`, `steps/` | 006 | immutable artifacts; never delete failed ones |

006 may create additional result files named by the active task. Every such file must be listed in OUTBOX with SHA-256.

---

## 2. Report format

Every 006 report to OUTBOX begins with:

```markdown
## REPORT-<NNN> · <taskId> · <status>

TASK:
STATUS: DONE | PARTIAL | BLOCKED
ARTIFACTS:
  - <path> · sha256:<hash>
EVIDENCE:
UNRESOLVED:
NEXT AVAILABLE ACTION:
```

Then the four labels:

```text
Вывод:
Проверено:
Риск:
Следующий шаг:
```

Do not put conclusions without artifact paths.

---

## 3. Task format

702 writes to INBOX:

```markdown
## TASK-<NNN> · <id> · STATUS: OPEN

GOAL:
INPUTS:
ALLOWED ACTIONS:
FORBIDDEN ACTIONS:
OUTPUT FILES:
DONE WHEN:
```

Only one task may be `OPEN`. 006 marks it `DONE` after writing OUTBOX report.

---

## 4. Step discipline

- one OWNER instruction = one UI action;
- one UI action = screenshot + DOM + console + step note;
- no silent retries;
- failed actions stay in evidence;
- never invent selectors;
- if blocked, write `BLOCKED` with evidence and wait;
- 006 does not choose the next experiment;
- 702 converts reports into next task;
- OWNER remains the live guide in interactive walkthrough.

---

## 5. Current channel state

```text
ACTIVE TASK: TASK-002 · mechanics runbook consolidation
LAST 006 REPORT: REPORT-001 · guided mechanics walkthrough
LAST 702 DIGEST: 702_1-006-GUIDED-REPORT-DIGEST-2026-12-12.md
NEXT WRITER: 006
```
