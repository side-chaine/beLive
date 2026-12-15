# AGENT-RULES-MATRIX · 2026-10-19 · 009

**ВОПРОС:** можно ли начинать боевую задачу при текущих правах/ролях без обхода «одного писателя»?
**ВЕРДИКТ: ОТЛОЖЕНО.** Каркас верный, но фактические права его обходят. Нужны 5 фиксов.

## 1. Карта идентичностей
- **001** — subagent, deepseek; read allow, edit/bash/task deny, team allow. В описании «decides subagent» — противоречит task:deny.
- **002/005** — subagent, deepseek; та же матрица.
- **003** — primary, deepseek; edit `team-m/**`, `docs/**`; bash deny; это **не** 003_Dock.
- **004** — all, deepseek; edit только 4 зоны; bash частичный allowlist; task deny.
- **006** — subagent; заявлен MiMo, фактически deepseek; объявлен только read allow → edit/bash/task **не ограничены**.
- **007** — primary, deepseek; **permission-блока нет** → права не ограничены; роль запрещает писать код.
- **008** — primary, deepseek; **edit: allow на весь репо**, bash deny; текст роли — только MDF.
- **009** — subagent, deepseek; read allow, edit/bash/task deny, **team allow** → может claim/pack (не read-only).
- **operator** — all, minimax; read/edit/bash/team allow.
- **scouts** — edit `*.md`, src deny, bash/task deny.
- **CEO-сессия** `ses_f4c9…` — реально **agent 007 / deepseek**; отдельного CEO.md нет.
- **CEO_1** `ses_f5aa…` — старая сессия, space-bunny, health error.
- **003_Dock** — отдельного agent-файла нет; сессия → дефолтный 007.
- **Sync** `ses_f8a0…` — agent 007 / deepseek.
- **MO-контакты** — не opencode-агенты; `.opencode/agent/MO-*.md` отсутствуют, 17 handoff есть, per-MO prompt нет.
- **PULSE** — живая сессия, но активного `pulse.md` нет (только `.bak`), модели в opencode.json нет.

## 2. Матрица прав (сжато)
| id | read/edit/bash/task/team | продукт | dispatch | approve |
|---|---|---|---|---|
| 001 | allow / deny / deny / deny / allow | нет | нет | нет |
| 002 | allow / deny / deny / deny / allow | нет | нет | нет |
| 003 | allow / team-m+docs / deny / — / — | нет src, да team-m | нет | нет |
| 004 | allow / 4 зоны / частичный / deny / — | нет src | нет | нет |
| 005 | allow / deny / deny / deny / allow | нет | нет | нет |
| 006 | allow / — / — / — / — | **не запрещено** | **не запрещено** | нет |
| 007 | не задано → не запрещено | **да** | **да** | **да** |
| 008 | allow / allow весь репо / deny / — / — | **да** | — | нет |
| 009 | allow / deny / deny / deny / allow | косвенно team | нет | нет |
| operator | allow / allow / allow / — / allow | **да** | — | сам `--confirm` |
| scouts | allow / *.md / deny / deny / — | нет src | нет | нет |

## 3. P0-конфликты
1. **007/CEO без permission-блока** — координатор/CEO могут писать продукт в обход Оператора.
2. **008 edit:allow весь репо** — роль «только MDF» не обеспечена.
3. **operator edit/bash allow** — может менять файлы без pack/claim/гейтов (единственный писатель, но без лейна).
4. **006 не ограничен** — «фиксы не применяешь» не обеспечено правами.
5. **003 пишет ASSIGNMENTS напрямую** — против «пишет только дверь».
6. **009 team:allow** — может claim/pack; read-only не обеспечен.
7. **task:deny у 001/002/005/009** — против «каждый диспатчит»; фактически диспатчит только 007.
8. **Дверь без auth/approve** — `/assign`, `/chat`, `/dispatch` без токена; `/approve` нет.
9. **apply `--confirm` — самоподтверждение**, не подпись.
10. **frozen не обеспечен кодом** — запрет только в промпте.
11. **WIP=1 не enforced** — claim не видит вторую задачу агента.
12. **MO = 007** — у MO нет своих prompt/ролей; сессии исполняются 007.
13. **CEO без tool assign** — только HTTP/CLI.
14. **PULSE без активного prompt/модели** — только `.bak`.
15. **Дубли CEO/CEO_1** и расходящиеся счётчики 16/14/9 vs 17/17/3.

## 4. 5 фиксов до боевой задачи
1. **Единый permission-manifest** для всех агентов + тест сверки `.opencode/agent/*.md`; 007/008/006/operator — edit только зона/deny; 009 — team deny. Решить chain: либо `task:allow` только operator, либо убрать «каждый диспатчит» из брифа.
2. **Frozen+scope в коде** `team.mjs`: deny-list frozen в claim/verify.
3. **Дверь:** токен/подпись + человеческий `/approve`; `/dispatch`/`/assign` только после approve; bind 127.0.0.1.
4. **WIP=1 + один писатель:** claim отказывает при второй активной задаче; operator apply требует claim+approval-token; operator.md edit:deny.
5. **Идентичность:** `CEO.md` и `MO-*.md` (или явный `agent` в контактах), убрать дубль CEO/CEO_1, один источник счётчиков BUNDLES/INDEX.

## 5. Вердикт
**ЗА:** каркас «один писатель + claim/lease + verify + гейты» описан.
**ПРОТИВ:** права его обходят; read-only/frozen/approve не обеспечены кодом.
**ИТОГ:** **ОТЛОЖЕНО.** Боевую задачу не начинать до 5 фиксов + активный assignment + канон-снапшот.
**Неоспоримый вариант:** один машиночитаемый manifest прав + тест сверки, а не правка 10 промптов вручную.

— 009 · 2026-10-19
