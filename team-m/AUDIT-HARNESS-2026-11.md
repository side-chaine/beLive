# Аудит фактического состояния харнесса — 2026-11-08

Задача: t1 (beLive-HQ, stepId `harness-audit`, correlation `harness-v1`).
Исполнитель: VERIFY. Режим: read-only по конфигам, ничего не правил.
Среда: WSL, CLI `codebuddy 2.181.0`, репо `/home/nikit/projects/beLive`.

## Таблица: узел → факт → доказательство

| # | Узел | Факт | Доказательство (команда → вывод) |
|---|------|------|----------------------------------|
| 1 | MCP-серверы | Реально подключены 3: context7 (HTTP), chrome-devtools (stdio), playwright (stdio) | `codebuddy mcp list` → 3 строки `✓ Connected` |
| 2 | Источник MCP | Только `~/.codebuddy/.mcp.json` (523 B), `disabledMcpServers: []` | `cat ~/.codebuddy/.mcp.json` |
| 3 | Project settings | `enableAllProjectMcpServers: true` — и всё; в репо нет `.mcp.json` и `settings.local.json` | `cat .codebuddy/settings.json`; `ls .mcp.json` → No such file |
| 4 | Global settings | `permissions.defaultMode=fullAccess`, `trustedDirectories=["/home/**"]`, `model=hy3`, `agentHome.orchestration=true`; allow/deny-правил нет | `cat ~/.codebuddy/settings.json` |
| 5 | Agent-конфиги | 33 `.md`, не 34 | `ls -1 ~/.codebuddy/agents/*.md \| wc -l` → 33 |
| 6 | mainAgent | 25 из 33 помечены `mainAgent: true`; субагентов 8: 001, 002, 005, 006, 009, arch-scout, gateway-scout, sync-scout | `grep -l '^mainAgent: true' *.md \| wc -l` → 25 |
| 7 | MO-конфиги | 16 `agent-MO-*` идентичны по tools: Read/Grep/Glob/Edit | tool-матрица по frontmatter |
| 8 | Directory | 12 агентов, 1 канал (beLive-HQ), 10 участников, lead=CEO_Orch | разбор `~/.codebuddy/agent-home/directory.json` |
| 9 | Движки | `agent-007`=5 (007_c, 700_Ai, 805, 806_пп, 808), `cli`=6 (Харнесс, CEO_Orch, ARCH, CRITIC, VERIFY, BOOST), `none`=1 (CEO) | там же |
| 10 | Вне канала | CEO (default) и 700_Ai не входят в beLive-HQ | там же |
| 11 | Jobs | 11 jobAssignments на 11 каталогов `~/.codebuddy/jobs/` | `ls -1 ~/.codebuddy/jobs/ \| wc -l` → 11 |
| 12 | Использование конфигов | Реально используется только `agent-007`; agent-001/002/005/009/ceo и 28 прочих не упомянуты ни в directory.json, ни в репо | `grep -rl 'agent-MO-\|agent-003\|agent-001' --include=*.md .` → 0 |

## Дефекты (5)

**D5 — «read-only» не обеспечен технически (приоритет 1).**
Глобально `defaultMode: fullAccess` + `trustedDirectories: ["/home/**"]`, allow/deny-правил нет.
`agent-ceo.md` и `agent-007.md` вообще без списка `tools` → получают все инструменты (Write/Bash), хотя в описании «код не пишет / read-only». `agent-004` («Bash read-only git/tsc») и `agent-release` («НЕ коммитит») — ограничение живёт только в тексте промпта.

**D1 — мёртвая настройка MCP (приоритет 2).**
`enableAllProjectMcpServers: true` при отсутствии `.mcp.json` в проекте: флаг ничего не включает и создаёт иллюзию управления MCP. Плюс два браузерных стека (chrome-devtools + playwright) дублируют друг друга по назначению.

**D3 — дубли ролей и мёртвые конфиги (приоритет 3).**
Живые ARCH/CRITIC/BOOST/VERIFY работают на `engine=cli` с ролью, вписанной в `directory.json`, а их конфиги `agent-001/002/005/009` и `agent-ceo` не используются никем. `700_Ai` — дубль `engine: agent-007` без роли и вне канала.

**D4 — ложные клеймы о tools (приоритет 4).**
`agent-006` («Видит изображения») и `agent-008` («Vision Agent») не имеют `ViewImage`: Read/Grep/Glob (у 008 ещё Edit). Изображения они не видят.

**D2 — 25/33 конфигов `mainAgent: true` (приоритет 5).**
Доменные `agent-MO-*` и вспомогательные роли попадают в выбор главного агента, хотя должны быть субагентами.

## Вердикт

- «34 конфига» — **НЕ ПОДТВЕРЖДЕНО** (их 33).
- Пункты 1–12 — **ПОДТВЕРЖДЕНО** командами выше.
- Правок не вносил: только чтение файлов и `codebuddy mcp list`.

## Что делать дальше (не в этой волне)

1. D5: явные `tools` у всех read-only ролей + `permissions.deny` на Write/Edit для них; убрать `/home/**` из trusted.
2. D1: либо положить `.mcp.json` в проект, либо снять `enableAllProjectMcpServers`; оставить один браузерный MCP.
3. D3: либо перенести роли 001/002/005/009 в `engine`, либо удалить конфиги-дубли; убрать `700_Ai`.
4. D4: добавить `ViewImage` в 006/008 либо убрать клейм «видит изображения».
5. D2: снять `mainAgent: true` с MO-* и вспомогательных ролей.
