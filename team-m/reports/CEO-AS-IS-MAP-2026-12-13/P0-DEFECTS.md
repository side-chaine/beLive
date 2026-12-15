# P0-DEFECTS · HEAD d4b3ade · статусы после проверки 009

Легенда: CONFIRMED = строка кода видна и утверждение следует из неё; PARTIAL = факт виден, формулировка интерпретативна; NOT-VERIFIABLE = нет доказательства в этом круге.

| # | claim | file:line | статус |
|---|---|---|---|
| 1 | F1 и voice взаимоисключающие: при `f1Reference !== undefined` voice не рисуется | `PitchCanvas.tsx:1368-1371` | **CONFIRMED** |
| 2 | `f1Reference` передан всегда (null или объект, никогда undefined) → ветка else (ref/voice) недостижима. **Следствие (002):** в рейле при `null` не рисуется НИЧЕГО, даже когда F1 не готов | `RehearsalRail.tsx:213,243,255` + `PitchCanvas.tsx:54,1368` | **CONFIRMED** |
| 3 | `draw()` без live payload не доходит до F1 painter | `PitchCanvas.tsx:672` раньше `:1368` | **PARTIAL** (порядок подтверждён структурой; 009 считает `:672` не самостоятельным свидетелем) |
| 4 | F1 окрашен цветом voice `#60A5FA`; янтарной ветки у F1 нет (`C.ref` только legacy) | `PitchCanvas.tsx:74` vs `:1167,1172,1184` | **CONFIRMED** |
| 5 | voice обнуляется при пустых ref и offline-кадрах | `useLivePitchFeed.ts:297-306` | **CONFIRMED** (уточнение 009: `:489` — дедуп по tContent, не «схлопывание на паузе»; второе обнуление в mic-only `:550`) |
| 6 | Публикация пары ref↔voice неатомарна | `PitchVizBridge.tsx:248,276` + `pitchViz.store.ts:138-144,157-159` | **CONFIRMED как ПАРА**: каждый publish атомарен, но `publishVoice` отдельно; `publishedAt` бампится в обоих |
| 7 | F1 identity без content-hash/algorithmVersion; in-memory `f1SourceKey` тоже | `f1-source.ts:26-34,110-118`; persistent key получает их отдельно `f1-precompute.service.ts:158-164`, `f1-persistent-cache.ts:79-101` | **CONFIRMED** |
| 8 | `paused` планирует следующий RAF до возврата | `PitchCanvas.tsx:306-308` | **CONFIRMED** |
| 9 | `useF1Reference` не сверяет `reference.identity.url` с активным vocalsUrl/optionsKey | `RehearsalRail.tsx:59-72` | **CONFIRMED структурно**; окно устаревания узкое: `f1-precompute.service.ts:135-151` сбрасывает reference до await |
| 10 | Недостижимость bridge/installer на HEAD | `main.tsx:30`, `App.tsx:342` — только в рабочем дереве | **CONFIRMED для HEAD** (арбитраж 007 по git: `git show HEAD:` не содержит ни вызова, ни монтажа); **достижимы в рабочем дереве**; runtime-эффект NOT-VERIFIED |
| 11 | Двойной троттлинг 100 мс в mic-пути | `pitch.store.ts:43` + `useLivePitchFeed.ts:27,558` | **CONFIRMED** |
| 12 | «worklet-timestamps игнорируются» — некорректно как сформулировано | `PitchVizBridge.tsx:311` (`m.timestamp ?? m.tAudible ?? ac.currentTime`), `:239-240` (latency 0/measured=false); локальный фид `useLivePitchFeed.ts:108,148` берёт now | **CONFIRMED в формулировке 002**: tAudible игнорируется, timestamp трактуется как ctx-время |
| 13 | Двойной span-владелец compact/fullscreen | `RehearsalRail.tsx:218` + `PitchFullscreen.tsx:37-57` | **PARTIAL** (два владельца видны; «span-владелец» — интерпретация) |
| 14 | НОВЫЙ кандидат 009: пустой ref публикуется, когда refBuf пуст, а voiceBuf непуст → стирание эталона | `PitchVizBridge.tsx:244-248` | **NOT-VERIFIABLE** (runtime-эффект; `validatePublish` не прочитан целиком) |

## Итог

```text
13 P0-кандидатов: 9 CONFIRMED, 2 PARTIAL (#3, #13), 1 CONFIRMED-для-HEAD/дерево-отдельно (#10),
1 CONFIRMED-в-уточнённой-формулировке (#12); #5/#6/#7 уточнены; +1 новый кандидат (#14).
Главное следствие: в рейле Canvas вообще не может одновременно показать reference и voice,
а при f1Reference=null не показывает ничего.
```
