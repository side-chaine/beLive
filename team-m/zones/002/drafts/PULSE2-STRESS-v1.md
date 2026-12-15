# PULSE 2.0 · STRESS v1 · 002 · 2026-10-19

> Объект: SPEC v1. Итог: 20 находок (8 P0/10 P1/2 P2). Вердикт: ТРЕБУЕТ ПАТЧА. M1 нельзя до F3; M2 — до F1/F2; M3 — до PS-01/10/18.

## 0. ВЕРДИКТ
Каркас верный: opencode — истина, UI read-only, одна дверь, журнал, три панели. Ломаются два стыка: «дверь = LLM-сессия» (PS-04/06/08/14) и «связь dispatch↔сессия = title» (PS-03).

## 1. СВОДНАЯ ТАБЛИЦА
| id | Сценарий | Sev | Лечение |
|---|---|---|---|
| PS-01 | Гейт 005/009 — строка `stage`, Gate-артефакта нет; MO шлёт РЕАЛИЗАЦИЯ без 005/009 | P0 | Gate-файл {bundle,task,phase,rev,pass,evidence,by}; dispatch ≥ РЕАЛИЗАЦИЯ требует оба pass; иначе waiting-gate |
| PS-02 | idem без prompt: тот же promptRev при другом тексте → prompt молча не уходит | P0 | idem=sha256(bundle:task:step:agent:sha256(prompt)); promptRev производная; promptSha в Dispatch |
| PS-03 | title без step/idem; два dispatch = одинаковый title; SessionLink из title → чужая сессия | P0 | title + step + idem8; первый message PULSE_DISPATCH; title только display |
| PS-04 | prompt_async 204 ≠ доставка; kill между journal и POST → вечный running/дубль | P0 | queued durable → prompt с DISPATCH <idem> → sent по 204 → delivered по маркеру; reconcile по маркеру |
| PS-05 | PULSE сам отвечает allow на permission → правка вне Operator | P0 | PULSE только reject/defer; allow — человек в RIGHT, привязка к Dispatch.id |
| PS-06 | один писатель журнала — соглашение; nextSeq read-modify-write → дубли seq | P0 | PULSE/journal.lock/ mkdir + writer lease; append под lock; seq из lock; UI флагует дубли |
| PS-07 | BUNDLES/* нельзя листить; индекса нет; CREW жёстко 6 | P0 | BUNDLES/INDEX.json атомарно (001/CLI); PULSE читает один файл; UNASSIGNED |
| PS-08 | prompt injection: PULSE читает messages как инструкции; allow из LLM | P0 | messages только данные; инструменты детерминированы; allow запрещён; /config не читать |
| PS-09 | нет caller identity: любой называет себя operator/001 | P1 | callerSid из tool-context; членство в bundle.agents; reject неизвестного |
| PS-10 | evidence «ok» проходит; 007 верифицирует себя; 009 может соврать | P1 | evidence {kind,ref,sha256,verifiedBy}; файл/commit существует; verifiedBy != agent |
| PS-11 | composer — вторая дверь: sendChat без journal/idem | P1 | M1 composer off кроме PULSE; M2 чат через PULSE kind:chat; прямой чат — debug |
| PS-12 | WIP=1 не enforced; claim не видит вторую задачу агента; overlap warn | P1 | claim same-agent → held; overlap active claim → conflict; verify сверяет surface |
| PS-13 | room смешивает identity; prompt без agent → default 007; room-текст как приказ | P1 | room pinned agent=room/pulse; префиксы [agent]; room без dispatch-власти; Bundle.rules |
| PS-14 | PULSE SPOF: busy/dead/quota; очередь без depth; §1 vs §4 | P1 | PULSE/inbox/<idem>.json + heartbeat + queue depth; PULSE — worker |
| PS-15 | 90с heartbeat vs 180с gates/tool 116 мин → ложный stale | P1 | heartbeat из status+tool state; порог по стадии; stale — бейдж |
| PS-16 | kill :4097: старые статусы, linkState врёт, busy без возраста | P1 | unknown+возраст на каждой панели; last-known приглушён; poll/SSE раздельно |
| PS-17 | failed + поздний done → навсегда failed; attempts без семантики | P1 | attempt-scoped терминальность; lateEvidence/supersedes; idle+open step = «молчит» |
| PS-18 | отказ CEO/009/PULSE/Operator/BRO не задан | P1 | owner/deputy/deadline; role.silent; waiting-gate; авто-проход запрещён |
| PS-19 | UI-масштаб: LEFT 30+, CENTER 10k (60), TOP 100+; fold O(n) | P2 | виртуализация; cursor; агрегация фаз; snapshot+tail |
| PS-20 | «Вне зон» fallback остался; нет UNASSIGNED; progress при dropped/frozen | P2 | UNASSIGNED + счётчик; progress=done/(total-dropped-frozen); N/A при 0; пульс после BRO.test |

## 2. ДЕТАЛИ P0 (сжато)
- **PS-01:** gate-файл `team-m/PULSE/gates/<bundle>/<task>.json`; dispatch ≥РЕАЛИЗАЦИЯ требует 005+009 pass; иначе waiting-gate.
- **PS-02:** content-addressed idem; promptSha в Dispatch; несовпадение promptRev → reject.
- **PS-03:** title `BE:<bundle>:<agent>:<task>:<step>:<idem8>`; первый message `PULSE_DISPATCH {idem,...}`; no header → unknown.
- **PS-04:** durable queued → marker `DISPATCH <idem>` → sent по 204 → delivered по маркеру; duplicate = waiting-owner; blind retry запрещён.
- **PS-05:** PULSE reject-only; allow — человек; карточка привязана к Dispatch.id; лог by/dispatchId/scope.
- **PS-06:** journal.lock mkdir + writer lease; append under lock; seq from lock; UI flags duplicates/gaps.
- **PS-07:** `BUNDLES/INDEX.json` (atomic, 001/CLI); PULSE reads one; UI no readdir; UNASSIGNED.
- **PS-08:** messages as data; deterministic tools; no allow from LLM; no /config read.

## 3. P1/P2 (сжато)
PS-09 callerSid; PS-10 evidence schema; PS-11 composer off; PS-12 WIP/overlap; PS-13 room identity; PS-14 inbox/depth; PS-15 heartbeat from tool state; PS-16 unknown+age; PS-17 attempt terminality; PS-18 role refusal; PS-19 UI scale; PS-20 UNASSIGNED/progress.

## 4. ЧТО ВЫЖИЛО
opencode-истина · read-only UI · журнал+seq · три панели · delete-list · bundle-группы · Operator единственный писатель · stale-бейдж.

## 5. УСИЛЕНИЯ
1 дверь = детерминированный tool + LLM-worker; 2 content-idem; 3 маркер DISPATCH; 4 BUNDLES/INDEX; 5 permission reject-only; 6 heartbeat из tool state; 7 возраст на панелях; 8 snapshot+tail журнала.

## 6. ROADMAP-002 (добавить)
PS-01…PS-20; P0 — owner 001, due M2/M3; M1 blockers PS-03/07/16; M2 PS-01/02/04/05/06; M3 PS-01/10/18.

`CHECKPOINT 002`
