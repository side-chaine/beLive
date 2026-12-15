# HERMES → PULSE · что берём и как встраиваем · 2026-10-19 · 003

## 0. Факты
**Hermes Agent** (NousResearch/hermes-agent) — MIT, Python, desktop+CLI+gateway, версия v0.20.4.
Ключевое: Bot Mode, Skills (SKILL.md, agentskills.io), Persistent Memory, Cron/Routines, Messaging Gateway (20+), MCP, 60+ tools, 7 sandbox-бэкендов, subagents, `execute_code`.
**OpenCode** — наш рантайм: сессии, tools, permissions, subagents, MCP/LSP, server :4097, custom tools.
**PULSE** — наш пульт: контакты, группы, чат-зеркало, шаги, roadmap, dispatch-журнал.

## 1. Главный вывод
**Hermes Agent не заменяет OpenCode.** Это второй рантайм. Если поставить его рядом — получим два источника истины, две памяти, два диспатча и снова «иногда сработал».
**Берём паттерны и форматы, а не рантайм.** Всё, что ниже, ложится в OpenCode/PULSE без нового сервиса.

## 2. Mapping: что берём

| Hermes-фича | Что даёт | Как встраиваем | Вердикт |
|---|---|---|---|
| **Bot Mode** | Named Bots = профили: роль, модель, память, skills, routines, аватар; Bot Chat; группы 2–6; @mentions; `message_agent`; needs-you | PULSE `BOTS.json`: роль, модель, skills, routines, аватар для 17 MO + CEO + 003_Dock. Группы = bundle-room. @mention = dispatch target. `message_agent` = tool поверх M2-двери | **Взять** |
| **Skills System** | `SKILL.md`, progressive disclosure (list→view→ref), agentskills.io, `/learn`, bundles, security scan, write-approval | `team-m/PULSE/SKILLS/<name>/SKILL.md`; каталог в PULSE; загрузка по требованию в prompt агента; запись только с approval | **Взять** |
| **Routines / Cron** | Расписания, привязанные к боту; доставка в чат/платформы | `PULSE/schedule.json` + `schedule.mjs` (cron) → M2 dispatch. Утренний брифинг, ночной аудит, недельный roadmap | **Взять после M2** |
| **Artifacts** | Артефакты рядом с чатом | RIGHT-панель: file/SHA/run/screenshot/evidence из RUNS; клик — открыть | **Взять** |
| **Messaging Gateway** | 20+ платформ, один агент/память | Один мост (Telegram) для «нужен ты», отчётов, approvals; не 20 платформ; без второй памяти | **Позже, 1 платформа** |
| **MCP** | Подключение серверов, фильтр tools | Уже есть в OpenCode; переиспользуем, не дублируем | **Оставить как есть** |
| **60+ tools** | web/browser/vision/TTS/image | Точечно: browser+vision для 006, TTS позже; не весь набор | **Выборочно** |
| **Sandbox backends** | local/Docker/SSH/Daytona/Modal и др. | Позже: Docker/local для рискованных прогонов | **Позже** |
| **Subagents / execute_code** | Изолированные подагенты, программные пайплайны | Уже есть субагенты; `execute_code`-паттерн — custom tool позже | **Частично** |
| **Memory** | Persistent memory, FTS5, Honcho | Не дублировать: OpenCode sessions + RUNS + `MEMORY/lessons.md` (решения/уроки) | **Взять индекс, не движок** |
| **SOUL.md / personality** | Персона и standing instructions | AGENTS.md/промпты агентов; уже есть | **Оставить** |
| **Self-improving skills** | Авто-создание/улучшение skills (DSPy/GEPA) | Позже, только с approval; не в runtime | **Позже** |

## 3. Что НЕ берём
- Hermes runtime/desktop как замену OpenCode.
- Его session store, память, gateway, model auth — второй источник истины.
- 20+ messaging-платформ сразу — только Telegram первым.
- Авто-запись skills без человека.
- 405B локально «потому что можно» — сначала A/B.

## 4. Что уже готово у нас
- Сессии/чат/статусы — OpenCode.
- Контакты 17 MO + ШТАБ (CEO, 003_Dock) — PULSE.
- Группы/bundle — PULSE.
- Шаги/evidence — StepsPanel.
- Claim/queue/pack/verify/apply — team.mjs.
- Custom tools — `.opencode/tools/team.ts`.
- MCP — context7.

## 5. Чего не хватает (ровно 3 вещи)
1. **BOTS.json** — роль/модель/skills/routines/аватар для 17 MO + CEO + 003_Dock.
2. **SKILLS/** — каталог SKILL.md + загрузка по требованию + approval.
3. **SCHEDULE** — routines (брифинг/аудит/roadmap) через M2-дверь.

## 6. План H1 → H3
- **H1 (можно сейчас): Bots + Skills + Artifacts.** Данные и UI, без нового рантайма. Приёмка: 17+2 бота, каталог skills, артефакты в RIGHT, typecheck/build/probe, OpenCode не тронут.
- **H2 (после M2): Scheduler/Routines.** `schedule.json` + cron → dispatch; утренний брифинг, ночной аудит, недельный roadmap; доставка в PULSE/Telegram.
- **H3 (позже): Messaging Bridge.** Telegram: «нужен ты», отчёты, approvals; один мост.
- **H4 (опционально): Hermes как worker** через MCP/API для web/vision/TTS — только если H1–H3 покажут пользу.

## 7. Критерии «работает в нашей конструкции»
- Нет второго рантайма/порта/БД.
- OpenCode остаётся источником истины.
- PULSE читает BOTS/SKILLS/SCHEDULE/ARTIFACTS.
- Каждый skill загружается on-demand, не жрёт контекст.
- Routines идут через M2-дверь (journal/idem), не мимо.
- Approval на запись skills/память.
- Всё проверяется пробой и скриншотом.

## 8. Рекомендация
**H1 — да, сейчас.** Это дешево, полезно и не ломает OpenCode.
**H2 — после M2.** Иначе routines будут «иногда сработал».
**H3 — после стабилизации.** Один Telegram-мост, не 20 платформ.
**Замена OpenCode — нет.**

— 003 · 2026-10-19
