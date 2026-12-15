# ASTRA DOSSIER · beLive Pitch · 2026-12-14

**Для:** 009 · `openai/gpt-6.3-astra` · независимый эксперт Phase B
**Собрал:** 007 / Пич_о · **HEAD:** `b2c77fc` · ветка `pitch-solutions-2026-12-10` · **DIRTY:** рабочее дерево грязное (незакоммиченные волны Pitch), на старте Stage 0 — 453 записи.
**Режим:** DOCUMENT ONLY / READ-ONLY. Код, конфигурация, permissions, frozen-зоны не менялись. 009 не вызывался.

## Provenance-легенда

`[001-A1]` `[001-A2]` `[002-A1]` `[002-A2]` `[702_1-VERIFIED]` `[STATIC-CODE-EVIDENCE]` `[RUNTIME-NOT-VERIFIED]` `[EXTERNAL-SPECIFICATION]`.
Правила: внешняя спецификация не доказывает поведение нашего приложения; 702_1 не приписывается вывод 001 и наоборот; совпадение проверок на одной модельной семье не называется независимым модельным подтверждением; неизвестное происхождение — `PROVENANCE-NOT-ESTABLISHED`.

---

## 1. Архитектурная карта

Владельцы состояния и цепочки producer → consumer. Все строки — по коду, прочитанному в рабочем дереве; `[STATIC-CODE-EVIDENCE]` если не указано иное.

| Состояние | Source of truth | Владелец (writer) | Читатели | Синхронизация |
|---|---|---|---|---|
| Транспортное время (сек) | `useAudioStore.currentTime` | V3StatePublisher / transport (`src/audio/engine-v3/integration/V3StatePublisher.ts`) | RehearsalRail `getNow`, PitchVizBridge `reanchor`, Canvas | тик стора (см. F-15: ≤20 Гц, не 60) |
| Play/pause/rate | `useAudioStore.isPlaying/playbackRate` | transport | bridge reanchor, UI | событие + подписка |
| Текущий трек | `useTrackStore.currentTrack` + IDB `TextAppDB_DEV.tracks` | track loader / каталог | bridge identity, RehearsalRail, F1 | стор + события |
| Lyrics lines | `useLyricsStore.lines` | lyrics bridge / store | App readiness, Sync, Karaoke | события lyrics |
| Markers | `useMarkersStore.markers` | marker manager + sync wrapper | App readiness, Sync | подписка marker-manager |
| Live pitch (ref/voice/meta/bridge) | `usePitchVizStore` | **единственный writer** `pitchVizPublish` | feed adapter, Canvas, rail status | один `setState` на публикацию |
| Live producer | буферы `PitchVizBridge` | bridge (mic engine, vocal tap) | pitchVizPublish | интервал публикации 60 мс |
| Presentation mode | `presentationFromData` | RehearsalRail (session owner) | Canvas, Fullscreen | пересчёт на рендере |
| Temporal compatibility | литерал `'PROVISIONAL'` | RehearsalRail | presentation resolver | константа (VERIFIED заблокирован) |
| Окно/вертикаль вьюпорта | `SessionViewport` (вне React) | RehearsalRail создаёт; Canvas тикает; RehearsalRail задаёт mode | Canvas draw | tick каждый RAF, easing 0.08 с |
| Pin | `SessionViewport.pin` | RehearsalRail (focusAt / Play / кнопка / reset) | Canvas | состояние вьюпорта |
| Surface | `RehearsalRail.surface` | RehearsalRail | Fullscreen, Canvas paused | React state |
| F1 precompute | singleton `state` сервиса | `f1-precompute.service.ts` | RehearsalRail, Canvas | `useF1Precompute` + listeners |
| F1 persistent | IDB `app_state` `f1_vocal_map_v1:<key>` | `f1-persistent-cache.ts` | precompute service | read/write по ключу |
| F1 in-memory | `f1Cache` singleton | `ensureF1Source` | precompute service | одна запись на generation |
| Explicit payload | `useExplicitPayload` state | RehearsalRail | sessionPitchModel | requestId/epoch guard |
| Аудио-граф/контекст | внешний движок (`window.audioEngine`, `__belive.pipeline`) | вне репо | bridge, Fullscreen | глобалы |
| Треки в каталоге | IDB + серверный каталог | upload/track services | Catalog, App | события |

