# PULSE 2.0 · SPEC v2.1 · 001 · 2026-10-19

> Дельта к v2. Закрывает 3 фикса 009. Неперечисленное — без изменений.
> READY FOR M1 (спека): yes. Код M1 ещё не написан.

## FIX-1 · GATE/EVIDENCE
- `gate.write` — deterministic tool для 005/009; `edit`/`bash` остаются deny; scope строго `PULSE/gates/**`.
- Схема: `{bundle,task,phase,planRev,pass,evidence[{kind,ref,sha256,verifiedBy}],by,callerSid,ts}`; `rev=brick.planRev`.
- Dispatch ≥ РЕАЛИЗАЦИЯ — только 005+009 pass при совпадении planRev; иначе `waiting-gate`.
- Evidence — единый массив объектов; `string` в `runJournal.ts:24` и `evidence[]` v1 мигрируются (кирпич 009-15).
- 009 не верифицирует сам себя; верификатор 009 — 005/CEO; auth-матрица в 009-08.

## FIX-2 · IDEM ПОД LOCK
- `PULSE/inbox/<idem>.json` создаётся `O_EXCL` **до** lookup; создатель владеет Dispatch; существующий idem = no-op/held.
- `idem=sha256(bundle:task:step:agent:promptSha)`; один Dispatch = одна сессия.
- Header первым сообщением: `PULSE_DISPATCH {v,idem,bundle,task,step,agent,callerSid,planRev}`.
- `sent`=204, `delivered`=маркер; reconcile+grace; no blind retry.
- Атомарная запись: полный record в tmp + `link()/rename()`; `lease/expiresAt`; takeover после grace; тест kill между create и prompt.
- Тест 100 конкурентных → 1 сессия/1 done.

## FIX-3 · ДАННЫЕ/IDENTITY
- `BUNDLES/INDEX.json` `{version,generatedAt,bundles[{id,title,mission,agents[],zones[],roadmapId,stage,tasks[]}]}`; writer 001/003/team.mjs, atomic tmp+rename, lock, unique ids.
- PULSE/UI читают **один** файл, не readdir; crew динамический из INDEX; факт **16 MO / 14 MO-контактов** (не 20); остальное `UNASSIGNED`.
- SessionLink `{sessionId,agent,bundleId,taskId,stepId,source:'title'|'header',confidence}`: M1 legacy = `title` пунктиром «выведено», header = точная.
- Контракты в `PULSE/CONTRACTS.md`: Bundle, Dispatch `{id,idem,bundleId,taskId,stepId,agent,stage,sessionId,status,attempts,lastError,ts}`, Step, SessionLink, RoadmapCEO `{phases[],bricks[],progress}`.
- Permission: `allow` — только человек через v1-route; PULSE — `reject/defer`-only; auto-allow 0.
- PULSE-LLM не пишет: inbox/journal пишет deterministic tool.
- PS-19 — «по метрике», не в M3 blockers.

## DELETE-LIST (поимённо, M1)
С главного: `PreflightStrip`, `CrewColumn`, `NowColumn`, `WaitingColumn`, `TaskCard`, `ChatDrawer`, `missionData`; `chatMode/visual`, `nav=visual`. Файлы удаляются только при 0 импортов. `AppShell.tsx` и навигация правятся в M1; DOM-проба обязательна.

## M1 / M2 / M3
- **M1 (зеркало):** LEFT группы/TODO; CENTER чат (composer disabled с «M2: через PULSE»); RIGHT шаги/evidence/unknown+age; TOP CEO+roadmap. Блокеры: 009-10 (INDEX/contracts/shadow-link), 009-11 (delete-list). Приёмка: 3/3 5-сек; 100% сессий в группе/UNASSIGNED; unknown+возраст; delete-list DOM=0; build/typecheck; beLive delta 0.
- **M2 (дверь):** M1 + FIX-2/009-09, PS-04/05/06/08/09/11/14/15/17. Приёмка: 100 конкурентных → 1/1; kill PULSE — resume без дубля; kill :4097 — сходится; auto-allow 0; queue depth.
- **M3 (процесс):** M2 + FIX-1/009-08, 009-12, PS-01/10/12/18. Приёмка: нет 005/009 → нет РЕАЛИЗАЦИИ; evidence sha256; verifiedBy != producer; role.silent → waiting.

## ОТБИТО
- «PULSE пишет две вещи» — LLM не пишет; inbox/journal пишет один tool.
- «20 MO / 20 кирпичей» — факт 16/14; INDEX — истина.
- «PS-19 в M3» — по метрике.
- «title = identity» — title display; identity header; M1 shadow-link.

`CHECKPOINT v2.1`
