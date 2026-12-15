# STAGE-0 · CLAIM REGISTER · 2026-12-14

**Назначение:** каждое существенное утверждение трёх проходов с ID, автором, типом, первичной ссылкой, статусом и итогом после PASS 3.
**Правило:** FACT требует собственной первичной ссылки `file:line`; без неё — максимум HYPOTHESIS. Совпадение выводов двух агентов на одном источнике не считается независимым доказательством.
**Статусы:** VERIFIED (код/файл прочитан), PARTIAL, NOT-VERIFIABLE, NOT-TESTED. **Итог:** ПРИНЯТО / ОСПОРЕНО / ЗАЩИЩЕНО / НЕ РЕШЕНО.

---

## A. PASS 1 → итог после PASS 3

| ID | Утверждение (кратко) | Автор | Тип | file:line | Статус | Контраргумент | Итог |
|---|---|---|---|---|---|---|---|
| M1 | Единственный писатель стора — `pitchVizPublish` | 001 | FACT | `pitchViz.store.ts:119,125-198` | VERIFIED | CLM-17: `setState` публичен, закрытость — дисциплина | ПРИНЯТО с поправкой (P1) |
| M2 | Бридж владеет буферами/клоком/generation | 001 | FACT | `PitchVizBridge.tsx:243-304,372-377,449-477` | VERIFIED | CLM-01/03/04: домен штампа и rate | ПРИНЯТО частично; домен уточнён (P5) |
| M3 | RehearsalRail владеет вьюпортом/surface/presentation | 001 | FACT | `RehearsalRail.tsx:44,370-386,417` | VERIFIED | CLM-24: INV-05 держит | ЗАЩИЩЕНО |
| M4 | Цепь времени ctx→transport→tContent→tSec→X | 001 | FACT | `pitchviz.ts:116-118`; `f1-source.ts:53-55`; `session-viewport.ts:60-99` | VERIFIED | CLM-01/04: домен штампа не учтён | ПРИНЯТО частично (K2) |
| M5 | F1: singleton + IDB-ключ | 001 | FACT | `f1-precompute.service.ts:64,171-177`; `f1-persistent-cache.ts:12,92-114` | VERIFIED | D3/CLM-23 | ПРИНЯТО |
| M6 | Границы: аудио вне репо; PROD = legacy; frozen по пакету | 001 | FACT | `PitchVizBridge.tsx:109-117`; `createPitchEngine.ts:18` | VERIFIED (frozen PARTIAL) | CLM-05: один mainCtx | ПРИНЯТО с поправкой |
| D1a | `requireMeta` молча ставит sr=44100 | 001 | FACT | `contract.ts:112`; `pitchViz.store.ts:154-157` | VERIFIED | не оспорено | ЗАЩИЩЕНО |
| D1b | `publishRef`/`publishVoice` в обход валидации | 001 | FACT | `pitchViz.store.ts:167-188` | VERIFIED | CLM-18 усиливает | ПРИНЯТО/усилено |
| D1c | В проде этих вызов нет | 001 | FACT+INFERENCE | grep | VERIFIED / NOT-TESTED | не оспорено | ЗАЩИЩЕНО |
| D2a | Нет rate-члена в маппере времени | 001 | FACT+INFERENCE | `pitchviz.ts:116-118` | VERIFIED / NOT-TESTED | Z1: асимметрия курсор/кадры | ЗАЩИЩЕНО и усилено |
| D2b | Seek ≤0.35 с теряется | 001 | FACT | `PitchVizBridge.tsx:462` | VERIFIED | CLM-12/13 | ПРИНЯТО |
| D2c | latency=0 по умолчанию | 001 | FACT | `PitchVizBridge.tsx:426-427` | VERIFIED | CLM-04 | ПРИНЯТО |
| D3a | Provenance не заполняется в `ensureF1Source` | 001 | FACT | `f1-source.ts:36-37,173-181` | VERIFIED | не атаковано | ЗАЩИЩЕНО |
| D3b | IDB проверяет согласованность, не истинность | 001 | FACT+INFERENCE | `f1-persistent-cache.ts:53-90` | VERIFIED / NOT-TESTED | Z2 | ЗАЩИЩЕНО |
| D3c | Ручной `F1_ALGORITHM_VERSION` без гейта | 001 | FACT+INFERENCE | `f1-source.ts:13-14` | VERIFIED / NOT-TESTED | Z2 | ЗАЩИЩЕНО |

## B. PASS 2 · CLM 01–25