**Producer → consumer цепочки:**
1. `transport` → `PitchVizBridge` (якорь/буферы) → `pitchVizPublish` → `usePitchVizStore` → `useLivePitchFeed` → `PitchCanvas`.
2. `useLivePitchFeed` (второй производитель!) → тот же store/payload → `PitchCanvas` (F-02, F-03).
3. `F1 precompute` → persistent/in-memory → `usePitchVizStore`/props → `PitchCanvas`.
4. `useExplicitPayload` → `sessionPitchModel` → `PitchCanvas`/`PitchFullscreen`.
5. `SessionViewport` ← Canvas tick; → Canvas draw.

**Источники времени:** `performance.now()` (мс от навигации, произвольный ноль), `AudioContext.currentTime` (с от начала контекста), sample-frame (`currentFrame` ворклета), transport (сек трека), `tContent` (сэмплы при `meta.sr`; live bridge = мс транспорта при `sr=1000`).

**Граница DEV/PROD:** `createPitchEngine.ts:18` — `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()`. DEV при `useV2=true` → V2-адаптер (analyser для эталона, worklet для mic); PROD всегда legacy V1. [STATIC-CODE-EVIDENCE] · [002-A1 CLM-04]

**Роли:** Bridge — производитель live-кадров и клок-якорь; Feed — адаптер presentation + теневой производитель (F-02); Store — единственная точка записи; Canvas — рендер и владелец tick вьюпорта; F1 — предрасчёт эталона.

**Точки преобразования:** `ctxTimeToTransportSec` (`src/sandbox702/pitch/pitchviz.ts:116-118`), `tSec = tContent/meta.sr`, `X(t)` (`PitchCanvas.tsx`), `f1SampleClock` (`f1-source.ts:50-52`).

**Неоднозначное/недоказанное владение:** Feed как второй producer; три источника «now» (F-14); смерть Bridge-писателя не публикуется (F-04); markers/lyrics наполняются событиями из внешних bridge'ей.

---

## 2. Временная модель

| Домен | Определение | Ноль отсчёта | Часы |
|---|---|---|---|
| `performance.now()` | мс с начала навигации | навигация страницы | monotonic, не связан с AudioContext |
| AudioContext time | сек с создания контекста | создание AudioContext | часы контекста |
| sample-frame | `currentFrame` ворклета | старт рендер-кванта контекста | сэмплы при `sr` |
| transport | сек трека | старт трека | транспортный клок |
| `tContent` | сэмплы при `meta.sr`; live bridge = мс транспорта (`sr=1000`) | старт трека | транспорт |

**Anchors:** `ctxAnchor = ac.currentTime`, `transportAnchor = useAudioStore.currentTime`, `latencySec`, `generation` (`buildLiveClockMap`, `PitchVizBridge.tsx:257-263`).
**Существующие преобразования:** ctx→transport линейно (`ctxTimeToTransportSec`, `pitchviz.ts:116-118`); samples→sec (`tContent/sr`); sec→X (`PitchCanvas.tsx`); F1 sec→samples (`f1SampleClock`).
**Отсутствующие калибровочные пары:** нигде нет пары `performance.now ↔ AudioContext.currentTime`; нет измерения дрейфа между ними; нет валидации домена входящего timestamp.
**Путь timestamp:** producer → `message.timestamp` → Bridge `tMs` (`PitchVizBridge.tsx:338`) → `transportSec` (`:124`) → `tContent` (мс) → store → feed → Canvas → `tSec` → `X`.

