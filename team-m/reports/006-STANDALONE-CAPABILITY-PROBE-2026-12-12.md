# 006 · STANDALONE CAPABILITY PROBE · 2026-12-12

**Режим:** READ-ONLY для исходников. Код не менялся, Git не трогался, Pilot/100 runs не запускались.
**Задание:** `702_1 → 007 · 006 STANDALONE CAPABILITY PROBE`, 12.12.2026.
**Вопрос OWNER:** может ли 006 работать как ОТДЕЛЬНАЯ сессия OpenCode (не субагент 007), со своими субагентами и браузером?

## Итог одной строкой

**Да, standalone 006 работает:** `opencode run --standalone --agent 006` поднимает отдельную сессию на `opencode-go/subq-savant-1.4-free`; она видит `subagent`-инструмент, реально спавнит субагента, и имеет доступ к Playwright-браузеру (изолированный профиль) и записи артефактов в `team-m/reports/`.

## Stage A · Static capability map

Пять документов прочитаны, SHA сверены с заданием — все совпали:

| файл | SHA-256 | совпал |
|---|---|---|
| `.opencode/agent/006.md` | `5b5eee06…` | да |
| `agent-registry/006-BRIEFING.md` | `0d3e52dc…` | да |
| `agent-registry/006-007-INTERACTION-PROTOCOL-DRAFT.md` | `2d91c3b5…` | да |
| `team-m/zones/006/PLAYBOOK.md` | `0a0992e9…` | да |
| `team-m/zones/006/REPORT-CONTRACT.md` | `944b947b…` | да |

- **Роль сейчас:** гибрид. `006.md` описывает диагноста (краши, скрин-верификация, DIAGNOSTICS-LOG), брифинг реестра — research specialist (код, схемы, факты file:line). Отдельного `006-DX` role file нет.
- **Конфликты описаний:**
  1. `006.md:3` — `mode: subagent`, а брифинг говорит «отдельная research-сессия»; на практике CLI позволяет запустить её отдельной сессией (Stage B).
  2. `006.md:2,10` обещают «MiMo V2.5, видишь изображения», а `006.md:4` и `opencode.json:73` задают `opencode-go/subq-savant-1.4-free` (баннер standalone-сессии подтвердил именно его).
  3. Роль запрещает фиксы, но permission-блок ограничивает только `read: allow`; инструменты `write/edit/shell` присутствуют (Stage C).
- **Tools, нужные для Browser/Test Runner supervision:** `execute` → `playwright` (browser_navigate/evaluate/screenshot/console), `read/grep/glob`, `shell`, `subagent`, `question`, `write` для артефактов.
- **Запрещено текущей ролью:** править код (фиксы), трогать FROZEN, коммитить, применять фиксы самому.
- **Нужен ли `006-DX`:** нет; достаточно явного permission-блока + task-level restrictions (Stage E).

## Stage B · Standalone session feasibility

Проверено на живом CLI (opencode v2.5.1):

```
opencode run --standalone --agent 006 --auto "<read-only probe>"
> 006 · subq-savant-1.4-free
```

- Запуск возможен: `opencode run --agent 006` поддерживается флагом `--agent` (`opencode run --help`), несмотря на `mode: subagent`.
- Модель фактическая: `opencode-go/subq-savant-1.4-free` (`opencode.json:73` + баннер сессии).
- Permissions: в standalone-сессии с `--auto` разрешено всё, что не запрещено явно; без `--auto` эффективное поведение `write/shell` не проверялось → NOT-VERIFIED.
- Запись в `team-m/reports/`: ДА (Stage D, артефакт создан самой 006).
- Канал 007 → 006: протокол INBOX/OUTBOX/STATUS-LOG в реестре (`006-BRIEFING.md:5-10`); TASK-ID передаётся текстом задания.
- Watchdog/heartbeat: не требуется для коротких проб; для длинных ��атриц нужен отдельный (не входит в probe).
- Риск dual-writer: есть, если 006 и 007 одновременно пишут в общий реестр; протокол требует только свои секции (`006-007-INTERACTION-PROTOCOL-DRAFT.md:44`).

## Stage C · Subagent spawn proof

Из standalone-сессии 006:

