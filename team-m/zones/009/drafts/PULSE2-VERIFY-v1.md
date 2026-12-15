# PULSE 2.0 · VERIFY v1 · 009 · 2026-10-19

> Read-only. 009: `edit: deny`, `bash: deny` — команды не гонялись; проверка по коду/доке.
> 009 работал без write-tool — файл сохранён координатором 003 без правок содержания.
> Объект: SPEC v1/v2 (001), STRESS v1 (002), BRIEF v2/ASTRA, `pulse-harness`, `team-m`.

## 0. ВЕРДИКТ
**PASS WITH NOTES (условный).** 20/20 PS имеют решение и milestone; 8/8 P0 имеют названный механизм. Но только 2/8 P0 исполняются как написано (PS-04, PS-06). 6/8 требуют фиксов: gate-писатель (PS-01/10), idem-порядок (PS-02), identity (PS-03), permission-контракт (PS-05), BUNDLES/INDEX (PS-07), enforcement (PS-08). До кода — 3 фикса. M1/M2/M3 в текущем виде не запускаются.

## 1. ПРОВЕРКИ (сжато)

| # | Пункт | Факт/команда | Статус |
|---|---|---|---|
| 1 | 20 PS имеют решение | v2:5-25: 19 ПРИНЯТО + PS-19 ОТЛОЖЕНО | PASS |
| 2 | Раскладка 20 по M1/M2/M3 | v2:69-70: 4+10+6=20 | PASS |
| 3 | 8 P0 названы механизмом | v2:5-13 | PASS |
| 4 | PS-01: кто пишет gate | 005.md:10-11, 009.md:10-11 — edit:deny, bash:deny | FAIL |
| 5 | PS-01: rev gate | v2:6 `rev=task.rev`; roadmap.ts:27 `planRev`; `task.rev` нет | FAIL |
| 6 | PS-02: content-idem | v2:7 sha256(...promptSha) | PASS |
| 7 | PS-02: порядок idem/lock | v2:28 validate→idem→lock | FAIL (100 конкурентных) |
| 8 | PS-03: identity | v2:8,31,45-46 header; v1:51 title; v2:76 title отбит | FAIL (SessionLink не сведён) |
| 9 | PS-04: durable door | client.ts:160-167 204 = принято | PASS |
| 10 | PS-05: permission | client.ts:129-135 v1 reply; v2 body `{reply}` vs docs `{decision}` | FAIL (v2 не подтверждён) |
| 11 | PS-06: journal lock | TOOLS-M1.md:94-98 mkdir-lock; lib.mjs:234-262 tmp+rename | PASS |
| 12 | PS-07: BUNDLES/INDEX | team-m/BUNDLES/** = 0; CREW=6 (missionData.ts:29) | FAIL |
| 13 | PS-08: prompt injection | pulse.md.bak:13-15 bash curl allow | FAIL |
| 14 | PS-09: callerSid | team.ts:45 context.agent/sessionID | PASS |
| 15 | PS-10: evidence | v2 object; v1 evidence[]; runJournal.ts:25 string | FAIL (3 формы) |
| 16 | PS-11: composer | v2:16,52 M1 off; CenterStage/liveBridge прямой sendChat | PASS |
| 17 | PS-12: WIP/overlap | team.mjs:324-373 ключ agent:task; WIP=1 не enforced | FAIL |
| 18 | PS-13: room | v2:18,74; v2 схемы room нет | PASS (решение есть) |
| 19 | PS-14: SPOF | v2:19,34-35 durable inbox+restart | PASS |
| 20 | PS-15: heartbeat | liveBridge.ts:75 STALE=120; missionData.ts:33 120000 | PASS (порог stage-aware не задан) |
| 21 | PS-16: unknown+age | missionData.ts:509-519 CrewState без unknown | FAIL (killer c не пройден) |
| 22 | PS-17: attempt terminality | runJournal.ts:207-231 done терминален; attempts нет | PASS (схема не задана) |
| 23 | PS-18: role refusal | схем role.silent/deputy/deadline нет | PASS (решение есть) |
| 24 | PS-19: deferred vs M3 | v2:24 ОТЛОЖЕНО; v2:61 в M3 blockers | FAIL |
| 25 | PS-20: progress | roadmap.ts:15 dropped/frozen есть | PASS |
| 26 | API prompt_async 204 | client.ts:160-167 | PASS |
| 27 | API одинаковый title | client.ts:153-158 без дедупа; dispatch v0.3 ищет title | PASS (уникальность не гарантирована) |
| 28 | API sessions/status | client.ts:95-101 | PASS |
| 29 | API agent в prompt | types.ts:154; без agent → default 007 | PASS |
| 30 | API permissions v1/v2 | client.ts:120-142; v2 body расходится | FAIL |
| 31 | API /file/content не листит | MISSION-CONTROL v1:127; roadmap.ts:84-87 | PASS |
| 32 | API custom tools | .opencode/tools/team.ts:6; docs | PASS |
| 33 | Контракты §6 | v1:48-52 vs v2:7-18; ROADMAP-CEO.json=0 | FAIL |
| 34 | BUNDLES/INDEX | v2:12,47; каталога нет | FAIL |
| 35 | Gate-файлы | v2:6,38; gates/**=0 | FAIL |
| 36 | Journal lock | v2:11; паттерн доказан | PASS |
| 37 | Inbox | v2:28; inbox/**=0; порядка нет | FAIL |
| 38 | Content-idem | v2:7 promptSha | PASS |
| 39 | Marker | v2:31; поля header не заданы | PASS |
| 40 | Killer a 100 idem | не гонял; idem до lock | NOT RUN |
| 41 | Killer b kill PULSE | не гонял | NOT RUN |
| 42 | Killer c kill :4097 | liveBridge.ts:38-44 idle, не unknown | NOT RUN |
| 43 | Killer d нет 005/009 | 005/009 read-only | FAIL |
| 44 | Killer e 20 MO | MO-REGISTRY 16; contacts 14; INDEX нет | FAIL |
| 45 | Границы | только :4097 + файлы | PASS |
| 46 | PULSE пишет «две вещи» | v1:8 vs v1:9 vs v2:28 | FAIL (внутреннее противоречие) |
| 47 | opencode — истина | v1:6 | PASS |
| 48 | UI read-only | v1:10 vs v2:40 allow человеком | PASS |
| 49 | Delete-list | v2:55 не называет MC-компоненты | FAIL |
| 50 | M1 composer off | v2:52 vs brief | PASS (этап) |
| 51 | M1 identity ordering | header в M2, PS-03 блокер M1 | FAIL |
| 52 | Канон tsc/vitest/PARITY | снапшота нет | БЛОКЕР |

## 2. ПЯТЬ РИСКОВ
1. **Gate мёртв by design:** 005/009 read-only; pass либо не появится, либо его напишет координатор — гейт станет словом. Фикс: `gate.write` tool, edit:deny сохранить.
2. **Idem-гонка:** проверка до lock; 100 конкурентных → N сессий. Фикс: lock/O_EXCL до lookup.
3. **M1 без identity:** header только M2, PS-03 блокер M1 → все legacy в UNASSIGNED. Фикс: shadow-link `source:title|header`.
4. **Crew/index:** BUNDLES/INDEX нет; CREW=6; MO 16/14, не 20. Фикс: схема+генератор, dynamic crew.
5. **Permission enforcement:** PULSE-backup curl allow; v2 body расходится; reject гасит все pending. Фикс: bash:deny, tool reject/defer, allow — v1-route человеком.

## 3. ВАРИАНТ 009: «ТЕНЕВАЯ СВЯЗЬ» M1
`SessionLink {sessionId, agent, bundleId, taskId, stepId, source:'title'|'header', confidence}`. Legacy: bundle/task из title/agent, `source:'title'` (пунктир «выведено»); `PULSE_DISPATCH` → `source:'header'`. Title остаётся display, но не ложь. M1 получает группировку, M2 — точную связь.
**Суб-вариант idem:** `PULSE/inbox/<idem>.json` через `O_EXCL`; кто создал — тот владеет Dispatch. Idem-замок + durable-очередь без read-modify-write.

## 4. СПОРНЫЕ — 009 РЕШАЕТ
1. **20 кирпичей не заведены — ПРИНЯТЬ растворение.** Условие: матрица PS→milestone→acceptance→owner. Без теста: PS-03/09/11/12/13/19; PS-15 порог не задан.
2. **M1 composer off — ПРИНЯТЬ как этап.** Приёмка M1 не заявляет «чат как в opencode»; composer disabled с «M2: через PULSE»; M2 kind:chat — жёсткий гейт.
3. **20 MO — не подтверждено.** В артефактах 16, контактах 14. BUNDLES/INDEX отдаёт факт, остальное UNASSIGNED.

## 5. 3 ОБЯЗАТЕЛЬНЫХ ФИКСА ДО КОДА
1. **Gate/evidence writer:** tool `gate.write` для 005/009 (edit:deny сохранить), `rev=brick.planRev`, схема evidence.
2. **Idem под lock:** lock/O_EXCL до lookup; один Dispatch = одна сессия; схема marker; тест 100 конкурентных.
3. **Данные/identity:** BUNDLES/INDEX schema+CLI; свести Bundle/SessionLink/Dispatch/Step/RoadmapCEO; M1 shadow-link; дополнить delete-list MC-компонентами.

**Спорные:** 20 кирпичей — принять растворение при матрице; M1 composer off — принять как этап, «чат как в opencode» — в приёмку M2.

## 6. НЕ ПРОВЕРЕНО
Killer a–e (bash:deny); tsc/vitest/PARITY/build (канон не приложен); живой :4097 (duplicates title, v2 permission, kill/restart); M1/M2/M3 (кода нет); 20 MO (источника нет).

— 009 · 2026-10-19