**Численная проверка U1×U6** (полная арифметика — `PRIMARY-SOURCES/CONFIG-CALCULATION.md`):
```text
frameSize=2048 · sr=48000 · lag=3 · captureHopSamples=2048
commit   = 2048/(2·48000) + 3·2048/48000 = 0.1493333 s = 149.333 ms
fallback = (3+0.5)·2048/48000          = 0.1493333 s = 149.333 ms
```
Равенство поправок **не означает равенства эпох**: `performance.now()` и часы контекста имеют разные нули; вычитание одинаковой величины не переносит начало отсчёта. [001-A2] · [002-A2] · [STATIC-CODE-EVIDENCE]

**Ограничение:** внутренняя реализация `toFrame`/`publish` на этапе A2 не проверялась (вне whitelist), поэтому точный сдвиг итоговой визуализации **неизвестен** и здесь не утверждается. [RUNTIME-NOT-VERIFIED]

**Главный временной вердикт Phase A (вход, не окончательный для 009):** DEV = DIFFERENT EPOCH; PROD = NOT-DETERMINABLE; причинность видимых скачков = NOT-PROVEN. [001-A2] [002-A2]

---

## 3. Reference chain: Bridge → Feed → Store → Canvas → F1

| Звено | Вход | Выход | Владение | Timestamp | Generation/session | Provenance | Проверки/фильтры | Обходные пути | Неподтверждённые предположения |
|---|---|---|---|---|---|---|---|---|---|
| **Bridge** | worklet/messages, tap, transport | refBuf/voiceBuf, publish | буферы, generation, liveMap | `timestamp ?? tAudible ?? ac.currentTime` (`:338`) | `generation++` на seek/pause/rate/tap | `sessionIdentity` из trackId+mountId+generation | `filterByGeneration`, монотонность voice, мета | `__pitchOwner='tab'` | домен timestamp един; latency компенсирует верно |
| **Feed** | store meta/ref/voice | presentation data | `_eng/_micEng`, `_offlineFrames` | наследует | нет | **подменяет ref**, сохраняя чужой `stemSha` (F-02) | pull/tick | offline-контур перекрывает bridge | один писатель payload |
| **Store** | publish input | ref/voice/meta/bridge | `pitchVizPublish` | как пришло | meta.generation | meta | `validatePublish`, `isMonotonic` voice | `publishRef`/`publishVoice` мимо валидации (F-08) | закрытость API формой |
| **Canvas** | payload, F1, explicit, viewport | bitmap, ops, status | view/target, rangeHold | `tSec` | читает generation | plaques | окна/фильтры/полосы | dev-диагностика | split-геометрия для F1 (F-11) |
| **F1** | vocals URL | contour | singleton + IDB | sample clock | identity.generation | contentHash/algorithmVersion на границе сервиса | ключ кэша, валидность записи | feed offline-цепочка | decode всегда 48000 |

---

## 4. Инварианты по категориям

**ENFORCED (реально обеспечивается кодом):**
- INV-02 атомарная публикация ref+voice (`pitchViz.store.ts:146-160`).
- INV-03 монотонность — только на пути `publish` (voice: `:132-136`); на `publishVoice` НЕ обеспечена (F-08).
- INV-04 фильтр generation — для маркированных кадров (`filterByGeneration` пропускает `undefined`, F-09).
- INV-05 `shared` только при VERIFIED — структурно: `RehearsalRail.tsx:44`, литерал `'PROVISIONAL'` `:417`.
- INV-06 единственный владелец режима окна (`requestMode` только в RehearsalRail).
- INV-07 pin release — Play/кнопка/трек, кроме уже играющего Play (F-10).
- INV-09 F1 read key = write key при текущем decode-rate.
- INV-11 R2 anchor 35.8/50 (`hit-signal.ts:64`).
- INV-12 нет фиктивной identity (`sessionIdentity` → null).
- INV-13 split без сравнительных подписей (кроме F1-пути, F-11).
- INV-14 исчезнувшие данные очищают payload.

