# VOICE FIX CONTRACT v2 · STAGE4 · 009 FINAL REVIEW · 2026-12-16

> Read-only. Объект: `team-m/reports/voice-fix/VOICE-FIX-CONTRACT-v2-2026-12-16.md` (001 reconcile STAGE3).
> Прочитано: 14 файлов (5 отчётов + 9 исходников; PitchCanvas/PitchVizBridge/useLivePitchFeed — выборочно).

**ВОПРОС:** годен ли Voice fix contract v2 как спецификация-основание для реализации после OWNER GO.

**ВЕРДИКТ: PASS С УСЛОВИЯМИ** — все 7 ударов и 10 уточнений 002 закрыты по существу, границы и гейты OWNER GO честные; но reconcile внёс 1 blocker (alpha) и 4 major (selfTest-сигнатура, `tMaxDrag` в `:1683/:1696`, F1-рёбра в `accept7`, «связка» колонок) — их надо закрыть в v3 до кода.

| Пункт v2 | Замечание | Severity |
|---|---|---|
| §3 №9 + U7 (`v2:82,95`) | `base=ctx.globalAlpha(0.16) × 0.8` = **0.128**, а сейчас effective **0.8** (`notes-render.ts:47` перетирает `PitchCanvas.tsx:1461,1500`). U7 `orangePx≥1424` (`PROBE-006:30`) недостижим, «не бледнит» ложно | **blocker** |
| §3 №3/№10 (`v2:76,83`) | `selfTest` — экспортируемая чистая функция (`PitchCanvas.tsx:1662-1665`, вызов `:566`): нет доступа к `getDur/f1/viewRef/horizon/med`. Сигнатуру не расширили → `tMaxDrag` и coverage «в view∩horizon» невычислимы | **major** |
| §3 №3 (`v2:76`) | `tMaxDrag` в `:1683` (spanS → `seamShare`) и `:1696` (haveSpan → `accept11-scales`) — это span, не `isEnd`; при коротком ref и длинном dur расшатает/сломает guard «трасса <12 c». Менять только `:1737` (+ параметр) | **major** |
| §3 №2/№10 (`v2:75,83`) | `accept7` per-track: F1-рёбра пишутся `track:'ref'` (`PitchCanvas.tsx:1228-1240`) и от ref-рёбер неотличимы (`DrawnEdge` `core.ts:180-182` без origin). «Исключить/отдельный порог» без поля origin нереализуем | **major** |
| §2 + U3 (`v2:66,91`) | «связка соседних колонок одного сегмента» не определена: соседство по x или по порядку кадров; при Δt≤1.5med Δx до ~1.43 px → `floor(x)` даёт разрыв в 2 колонки; стиль/alpha связки; пишется ли в `drawn.edges`; «взаимоисключающи» vs колонки+линия | **major** |
| §2 «Явная семантика» (`v2:65`) | Всё ещё цитирует `PitchCanvas:1386-1387` как опору семантики (002 ут.2 и собственное «Что изменилось» №1 это снимают) | minor |
| §4 U1 (`v2:89`) | «fallback stepSec» противоречит `<4 Δ → min(stepSec,0.25)` (`v2:62,74`): при `meta.step=1 c` это 0.25, не 1 | minor |
| §4 U7 / §5.3 (`v2:95,107`) | «selfTest 24/24» устарело: добавляются voice-инварианты + coverage (`PROBE-006:31` 24/24 — до патча), total станет >24 | minor |
| §1 (`v2:49`) | Для generation/sourceInstance нужен `SegFrame` (`core.ts:46`) — не в разрешённых строках; `toSeg` (`PitchCanvas:1438-1444`) тоже теряет generation | minor |
| §3 №9 (`v2:82`) | «whole (`wholeMode===true`)» vs `:1488` `whole = wholeMode && d.ref.length>200` — voice-only whole (ref=0) не оговорён | minor |
| №9 measure `notesOut` | При `isEnd(now,tMaxDrag)` (non-live) measure-проход даёт notes в `rec` → `N6-end-empty` (`note-checks.ts:57`) требует пусто; правило не оговорено | minor |
| §2 LOD | Гистерезис без чисел (два порога вкл/выкл) — U3 его не тестирует, порог невоспроизводим | minor |

**Что 001/002 сделали верно:** все 7 ударов/10 уточнений закрыты содержательно; split bypass `inWin` (`:828`) и fpp от `vModel` (`:744,1453`); медиана по полному массиву + WeakMap + `<4 Δ` + cap 0.5; per-track `med/fpp/st`; `horizon` только при `now≤0.001`, idle-курсор 0; `(segId,x)+count`, `cols`, coverage=1.0; отказ от оговорки `unconfirmed` обоснован (`PitchVizBridge.tsx:137` — все blind/mic unconfirmed; `VoiceFrame` поля не имеет); гейты OWNER GO на `contract.ts:231-239` и golden `useLivePitchFeed:277-293` честные; `QUANT_PORT`/`N3` не тронуты; «патч не пишем» соблюдено.

**Снять/добавить:**
- снять multiply на base 0.16 (либо убрать внешние `:1461,1500`, оставить локальные 0.8/0.95/0.16/0.45 — тогда compact сохраняет 1424 px);
- снять `:1386-1387` со строки 65;
- снять `:1683/:1696` из `tMaxDrag`;
- заменить «24/24» на «было 24 + новые, все pass»;
- исправить U1;
- добавить в спеку: сигнатуру `selfTest(..., env:{tMaxDrag,view,horizon,medRef,medVoice})`; `origin` у `DrawnEdge` (или отдельный список F1-рёбер); определение «связки» (соединять последовательные колонки одного сегмента, не «соседние по x»; в `drawn.edges` с порогом ≤ st×1.5); поля `generation/sourceInstance` в `SegFrame`; числа гистерезиса; оговорку N6 при measure-проходе.

**Условия начала реализации:**
1. OWNER GO на не-golden `src/components/pitchviz/*` и отдельно на runtime — до этого только текст;
2. v3-errata закрывает blocker+major;
3. red-green до кода: U1–U8 на чистых `core.ts`/`voice-model.ts`, фикстура coverage 44.4% vs 100%, effective-alpha тест (0.8, не 0.128), `isEnd+N6` в whole, `accept7` per-track + F1-исключение, split voice=весь `layerVoice`, `session-viewport.test.ts` зелёный, `npm run typecheck` (`package.json:19`);
4. после патча — runtime PROBE-006 §5 + read-only `sha256sum` 11 golden;
5. STOP+GO, если зонд покажет причину в golden.

**Риски:** live-путь теряет `generation` в golden `toVoice` (`useLivePitchFeed:277-282`) → generation-разрыв мёртв до отдельного GO; WeakMap/колонки на 100k кадров не бенчены; пиксельная картинка и связка колонок не проверяемы статикой.

**Сейчас патч не пишем.**