```
TOOLS=read,write,edit,glob,grep,shell,skill,subagent,webfetch,websearch,question,execute(search; automation,belive,classify,context7,generate_image,generate_video,opencode,playwright)
SPAWNED=да
RESULT=src/sandbox702/pitchline/r2.ts:5 → `export type R2Note = { id: string; tStartSec: number; tEndSec: number; pitchCents: number }`
```

- Спавн субагента работает: `SPAWNED=да`, субагент вернул факт с file:line (`r2.ts:5`).
- Первый ответ был `RESULT=NOT-VERIFIED`, затем 006 повторил и получил факт — нестабильность одного прогона, не блокер.
- Custom agent types (001/002/008/009) не проверялись; старый факт реестра: их спавн падал `Insufficient balance`, рабочий путь — built-in `general` с ролью в промпте (`006-007-INTERACTION-PROTOCOL-DRAFT.md:51-61`). В этом прогоне использован general.
- Permissions из role file: `read: allow` применён; остальные инструменты присутствуют.

## Stage D · Browser capability proof (один smoke)

```
SMOKE=ok title=beLive — вокальная студия в браузере: репетиции, караоке, концерты
errors=2 (.playwright-mcp: parsing.service.ts 500 → failed dynamic import)
shotSha=6dfe8e6fb0ca32e5db4b3a714282d67d7d7b0a4c76a7bd62452d775dda54ad9c
artifactSha=dad7f320e028906111679232152f7fb49b0dc9edb3fad24ef1006290f132ee94
```

- 006 сама вызвала `playwright.browser_navigate`, `browser_evaluate`, `browser_console_messages`, `browser_take_screenshot`.
- Профиль изолированный: глобальный MCP-конфиг `playwright … --headless --browser chromium --isolated`; `chrome-belive-real` не использовался.
- Dev-сервер `:3000` уже был жив; новый не поднимался.
- 2 console error относятся к `parsing.service.ts` (500 → failed dynamic import), не к 006 и не к browser-инструменту; приложение загрузилось (`readyState complete`), title верный.
- Артефакт: `team-m/reports/006-BROWSER-SMOKE-2026-12-12.json` (SHA `dad7f320…`), скриншот `.playwright-mcp/page-2026-12-12T08-45-13-738Z.png`.
- CDP `:9222` не проверялся и не нужен: Playwright MCP работ��ет своим изолированным браузером. Если нужен именно CDP к внешнему Chrome — NOT-VERIFIED.

## Stage E · Final recommendation

```text
006 as standalone Diagnostic Supervisor: CONDITIONAL
  (работает через `opencode run --agent 006`, но `006.md:3` = mode: subagent;
   в TUI как primary не проверено)
006 can spawn own subagents: YES (general fallback; custom types NOT-VERIFIED)
006 can supervise CDP runner: YES для Playwright MCP isolated; CDP :9222 NOT-VERIFIED
Recommended runner: hybrid
  (детерминированный Playwright-скрипт исполняет, 006 наблюдает/диагностирует/анализирует)
Required changes to role file: minimal
  (выровнять model/vision-описание, явный permission-блок tools, указать standalone-режим)
Required OWNER GO before pilot:
  изолированный профиль · frozen matrix · artifact contract (taskId/runId/commitSha/fixtureSha256/
  rawOutputSha256/screenshotSha256/exitStatus) · 10-run pilot · независимая проверка 009
```

## Evidence summary

1. `opencode run --agent 006` поднимает standalone-сессию — доказано выводом CLI.
2. `subagent` в списке инструментов и реальный спавн general-субагента с фактом `r2.ts:5` — доказано.
3. Playwright доступен и работает в изолированном профиле; screenshot/artifact SHA посчитаны — доказано.
4. Запись в `team-m/reports/` из standalone 006 — доказано.
5. Модель `subq-savant-1.4-free` — доказано баннером и `opencode.json:73`.

## Unresolved / NOT-VERIFIED

- Работает ли 006 как primary-агент в TUI (не только CLI `--agent`).
- Эффективные permissions без `--auto` (что спросит, что запретит).
- Спавн именно custom-типов 001/002/008/009 (балансовый риск).
- CDP `:9222` к внешнему Chrome.
- Наличие vision у фактической модели (описание обещает изображения, модель — subq-savant).
- Стабильность одиночного прогона (первый ответ был NOT-VERIFIED).
