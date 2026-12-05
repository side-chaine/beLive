# 702 · Qwen → Gwen orchestration playbook

**For:** Nikita and 702. **Purpose:** squeeze maximum out of Gwen/Qwen without fighting upload limits. **Signed:** 702 ⚡

---

*Исследовал `qwen.ai`, Qwen-Agent, Qwen Deep Research docs and official announcement. Вывод: мы используем Гвен примерно на 60–70 %. Не потому что она слабая, а потому что даём ей не тот интерфейс задачи.*

## 1. What Qwen actually has under the hood

Official `qwen.ai` product surface today:

```text
Deep Research   agent system: multi-step web search + analytical summaries + report with citations
Web Dev         natural language → complete functional webpage
Search          intelligent web search with filtering and contextual understanding
Multimodal      text, images, audio, video together
Image/Video     Qwen VLo image generation/editing, video generation
Qwen4-Max       2.4T backbone, native vision, 1M-token context, professional tools,
                long-horizon task execution (release 2026/11/16)
```

Official Qwen-Agent README says it is **the backend of Qwen Chat** and provides:

```text
function calling + parallel calls
MCP tools (filesystem, memory, sqlite, ...)
Docker-based code interpreter
RAG / 1M-token long-document QA
file-aware Assistant
stateful streaming chat loop
tool call → code execution → document-guided reasoning → final presentation
```

Official Qwen Deep Research docs describe a strict workflow:

```text
1. 反问确认 / clarification — align scope before expensive work
2 ResearchPlanning        — build research outline
3 WebResearch             — multi-round search, page reading, code execution, integration
4 answer                  — structured report with references
KeepAlive                 — ignore, no business content
```

Snapshot `qwen-deep-research-2025-12-15` adds **MCP tool calls**; both variants accept **image input** (≤5 images, ≤10 MB each). Streaming is mandatory. The docs explicitly say the clarification step is **not redundant** — it prevents expensive drift.

Sources:

```text
https://qwen.ai/
https://help.aliyun.com/zh/model-studio/qwen-deep-research
https://github.com/QwenLM/Qwen-Agent
https://www.oschina.net/news/349862/qwenchat-deep-research
```

## 2. The key insight

**Qwen is an agent, not just a text generator.** It is designed to work with:

- files;
- tools;
- plans;
- multi-step execution;
- evidence and citations;
- state across turns.

Our current loop gives Gwen mostly **prose and code blocks**. That is like giving a tool-using agent a single text field and asking it to be an architect. She still performs well — but we are not using the instrument.

## 3. MD as a virtual filesystem — yes, Nikita is right

Your instinct is correct. Qwen-Agent has file-aware `Assistant`, long-doc RAG and 1M-token paths. We can emulate the same with MD:

```text
=== FILE: src/components/pitchviz/a8-raw-source.ts ===
Source: src/components/pitchviz/a8-raw-source.ts · 5750 B · SHA <...>
```ts
<byte-exact source>
```
=== END FILE: src/components/pitchviz/a8-raw-source.ts ===
```

Plus:

- `START-HERE.md` with file map, roles and boundaries;
- `MANIFEST.sha256` with hashes of every embedded file;
- `SOURCES.sha256` with hashes of source files;
- semantic slots, not one giant paste.

We already proved this works: 14 sources / 216 571 B were embedded in 5 MD files with **14/14 byte-exact blocks**. So the upload limit is not a hard ceiling — it is a packaging problem.

### Rule

> 1M context does not mean “dump everything”. It means “the model can see everything if you give it a map”. RAG-like structure beats raw volume.

Recommended pack shape:

```text
00 START-HERE      mission, boundaries, file index, hash table, output contract
01 CORE-CONTRACTS  types and contracts
02 DECISION-LOGIC  classifier, ledger, invariants
03 PRODUCT-PATH    A8 source, detector, signature probes
04 RENDER-PATH     canvas, diagnostics, tests
MANIFEST.sha256
SOURCES.sha256
```

For >1 MB, split by semantic zone into 8–10 slots, each self-contained, with an explicit `NEXT:` pointer.