**DECLARED (описано, не доказано исполнением):**
- INV-01 «закрытый стор» — zustand-хук публично несёт `setState`; держит дисциплина [002-A1 CLM-17].
- INV-08 frozen-зоны — guard-машина есть, исполнение на remote не проверено [002-A1 CLM-22].
- INV-10 provenance — поля опциональны.
- INV-15 runtime-гейт не закрывается статикой — процессное правило.
- INV-16 `F1_ALGORITHM_VERSION` без GO не меняется.
- INV-17 числа канона не выдумываются.

**ABSENT (гарантии/механизма нет):**
- Валидация домена timestamp на границе Bridge.
- Публикация смерти писателя (`'off'` объявлен, не эмитится) [002-A1 CLM-10].
- Калибровочная пара perf↔ctx.
- Машинный гейт версии F1-алгоритма.
- Раздельная latency-компенсация по роли.

**NOT-VERIFIABLE (данных недостаточно):**
- Фактическое поведение legacy-permissions в V2.
- Исполнение frozen-guard в CI.
- Фактический sampleRate устройства и величина epoch-сдвига.
- Внутренности `toFrame`/`publish` без расширения whitelist.

---

## 5. Архитектурные findings (16, из A1)

Для каждого: механизм · влияние · DEV/PROD · статическая доказательность · runtime · уверенность · provenance. Серьёзность механизма ≠ вероятность ≠ масштаб.

| ID | file:line | Механизм | Влияние | DEV/PROD | Статика | Runtime | Уверенность | Provenance |
|---|---|---|---|---|---|---|---|---|
| F-01 | `PitchEngineV2Adapter.ts:277-279,299`; `pitch-engine.ts:235,347`; `PitchVizBridge.tsx:338` | Домен штампа не единый: DEV ref = perf-fallback, PROD ref = ctx; Bridge трактует всё как ctx | CRITICAL (механизм) | DEV: ref perf / voice ctx; PROD: legacy ctx | подтверждено | NOT-VERIFIED (величина) | HIGH механизм · LOW величина | [001-A1] [002-A1] [STATIC-CODE-EVIDENCE] |
| F-02 | `useLivePitchFeed.ts:334-348,366-393` | Feed подменяет ref offline-кадрами, меняя sr/jumpCents, сохраняя stemSha | CRITICAL | оба | подтверждено | NOT-VERIFIED | HIGH | [002-A1] |
| F-03 | `useLivePitchFeed.ts:309-359,473-580` | Два писателя setData; tick без bridgeOwns | HIGH | оба | подтверждено | NOT-VERIFIED (частота) | HIGH код · LOW рантайм | [002-A1] |
| F-04 | `PitchVizBridge.tsx:479-494`; `App.tsx:342` | Cleanup не публикует финальное состояние; stale payload живёт как live | HIGH | оба | подтверждено | NOT-VERIFIED | HIGH | [002-A1] |
| F-05 | `V3StatePublisher.ts` (engine-v3/integration); `PitchVizBridge.tsx:462`; `PitchCanvas.tsx:347` | Seek по порогу вместо события; два порога | HIGH | оба | подтверждено | NOT-VERIFIED | HIGH | [001-A1] [002-A1] |
| F-06 | `PitchVizBridge.tsx:472-476`; `PitchCanvas.tsx:354` | На паузе штамп голоса продолжает расти | HIGH | оба | подтверждено | NOT-VERIFIED | HIGH | [002-A1] · [001-A1 Z1] |
| F-07 | `PitchCanvas.tsx:355-356`; `pitchviz.ts:116-118` | Rate-асимметрия курсор/кадры | MEDIUM-HIGH | оба | подтверждено | NOT-VERIFIED | HIGH код | [001-A1] [002-A1] |
| F-08 | `pitchViz.store.ts:167-188` | `publishRef`/`publishVoice` мимо валидации | MEDIUM | оба | подтверждено | NOT-VERIFIED | HIGH | [001-A1] [002-A1] |
| F-09 | `pitchViz.store.ts:58-60` | `filterByGeneration` пропускает undefined | MEDIUM | оба | подтверждено | NOT-VERIFIED | HIGH | [002-A1] |
| F-10 | `RehearsalRail.tsx:398,497-503` | Pin при уже играющем Play не снимается | MEDIUM | оба | подтверждено (механизм) | тест не покрывает вход | HIGH · дефект HYPOTHESIS | [002-A1] |
| F-11 | `PitchCanvas.tsx:1165-1167,1466-1468` | F1 в split рисуется на полную высоту | MEDIUM | оба | подтверждено | NOT-VERIFIED (визуал) | HIGH | [002-A1] |
| F-12 | `f1-persistent-cache.ts:53-90`; `f1-source.ts:13-14,36-37` | IDB: согласованность ≠ истинность; provenance опциональна; версия без гейта | MEDIUM | оба | подтверждено | NOT-VERIFIED | HIGH · инцидент LOW | [001-A1] [002-A1] |
| F-13 | `PitchVizBridge.tsx:45-49` | Трим не работает после backward-seek | MEDIUM | оба | подтверждено (логика) | NOT-VERIFIED | MEDIUM | [002-A1] |
| F-14 | `RehearsalRail.tsx:462`; `V3StatePublisher.ts` | Три источника «now» | MEDIUM | оба | подтверждено | NOT-VERIFIED (величина) | HIGH код | [002-A1] |
| F-15 | `V3StatePublisher.ts:10-11,160,220-222`; `RehearsalRail.tsx:409` | Тик ≤20 Гц, не 60 | LOW-MEDIUM | оба | подтверждено | NOT-VERIFIED | HIGH | [002-A1] |
| F-16 | `contract.ts:112`; `pitchViz.store.ts:154-157` | Молчаливый sr=44100 | MEDIUM | оба | подтверждено | NOT-VERIFIED | HIGH | [001-A1] |

