# Harness² Lab · pilot

> Статус: **PASS** · 2026-10-19
> Репозиторий: `google-research/harness2` · Apache 2.0
> Лаборатория: `/tmp/harness2-pilot` (offline, без credentials)
> Python 3.12.15 + `uv 0.13.1`

## Результат demo

```text
harness2-demo --output runs/demo --k 2
2 tasks completed; 0 failed
execution_count=28
editor_calls=32
```

Артефакты пилота:

- `pilot/demo.json`
- `pilot/demo.log`

Demo использует **детерминированного proposer/selector**, не LLM. Это важно: мы увидели сам механизм Propose–Probe–Compose без затрат на модели.

## Что такое Harness² в одном абзаце

Harness = система вокруг модели: prompt, guardrails, memory, tool guidance, subagents, skills, scripts, plugins. Harness² улучшает **не веса**, а этот harness:

```text
Task-level:      Propose → Probe → Compose
Harnessing-level: adopt + experience → improvement harness
```

Поддерживает **OpenCode executor** — наш стек.

## Восемь компонентов → наш PULSE

| Harness² | PULSE / beLive |
|---|---|
| system prompt | `ceo.md`, `mo.md`, `006.md`, `007.md` |
| guardrails | permissions, frozen, WIP=1, approvals |
| memory | `REGISTRY`, `PULSE/ASSIGNMENTS`, `PLAYBOOK`, `DIAGNOSTICS-LOG` |
| tool guidance | `pulse`, `team`, `tab`, `notify`, `browser` |
| subagents | 001/002/005/006/009, MO-агенты |
| skills | `PLAYBOOK-006`, browser-use, context7 |
| scripts | `scripts/cdp/*`, probes, smoke |
| plugins | `pulse-dispatch`, smart-compaction |

## Что берём

1. **Propose–Probe–Compose** как формальный цикл улучшения harness.
2. **beLive-Bench** из наших реальных задач.
3. **Improvement harness** — после каждой задачи обновляем playbook/registry/lessons.
4. **OpenCode substrate** — не тащим второй executor, используем наш сервер.
5. **Contrastive evidence** — сравниваем варианты по фактам, а не по «мне кажется».

## Что не берём

- ❌ Google JobBench/LAB/WorkBuddy как самоцель — они не про beLive.
- ❌ Vertex AI credentials и внешние benchmarks на первом этапе.
- ❌ Unrestricted network/Codex sandbox.
- ❌ LLM-judge без жёстких gate’ов.
- ❌ Harness² как runtime-зависимость PULSE. Это **offline lab**.

## beLive-Bench · первые 5 задач

| ID | Задача | Gate |
|---|---|---|
| BL-001 | boot → Catalog → 4 трека | title, `ВСЕ ТРЕКИ (4)`, screenshot |
| BL-002 | трек → Rehearsal | title трека, таймер, screenshot |
| BL-003 | Sync → маркеры | `Markers`/`Add` видны, screenshot |
| BL-004 | тест кнопки | состояние до/после + console/network |
| BL-005 | CEO → MO → TG | assignment + report + TG message_id |

P0/P1 уже дали evidence для BL-001…BL-003:

- `team-m/zones/006/PLAYBOOK.md`
- `team-m/zones/006/artifacts/P1-route.json`

## Первый эксперимент

**BL-001 boot/catalog**, три варианта harness:

- **A:** baseline prompt без playbook;
- **B:** baseline + `PLAYBOOK-006`;
- **C:** baseline + `browser-use` / browser tool.

Сравнить:

```text
pass/fail · шаги · время · токены · console errors · screenshot · стабильность
```

Победитель не «красивый ответ», а **воспроизводимый gate**.

## Правила лаборатории

- Только localhost, только dev.
- Отдельный Chrome-профиль-клон; не трогать основной профиль.
- Секреты не передавать в harness.
- Каждый эксперимент — артефакт в `team-m/harness2/runs/<date>-<task>/`.
- После задачи обновлять improvement harness (playbook/registry), иначе цикл не замкнут.

## Следующий шаг

1. Создать `team-m/harness2/tasks/BL-001.json` и runner.
2. Прогнать A/B/C на BL-001.
3. Записать comparison + adopted harness.
4. Повторить на BL-002, затем BL-003.

**Harness² — не замена PULSE. Это его лаборатория улучшения.**