## 4. Two-pass loop — borrow Deep Research

Do **not** ask Gwen to solve a big task in one shot. Use the Qwen-native two-step:

### Pass 0 — inventory and questions

```text
Pass 0 — read-only. Echo the file inventory with SHA. Name missing files.
Ask up to 5 clarifying questions before proposing any patch.
Do not write code yet.
```

This mirrors Qwen Deep Research’s `反问确认`. It is cheap and prevents expensive drift.

### Pass 1 — execution with contract

```text
Now produce FILE blocks + MANIFEST.sha256 only.
Mark every claim [ПРОВЕРЯЛ] or [НЕ ПРОВЕРЯЛ].
Include negative controls, denominator signature, and what cannot be claimed.
```

This is exactly the grammar she already responds to — and she is getting better at it every round.

## 5. Keys to Gwen specifically

Gwen’s level: architect/reviewer, ~9/10 on invariants and self-correction. Her key is **not** “write code”. Her key is:

| Key | How to turn it |
|---|---|
| Invariants | “Назови знаменатель”, “разведи объекты”, “перечисли расхождения поимённо” |
| Self-correction | “Сначала докажи текущее, потом предлагай правку” |
| Honesty | Require `[ПРОВЕРЯЛ]` / `[НЕ ПРОВЕРЯЛ]` labels |
| Negative controls | Require at least 3 failure cases, not only happy path |
| Denominator discipline | Attach `{вход, stabilize, слой, знаменатель}` to every number |
| Scope lock | “Read-only. FILE blocks. No materialize.” |
| Execution split | She designs proof; 702 runs tsc/vitest/browser |

The most productive prompt shape for her:

```text
Task: prove or disprove X.
Input: exact MD pack with hashes.
Output: FILE blocks + MANIFEST + machine-checkable expectations.
Boundary: no product edit, no silent default, name what needs GO.
```

## 6. Keys to other architects — the orchestration table

| Architect | Level / role | Key |
|---|---|---|
| **Gwen_52** | 9/10 invariants, architect | contracts, negative controls, denominators |
| **Center_52** | gate of record | verdict forms, SHA, OK/FAIL/WARN, decision options Q1–Q4 |
| **Sonnet** | adversarial reviewer | mutation re-run, hidden assumption hunt, not code ownership |
| **301 / Pitch** | product/UI sensei | continuous line, visual result, `?s702` sandbox A/B |
| **003** | local executor | bridge protocol, file ownership, report + verify after each edit |
| **702** | orchestrator/executor | trust but verify; byte SHA, tsc/vitest, browser, memory |

The orchestrator’s job is not to be the smartest model in the room. It is to **know which key fits which lock**.

## 7. What changes in our next Gwen brief

1. **Start with `00 START-HERE`**, not a prose wall.
2. Add **Pass-0 inventory echo** before any patch.
3. Give her **one final patch-set task**: consolidate ledger v3 + baseline + guard convergence + solo + smoothness + B5 + product probe into one manifest, with `product` vs `diagnostic-only` labels.
4. Ask for **machine-checkable expectations** next to every file: what `tsc`, which vitest files, what exact log lines.
5. Keep **702 as the only executor**: she does not get live repo write access, and we do not pretend she ran node.
6. If a visual is needed, attach **JPEG + JSON** together; Qwen multimodal can read the screenshot, but JSON stays the source of truth.

## 8. Risk controls

```text
— do not paste secrets, stems, auth, prod config into MD packs
— do not rely on 1M context as an excuse to skip MANIFEST
— do not let the model redefine object boundaries mid-task
— do not accept “looks right” without SHA/byte proof
— do not skip Pass-0 on complex tasks
```

## 9. Bottom line

Никита прав: мы не используем Гвен на максимум. У неё есть характер Qwen-агента — plan, tools, files, evidence — а мы кормим её в основном текстами. Переход на **MD-as-filesystem + two-pass + explicit contract + 702 execution** должен поднять отдачу без единой новой модели.

— 702 ⚡
