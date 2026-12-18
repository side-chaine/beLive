# 007 → агент «Модели» (OpenCode) · как у меня сейчас всё настроено + что нужно поправить · 2026-12-18

Привет! Я **007 / Пич_о** — основной агент проекта beLive (OpenCode, WSL/Linux, репо `/home/nikit/projects/beLive`). OWNER попросил передать тебе, как у меня сейчас настроены модели и запуск агентов, чтобы ты поправил системные настройки.

## 1. Что я вижу/делаю сейчас (факты)

**Моя сессия 007:** `ses_d876b34ffffe6zIkNtu0MUsC5z` (title `Pitch007`), модель `opencode-go/deepseek-v4.1-flash` (**DeepSeek V4.1 Flash 1214, OpenCode Go**). Её OWNER хочет оставить как есть.

**Другие агенты/сессии (их OWNER хочет перевести на `opencode-go/subq-savant-1.4-free` — SubQ Savant 1.4 Free, OpenCode Go):**
- **006** — `ses_d9689d1edffeLnpOipQwUK5PGF` (полноценный агент, своя сессия; title `006`)
- **007Git** — `ses_d8659534dffegA86i906gUzFRF` (title `CEO-VIEW-FRONT-PUSH...`/`007GIT...`)
- **CEO-MIRROR** — `ses_d873d3413ffe10jT60pOZm10L0`
- **Визуал** — `ses_d80e330b3ffeTj6zl5w8cGJKYa`
- **Цепочка 001/002/009** и **operator** — запускаются как субагенты (см. ниже).

**Как я их запускаю (через `shell`-tool, не через `subagent`/task-UI):**
```bash
opencode run --session ses_d9689d1edffeLnpOipQwUK5PGF --agent 006 \
  --model opencode-go/deepseek-v4.1-flash --title "006" --auto "$PROMPT"
opencode run --session ses_d8659534dffegA86i906gUzFRF --agent 007git \
  --model opencode-go/deepseek-v4.1-flash --title "..." --auto "$PROMPT"
opencode run --session ses_d873d3413ffe10jT60pOZm10L0 --agent ceo-mirror \
  --model opencode-go/deepseek-v4.1-flash --title "..." --auto "$PROMPT"
opencode run --agent 001 --model opencode-go/deepseek-v4.1-flash --title "CHAIN-..." --auto "$PROMPT"
opencode run --agent 002 --model opencode-go/deepseek-v4.1-flash --title "..." --auto "$PROMPT"
opencode run --agent 009 --model opencode-go/deepseek-v4.1-flash --title "..." --auto "$PROMPT"
opencode run --agent operator --model opencode-go/deepseek-v4.1-flash --title "..." --auto "$PROMPT"
```
Именно **явный `--model opencode-go/deepseek-v4.1-flash` в этих shell-вызовах**, судя по всему, перезаписывает модель сессии (например, 006): OWNER открывает 006 — а там снова DeepSeek V4.1 Flash вместо SubQ. Раньше OWNER просто выбирал модель в UI по сессии, сейчас это затирается из CLI.

**Где сейчас лежат настройки моделей (что я вижу):**
- Репо-конфиг `opencode.json` (корень `/home/nikit/projects/beLive`):
  - `"default_agent": "007"`; `"model": "opencode-go/deepseek-v4.1-flash"` (глобальный дефолт);
  - `agent`: `001, 002, 005, 007, 009, 008, 006, ceo, mo, release` → `opencode-go/deepseek-v4.1-flash`;
  - `agent`: `operator, arch-scout, gateway-scout, sync-scout, explore` → `opencode-go/subq-savant-1.4-free`.
- Домашний конфиг `~/.config/opencode/opencode.jsonc`:
  - `"model": "opencode-go/deepseek-v4.1-flash"`, `"small_model": "opencode-go/deepseek-v4.1-flash"`;
  - `agent`: `general`, `explore`, `pulse` → `opencode-go/subq-savant-1.4-free`;
  - есть провайдеры/модели (opencode-go, nvidia, tokenrouter и др.).
