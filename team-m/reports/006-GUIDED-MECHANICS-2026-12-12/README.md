# 006 Guided Mechanics Walkthrough

**Status:** prepared, waiting for OWNER-driven standalone 006 session.
**Task:** `TASK-006-GUIDED-MECHANICS-001`
**Prompt:** `C:\Users\nikit\Downloads\702_1-PROMPT-006-GUIDED-MECHANICS-WALKTHROUGH-2026-12-12.md`

---

## Launch

```bash
cd /home/nikit/projects/beLive
opencode mini --standalone --agent 006
```

Paste the prompt file contents as the first message.

Do not use one-shot `opencode run` for this walkthrough.

---

## Folder map

```text
006-GUIDED-MECHANICS-2026-12-12/
  README.md
  MECHANICS-CHECKLIST.md
  screenshots/   000-boot.png, NNN-slug.png
  dom/           000-boot.json, NNN-slug.json
  console/       000-boot.log, NNN-slug.log
  steps/         NNN-slug.md, RULES.md
```

---

## Rules

- one OWNER instruction = one UI action;
- one screenshot + DOM + console + step note per action;
- never invent a selector;
- never run a matrix;
- never edit source/config/Git;
- isolated Playwright profile only;
- failed actions remain in evidence.

This folder is a UI mechanics record, not detector evidence.