**Разделение:** серьёзность механизма (F-01/F-02 CRITICAL) · вероятность (F-08/F-13 ниже без новых писателей) · масштаб последствий (F-01/F-02/F-04 выше остальных). [STATIC-CODE-EVIDENCE] · [RUNTIME-NOT-VERIFIED]

---

## 6. Claim registry (все 53)

**A. PASS 1 · 001 (15)**

| ID | Утв. | Тип | Статус после PASS 3 |
|---|---|---|---|
| M1 | единственный писатель стора | FACT | ПРИНЯТО с поправкой (CLM-17) |
| M2 | бридж владеет буферами/клоком | FACT | ПРИНЯТО частично (домен штампа) |
| M3 | RehearsalRail владеет вьюпортом/surface/presentation | FACT | ЗАЩИЩЕНО |
| M4 | цепь времени | FACT | ПРИНЯТО частично |
| M5 | F1 singleton + IDB-ключ | FACT | ПРИНЯТО |
| M6 | границы/аудио/DEV-PROD | FACT | ПРИНЯТО с поправкой |
| D1a | молчаливый sr=44100 | FACT | ЗАЩИЩЕНО |
| D1b | publishRef/Voice мимо валидации | FACT | ПРИНЯТО/усилено (CLM-18) |
| D1c | в проде нет вызовов | FACT+INF | ЗАЩИЩЕНО |
| D2a | нет rate-члена | FACT+INF | ЗАЩИЩЕНО и усилено (Z1) |
| D2b | seek ≤0.35 теряется | FACT | ПРИНЯТО (CLM-12/13) |
| D2c | latency=0 по умолчанию | FACT | ПРИНЯТО (CLM-04) |
| D3a | provenance не в ensureF1Source | FACT | ЗАЩИЩЕНО |
| D3b | IDB согласованность ≠ истинность | FACT+INF | ЗАЩИЩЕНО |
| D3c | ручная версия алгоритма | FACT+INF | ЗАЩИЩЕНО |

**B. PASS 2 · 002 (25)**