| ID | Утверждение (кратко) | Тип | file:line | Статус | Контраргумент PASS 3 | Итог |
|---|---|---|---|---|---|---|
| CLM-01 | DEV vocal: `performance.now`-штамп | FACT | `PitchEngineV2Adapter.ts:277-279,299,502-518` | VERIFIED | принят (P5) | ПРИНЯТО |
| CLM-02 | Бридж трактует timestamp как ctx-время | FACT | `PitchVizBridge.tsx:338`; `pitchviz.ts:116-118` | VERIFIED | принят (P5) | ПРИНЯТО |
| CLM-03 | Сдвиг эпохи perf vs ctx в DEV | INFERENCE | те же | PARTIAL / NOT-TESTED | принят, величина не измерена | ПРИНЯТО |
| CLM-04 | PROD legacy: ctx-штамп, нет latency-компенсации | FACT | `createPitchEngine.ts:18`; `pitch-engine.ts:235,347` | VERIFIED | принят (P5) | ПРИНЯТО |
| CLM-05 | Один mainCtx у обоих движков | FACT | `PitchEngineV2Adapter.ts:118-124,526-529` | VERIFIED | принят (P5) | ПРИНЯТО |
| CLM-06 | ref/voice offset из общей latency | INFERENCE | `clock-domain.ts:105-107` | PARTIAL | U2: только DEV V2 | ПРИНЯТО с оговоркой |
| CLM-07 | Feed подменяет ref (provenance лжёт) | FACT | `useLivePitchFeed.ts:334-348` | VERIFIED | принят (P2) | ПРИНЯТО |
| CLM-08 | Вторая истина о эталоне параллельно F1 | FACT | `useLivePitchFeed.ts:366-393`; `f1-source.ts:169` | VERIFIED | принят (P2/Z2) | ПРИНЯТО |
| CLM-09 | Два писателя внутри feed; tick без bridgeOwns | FACT | `useLivePitchFeed.ts:309-359,473-580` | VERIFIED (частота NOT-TESTED) | принят (P3) | ПРИНЯТО |
| CLM-10 | Смерть писателя невидима; 'off' не эмитится | FACT | `PitchVizBridge.tsx:479-494`; `App.tsx:342` | VERIFIED | принят (P4) | ПРИНЯТО |
| CLM-11 | Три источника «now» | FACT | `RehearsalRail.tsx:462`; `V3StatePublisher.ts:94,131,209` | VERIFIED (расхождение NOT-TESTED) | PASS 3 явно не разобрал | НЕ РЕШЕНО (открыт) |
| CLM-12 | Бридж не слушает событие seek | FACT | `V3StatePublisher.ts:85-97`; `PitchVizBridge.tsx:462` | VERIFIED | принят (K3) | ПРИНЯТО |
| CLM-13 | Два порога снапа 0.25/0.35 | FACT | `PitchCanvas.tsx:347`; `PitchVizBridge.tsx:462` | VERIFIED | принят (K3) | ПРИНЯТО |
| CLM-14 | Ложный seek при rate≥1.5 в скрытой вкладке | FACT+INFERENCE | `V3StatePublisher.ts:160,220-222` | PARTIAL | U1: поток усекается, не пустеет; порог rate>1.4 | ОСПОРЕНО частично |
| CLM-15 | Дрейф голоса на паузе | FACT | `PitchVizBridge.tsx:472-476`; `PitchCanvas.tsx:354` | VERIFIED | Z1 подтверждает | ПРИНЯТО |
| CLM-16 | Трим не работает после backward-seek | INFERENCE | `PitchVizBridge.tsx:45-49` | VERIFIED (логика) / NOT-TESTED | U4: рантайм не проверен | ПРИНЯТО как логика |
| CLM-17 | INV-01 — дисциплина, не форма API | FACT | `pitchViz.store.ts:119` | VERIFIED | P1 | ПРИНЯТО |
| CLM-18 | `publishVoice` мимо монотонности | FACT | `pitchViz.store.ts:186-188` | VERIFIED | PASS 3 явно не разобрал | НЕ РЕШЕНО (открыт) |
| CLM-19 | `filterByGeneration` пропускает undefined | FACT | `pitchViz.store.ts:58-60` | VERIFIED | PASS 3 явно не разобрал | НЕ РЕШЕНО (открыт) |
| CLM-20 | Pin из fullscreen при уже играющем Play не снимается | FACT+HYPO | `RehearsalRail.tsx:398,497-503`; wiring test `:132-142` | VERIFIED (механизм) / дефект HYPOTHESIS | U3: интент владельца не установлен | НЕ РЕШЕНО (гипотеза) |
| CLM-21 | F1 в split рисуется на полную высоту | FACT | `PitchCanvas.tsx:1165-1167,1466-1468` | VERIFIED | U4 подтверждает | ПРИНЯТО |
| CLM-22 | Машина frozen-guard существует | FACT | `.github/workflows/frozen-guard.yml:126-129`; `scripts/check-frozen-guard.sh:4` | VERIFIED (исполнение NOT-VERIFIABLE) | U5 | ПРИНЯТО |
| CLM-23 | INV-09 держится при spec-resample | INFERENCE | `upcoming-notes.ts:855-857`; `f1-persistent-cache.ts:73-83` | PARTIAL | Z3 | ПРИНЯТО |
| CLM-24 | INV-05 держит структурно | FACT | `RehearsalRail.tsx:417`; `PitchCanvas.tsx:739` | VERIFIED | не атаковано | ПРИНЯТО |
| CLM-25 | Мёртвая ветка `anchorWindow` 0.18 | FACT | `notes.ts:110-122`; `PitchCanvas.tsx:445`; `session-viewport.ts:76` | VERIFIED | не оспорено | ПРИНЯТО как заметка |