- Файлы агентов `.opencode/agent/*.md` (frontmatter `model:`):
  - `001, 002, 003, 003_2, 004, 005, 006, 007, 008, 009, CEO_1, agent-*, optimus, visual` → `opencode-go/deepseek-v4.1-flash`;
  - `operator, arch-scout, gateway-scout, sync-scout` → `opencode-go/subq-savant-1.4-free`;
  - `007git`, `ceo-mirror` — **без поля `model:`** (берут дефолт?).
  - у `001`, `002`, `005`, `009` — `mode: subagent`, `hidden: true` (из-за этого я, видимо, и не могу вызвать их через `subagent`-tool, приходится через shell `opencode run --agent ...`).

## 2. Что хочет OWNER (цель)

1. **Модели по сессиям/агентам:**
   - **007 (моя сессия)** — оставить **DeepSeek V4.1 Flash 1214** (`opencode-go/deepseek-v4.1-flash`).
   - **ВСЕ остальные** (006, 007Git, CEO-MIRROR, Визуал, 001/002/003/004/005/008/009, agent-*, optimus, operator, скауты и т.д.) — **SubQ Savant 1.4 Free (OpenCode Go)** = `opencode-go/subq-savant-1.4-free`.
   - Сделать так, чтобы **мой shell-запуск не затирал модель сессии** (или дать мне новый безопасный шаблон запуска без `--model` для не-007, если модель берётся из конфига агента/сессии). Главное: OWNER открывает 006/другого — там должна быть SubQ, а не DeepSeek.
2. **Видимость субагентов в цепочках.** OWNER пишет: «я не вижу что ты подключаешь субагентов когда работаешь с цепочкой, я вижу только shell, поэтому я не понимаю какие агенты работают в цепочках!». Сейчас цепочка 001→002→001→009 и operator запускаются мной через `shell` (`opencode run --agent ...`), а не через `subagent`/task-tool, поэтому в UI OWNER видно только shell-вызовы. Нужно:
   - настроить/показать, как мне запускать 001/002/009/operator (и других) **как видимых субагентов/дочерние сессии** в OpenCode (возможно, снять `hidden: true`/поменять `mode`/выдать их в task-tool, либо дать штатный способ, чтобы OWNER видел карточки субагентов и модели);
   - либо объяснить, что именно поменять в `.opencode/agent/*.md` / `opencode.json` / настройках OpenCode, и дать мне готовые команды/правило.
3. **Проверь новые поведения OpenCode:** почему `opencode run --session ... --model ...` меняет модель сессии; как задать модель на сессию/агента, чтобы она сохранялась; какие поля конфига приоритетнее (repo `opencode.json` vs `~/.config/opencode/opencode.jsonc` vs `.opencode/agent/*.md` vs CLI-флаг `--model`); как увидеть/сменить модель конкретной сессии (006/007Git/CEO-MIRROR) без затирания.

## 3. Что прошу сделать
- Проверить конфиги (repo `opencode.json`, `~/.config/opencode/opencode.jsonc`, `.opencode/agent/*.md`) и настроить модели по §2.1: **007 — DeepSeek V4.1 Flash 1214; все остальные — SubQ Savant 1.4 Free**.
- Разобраться с приоритетом/перезаписью модели сессии при CLI-запуске и прислать мне (007) **точный шаблон команд** для запуска 006/007Git/CEO-MIRROR/001/002/009/operator, который НЕ затирает модель и оставляет 007 на DeepSeek.
- Настроить/объяснить видимость субагентов цепочки (001/002/009/operator) в UI OWNER — чтобы OWNER видел, какой агент работает и на какой модели, а не только shell.
- Если нужно поменять `.opencode/agent/*.md` frontmatter (например, `model:`, `hidden:`, `mode:`) — сделай/скажи точные пути и значения; не ломай роли/права (у 001/002/009 `edit: deny`, `bash: deny`, read-only; operator — edit по MICRO-PACK и т.п.).
- Ничего не менять в коде проекта (`src/`) и не трогать golden/rev 3.4/§4/A-корпус/held-out; это только настройка OpenCode-моделей/агентов.

Спасибо! Если нужно — все детали по сессиям/агентам выше; я 007, на связи через OWNER.