| ID | Утв. | Тип | Итог |
|---|---|---|---|
| CLM-01 | DEV vocal perf-штамп | FACT | ПРИНЯТО |
| CLM-02 | timestamp трактуется как ctx | FACT | ПРИНЯТО |
| CLM-03 | сдвиг эпох perf/ctx | INFERENCE | ПРИНЯТО (величина NOT-TESTED) |
| CLM-04 | PROD legacy, нет latency-компенсации | FACT | ПРИНЯТО |
| CLM-05 | один mainCtx | FACT | ПРИНЯТО |
| CLM-06 | ref/voice offset из общей latency | INFERENCE | ПРИНЯТО с оговоркой (только DEV V2) |
| CLM-07 | feed подменяет ref | FACT | ПРИНЯТО |
| CLM-08 | вторая истина о эталоне | FACT | ПРИНЯТО |
| CLM-09 | два писателя в feed | FACT | ПРИНЯТО (частота NOT-TESTED) |
| CLM-10 | смерть писателя невидима | FACT | ПРИНЯТО |
| CLM-11 | три источника now | FACT | **НЕ РЕШЕНО** (PASS 3 явно не ответил) |
| CLM-12 | seek не слушается событием | FACT | ПРИНЯТО |
| CLM-13 | два порога снапа | FACT | ПРИНЯТО |
| CLM-14 | ложный seek при rate≥1.5 | FACT+INF | **ОСПОРЕНО частично** (U1: усечение, порог rate>1.4) |
| CLM-15 | дрейф на паузе | FACT | ПРИНЯТО |
| CLM-16 | трим после backward-seek | INFERENCE | ПРИНЯТО как логика (рантайм NOT-TESTED) |
| CLM-17 | INV-01 = дисциплина | FACT | ПРИНЯТО (P1) |
| CLM-18 | publishVoice мимо монотонности | FACT | **НЕ РЕШЕНО** (PASS 3 явно не ответил) |
| CLM-19 | filterByGeneration пропускает undefined | FACT | **НЕ РЕШЕНО** |
| CLM-20 | pin при уже играющем Play | FACT+HYPO | **НЕ РЕШЕНО** (U3: интент владельца) |
| CLM-21 | F1 в split на полную высоту | FACT | ПРИНЯТО (U4) |
| CLM-22 | frozen-guard CI существует | FACT | ПРИНЯТО (U5) |
| CLM-23 | INV-09 при spec-resample | INFERENCE | ПРИНЯТО (Z3) |
| CLM-24 | INV-05 держит структурно | FACT | ПРИНЯТО |
| CLM-25 | мёртвая ветка anchorWindow | FACT | ПРИНЯТО как заметка |

**C. PASS 3 · 001 (13)**

| ID | Утв. | Итог |
|---|---|---|
| P1 | признание: закрытость стора — дисциплина | ПРИНЯТО (самоопровержение) |
| P2 | признание: пропущен теневой producer | ПРИНЯТО |
| P3 | признание: tick без bridgeOwns | ПРИНЯТО |
| P4 | признание: смерть писателя невидима | ПРИНЯТО |
| P5 | признание: домен штампа, не «разные ctx» | ПРИНЯТО |
| Z1 | rate-асимметрия курсор/кадры | ЗАЩИЩЕНО |
| Z2 | F1 provenance + вторая сырая цепочка | ЗАЩИЩЕНО |
| Z3 | поправка про sr | ЗАЩИЩЕНО |
| U1 | уточнение CLM-14 | РЕШЕНО частично |
| U2 | CLM-06 только DEV V2 | РЕШЕНО (скоуп сужен) |
| U3 | CLM-20: дефект vs focus-pin не установлен | НЕ РЕШЕНО |
| U4 | CLM-16/21 рантайм NOT-TESTED | НЕ РЕШЕНО (нужен runtime) |
| U5 | CLM-22 машина существует | РЕШЕНО |

**Сводка:** 53 записи; принято/подтверждено 34; оспорено 3; защищено 8; не решено 8. Независимой проверки 009 не было.