## C. PASS 3 · собственные утверждения 001

| ID | Утверждение (кратко) | Тип | Статус | Итог |
|---|---|---|---|---|
| P1 | Признание: M1 воспроизвела рамку пакета; закрытость = дисциплина | FACT | VERIFIED | ПРИНЯТО (самоопровержение) |
| P2 | Признание: пропущен второй производитель эталона | FACT | VERIFIED | ПРИНЯТО |
| P3 | Признание: tick feed без bridgeOwns, last-write-wins | FACT | VERIFIED (частота NOT-TESTED) | ПРИНЯТО |
| P4 | Признание: смерть писателя невидима | FACT | VERIFIED | ПРИНЯТО |
| P5 | Признание: домен штампа, а не «разные ctx» | FACT | VERIFIED | ПРИНЯТО |
| Z1 | Rate-асимметрия курсор/кадры | FACT | VERIFIED | ЗАЩИЩЕНО |
| Z2 | F1-provenance и вторая сырая цепочка | FACT+INFERENCE | VERIFIED / NOT-TESTED | ЗАЩИЩЕНО |
| Z3 | sr поправка к пакету | FACT | VERIFIED | ЗАЩИЩЕНО |
| U1 | CLM-14 уточнён (усечение, не обнуление; rate>1.4) | FACT+INFERENCE | VERIFIED / PARTIAL | НЕ РЕШЕНО (уточнение принято частично) |
| U2 | CLM-06 только DEV V2 | FACT | VERIFIED | РЕШЕНО (скоуп сужен) |
| U3 | CLM-20: дефект vs focus-pin не установлен | FACT+HYPOTHESIS | VERIFIED | НЕ РЕШЕНО |
| U4 | CLM-16/21: рантайм-эффект NOT-TESTED | FACT | VERIFIED | НЕ РЕШЕНО (нужен runtime) |
| U5 | CLM-22: CI-машина существует | FACT | VERIFIED | РЕШЕНО |
| K1 | Feed — отдельный узел владения показываемым payload | FACT | VERIFIED | ПРИНЯТО в карту v2 |
| K2 | Один ctx; развилка — домен штампа + rate-асимметрия | FACT | VERIFIED | ПРИНЯТО в карту v2 |
| K3 | Seek-событие не используется; два порога | FACT | VERIFIED | ПРИНЯТО в карту v2 |

## D. Сводка регистра

- Записей: **53** (15 из PASS 1, 25 из PASS 2, 13 из PASS 3).
- **ПРИНЯТО/ПОДТВЕРЖДЕНО:** 34.
- **ОСПОРЕНО (частично/квалификация):** 3 (CLM-14, CLM-20, CLM-06 с оговоркой).
- **НЕ РЕШЕНО (явно не разобрано или нужен runtime):** 8 (CLM-11, CLM-18, CLM-19, U3, U4, плюс runtime-хвосты CLM-03/16).
- **ЗАЩИЩЕНО:** 8 (M3, D1a, D1c, D2a, D3a-c, Z1-Z3).
- Независимая проверка 009 не проводилась (Astra STRICT NO-CALL по Stage 0).