---

## 7. История разногласий: 001 → 002 → 001

1. **001-A1 (PASS 1):** карта владения + три опасных места (sr-фолбэк/частичные публикации; живой якорь без rate-компенсации; F1-provenance). [001-A1]
2. **002-A1 (PASS 2):** blind-атака по тому же пакету. Ввёл 25 CLAIM'ов: домен штампа DEV/PROD, теневой feed-producer, невидимая смерть писателя, seek-эвристика, пауза-дрейф, завышенные ENFORCED. Вердикт: ТРЕБУЕТ ПАТЧА. [002-A1]
3. **001-A1 (PASS 3):** подтвердил все четыре удара; признал 5 ошибок/пропусков (P1–P5); защитил D3 и sr-поправку (Z2–Z3); уточнил rate-асимметрию (Z1); оставил нерешёнными ранжирование третьего места и квалификацию pin-дефекта (U3). [001-A1]

**Вклад 702_1:** по данным CEO-брифа (оригинальный документ 702_1 мне недоступен): независимая проверка U1–U6; гипотеза двойной компенсации отвергнута численно. Всё, что за пределами этого, о 702_1 не утверждается: `PROVENANCE-NOT-ESTABLISHED`. [702_1-VERIFIED]

**Дисциплина:** 001 и 002 использовали **одну модель Qwen4 Max**. 002 — adversarial challenge, а не независимое модельное подтверждение. Совпадение их выводов не является независимым доказательством.

---

## 8. REJECTED HYPOTHESES

### H-DC · Гипотеза двойной компенсации (выдвинута 702_1, отвергнута)

1. **Исходная гипотеза:** мост вычитает `output+input`, хотя commit уже содержится в штампе → двойная компенсация на величину commit (~149.333 мс) → эталон сдвинут.
2. **Формулы:** `commit = F/(2·sr) + lag·H/sr` (`clock-domain.ts:18-25`); `fallback = (lag+0.5)·hop/sr` (`PitchEngineV2Adapter.ts:279`).
3. **Значения:** `F=2048`, `sr=48000`, `lag=3` (`config.ts:21,27`; sr из decode 48000).
4. **captureHopSamples:** установлено из `clock-domain.ts:12` и `PitchEngineV2Adapter.ts:261,266` — `H = hop = buf.length = 2048`.
5. **commit:** `2048/96000 + 3·2048/48000 = 0.0213333 + 0.128 = 0.1493333 s`.
6. **fallback:** `3.5·2048/48000 = 0.1493333 s`.
7. **Альтернатива captureHop=512:** `commit = 0.0213333 + 0.032 = 0.0533333 s`; `fallback(hop=512) = 0.0373333 s` — не равны.
8. **Почему 512 не соответствует коду:** комментарий `clock-domain.ts:12` прямо фиксирует «Измерен = 2048; config.hop 512 в mic-пути не используется», а `hop = buf.length` в адаптере даёт 2048. Историческое значение 53.333 мс в дамп-комментарии `clock-domain.ts:18` соответствует пути с H=512 и не отменяет измерение текущего mic-пути.
9. **Итог:** при проверенных параметрах `commit == fallback`, двойной компенсации нет; гипотеза отвергнута. **Она была отвергнута собственной последующей проверкой 702_1** (per CEO brief), а не только чужим мнением. Численная ветка 512 сохранена как историческая: если бы H=512, гипотеза вернулась бы.

Значение `162.540 мс` из дамп-комментария не воспроизводится доступными параметрами → **NOT-DETERMINABLE**, не додумывается.

---

## 9. Исправления ошибок предыдущих документов

1. **Путь V3StatePublisher.**
   - Было: `src/sandbox702/V3StatePublisher.ts`.
   - Установлено: `src/audio/engine-v3/integration/V3StatePublisher.ts` (файл существует, проверено).
   - Источник исправления: A2-facts / проверка 007; CEO-brief.
   - Влияние: пути в ранних утверждениях о тиках/событиях seek следует читать по правильному файлу; сами выводы о 50 мс/событии seek не отменяются, но адрес доказательства исправлен.
2. **Путь clock-domain.**
   - Установлено: `src/sandbox702/pitch/clock-domain.ts` (не `src/clock-domain.ts` и не `src/audio/...`).
   - Влияние: только адрес; формулы commit/latency не меняются.
3. **Evidence Packet · §C · sample rate у F1.**
   - Было в пакете: «F1: sr = 44100/48000» как неопределённость.
   - Установлено: `decodeVocals` запинен на `opts.sampleRate ?? 48000` (`upcoming-notes.ts:855`), params кэша из того же default → совпадают; остаточный риск — если браузер вернёт другой decode-rate.
   - Источник: [001-A2] Z3, [002-A2] CLM-23.
   - Влияние: снимает ложную неопределённость для INV-09; не отменяет F-12 (IDB согласованность ≠ истинность).

---

## 10. Frozen boundaries

Канон: `tools/dsh/frozen-paths.mjs` (SHA-256 `99c4d9ed13767c38d54e4ed7db2c2fd9c33f6ca79426c722425eec44bf41e45e`). [STATIC-CODE-EVIDENCE]

Правила (7): `src/audio/engine-v3/`, `src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/Rehearsal/bridge/`, `src/bridges/`, `src/services/track.orchestrator.ts`, `vendor/`.
Отдельно защищённые решения: R2 values (`src/sandbox702/pitch/hit-signal.ts`), `F1_ALGORITHM_VERSION` (`f1-source.ts:14`), pitch thresholds (`config.ts`), исторический корпус, MTA-контракт.
`package.json` не включать в будущие коммиты.

**Что требует OVERRIDE, если когда-нибудь будет реализовано:** любые правки в `V3StatePublisher` (он под `engine-v3/`), в bridge-файлах, в R2/thresholds, в версии F1-алгоритма. В рамках этого аудита реализация не предлагается.

---

## 11. Browser QA

```text
PASS: 3
FAIL: 0
NOT-REACHABLE: 9
```

Источник: `team-m/reports/PITCH-BROWSER-QA-2026-12-14.md`. [RUNTIME-NOT-VERIFIED]

Недоступные сценарии: explicit ready визуально; explicit loading; voice-only/mic; F1 ready; split; track change; seek назад; Fullscreen плавность; mini-PitchLine в чате Билли. Причины: `getUserMedia` → `NotAllowedError`; нет vocals-стема/F1-источника; продуктовая сцена с рейлом не смонтировалась; clean-режим песочницы намеренно скрывает Reference.

**Отсутствие FAIL не доказывает исправность.** Это ограниченный результат: 9 сценариев не проверены, runtime-подтверждений findings нет.

---

## 12. PRIMARY SOURCES и вопросы 009

В `PRIMARY-SOURCES/` включены полные исходники (SHA и line counts — в `ASTRA-MANIFEST.md`):
1. `pitchviz.ts` — `src/sandbox702/pitch/pitchviz.ts`
2. `pcm-capture.processor.js` — `src/sandbox702/pitch/pcm-capture.processor.js`
3. `yin-processor.js` — `src/audio/pitch/yin-processor.js`
4. `CONFIG-CALCULATION.md` — арифметика и provenance чисел.

**Выводы по этим файлам здесь намеренно НЕ сформулированы:** они передаются 009 как первичный материал. Вопросы 009 — в `ASTRA-QUESTIONS.md`; они проверяют выводы, а не подсказывают ответы.

---

## Чего этот Dossier НЕ доказывает

- Ни одного runtime-подтверждения: всё статично. [RUNTIME-NOT-VERIFIED]
- F1 accuracy и performance не измерялись.
- 009 не вызывался: независимого вердикта Astra нет.
- Тарифы Astra и остаток бюджета не проверены.

— 007 / Пич_о, 2026-12-14
