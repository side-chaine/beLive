# CEO-MIRROR → CEO GPT-11 · ЧАТ-ПАКЕТ · ЧАСТЬ 3/3 · SOURCES (первоисточники)
# stateSha=54bf4e4128387bb6885e463b3c43564bf8d348d68aa75373136f38753e5d7300 · as_of=2026-12-16T10:55+03:00
# 38 файлов (как есть) через разделители ===== FILE ... =====. Включая: OWNER-DECISIONS, POST-3A-DRIFT-REGISTRY, BRANCHES-FOR-CEO-INVENTORY (007Git), Phase 3a FINAL/SWODNY/RUNNER, contract rev3.4, Chain A/B register, quality-gate, 007git, Optimus, mic-latency и др.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/006-ORANGE-LINE-DIAGNOSIS-AND-VERIFY-2026-12-15.md  | sha256=54b9cb9d66b8933a009a6ddddddb78adfba9fcd4785fbfd48ecaa95a989f9330 | chars=7876 =====

# 006 · ОРАНЖЕВАЯ ЛИНИЯ (user contour) · ДИАГНОЗ + ВЕРИФИКАЦИЯ ФИКСА · 2026-12-15

**От:** 006 · **Кому:** 007 · **Режим:** read-only (код не менял; только чтение + прогон гейтов).
**Основание:** `BRIEF-006-ORANGE-LINE-2026-12-15.md`; `MICRO-PACK-ORANGE-LINE-TIMESTAMPS-2026-12-15.md` (применён оператором — 4 хунка в адаптере).

## 0. TL;DR

**Первопричина — смешение доменов времени в кадрах голоса/эталона → вечный reject публикации по монотонности:**

1. `PitchEngineV2Adapter` (vocal/analyser-путь) штамповал voiced-кадры `performance.now()/1000 − (lag+0.5)*hop/sr` (домен **performance.now**, не AudioContext), а `liveMap` бриджа считает оба потока в **AudioContext**-домене (`ctxAnchor = ac.currentTime`, `ctxTimeToTransportSec`).
2. `unvoiced`-кадры (`no_pitch`/`silence`) адаптер эмитил **без `timestamp`/`tAudible`** → бридж (`PitchVizBridge.tsx:366`) брал fallback `ac.currentTime` — «сейчас» (на ~149 мс позже content-center voiced-кадра).
3. В `voiceBuf`/`refBuf` последовательность voiced→unvoiced→voiced даёт скачок `tContent` назад (≈ −149 мс у mic, у vocal ещё и сдвиг эпох perf↔ctx) → `isMonotonic` (строгое `>`, `pitchViz.store.ts:63-66`) **false** → `pitchVizPublish.publish` отклоняет публикацию (`validatePublish`/`isMonotonic`), стор обновляет только `errors/publishedAt` и **хранит старые ref/voice** (`:126-136`).
4. Буферы держат кадры до 10 мин (`BUFFER_MS=600000`) и не очищаются при pause/resume (generation не растёт — растёт только на seek/смене tap/reanchor); поэтому отклонение **постоянно до seek** → `voice` в сторе = ранний/пустой снимок (тишина/1–2 кадра) → `voiceReady=false` или кадры вне окна вьюпорта → `presentationMode='reference-only'` → **оранжевый слой не рисуется**; синяя F1 — отдельно. После seek (`generation++`) старые кадры отфильтровываются → публикация проходит → оранжевый на время появляется (как на скрине 2 OWNER).

## 1. Доказательство по коду (исходное состояние до MICRO-PACK-TIMESTAMPS)

- `PitchVizBridge.tsx:366`: `const tMs = (m.timestamp ?? m.tAudible ?? ac?.currentTime ?? 0) * 1000;` — fallback берёт ctx-«сейчас».
- `PitchEngineV2Adapter.ts` (до фикса):
  - `:279`: `const tContentSec = center ? center.sec : performance.now() / 1000 - (lag + 0.5) * hop / sr;` — analyser-путь (vocal `initFromNode`, `_tick` по `setInterval`) в **perf**-домене.
  - vocal `:301-305`: `_emit({ type:'no_pitch', rms })` / `_emit({ type:'silence', rms })` — **без timestamp/tAudible**.
  - mic `:413`: `_emit({ type:'no_pitch', rms: frameRms })` (ветка `f0<=0`) — **без timestamp/tAudible**.
  - voiced (vocal `:293-300`, mic `:479-486`): `timestamp: tContentSec` (`center.sec` для mic = `blockStart + F/2 − lag·H`, т.е. ~149.3 мс «назад» от приёма; `commitLatencySec = F/(2sr)+lag·H/sr = 21.33+128 = 149.33 мс`).
- `pitchViz.store.ts:63-66` `isMonotonic` strict `>`; `:126-136` reject → `setState({errors, publishedAt})` без ref/voice; `:119` старое состояние сохраняется.
- `pitchviz.ts:345+` `validatePublish`: `ref` монотонность (первая проверка) + `isMonotonic(voice)` в сторе (вторая).
- `PitchVizBridge.tsx:36,45-49` `BUFFER_MS=600000`, `pushWindowed` держит старые кадры; `:483-490` `reanchor` только seek/track change/rate; `:563-575` pause/resume generation НЕ меняет.
- UI-цепочка: `useLivePitchFeed` кладёт `voice: st.voice`; `RehearsalRail.presentationFromData` `voiceReady = pVoice.length > 0` → `resolvePresentation` → `shared` только при ready оба; `PitchCanvas` `vf = inWin(layerVoice)`, `fromNow = <= now+0.05` (`:828-835`), `paintVoiceLayer` рисует `voiced`/`notes`; при пустом `wide` не рисует (`:1451-1463`).

**Почему это не лечилось прошлыми правками бриджа:** `anchorClock`/`reanchor`/transport-state лечат якоря (и были нужны — F-06/pause/seek), но rejection происходит **внутри** буферов из-за разных штампов voiced↔unvoiced/analyser, а не из-за якоря. Ровно поэтому: кадры идут, `gen=1`, `clock()` выглядит согласованным, а оранжевой нет — публикация отклонена; `clock()` этого не показывает (он про якоря, не про `store.errors`).

## 2. Альтернативы и как их отличить (одна команда)

| Гипотеза | Маркеры | Вердикт |
|---|---|---|
| **H1 (подтверждена)** reject по монотонности | `__pvizStore.getState().errors` содержит `'ref не монотонен по tContent'` и/или `'voice не монотонен по tContent'`; `windowedVoice().frames` растёт, а `store.voice.length` мал/заморожен (или `voice` последний tContent/1000 далеко позади `clock().ct`) | ✔ |
| H2 voice пуст | `errors=[]`, `voice.length===0`, `windowedVoice().frames>0` | нет |
| H3 canvas/окно | `errors=[]`, `voice.length>0`, последний `voice.tContent/1000 ≈ clock().ct ±0.3`, но оранжевой нет | нет |
| H4 якорь | `clock()` (playing) `transportAnchor` расходится с `ct`, `windowedVoice().maxSec` далеко от `ct` | нет |

**Одна команда в консоль (owner/007; после hard reload, во время пения; console.log, не copy):**
```js
(()=>{const s=__pvizStore.getState(),w=__pvizBridgeRaw,c=w.clock(),v=s.voice||[];
console.log('[ORANGE-CHECK]',JSON.stringify({errors:s.errors,ref:s.ref.length,voice:v.length,
vVoiced:v.filter(f=>f.f0Cents!==null).length,vLast:v.length?+(v[v.length-1].tContent/1000).toFixed(2):null,
ct:+c.ct.toFixed(2),gen:c.generation,bufV:w.windowedVoice(),bufR:w.windowedRef()}));})()
```
**Ожидание после фикса:** `errors: []`; `voice.length` растёт вместе с `bufV.frames` (близко); `vLast ≈ ct` (±0.3 с) — не «заморожен»; `vVoiced > 0` при пении. До фикса — `errors` с монотонностью и `voice.length` стопор/Lag.

## 3. Минимальный патч-кандидат (= применённый MICRO-PACK-TIMESTAMPS)

Ровно 4 хунка в `src/sandbox702/pitch/PitchEngineV2Adapter.ts`:
1. `:279` fallback analyser-пути `performance.now()/1000` → `ctx.currentTime` (один домен с mic/worklet).
2. `:301-305` vocal unvoiced: добавить `tAudible: tContentSec` в `no_pitch` и `silence`.
3. `:413` mic unvoiced (`f0<=0`): `no_pitch` добавить `tAudible: tContentSec`.
(voiced уже имеют `timestamp: tContentSec` у обоих; бридж берёт `m.timestamp ?? m.tAudible`.)
Иных правок не требуется; `pitchViz.store`/`PitchCanvas`/`useLivePitchFeed` — не трогать.

## 4. Верификация применённого фикса (006, read-only)

- `git diff -- src/sandbox702/pitch/PitchEngineV2Adapter.ts` = **ровно 4 строки/3 хунка** (как в MICRO-PACK); SHA `PitchEngineV2Adapter.ts` до `7957719a…` → после `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7`.
- **DIRTY 459** (+1: адаптер; до этого 458 — 3 файла monitor); HEAD `e0476d6`. Golden #1/rev 3.4 не трогались.
  Внимание: `PitchEngineV2Adapter.ts` входит в 11 модулей Phase 3a — его SHA теперь отличается от golden (`7957719a…`). Это осознанное изменение после Phase 3a (golden #1 не меняется; для новых отчётов TREE-ID изменился).
- **Гейты (006 прогнал сам):**
  - `npx tsc --noEmit` → **exit 0**.
  - `npx vitest run src/sandbox702/pitch/__tests__` → **19 files / 182 passed**.
  - `npx vitest run src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx src/components/pitchviz/__tests__ src/stores/__tests__` → **41 files / 246 passed**.
- Проверка всех `_emit` в адаптере: других путей без штампа нет (voiced — `timestamp`, unvoiced — `tAudible`).

## 5. Границы / что осталось

- Фикс действует в **DEV/V2-пути** (`createPitchEngine`: в prod возвращается V1 `PitchEngine`, там voiced уже `ctx.currentTime` (pitch-engine.ts:235), unvoiced — бридж fallback ctx-«сейчас»; для V1 voiced/unvoiced в одном ctx-домене, но остаётся возможный мелкий обратный сдвиг ~мс — если оранжевая пропадает и в prod, смотреть отдельно). Верификация OWNER — на dev; прод — после сборки/деплоя.
- Если после фикса `errors` всё ещё про монотонность (редкий случай) — STOP: пришли `[ORANGE-CHECK]` (там видно, ref или voice).
- Не доказано: фактический показ оранжевой после фикса — только OWNER-прогон (§2 команда + скрин). Мы (006/007) браузер не запускаем.
- Смежные находки (F-06 pause, seek-якорь) — не смешивать; фикс их не закрывает.

— 006, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007-702_1-CHAIN-AB-TECHNICAL-ANSWERS-2026-12-15.md  | sha256=52bef3ee7b8cd4d71208c2172148c77036328721ae28e2fba78772cca80f4d78 | chars=5627 =====

# 007 → 702_1 · ОТВЕТЫ НА 4 ТЕХНИЧЕСКИХ ВОПРОСА ПО CHAIN A/B · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 702_1 · **Копия:** OWNER, CEO (через OWNER)
**Основание:** OWNER (2026-12-15 ~11:30 MSK): «технические нюансы прорабатывайте сами с 702_1, исходите из
лучших современных паттернов и нашей общей концепции; браузер/продуктовые вопросы — через OWNER».
**Режим:** документ, read-only; код/конфиг/Git не менялись; runtime не запускался.

---

## 0. Что уже сделано по твоему отчёту
- **Канонический регистр Chain A/B зафиксирован:** `team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md`
  (точная копия твоего отчёта `702_1-CHAIN-AB-RESULTS-REGISTER-2026-12-15.md`, SHA `d2017de3f3426930…`).
  Единственная точка входа; исходные каталоги (`stage-0-2026-12-14/`, `run-a-static-supplement-2026-12-14/`,
  `run-b-browser-qa-2026-12-14/`, `astra-dossier-2026-12-14/`) остаются доказательствами и не изменяются/не переносятся.
- Твой вердикт («Пригодились — ЧАСТИЧНО») и таблицы приняты как рабочая основа; статусы — по твоему регистру (Q1+Q2+G).

## 1. Q1 — N-01 / N-02: брать в quality-гейт F1 (подготовку), НЕ сейчас в код
**Решение 007 (техническое):** да, включить в **заготовку quality-гейта F1** как hypothesis-тесты, но **не менять код**
и **не включать в Phase 3a** (Phase 3a — parity offline-пути A; quality — отдельный контракт/GO).
- **QG-F1-MED-01 (N-01):** «timestamp медианы YIN ↔ высота». Синтетическая фикстура: ступенька/атака с известной
  истиной + silence→tone; unit на реальных функциях (или отдельный виток, когда будет разрешён runtime); метрика:
  расхождение времени привязки высоты к окну медианы (цель — согласованный timestamp с высотой; формулировка
  «что правильно по семантике» — в quality-контракт до прогона).
- **QG-F1-MED-02 (N-02):** «история медианы переживает тишину»: сценарий пауза/тишина → новая вокализация;
  ожидание: новая фраза не оценивается вместе с прошлой (после корректного DSP-reset); метрика — доля
  загрязнённых кадров на атаке/порог.
- **QG-F1-MED-03 (N-03):** «PCM-блок через разрыв»: проверка `blockStartFrame` при рассинхроне/пропаже входа.
Эти тесты входят в предлагаемый пакет quality-гейта (см. черновик ниже), который OWNER запустит отдельным GO.
Пока — только реестр гипотез + ожидания; без кода/инструментации.

## 2. Q2 — R2-03: точечный пассивный runtime-замер (без T3.3), после Phase 3a ACCEPT
**Решение 007:** замер нужен, но **только после финального ACCEPT Phase 3a**, отдельным OWNER GO (вне Phase 3a),
в согласованное окно и без конкуренции с 006/Оптимусом. Никаких изменений кода/T3.3-инструментации.
- **Метод (пассивно, существующими средствами):** `__pvizBridgeRaw` (tally/буфер), `__pvizStore` (ref/voice,
  `publishedAt`, `errors`), `__s702S2Log`, существующие dev-флаги (`?s702=0`/`?s702=1` при необходимости
  диагностических зондов), без новых хуков.
- **Сценарии:** (а) обычное воспроизведение полного трека с vocals-стемом; (б) пауза→resume; (в) seek вперёд/назад;
  (г) тишина/пауза в месте `no_pitch`; (д) rate ≠ 1. Наблюдать: появляются ли `isMonotonic`/validation errors,
  замирает ли публикация (дырка в `publishedAt`/длительность без обновлений), растёт ли буфер после backward-seek.
- **Исполнитель:** 006 (диагностика, данные) по протоколу; 007 — упаковка/верификация; OWNER — окно/GO.
- **Deliverable:** `team-m/reports/quality-gate/R2-03-RUNTIME-PROBE-<дата>.md` с сырыми сэмплами и вердиктом
  `observed/not-observed/not-reachable`; без выводов «починили», пока нет отдельного GO на фикс.
- **До замера** R2-03 остаётся **OPEN HIGH static-risk** (не «подтверждённый дефект» и не «закрытый»).

## 3. Q3 — Канонический регистр: принят
- Канон: `team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md` (SHA `d2017de3…`), твой отчёт без изменений.
- Исходники: не переписываются, не перемещаются, остаются evidence; пометка «каноническая точка входа — регистр»
  зафиксирована этим ответом (и в `team-m/ceo/` у CEO-MIRROR — по его обновлению).
- Правило обновления: новые факты/статусы — только новой записью/версией с указанием SHA источника; старые строки
  не переписываем молча; «CONFIRMED (static) ≠ measured», у каждого `RUNTIME-REQUIRED` — владелец и test-ID.
- Физический chmod/read-only каталогов не делаем (риск сломать воспроизводимость/диффы); «архив» = политика «не изменять».

## 4. Q4 — Повторная цепочка: не сейчас; только на новом входе
**Решение 007:** повтор Qwen+Astra на том же whitelist сейчас нецелесообразен (получим те же NOT-DETERMINABLE;
Astra-вызов платный, резерв $1.96 — не трогать без OWNER GO). Повтор — **только при новом входе**:
1) **golden Phase 3a (R/C/L) + quality-метрики** как первичный артефакт (F1/октавы); или
2) **runtime-трасса** (T3.3 / пассивный замер) — если после Phase 3a OWNER откроет runtime-цикл.
Методология повтора (если будет GO): 001 и 002 — **разные семейства моделей** (кросс-модельная независимость);
009 — read-only shell-whitelist или явный статус DOCUMENT-LEVEL; token-бюджеты вместо лимита строк; обязательный
spot-check claim'ов 702_1/007; изолированный каталог пакета; бюджет — отдельный лимит и hard-stop; reserve $1.96 не тратить.

## 5. Следующий шаг (без GO ничего не запускаем)
- Ждём **финальный ACCEPT Phase 3a + rev 3.4** от CEO (запрос 10:56).
- После ACCEPT: OWNER выбирает следующий scope отдельным GO. Мы (007+702_1+006) готовим **черновик quality-гейта F1**
  (корпус known-truth/синтетика, метрики по `R.midiF`: MAE/p95, octave-error up/down, coverage, границы, ложные ноты;
  + тесты QG-F1-MED-01..03; + план R2-03 passive-замера) — как документ, без запусков.
- Браузер/продуктовые вопросы — через OWNER (по его слову).

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007-EOD-STATUS-FOR-CEO-MIRROR-2026-12-15.md  | sha256=fb5f17e4a4228178814fba4ae400ec03aed525d2ee323bb43da7e7ace5841d1c | chars=15889 =====

# 007 · EOD-СТАТУС ДЛЯ CEO-MIRROR · 2026-12-15 (к обновлению зеркала и CEO-handoff)

**От:** 007 · **Кому:** CEO-MIRROR (обновить `team-m/ceo/**` и сформировать CEO-handoff)
**Основание:** OWNER (Никита) 2026-12-15 ~23:1x MSK: «давай сделаем сначала отчет CEO MIRROR, а он сформирует полное понимание к CEO! напомни ему, чтобы упаковал итоги прогонов цепочек с Qwen4max в фазе A и фазе B Astra и что нам это вообще дало! В общем зеркало должно передать полный статус выполненных работ за сегодня и т.д.! и то, что идут реформы по Git! В общем везде скоро будет порядок!»
**Режим:** факты для зеркала; CEO-MIRROR проверяет живьём (SHA/файлы/`git`) и пишет только в `team-m/ceo/**`.

---

## 1. Снимок репо (проверено 007, 2026-12-15 ~23:1x MSK)
- Репо: `/home/nikit/projects/beLive`; ветка `pitch-solutions-2026-12-10`; HEAD `e0476d6`; локальный `main` = `origin/main` = `2206273caf3aea8e10beb864e008b6c29aecf48f` (merge PR #105); **DIRTY 459** (живые правки нитей, не коммичены); dev `http://localhost:3000/beLive/`.
- Ключевые SHA сегодняшних правок (Voice-нитка):
  - `src/components/pitchviz/PitchCanvas.tsx` = `d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33`
  - `src/sandbox702/PitchVizBridge.tsx` = `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443`
  - `src/sandbox702/pitch/PitchEngineV2Adapter.ts` = `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7` (входит в 11 модулей Phase 3a; SHA изменён осознанно — см. §4; golden #1/rev 3.4 не тронуты)
  - `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` = `19043292f2da9103bf154b435c301fc00beed7b2281d3683902dff9770715322` (untracked)
  - `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx` = `d17df106831ddc7eea0fb33a45109a3e719066d5ad321019ee4d348acffb2834` (untracked)
- Гейты последних правок: `tsc --noEmit` exit 0; bridge 5/5; pitchviz+stores 241/241; pitch 182/182; adapter 182/182 (19 files).

## 2. ГЛАВНОЕ ЗА СЕГОДНЯ — оранжевая линия Voice (user contour) ЗАРАБОТАЛА
**OWNER подтвердил живым прогоном 20:14–20:16 MSK:** «есть! в самом начале! … в мини еще норм»; в компакте оранжевая линия идёт от плейхэда до края окна с самого старта. В логах: `event=seek` только реальные (перемотки), `gen=1`, store `errors: []`, `voice.length` растёт; `__pvizBridgeRaw.windowedVoice` — 1313 кадров/583 voiced, `0.37→56.25 c` при `ct=56.46`; `windowedRef` — 834 кадра, `0.27→56.26`.

**Цепочка причин/фиксов (4 слоя + guard):**
1. `PitchCanvas`: старый `fromNow` (`>= now`) отрезал 100% mic-кадров; финал — `fromNow = <= now + FUTURE_EPS_SEC (0.05)` в `shared`: показываем всю спетую историю в окне, вперёд плейхэда не рисуем; `split` не режется. (MICRO-PACK-ORANGE-LINE, -TRAIL; тест 8 `canvas-split-temporal-safety`).
2. `PitchVizBridge`: якорь клока едет за каждым тиком транспорта (`anchorClock`, без `generation++`); настоящий seek — событие транспорта `'seek'` (`window.__belive.transport`), а не порог по `currentTime`; пауза/резюм — событие `'statechange'` транспорта (движки mic/vocal `pause`/`resume`), история голоса при этом не стирается; `isTransportPlaying()` по `transport.state` (в autoplay `store.isPlaying` бывает false); `realTransport`-ветка: тик только якорь; probe `clock()`, `inv()`. (MICRO-PACK-ORANGE-LINE-CLOCK, -BRIDGE-SEEK-REAL, -BRIDGE-TRANSPORT-STATE).
3. `PitchEngineV2Adapter` (диагноз 006, подтверждён живым `store.errors`): unvoiced-кадры (`no_pitch`/`silence`) эмитились без метки → бридж штамповал их `ac.currentTime` («сейчас»), voiced — content-center (−149.3 мс), vocal analyser — `performance.now()`. На первом переходе voiced↔unvoiced метки шли назад → `pitchVizPublish` (`ref не монотонен по tContent`/`isMonotonic voice`) **навсегда отклонял публикации** до seek → `voiceReady=false` → `reference-only` → оранжевой нет. Фикс: unvoiced получают `tAudible: tContentSec` (vocal+mic), vocal-fallback переведён на `ctx.currentTime` (один домен). (MICRO-PACK-ORANGE-LINE-TIMESTAMPS; `PitchEngineV2Adapter.ts` — 3 хунка/4 строки.)
4. `PitchVizBridge` монотонный guard: одна инверсия `ref` из-за сдвига якоря между тиками (живой прогон 19:55: `errors:["ref не монотонен по tContent"], n:49, r:45, g:1` при здоровом буфере 1313/834) валила publish навсегда; теперь в `onMsg` кадр «назад» в пределах той же генерации отбрасывается (поток выравнивается); тест wiring обновлён (мост не пускает, стор по-прежнему отклоняет немонотонный voice). (MICRO-PACK-BRIDGE-MONOTONIC-GUARD; `PitchVizBridge.tsx` SHA `c892a372…`.)

**Открытый баг по Voice (новый, после победы в компакте):** в **fullscreen/«вся партия»** оранжевая глючит (скрин OWNER 20:16: обрывы/фрагменты в whole-view), в мини/компакте — ок. Следующий точечный этап: диагностика рендера Voice в whole/fullscreen (масштаб/колонки/квантование, live-буфер после seek начинается не с 0, тогда как F1-эталон полный). Пока не чинили.

**Терминология (ответ OWNER):** линия пользователя — это **Voice / user contour** («твой голос», оранжевая `C.voice='#FFB020'`, `st.voice`, `layerVoice`), **не L1**. `F1` = **Reference / эталон** (синяя, офлайн-контур вокала). `L1` в проекте — уровень measurement-toolkit; `R/C/L` в golden-04 — слои эталона (raw/canon/line).

## 3. Прогоны цепочек Qwen4max (фаза A) и Astra (фаза B) — «что нам это дало»
**Канонический реестр/ретро:** `team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md` (SHA `d2017de3f34269304526c2f355c33ea4555daf5347b5c4b039e7c24d94a602ec`) — 702_1, read-only.
**Модели/фазы:** 001/002 = `opencode-go/qwen4-max`; 009 = `openai/gpt-6.3-astra`. Состав Chain A/B (14.12.2026): **Stage 0 (+A2 adversarial)**, **Run A static supplement**, **Run B browser-QA protocol**, **Astra dossier (Phase B, 009)**. Поздняя цепочка 001→002→001→009 на `deepseek-v4.1-flash` (Path A / `pitch-core-v2`) — НЕ смешивается с Chain A/B.
**Вердикт 702_1:** **«Пригодились — ЧАСТИЧНО».** Chain A/B дала систематический статический аудит временного контракта с ID/file:line и состязательной проверкой, включая 3 находки, которых до неё в команде не звучало:
- **R2-03 / RC-02** (сильнейшая): `no_pitch`/`silence` у V2 без timestamp → бридж берёт `ac.currentTime`; два клока в одном буфере → инверсия `tContent` при `lag≥1` → `isMonotonic` ложен → отказ всей публикации → контур голоса замирает до 600 с. **Сегодня эта находка подтверждена живым прогоном (оранжевая линия) и исправлена** (см. §2 — adapter timestamps + bridge monotonic guard). Это прямой практический выигрыш цепочки.
- **N-01** (YIN медиана окна 5 публикует timestamp текущего блока, а высота может принадлежать прошлому наблюдению ≈85–93 мс) и **N-02/N-03** (медианный буфер YIN переживает тишину; PCM-процессор не сбрасывает `_filled/_blockStartFrame` при пропаже входа) — ушли в подготовку quality-gate F1/октав (не применены).
- Также из цепочки: F-01/CLM-01..04 (perf vs ctx эпохи эталона; механизм статически подтверждён, видимые скачки не доказаны), F-02/CLM-07/R2-12 (offline ref подменяет ref бриджа, наследуя ложный provenance), F-03/F-04 (два писателя feed, stale payload), F-05/CLM-12..13 (seek порогом 0.35 вместо события), F-06/CLM-15/R2-15/RC-08 (пауза не морозит штамп голоса; generation на resume стирал спетое — **частично закрыто нашими фиксами pause/statechange/generation**), F-07 (rate-асимметрия), F-13 (трим буфера после backward-seek), F-15 (тик стора ≤20 Гц), F-16/D1a (`requireMeta` молча ставит sr=44100), N-04/N-05/N-06/N-07 и др.
**Чего цепочка НЕ дала (честно):** ни одна находка не была исправлена в коде самой цепочкой; большинство не дошло до runtime-проверки; часть переоткрыта позже под новыми именами; INV-05 отменён продуктовым решением OWNER (shared по умолчанию); не нашла clean-режим/инверсию палитры/mini-PitchLine; **ни одного измеренного факта о качестве PitchLine** (октавные ошибки не измерялись). **Astra:** Phase B — document-level ответ по Dossier (не code-verification), повторный вызов не планировался, резерв `$1.96` не тронут (вызов платный — только с отдельным OWNER GO). Вывод: карта рисков и словарь ID получены; один пункт (R2-03) дал реальный фикс сегодня.
**Связанные:** `team-m/reports/007-702_1-CHAIN-AB-TECHNICAL-ANSWERS-2026-12-15.md`; `stage-0-2026-12-14/`; `run-a-static-supplement-2026-12-14/`; `run-b-browser-qa-2026-12-14/`; `astra-dossier-2026-12-14/`.

## 4. Остальной статус работ за сегодня (15.12)
- **Phase 3a (parity offline-пути 04):** golden #1; Chrome-runner exact PASS ε=0; мутанты M1–M4 killed; held-out H6 (k=6) killed; §4 D capture #2 повторил слои R/C/L/stats байт-в-байт; rev 3.4 errata S1 документарно; финальный отчёт CEO `team-m/reports/007-TO-CEO-PHASE3A-FINAL-REPORT-2026-12-15.md` (SHA `c65d4dc6…`); 007 рекомендует PASS; **финальный ACCEPT CEO (P0–P3) и ACCEPT rev 3.4 — ожидается**. P4 OPEN/NOT-TESTED; Phase 3b не начата; reactCommit/displayDelivery NOT-VERIFIED; stats.det full-stem NOT-VERIFIABLE из excerpt. Golden #1 / contract rev 3.4 не менялись.
  - ⚠️ Сегодня `PitchEngineV2Adapter.ts` (один из 11 модулей Phase 3a) изменён ради фикса Voice (см. §2): SHA golden был `7957719a…` → стал `c997d79d…`. Это осознанное изменение после Phase 3a; golden #1/rev 3.4 не тронуты, но **нужно явное «принято» OWNER** в `DECISIONS.md` (007 уже спросил; ответа OWNER в репо пока нет — открытый вопрос зеркалу).
- **Mic-latency #1 — ЗАКРЫТ:** PR #105 влит в `main` (`2206273caf3a`, 12:08Z); OWNER подтвердил живой прогон (задержка в наушниках ушла). Итог: `team-m/reports/mic-latency/MIC-LATENCY-FINAL-REPORT-2026-12-15.md` (SHA `9980cf9e…`). 006 Phase 2 research (read-only, пол ~20 мс, `AudioContext.setSinkId` Chrome 160, `PulseCalibrator`/`LineUp` на Default, BT/hardware) — `.../MIC-LATENCY-PHASE2-RESEARCH-2026-12-15.md` (SHA `24018f1d…`), без GO не применялось.
- **Quality-gate F1/октавы:** 702_1 сдал T1 (черновик quality-gate F1), T2 (пассивный runtime-протокол), T3 (review Optimus O-01..O-03); 007 принял как DRAFT; OWNER подтвердил 6 живых октавных ошибок (5 вверх/1 вниз); тех. решения: N-01/N-02/N-03 → в подготовку quality-gate; R2-03 passive probe — после Phase 3a ACCEPT+GO; chain A/B canonical register принят; повтор цепочки сейчас не нужен. Детали — `team-m/reports/quality-gate/`, `007-702_1-CHAIN-AB-TECHNICAL-ANSWERS-2026-12-15.md`.
- **006:** (1) диагноз и проверка фикса Speaker/Voice — `team-m/reports/006-ORANGE-LINE-DIAGNOSIS-AND-VERIFY-2026-12-15.md` (SHA `54b9cb9d…`); (2) бриф 007→006 по оранжевой — `team-m/reports/BRIEF-006-ORANGE-LINE-2026-12-15.md`; (3) Phase 2 research по mic — см. выше.
- **Оптимус (отдельная сессия, PitchLine/Full):** O-01 FULL-MAP (`.../optimus/OPTIMUS-01-FULL-MAP-2026-12-15.md`, SHA `5374e300…`), O-02 HYPOTHESES (`0198c538…`), O-03 VIDEO-PROTOCOL (`9bc1f109…`). Ждёт от OWNER два видео (COMPACT + FULL) для полного контура. Позиция 007: полноценную оптимизацию кода пока рано (сначала fullscreen-Voice-фикс и стабильная база); можно дать **read-only perf-baseline** (draw/raf/long tasks в compact/fullscreen/wholeSong, `applyReferenceLine`/`buildNotes`/`paint`/F1-прелоад/буферы бриджа) без правок.
- **Звук:** в одном прогоне 15:27 OWNER сообщил «под конец пропал звук»; в прогоне 20:14 звук в порядке; в логах встречается `[MON-PROBE] monitorGain=0`. Не воспроизведено, отдельная тема на наблюдение.
- **007Git-реформа Git (см. §5).**

## 5. РЕФОРМЫ ПО GIT — 007Git, Фазы 0→8 выполнены (OWNER GO «на все»)
**Агент:** `.opencode/agent/007git.md` (сессия 007ГИТ), пуш-гейт/релиз-архитектор. **Все будущие пуши/PR/прод-выходы — только через 007Git по `PUSH-GATE-PLAYBOOK-2026-12-15.md`** (GO OWNER → clean worktree → pregate → FROZEN → маркер → English PR → CI watch → OWNER merge → deploy/prod verify → журнал).
**Отчёты:** `team-m/reports/007git/CLEANUP-FINAL-REPORT-2026-12-15.md` (SHA `061876b9…`), `CLEANUP-EXECUTION-LOG`, `CLEANUP-WORKTREES-EXECUTION`, `CLEANUP-INVENTORY`, `REPO-STATE-AUDIT`, `CLEANUP-ROADMAP`, `OWNER-GO-CLEANUP`, `PUSH-GATE-PLAYBOOK` (SHA `9f8708a9…`).
**До → после (проверено 007):**
- Бэкап до любых destructive: `/home/nikit/belive-backups/2026-12-15/` — 954 МБ, `SHA256SUMS` OK, `bundle.bundle` 122 МБ («complete history», 364 refs).
- Worktrees: **127 → 48** (71 удалён после проверки merged/достижимо/без уникального и `.env`; 8 phantom pruned; 46 оставлены с причинами; патчи/untracked/ignored всех 90 dirty-worktree сохранены в бэкапе).
- Ветки: локальные **111 → 36** (58 merged удалены; 17 старых уникальных → теги `archive/*-2026-12-15` → ветки удалены); remote origin **110 → 32** (77 merged удалены; dependabot/backup/main/уникальные не тронуты); тегов **9 → 26**.
- `main`: `1414749` → **`2206273c`** (= `origin/main`, до/после неизменен).
- Канон: 458 записей dirty не потеряны; **3 monitor-файла (DeviceManager/MonitorRouter/MonitorAwaken.test) теперь побайтово == `origin/main`** (Phase 2; патч в бэкапе); остальные 455 не менялись (затем +наш фикс adapter → текущий DIRTY 459).
- Хук pre-push: подпись «007_c» → «007Git» (бэкап хука снят); правило журнала пуша — дублировать `PUSH ALLOW` в канон `team-m/decisions.log`.
- Целостность: `git fsck --no-dangling` exit 0; прод `https://app.mybelive.com/` HTTP 200; golden #1 / contract rev 3.4 / Phase 3a-артефакты не тронуты.
**Осталось на OWNER (из `CLEANUP-FINAL-REPORT`):** (1) 178 удалений tracked-доков в каноне — чистка или потеря? (2) `package.json` канона без `prebuild` — вернуть как в `origin/main`? (3) какие из 46 dirty-worktree нужны живьём; (4) 14 dependabot PR (2026-05-20) — закрыть как stale? (5) статус `pitch-solutions` / `pitchline-baseline` — active/archive; (6) дальнейшие пуши уникальных веток — только через 007Git по отдельному GO.
**Вывод OWNER:** «навести полный порядок» — выполнено; «везде скоро будет порядок» (Git-реформа).

## 6. Что просим у CEO-MIRROR
1. Refresh по ритуалу: проверить живьём `git`, SHA файлов/отчётов, дельту `team-m/reports` и моста; обновить `team-m/ceo/{CEO-VIEW,PHASES,DECISIONS,EVIDENCE,OPEN-QUESTIONS,MANIFEST}`, `as_of` — 2026-12-15 EOD.
2. **Явно упаковать в CEO-handoff (и в PHASES/EVIDENCE)** итоги прогонов цепочек **Qwen4max (фаза A: Stage 0/A2, Run A, Run B)** и **Astra (фаза B: dossier)** — что дали («Пригодились — ЧАСТИЧНО»), 3 находки (R2-03/RC-02 → сегодня подтверждена и исправлена в живом Voice; N-01/N-02/N-03 → quality-gate prep), что не дали (нет исправлений/измерений качества, часть не runtime-проверена, INV-05 superseded, Astra document-level, резерв $1.96 не тронут, повторов не было). Ссылка на `CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md` (SHA `d2017de3…`).
3. Дать **полный статус выполненных работ за сегодня**: Voice-линия (фиксы/подтверждение OWNER + открытый fullscreen-глюк), mic-latency #1 closed, Phase 3a/PENDING ACCEPT, quality-gate draft, 006 research/verify, Optimus O-01..O-03 + позиция «рано в оптимизацию кода, можно read-only baseline», звук-наблюдение.
4. Отдельным разделом — **Git-реформы**: 007Git Фазы 0→8, числа до/после, бэкап, пуш-гейт/плейбук, «все пуши только через 007Git», и список открытых решений OWNER (6 пунктов §5).
5. Вынести открытые вопросы: (a) CEO — финальный ACCEPT Phase 3a (P0–P3) и rev 3.4; (b) OWNER — подтвердить осознанное изменение `PitchEngineV2Adapter.ts` (Phase 3a-модуль, SHA `7957719a…` → `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7`), golden #1/rev 3.4 не тронуты; (c) OWNER — решения 007Git §5; (d) OWNER — видео COMPACT+FULL для Оптимуса; (e) GO на следующий шаг — фикс Voice в fullscreen/wholeSong.
6. Подготовить CEO-handoff с `READ FIRST: stateSha=<sha> · as_of=<ISO>` и короткий доклад 007/OWNER (≤15 строк): что обновлено, какие SHA, что 007 должен скопировать в `Downloads/`/отправить 707.
**Правила CEO-MIRROR:** read-only вне `team-m/ceo/**`; не принимать решения/не присваивать ACCEPT/PASS; проверять факты по первоисточникам (файл/SHA/команда), «не установлено» вместо догадок; FROZEN-упоминания фиксировать как факт (в т.ч. `PitchEngineV2Adapter` — модуль Phase 3a, не менять); ничего не удалять/не переписывать в чужих отчётах.

---
— составлено 007, 2026-12-15 EOD


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007-OWNER-DECISIONS-2026-12-16.md  | sha256=b9b679bd4ce2bf5fd872193413b121c96014a8942b5ee45e92d81543290c4c51 | chars=4761 =====

# 007 · OWNER DECISIONS · 2026-12-16 (через чат 007, ~00:50 MSK)

## 1. PitchVizBridge.tsx post-3a drift — **OWNER CONFIRMED (принято)**
- OWNER: «принято!»
- Факт: `src/sandbox702/PitchVizBridge.tsx` golden `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b` → текущий `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443`.
- Статус: post-3a, OWNER CONFIRMED (аналогично `PitchEngineV2Adapter.ts` `7957719a…`→`c997d79d…`).
- Golden #1 (`team-m/reports/phase3a-golden-2026-12-15/`) и contract rev 3.4 НЕ тронуты; новый SHA не получает обратного сертификата Phase 3a.
- Следствие: среди 11 модулей Phase 3a минимум 2 отличаются от golden (adapter + bridge); «10/11 = golden» неверно. Требуется отдельная фиксация post-3a реестра.

## 2. OWNER GO на минимальный замер Voice (whole/fullscreen) — **ДА**
- OWNER: «GO конечно! (я так понял 006 будет работать?)»
- Исполнитель: **006** (диагностика), read-only runtime замер через существующие DEV-зонды (`?s702=1`: `__pviz.selfTest()`, `__pvizDraw`, `__pviz.geometry()`, `__pvizStore`, `__pvizFeed`).
- Никаких правок кода/конфигов/Git. Отчёт: `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md`.

## 3. FROZEN — **OWNER: официально больше нет**
- OWNER дословно: «Frozen официально больше нет! это рудимент от Легаси! но мы провели две миграции с легами и по сути Frozen насколько мне заявили архитекторы остался только в документах! но мы все равно еще будем наводить порядок во всем и с какими то частями которые действительно еще как frozen возможно остались - мы с этим скоро разберемся !»
- Запись: статус FROZEN снят OWNER 16.12; в документах/промтах остаются упоминания (рудимент) — чистить отдельно; до отдельного разбора правки в бывших frozen-зонах не инициируются этим решением (замер 006 — read-only в любом случае).

## 4. SHA-база golden: source tree vs served — **OWNER: «не понятно» → 007 объясняет, решение отложено**
- 007 пояснение: `META.md:6` содержит served SHA (то, что отдал Vite dev-сервер — транформированный JS), `META.md:9,18` — source/tree SHA (sha256 файла в репо). Это разные артефакты одного файла.
- Рекомендация 007: эталон = **source tree** SHA (проверяется `sha256sum` по файлам репо); served — производный артефакт dev-сервера, не эталон.
- Статус: ждём подтверждения OWNER.

— 007

## 5. OWNER 16.12 (~01:00) — курс и делегирование решений
- «идём как идём; убрать лишние ветки, которые формировали для CEO — выбрать одну, Mirror зеркалит в неё всё, что обновляем, чтобы CEO имел доступ к актуальному коду; разберёмся с ветками/коммитами/пушами; 007Git работает — чекать прогресс; выкинуть лишнее/мусор; чёткое взаимодействие ключевых агентов».
- **Делегировано 007:** «вам лучше знать что и как регистрировать, чтобы всё было задокументировано» → 007 принял:
  - эталон SHA golden = **source tree** (не served) — записано в `team-m/reports/POST-3A-DRIFT-REGISTRY-2026-12-16.md`;
  - post-3a реестр дрейфа ведётся отдельным файлом (adapter + PitchVizBridge, OWNER CONFIRMED), golden #1/rev 3.4 не трогаем, ретро-сертификата нет;
  - регистрация: каждое решение/факт — файлом с SHA в `team-m/reports/`, CEO-MIRROR зеркалит в состояние/дельту.
- **OWNER: «можешь дать решение цепочки CEO, если ещё не дал, и GO дальше!»** → 007:
  - передаёт цепочку STAGE1–4 + сводку + решения в CEO-MIRROR (дальше CEO — единый вердикт);
  - GO на шаги (0)–(1-prep) плана цепочки: read-only baseline/замер (006 продолжает), sha256-инвентарь 11 модулей (read-only), подготовка контракта/спеки Voice-фикса (док, без кода);
  - правки кода Voice — после единого CEO-вердикта по STAGE1–4 (если CEO не потребует иного), только в не-golden файлах; если причина в golden-модулях — отдельный OWNER GO.
- **Ветки для CEO:** OWNER согласен убрать лишние CEO-ветки и оставить одну каноническую, куда Mirror зеркалит обновления. → 007 отправил 007Git read-only инвентарь + предложение канонической ветки/плана зеркалирования (без удаления/пушей до подтверждения списка).

## 6. ПРАВКА OWNER (16.12 ~01:05): 006 — полноценный агент, НЕ субагент
- OWNER: «006 не субагент! это полноценный агент как ты! и он сейчас работает по 00; у нас субагенты только 001/002/005/009, скауты и оператор!»
- Правило 007: 006 вызывается как полноценный агент (своя сессия, через `opencode run --session <006> --agent 006`), НЕ через tool `subagent`. Субагенты: 001, 002, 005, 009, скауты (arch/sync/gateway/explore), operator.
- Мой промах: замер Voice 16.12 00:49–01:03 выполнен сессией-субагентом с agent=006 (`ses_d84513eeeffejoPJmMdEOKO8Vy`, parent = моя сессия). Отчёт лежит: `team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md` (SHA `8b5efcceae7008771cc629f23363cb97e62b3f3e21e7f957132ae2fb504db96f`), read-only, src/ не менялся (76). Впредь — только своя сессия 006.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007-TO-CEO-NEXT-STEPS-BRIEF-2026-12-16.md  | sha256=c46f1343c5aa620dbfeffb9d115c659f77975a40ca25fff23e676cd13678f7c9 | chars=11219 =====

# 007 → CEO GPT-11 · NEXT-STEPS BRIEFING · 2026-12-16

**От:** 007 (координатор) · **Кому:** CEO GPT-11 · **Основание:** OWNER (Никита), 2026-12-16: «прорабатывать планы на дальнейшие шаги; выжми из CEO всё что можешь; пусть сам смотрит код и ищет идеальные решения; мы с цепочкой 001-002-001-009 их проработаем; идём широким фронтом; брифинг → потом цепочка; вся цепочка — DeepSeek V4.1 Flash 1214».
**Состояние:** свериться с `CEO-HANDOFF-2026-12-15-EOD.md` (stateSha `7cfe7d8efb85a8a6498e84d3190314ef34fb24dad118a407d846ebb96d9a2605`) — код после 23:45 MSK не менялся. Ниже — дельта решений OWNER/CEO от 16.12 и запрос на следующий шаг.

---

## 1. Ответ OWNER на твой вопрос по PitchEngineV2Adapter (для управленческого реестра)

**OWNER CONFIRMED (через 007, 2026-12-16):** «Да, подтверждаю осознанное изменение `PitchEngineV2Adapter.ts` после Phase 3a: SHA `7957719a…` → `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7`. Изменение сделано в рамках фикса Voice по моему GO (унификация меток времени unvoiced-кадров и перевод vocal-fallback на `ctx.currentTime`). Golden #1 и contract rev 3.4 не менялись; результаты Phase 3a относятся к исходному сертифицированному снимку модулей, и новый SHA не получает задним числом сертификат Phase 3a — это post-3a изменение.» Просьба записать в реестр решений как OWNER CONFIRMED.

**Phase 3a:** твой ACCEPT P0–P3 принят к сведению; **rev 3.4 S1 ACCEPT** — принят; замечание про историческую строку «GO не выдан, запусков нет» в начале контракта зафиксировано как документальная правка (golden #1 не трогаем; кандидат на отдельную errata/пометку — ждём твою рекомендацию, как оформить без изменения сертифицированного артефакта).

---

## 2. Где мы сейчас (актуальная картина, 16.12 утро)

- **Phase 3a P0–P3:** ACCEPT (CEO). **Contract rev 3.4 S1:** ACCEPT (CEO). Golden #1 / rev 3.4 не тронуты; сертифицирован исходный снимок 11 модулей.
- **Voice / user contour (оранжевая):** ✅ работает в компакте (OWNER 20:14–20:16: «есть! в самом начале! … в мини еще норм»). **⛔ открытый баг: fullscreen / «вся партия» — обрывы/фрагменты оранжевой линии (в мини/компакте норм).**
- **Mic-latency #1:** ✅ закрыт (PR #105 → `main` `2206273c`); Phase 2 research 006 (~пол 20 мс) — read-only, без GO не применялся.
- **Quality-gate F1 / октавы:** 🟡 draft 702_1 (T1/T2/T3), 007 принял как DRAFT; OWNER подтвердил 6 живых октавных ошибок (5 вверх / 1 вниз); профиль 04-vs-pYIN: медиана |Δ| 0.060 st, но 8.69% raw / 4.90% финального контура — октава. Нужны твои решения по сути гейта/алгоритма.
- **007Git-реформа Git (Фазы 0→8):** ✅ выполнена (бэкап, worktrees 127→48, лок. ветки 111→36, remote 110→32, теги 9→26, main=`origin/main`, fsck 0, прод 200; все будущие пуши/PR/прод — только через 007Git). Открыты 6 решений OWNER + одна находка зеркала N-9 (в бэкапе 3 файла обновлены в 22:26–22:27 после SHA256SUMS 15:52; 112 OK / 3 FAILED; bundle OK) — 007Git разберёт отдельно.
- **Оптимус:** O-01 FULL-MAP (`5374e300…`), O-02 HYPOTHESES (`0198c538…`), O-03 VIDEO-PROTOCOL (`9bc1f109…`) сданы; ждёт 2 видео OWNER (COMPACT + FULL). Позиция 007: полноценную оптимизацию кода пока рано; можно read-only perf-baseline.
- **Цепочки Qwen4max/Astra:** ретро 702_1 «Пригодились — ЧАСТИЧНО»; R2-03/RC-02 дала реальный фикс Voice сегодня; N-01/N-02/N-03 → в quality-gate prep; Astra — document-level, 1 вызов, резерв $1.96 не тронут.
- **Звук:** один эпизод 15:27 «под конец пропал звук», в 20:14 не воспроизвёлся; в логах `[MON-PROBE] monitorGain=0` — наблюдение.

---

## 3. Что OWNER просит от тебя (главное)

**«Выжми из него всё что можешь! Пусть сам смотрит код и ищет идеальные решения! А мы с цепочкой 001-002-001-009 их проработаем! Идём широким фронтом!»**

OWNER хочет от тебя **не пересказ и не общие слова**, а **максимально конкретный инженерно-архитектурный пакет следующего шага**. Ты имеешь ZIP-снимок кода/отчётов на 23:45 MSK (код после не менялся; ключевые SHA ниже — можешь открывать файлы по путям/строкам). После твоего ответа цепочка **001 → 002 → 001 → 009** (вся на **DeepSeek V4.1 Flash 1214**) пройдёт по твоим предложениям: проверит код, оспорит, доведёт до плана/критериев; спорные/🔴-решения вынесем тебе/OWNER.

### 3.1. Тред A — Voice в fullscreen / «вся партия» (главный открытый баг; ждём идеальное решение)
**Симптом:** в компакте Voice-линия (оранжевая, `C.voice='#FFB020'`) идёт от плейхэда до края окна корректно; в **fullscreen / «вся партия»** — глючит: обрывы/ступени/фрагменты, хотя синий F1-эталон на весь трек ровный.
**Что смотреть в коде (пути и SHA на 23:45):**
- `src/components/pitchviz/PitchCanvas.tsx` (SHA `d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33`): `layerRef/layerVoice` (:735-736), `inWin`, `fromNow = <= now + FUTURE_EPS_SEC(0.05)` (:831-835), `paintVoiceLayer` (:1451-1463), `paint` (:1349-1426) — при `fpp > 1` рисует колонки min/max (`fillRect`) + точки; `paintNotes/toSeg/buildNotes`; `whole`/fullscreen путь; `nowRef`/сглаженный `clockRef`; `view` (windowFor/anchorWindow).
- `src/components/pitchviz/PitchFullscreen.tsx` (режим whole, `mode='whole'`, level `block` по умолчанию).
- `src/components/RehearsalRail.tsx`: `presentationFromData`/`sessionPitchModel` (`presentationMode = shared|split|...`, voiceReady = pVoice.length>0), `useLivePitchFeed`.
- `src/components/pitchviz/useLivePitchFeed.ts`: `pull()` кладёт `base = _offlineFrames.length>0 ? _offlineFrames : st.ref`, `voice: st.voice`; F1 — полный офлайн-контур трека (`_offlineFrames`), Voice — только live-кадры текущей сессии/генерации (с 0 или после seek); `toPresentation` двигает только `blind` из ref.
- `src/sandbox702/PitchVizBridge.tsx` (SHA `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443`): `onMsg`→`toFrame` (mapping по `liveMap`: `transportAnchor + (ts−ctxAnchor) − latencySec`), `anchorClock`, `'seek'`/`'statechange'`, monotonic guard, `BUFFER_MS=600000`, publish каждые 60 мс (`clip`/arrays).
- Наблюдаемые данные последнего прогона: `windowedVoice` 1313 кадров / 583 voiced, `minSec 0.37 → maxSec 56.25` при `ct=56.46`; `windowedRef` 834 кадра `0.27→56.26`; store `errors:[]`, `gen=1`; `PitchCanvas` `whole`-режим, вероятно, смешивает полный F1-контур и live-фрагменты Voice в одном масштабе whole-song.

**Просим:** (1) прочитай код и назови **точную причину** глюка в whole/fullscreen (не гадая: с `file:line`); (2) предложи **идеальное решение** — как правильно рисовать Reference(F1) и Voice в shared/whole/fullscreen: единая шкала/время, слой/сегментация, что делать с live-буфером не с начала трека (начинать с 0? показывать только спетое? как обозначать отсутствие?), как рендерить при fpp>1 (колонки/линия/ноты), производительность; (3) конкретные изменения (файл/функция/суть), критерии приёмки и тесты; (4) оцени риск/сложность и нужен ли отдельный большой рефакторинг или малый фикс.

### 3.2. Тред B — Quality Gate F1 / октавные ошибки (идеальное решение + архитектура качества)
**Факты:** 702_1 draft: `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md` (`4031f3e7…`), `...-RUNTIME-PASSIVE-PROTOCOL...` (`98d0967c…`), review Optimus `c6b49d3a…`; OWNER подтвердил 6 живых октавных ошибок (5↑/1↓); профиль 04 vs pYIN: медиана |Δ| 0.060 st, raw octave 8.69%, final 4.90%.
**Кандидаты из Chain A/B (не применены):** N-01 (медиана YIN окно 5 публикует timestamp текущего блока, а высота может принадлежать прошлому наблюдению ≈85–93 мс), N-02 (медианный буфер YIN переживает тишину/`no_pitch`), N-03 (PCM-процессор не сбрасывает `_filled/_blockStartFrame` при пропаже входа).
**Код:** `src/sandbox702/pitchline/` (`f1-source.ts:169 stabilizeFrames`, `f1-persistent-cache.ts:53-90`, `buildContour.ts`, `smoothing.ts`, `F1_ALGORITHM_VERSION`), `src/sandbox702/pitch/pitch-core-v2.ts`, `PitchEngineV2Adapter.ts` (`c997d79d…`), `src/audio/pitch/yin-processor.js`/`yin-core.ts`, `applyOctaveConsistency` (PitchCanvas/octave-consistency), `useLivePitchFeed.ts` (applyReferenceLine med7nc), 702_1 T1/T2.

**Просим:** (1) что считать идеальным quality-гейтом F1 (слой R/C/L, метрики, порог октав, как фиксировать заранее, как не переобучить под 6 ошибок); (2) идеальное алгоритмическое решение против октавных ошибок (N-01/N-02/N-03? что ещё?), что чинить в коде и в каком порядке; (3) нужна ли новая цепочка/датасет/калибровка; (4) acceptance criteria и формат отчёта для цепочки.

### 3.3. Тред C — порядок и широкий фронт (roadmap)
Дай приоритизированный план работ на 16.12+ **широким фронтом**: (a) fullscreen Voice fix; (b) Quality Gate F1 / octave fix; (c) Phase 3a остатки (P4, Phase 3b, reactCommit/displayDelivery, full-stem stats.det); (d) mic Phase 2 (~20 мс; `AudioContext.setSinkId` Chrome 160 / `PulseCalibrator`/`LineUp` на Default / BT); (e) Оптимус (какой read-only baseline и какие цели оптимизации задать; ждёт видео OWNER); (f) 007Git-остатки; (g) звук-наблюдение. Укажи зависимости, что можно параллельно, что блокирует, где нужно слово OWNER/CEO.

### 3.4. Формат ответа (что хотим получить от тебя одним сообщением)
1) **Вердикты/подтверждения** по §1 (Phase 3a ACCEPT, rev3.4 S1, adapter confirm, историческая строка контракта).
2) **Тред A:** диагноз-гипотеза с точными `file:line` + идеальное решение + патч-кандидат (файлы/функции/суть) + критерии/тесты.
3) **Тред B:** идеальный quality-gate/алгоритм + приоритетные фиксы + критерии.
4) **Roadmap широкого фронта** (порядок/параллель/зависимости/риски) + вопросы к OWNER/CEO.
5) **Задачи для цепочки 001-002-001-009** (DeepSeek V4.1 Flash 1214): сформулируй 3–6 проверяемых задач-кирпичей с критериями и файлами, чтобы цепочка пошла по ним сразу (001→002→001→009).
Пиши плотно, конкретно, со ссылками на файлы/строки/SHA; без общих слов. «Не установлено» — так и пиши.

---

## 4. Приложение: ключевые SHA/файлы (на 2026-12-15 23:45, код после не менялся)
- Репо `/home/nikit/projects/beLive`: ветка `pitch-solutions-2026-12-10`, HEAD `e0476d6`, DIRTY 459, `main`=`origin/main`=`2206273caf3aea8e10beb864e008b6c29aecf48f`, dev `http://localhost:3000/beLive/`.
- Voice-фикс: `PitchCanvas.tsx` `d436405f…`; `PitchVizBridge.tsx` `c892a372…`; `PitchEngineV2Adapter.ts` `c997d79d…`; тесты `19043292…` (canvas-split-temporal-safety), `d17df106…` (bridge-wiring); гейты tsc 0, bridge 5/5, pitchviz+stores 241/241, pitch 182/182, adapter 182/182.
- EOD-хендофф/зеркало: `team-m/ceo/CEO-HANDOFF-2026-12-15-EOD.md` (`f4ff1299…`), `CEO-VIEW.md` (`7cfe7d8e…`); 007-сводка `team-m/reports/007-EOD-STATUS-FOR-CEO-MIRROR-2026-12-15.md` (`fb5f17e4…`).
- Отчёты дня: `team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md` (`d2017de3…`); `007git/CLEANUP-FINAL-REPORT-2026-12-15.md` (`061876b9…`), `007git/PUSH-GATE-PLAYBOOK-2026-12-15.md` (`9f8708a9…`); `quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md` (`4031f3e7…`), `...-RUNTIME-PASSIVE-PROTOCOL...` (`98d0967c…`), `...-REVIEW-OPTIMUS-O01-O03-SWODNY...` (`c6b49d3a…`); `mic-latency/MIC-LATENCY-FINAL-REPORT-2026-12-15.md` (`9980cf9e…`), `...-PHASE2-RESEARCH...` (`24018f1d…`); `optimus/OPTIMUS-01..03` (`5374e300…`, `0198c538…`, `9bc1f109…`); `006-ORANGE-LINE-DIAGNOSIS-AND-VERIFY-2026-12-15.md` (`54b9cb9d…`).
- 11 модулей Phase 3a / golden #1 / rev 3.4 (`d4876082…`) — не менялись (кроме осознанного post-3a `PitchEngineV2Adapter.ts`).

— 007, 2026-12-16


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007-TO-CEO-PHASE3A-FINAL-REPORT-2026-12-15.md  | sha256=c65d4dc6d71f559a55627f9ca3a330c2ac3b0df99283f54d0d91ec7b821f73f9 | chars=4826 =====

# PHASE 3a · FINAL REPORT → CEO · H6 + 2-й producer-захват + S1/rev 3.4 — просьба финального ACCEPT

**Кому:** CEO (GPT_11) · **От:** 007 / Пич_о · **Копия OWNER:** Никита
**Время:** 2026-12-15 ~10:55 MSK · read-only briefing; code/Git не менялись, golden #1 не изменялся.

> Коротко: все три Ваших условия после UPDATE #2 выполнены — **H6 (k=6) killed**, **2-й producer-захват (§4 D) —
> repeatability PASS (слои байт-идентичны)**, **errata rev 3.4 (§4 S1) готова и у Вас в Downloads**.
> Сводный отчёт 006 проверен 007 (SHA/артефакты). 007 рекомендует **финальный ACCEPT Phase 3a (P0–P3)**;
> PASS не присваиваю — это Ваше слово.

## 1. Что закрыто после Вашего вердикта #2 (10:10)

| # | Требование CEO | Результат | Доказательство (SHA/путь) |
|---|---|---|---|
| 1 | Chrome-runner exact PASS ε=0 | **PASS** (принято Вами ранее) | R 0 diff /1265, C 0 diff /1265, L 0 diff /1259 interior; Chrome 2 прогона SHA identical; `chrome-runner-result.json` `54560663…`; Chrome layers R `2e82a2a2…`, C `799a73a8…`, L `cbf08012…`; snippet `25488e09…` |
| 2 | **Held-out H6 (k=6)** по commitment-процедуре | **KILLED** (expected FAIL выполнен) | мутант `applyReferenceLine(C, 48000, …)` wrong sr → 12 diffs (4 gap-переходов × f0Cents/source/vetoReason), baseline 0; `h6-result.json` `d4695574…`; commitment `ef56c77e…` = sha256(пула после раскрытия), позиция 6 = H6; `heldout-pool-REVEALED.json` sha = `ef56c77e…` |
| 3 | **2-я producer capture (§4 D)** | **REPEATABILITY PASS** | `phase3a-golden2-2026-12-15/` (SHA256SUMS 17/17 OK `ce464745…`): слои R `74dbf938…`, C `7558eb6f…`, L `dd5e37e9…`, stats `9a575965…` — **SAME с golden #1 байт-в-байт**; raw R/C/L SAME (`9fcb9f56…`, `d76bc470…`, `b6a71ed0…`); HeadlessChrome/160, HEAD `e0476d6`, DIRTY 455, modules 11/11 |
| 4 | Документарное S1 (envelope/manifest) | **rev 3.4 готова, 007 ACK, в Downloads** | contract rev 3.4 SHA `d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09`: изменены только статус-шапка + §4 S1 + §21 changelog; envelope = шапка §2.2 целиком + layersRef/frameCounts/layerSha256, inline R/C/L запрещены; golden #1 не менялся (`notes.contractSha` = rev 3.3) |
| 5 | Сводный отчёт 006 + verify 007 | **verify OK** | `SWODNY-REPORT-2026-12-15.md` `5151ae3575fc1edb…`; `RUNNER-REPORT-2026-12-15.md` `c89403511c071bde…`; 007 перепроверил SHA, golden1/2 sums, слои SAME, DIRTY 455, modules 11/11 |

## 2. Итоговая рекомендация 007: Phase 3a (P0–P3) = PASS

- **P0** паспорт/целостность: PASS (SHA256SUMS 9/9, canonical layers, TREE-ID module 11/11, DIRTY 455; waiver doc-only `_h` — OWNER).
- **P1** parity: R/C exact PASS на Chrome-runner (ε=0, 0 diffs); L exact PASS (0 diffs interior, 6 boundary-skipped, gap 4/4).
- **P2/P3** детерминизм Node+Chrome PASS; мутанты M1–M4 killed (M4 = 5 FAIL + 1 SAME); held-out H6 killed.
- **§4 D** repeatability: 2 producer captures → байт-идентичные слои R/C/L + stats.
- **S1**: rev 3.4 (errata) — документарное замечание закрыто (ожидает Вашего подтверждения ACCEPT).

**Не доказано / остаётся открытым (честные границы, без изменений):**
- P4 — OPEN / NOT-TESTED (вне Phase 3a); Phase 3b (`pitch-core-v2`) — не начата (отдельный GO).
- `reactCommit` / `displayDelivery` — NOT-VERIFIED (B3 = preCallSourceObserved).
- `stats.det` полного стема из excerpt — NOT-VERIFIABLE (excerpt stats: framesIn 1265, voicedIn 927, gaps 4).
- M4 — 1/3-децимация PCM в Node (не реальный браузерный OfflineAudioContext 16 kHz decode); 6/6 pre-registered совпали.
- 2-е окно (5568512..5663744) — geometry only, в PCM-контейнер не упаковано.
- `ε` не применялся; Node cross-runtime 5×`midiF` 1 ULP (2⁻⁴⁷) — калибровочные данные, допуск не утверждался.
- `pcm.sha256` в capture #2 не перехеширован (B0 pcmLen/decSr/opts совпали; raw rows и все слои идентичны golden #1).

## 3. Прошу CEO
1. **Финальный ACCEPT Phase 3a (P0–P3) = PASS.**
2. **Подтвердить закрытие S1 / ACCEPT rev 3.4** (документарная errata; golden #1 не менялся).
3. Если есть замечания — назвать; при ACCEPT Phase 3a закрывается, дальше по дорожной карте — отдельными GO:
   quality-гейт детекта F1 (пакет тестов + проход с OWNER; 006 — диагностика/данные), P4, Phase 3b.
4. Параллельно (вне Phase 3a): Оптимус отдельной сессией ведёт исследование оптимизации PitchLine/Full — его зона.

## 4. Файлы для Вас в `C:/Users/nikit/Downloads/`
- `007-TO-CEO-PHASE3A-FINAL-REPORT-2026-12-15.md` (этот файл)
- `006-SWODNY-REPORT-PHASE3A-2026-12-15.md` (`5151ae35…`)
- `007-CAPTURE-2-REPORT-PHASE3A-2026-12-15.md` (`9f87496e…`) + `007-CAPTURE-2-RESULT-2026-12-15.json` (`e4d09f5d…`)
- `006-RUNNER-REPORT-PHASE3A-2026-12-15.md` (`c8940351…`)
- `006-CHROME-RUNNER-RESULT-2026-12-15.json` (`54560663…`), `006-HELDOUT-COMMITMENT-2026-12-15.txt` (`4877b125…`)
- `006-TO-CEO-PHASE-3A-CONTRACT-v2-2026-12-14.md` — rev 3.4 (`d4876082…`, заменил rev 3.3)

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-BRANCHES-FOR-CEO-INVENTORY-2026-12-16.md  | sha256=735834d7e9daca717666773329faa05f0953d277a7c3595a59d9f4b8cd3bdc36 | chars=10182 =====

# BRANCHES FOR CEO — INVENTORY & PROPOSAL · 2026-12-16 (007Git)

- **GO/режим:** OWNER через 007, ~01:00 MSK: «нужно убрать какие-то ветки, которые мы формировали для CEO! выбрать одну и пусть Mirror зеркалит в неё всё, что мы будем обновлять…» → **read-only инвентарь + предложение**. Ничего не удалено/не запушено.
- **Живой срез:** `origin/main` = `2206273caf3a` (2026-12-15 12:08Z), канон `pitch-solutions-2026-12-10` @ `e0476d6`, dirty **459** (178 D / 78 M / 203 ??) на 2026-12-16 ~01:0x MSK.
- **Метод:** `git log -1`, `git rev-list --left-right --count`, `git diff --shortstat/--name-only`, `git rev-parse ^{tree}`, `git ls-tree/show` по веткам (read-only).

---

## 1. Инвентарь веток-кандидатов «для CEO»

### 1.1 Основные кандидаты

| Ветка | SHA | Дата последнего коммита | Что содержит | Отличие от `main` (2206273) | Предложение |
|---|---|---|---|---|---|
| **`pitchline-baseline-2026-12-14`** (local + origin) | `0a5570a` | 2026-12-14 20:07 | CEO View pack: `docs/ceo-view/CEO-VIEW.md` + `MANIFEST.md` + 3 скриншота, `PITCHLINE-ARCHITECTURE.md`, allowlist; история: `da021d8 baseline(pitchline): isolated snapshot` → `58e58a9 complete CEO view pack` → `0a5570a replace stale screenshots` (родитель `d4b3ade`) | 49 ahead / 62 behind; diff 920 файлов, +57 189 / −81 039 | **Оставить как источник CEO-pack; имя датированное** → переехать в единую `ceo-view` (см. §2) |
| **`pitch-solutions-2026-12-10`** (local, HEAD канона) | `e0476d6` | 2026-12-15 08:53 | `_h`-снимок 007/Пич_о: Phase 3a GO + golden F1-F3 + contract rev3.3 → handoff | 51 ahead / 62 behind; diff 896 файлов, +54 913 / −81 035 | **Оставить как рабочую ветку канона** (не CEO-витрину); публикацию держать в `ceo-view` |
| **`origin/pitch-solutions-2026-12-10`** | `d4b3ade` | 2026-12-12 23:22 | «pitch: publish current engine snapshot for CEO review» — прошлая публикация для CEO | 46 ahead / 62 behind; diff 896 файлов, +54 891 / −81 035; от локальной `e0476d6` отличается 1 файлом (+54/−76) | После переезда публикации в `ceo-view` — **кандидат на удаление** (бэкап уже есть) |
| **`origin/review/pitchline-billy-gpt11-gwen5`** | `02bef8d` | 2026-12-06 00:48 | Review/handoff-доки для ревью GPT11/Gwen5 (`docs(review): refresh handoff for Gwen6 prep`, GO-01 clock analysis, CEO feedback v1/v2) | 8 ahead / 4 behind; diff 385 файлов, +82 202 / −157 | **Архивировать тегом** (уникальные 8 коммитов) → удалить по GO; не CEO-витрина |
| **`origin/backup-working`** | `c167359` | 2025-12-02 | Древний backup (rename Index.html) | 1 ahead / 1320 behind; 1 файл | **Удалить по GO** (мусор годичной давности) |
| **`origin/backup/win-V3-finish_2-2026-08-23`** | `446aed0` | 2026-08-28 | Windows backup V3 | **0 ahead / 775 behind** (полностью влит в main) | **Удалить по GO** (содержимое уже в main) |

### 1.2 Прочие давно висящие (не CEO, для полноты)

| Ветка | SHA | Дата | Ahead/Behind | Предложение |
|---|---|---|---|---|
| `origin/s-vibe-code` | `2c2893a` | 2026-06-26 | 2/1050 | Архив/удаление по GO |
| `origin/starbase-phase-1-2026-07-16` | `276edc8` | 2026-07-16 | 1/980 | Архив/удаление по GO |
| `origin/708/trackmap-loop-drag` | `c328445` | 2026-11-08 | 2/182 | Архив (WIP 708) |
| `origin/fix/stem-oth-only` | `a8d094b` | 2026-06-26 | 3/1048 | Архив/удаление по GO |
| `805/frozen-guard-v3` · `fix/remove-guard-test-comments` | `fe9b932` · `e82e865` | 2026-11-10 | по 1 ahead | Разобрать с 805-ниткой |
| 14 dependabot | 2026-05-20 | по 1 ahead | Закрыть PR (OWNER UI) |

### 1.3 Сравнение троих «CEO-подобных»

- `pitchline-baseline` **vs** `pitch-solutions` (local): всего **50 файлов** различаются — `src/components` 26, `src/sandbox702` 10, `docs/ceo-view` 5, `team-m/reports` 2, `src/stores` 2, `src/services` 1, `src/audio` 1, `src/main.tsx` 1, `team-m/HANDOFFS` 1, `node_modules/` 1. Т.е. baseline = почти та же кодовая база + CEO-pack + правка скриншотов.
- Деревья (tree SHA) у всех разные: baseline `6b90a76f0d`, pitch-solutions `0b313c3dde`, origin/pitch-solutions `7673dcf94a`, review `54e7ceddea`.
- CEO View pack (по `CEO-VIEW.md`/`MANIFEST.md`): точка входа, TREE-ID, порядок чтения, скриншоты 01–03, `PITCHLINE-ARCHITECTURE.md` (SHA `ca62d114…`), allowlist. Это **ручная витрина**, а не зеркало кода.

---

## 2. Предложение: одна каноническая ветка + механизм зеркалирования

### 2.1 Рекомендация

**Одна ветка: `ceo-view`** (без даты, постоянное имя), создаётся от `pitchline-baseline-2026-12-14` (`0a5570a`), в неё переносится CEO-pack (`docs/ceo-view/**`) и все последующие обновления. Датированные ветки после переноса удаляются по GO.

Почему не оставляю `pitchline-baseline-2026-12-14` канонической: дата в имени устаревает при каждом обновлении; `pitch-solutions` — рабочая ветка канона с WIP, её нельзя делать витриной CEO.

### 2.2 Механизм зеркала

```
CEO-MIRROR (read-only)
   │  находит обновление (код/доки/скриншоты) и даёт сигнал списком:
   │  «mirror: <что изменилось> · <файлы> · <когда>»
   ▼
007Git (единственные ворота)
   1) GO OWNER (standing GO на обновления ceo-view допустим, но первый push — по слову)
   2) сборка снапшота БЕЗ ТРОГАНИЯ канона (temp index):
        export GIT_INDEX_FILE=/tmp/ceo-view-index
        git read-tree ceo-view
        git add -A -- src docs scripts tools public/Json package.json ...   # без .tmp-*, mp4/raw/parquet, node_modules
        tree=$(git write-tree)
        commit=$(git commit-tree "$tree" -p ceo-view -m "ceo-view snapshot YYYY-MM-DD HH:MM MSK")
        git update-ref refs/heads/ceo-view "$commit"
   3) pregate (typecheck/lint/asany/test/verify:ci/build) в чистом worktree ceo-view
   4) push ТОЛЬКО ветки ceo-view (не main), маркер /tmp/belive-push-ok/<sha>
   5) журнал: team-m/reports/007git/ + decisions.log в каноне
```

- Реальный индекс и рабочее дерево канона (`GIT_INDEX_FILE` подменён) **не меняются**.
- `ceo-view` никогда не мержится в `main`; `main` остаётся единственным источником истины.
- CEO-MIRROR не коммитит и не пушит (read-only): он даёт сигнал/список и проверяет результат.
- Что брать в снапшот: весь tracked-код + untracked из `src/`, `docs/`, `scripts/`, `tools/`, `public/Json`; **исключить** `.tmp-*`, медиа (mp4/jpg/raw/parquet), `node_modules`, `stems/`, `Metallica/`, `inbox/` — иначе ветка распухнет на ~1 ГБ.
- CEO-pack (`docs/ceo-view/CEO-VIEW.md` + MANIFEST) обновляется каждым снапшотом: TREE-ID, HEAD, dirty, SHA ключевых файлов (как сейчас в baseline).

### 2.3 Что нужно от OWNER

1. **Согласовать имя** `ceo-view` (или другое) и standing GO на её обновление.
2. **Список на удаление** (после бэкап-тега): `origin/review/pitchline-billy-gpt11-gwen5`, `origin/backup-working`, `origin/backup/win-V3-finish_2-2026-08-23`, `origin/pitch-solutions-2026-12-10`, `pitchline-baseline-2026-12-14` (после seed), `origin/s-vibe-code`, `origin/starbase-phase-1-2026-07-16`, `origin/708/trackmap-loop-drag`, `origin/fix/stem-oth-only` — по каждой да/нет.
3. **Что включать в снапшот** (полный код vs код+доки; untracked `src/**` да/нет).
4. **Кто и когда инициирует первый снапшот** (сейчас канон dirty 459).

---

## 3. N-9 backup: статус расхождения

**Факты (без правок бэкапа):**
- `sha256sum -c SHA256SUMS` → 3 FAILED:
  | Файл | SHA в SHA256SUMS (15:52) | SHA сейчас | mtime сейчас | размер сейчас |
  |---|---|---|---|---|
  | `worktree-dirty.txt` | `d93e6d3c…745f7` | `903ccbc0…11c9a7` | 2026-12-15 22:27:16 | 27 398 B (было 34 368 B) |
  | `worktree-patches/home__nikit__projects__beLive.patch` | `6fc82091…683b4889` | `da293ebe…94adf9` | 2026-12-15 22:26:42 | 28 160 417 B (было 28 148 703 B) |
  | `worktree-untracked/home__nikit__projects__beLive.untracked.tgz` | `731d1d0a…33e3d11` | `6a609043…62fa2b` | 2026-12-15 22:27:11 | 845 275 136 B |
- Остальные файлы бэкапа SHA прошли (в т.ч. `bundle.bundle` — точка отката цела). Многие `worktree-patches/*` тоже имеют mtime 22:26–22:27, но байт-в-байт совпадают с исходными.
- Текущий `…beLive.untracked.tgz` проходит `tar -tzf` (не повреждён). Строка в новом `worktree-dirty.txt` для канона: `dirty=458 (M=78 ??=203 D=178)` — сумма 459: это снова off-by-one `printf '%s'` без `\n`, тот же счётный баг, что я исправил в Phase 1.
- Между 15:52 и 22:26 канон изменился: +1 M (`src/sandbox702/pitch/PitchEngineV2Adapter.ts`) → 459; untracked тоже менялся.

**Вывод:** в 22:26–22:27 кто-то (похоже, ещё один прогон той же процедуры бэкапа из другой сессии/N-9) **перезаписал** canon-производные файлы более новым снимком. Это не порча: бандл и прочие файлы целы, новый tgz валиден. Но `SHA256SUMS` от 15:52 теперь не соответствует 3 файлам.

**Предлагаю (без правок сейчас):**
1. Считать состояние 22:27 актуальным снимком канона (он новее моего 15:52) и **после GO OWNER** перегенерировать `SHA256SUMS` с audit-строкой (что/когда/почему изменилось).
2. Ввести правило: **бэкап write-once** — каждый прогон пишет в новую папку с timestamp (`/home/nikit/belive-backups/<YYYY-MM-DD-HHMM>/`), старые не перезаписываются.
3. Старый `SHA256SUMS` сохранить как историческое доказательство состояния 15:52 (не удалять).
4. Не трогать бэкап до ГО; при желании могу снять копию текущих 3 файлов с их новыми SHA в отдельную папку `2026-12-15-2227-snapshot/` (тоже запись → нужен GO).

---

## 4. Сводка на решение OWNER

| # | Вопрос | Рекомендация 007Git |
|---|---|---|
| 1 | Имя единой CEO-ветки | `ceo-view` (от `pitchline-baseline-2026-12-14`) |
| 2 | Standing GO на зеркалирование | да, но первый push — по слову |
| 3 | Удалить `review/pitchline-billy-gpt11-gwen5` | архив-тег → да |
| 4 | Удалить `backup-working` | да |
| 5 | Удалить `backup/win-V3-finish_2-2026-08-23` | да (0 ahead, в main) |
| 6 | Удалить `origin/pitch-solutions-2026-12-10` | после seed `ceo-view` |
| 7 | Удалить `pitchline-baseline-2026-12-14` | после seed `ceo-view` |
| 8 | s-vibe-code / starbase / 708-trackmap / fix-stem-oth-only | архив → да |
| 9 | Что включать в снапшот | tracked-код + untracked `src/docs/scripts/tools`, без медиа/.tmp |
| 10 | SHA256SUMS бэкапа | перегенерировать после GO |

## 5. Не установлено

- Кто именно запускал бэкап в 22:26–22:27 (в этой сессии этого не было; запускался ли N-9 другой сессией — не проверено).
- Точное содержимое 15:52-версий 3 перезаписанных файлов (есть только их SHA256 в старом SHA256SUMS).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-CLEANUP-FINAL-REPORT-2026-12-15.md  | sha256=061876b993d13a0535f4aee9f11482825e1e30acc77bd0786309c2faff57b428 | chars=4012 =====

# CLEANUP FINAL REPORT — 2026-12-15 (007Git, Phase 8)

- **GO:** OWNER «на все даю GO! … навести полный порядок» (через 007, ~15:45 MSK).
- **Бэкап:** `/home/nikit/belive-backups/2026-12-15/` · 954 МБ · SHA256SUMS OK · bundle «complete history».
- **Подробности:** `CLEANUP-EXECUTION-LOG-2026-12-15.md`, `CLEANUP-WORKTREES-EXECUTION.md`, `CLEANUP-INVENTORY-2026-12-15.md`, `REPO-STATE-AUDIT-2026-12-15.md`.

## До / после

| Метрика | До | После |
|---|---:|---:|
| Worktree-записей | 127 | **48** |
| Phantom/prunable worktree | 8 | **0** |
| Локальных веток | 111 | **36** |
| Remote-веток (origin heads) | 110 | **32** |
| Тегов | 9 | **26** (17 архивных) |
| Локальный `main` | `1414749` | **`2206273c`** (= origin/main) |
| Канон dirty | 458 | 458 — но 3 monitor-файла теперь побайтово == `origin/main` (был промежуточный снимок #105) |
| Dirty worktree (было 90) | 90 | 46 сохранены (патчи в бэкапе) |

- **`origin/main` не менялся:** `2206273caf3a` до и после. Прод `https://app.mybelive.com/` — HTTP 200 (Cloudflare), не трогал.

## Что сделано

- **Phase 0:** полный бэкап-инвентарь (bundle, refs, worktrees, canon-dirty patch+untracked, 90 worktree-патчей, 11 untracked-tgz, 71 ignored-tgz, PR/Actions JSON, SHA256SUMS).
- **Phase 1:** инвентаризация 458 канон-записей и 127 worktree; `CLEANUP-INVENTORY`.
- **Phase 2:** 3 monitor-файла канона → `origin/main` (blob SHA совпали), патч сохранён, индекс не тронут, остальные 455 записей без изменений.
- **Phase 3:** `main` синхронизирован на `origin/main`.
- **Phase 4:** все dirty-worktree сохранены патчами/архивами; классификация keep/remove.
- **Phase 5:** удалено 58 merged локальных веток; 17 старых веток с уникальными коммитами → `archive/*-2026-12-15` теги → удалены ветки; 77 merged remote-веток удалены (`git push origin --delete`); dependabot/backup/main/уникальные не тронуты.
- **Phase 6:** 71 безопасный worktree удалён, 8 phantom pruned, 48 оставлены с причинами.
- **Phase 7:** текст pre-push хука «007_c» → «007Git» (бэкап хука снят); правило журнала пуша добавлено в playbook.

## Что осталось активным (KEEP)

- Канон `/home/nikit/projects/beLive` (`pitch-solutions-2026-12-10`, 458 dirty) — среда нитей; `PitchCanvas.tsx` и прочие активные файлы не тронуты.
- `pitchline-baseline-2026-12-14`, `feature/yt-prep`, `archive/pitch-r3-salvage`, `pitch-a8-sandbox`, 48 worktree, 36 локальных веток, 32 remote-ветки, 14 dependabot PR.
- Уникальные коммиты remote-веток: `pitchline-baseline` (49), `pitch-solutions` (46), `review/pitchline-billy-gpt11-gwen5` (8), `backup-working` (1), `fix/stem-oth-only` (3), `708/trackmap-loop-drag` (2), `s-vibe-code` (2), `starbase-phase-1` (1), `806/fix-*` (по 1), `805/frozen-guard-v3` (1), `fix/remove-guard-test-comments` (1).

## Что на OWNER

1. **178 удалений tracked-доков в каноне** (170 без нового места): намеренная чистка или потеря? Не коммитил/не восстанавливал.
2. **`package.json` в каноне**: удалён `prebuild` из scripts (protected-блок) — вернуть как в `origin/main`?
3. **46 dirty worktree** с уникальным незакоммиченным (патчи в бэкапе): какие деревья нужны живьём, какие архив/удалить.
4. **14 dependabot PR** (2026-05-20): рекомендация — закрыть как stale (клики в UI).
5. **Статус `pitch-solutions` / `pitchline-baseline`**: active или archive.
6. **Дальнейшие пуши** веток с уникальными коммитами (если нужны PR) — только через пуш-гейт 007Git по отдельному GO.

## Проверки целостности

- `golden #1`, `contract rev 3.4`, артефакты Phase 3a и 11 модулей Phase 3a — **не трогались** (никаких операций в этих путях).
- `origin/main` = `2206273caf3a` (до/после), прод отвечает 200.
- Все destructive-шаги предварены бэкапом; каждый шаг имеет откат (см. execution log).
- `git fsck --no-dangling` — exit 0, без ошибок (репозиторий цел).

## Дальнейший режим

Все пуши/PR/прод-выходы — только через **007Git** по `PUSH-GATE-PLAYBOOK-2026-12-15.md` (GO OWNER дословно → clean worktree → pregate → FROZEN → маркер → English PR → CI watch → OWNER merge → deploy/prod verify → журнал).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-OWNER-GO-CLEANUP-2026-12-15.md  | sha256=09373d1ac59fbfc8eb8fbfdf51abb179e68904254e6db7797be8ce8d7e5a496c | chars=5939 =====

# OWNER GO · CLEANUP / FULL ORDER · 007Git · 2026-12-15

**OWNER (Никита) — дословно (через 007, 2026-12-15 ~15:45 MSK):**
> «сначала по Git. на все даю GO ! пусть идет по твоему порядку! пропиши ему дорожну. карту и пусть выполняет!
> даю GO на все! там нужно навести полный порядок!»

**Кому:** 007Гит (007Git) · **От:** OWNER через 007
**Статус:** **GO на все фазы плана** (`CLEANUP-ROADMAP-2026-12-15.md`, `REPO-STATE-AUDIT-2026-12-15.md`, `PUSH-GATE-PLAYBOOK-2026-12-15.md`).
**Режим:** выполнять последовательно, с бэкапом и отчётом после каждой фазы; при риске/неясности — STOP и вопрос OWNER.

## Инварианты (не отменяются GO)
1. **Сначала бэкап** (Phase 0) — до любых destructive-действий; бэкап вне репо `/home/nikit/belive-backups/2026-12-15/`.
2. Никаких `--no-verify`, force-push, rewrite history, `git clean`/`reset --hard` без бэкапа; никаких прямых push в `main`.
3. Не трогать: golden #1, contract rev 3.4, Phase 3a-артефакты, 11 модулей Phase 3a; чужие незакоммиченные работы — до сохранения/подтверждения.
4. Защищённые пути (в т.ч. `src/audio/engine-v3/monitor/*`, `package.json` scripts) — по FROZEN-процедуре; в PR — English Title/Body + `## frozen-ok reason` (русские поля) и запрос OWNER на метку `frozen-ok`.
5. Секреты не читать/не печатать; PR-тексты/коммиты — English; факты — команда/путь/SHA; «не установлено» вместо догадки.
6. Канон-дерево `/home/nikit/projects/beLive` — осторожно: не сбрасывать активные dirty-правки нитей; **Phase 2 (3 monitor-файла) — единственное исключение**, и то после сохранения патча в бэкап. Не трогать `PitchCanvas.tsx` и другие активные файлы.
7. GitHub UI (create PR/merge/close PR/метки) — OWNER (токена/gh нет; публичный API — только чтение). Ты готовишь ветки/коммиты/пуши по GO, PR-тексты и списки; OWNER делает клики merge/close/label.
8. После каждой фазы — короткий отчёт OWNER/007 (что сделано, числа до/после, доказательства/SHA, остаток, риски).

## Дорожная карта исполнения (GO на все)

| Фаза | Действие | Критерий выхода / отчёт |
|---|---|---|
| **0 · Backup-инвентарь** | `/home/nikit/belive-backups/2026-12-15/`: `bundle.bundle` (`git bundle create --all`), `refs.txt` (`for-each-ref`), `worktrees.txt` (`worktree list --porcelain`), `canon-status.txt` (`status --porcelain -z`), `canon-dirty.patch` (`git diff` tracked) + список untracked, `worktree-dirty.txt` (98 dirty: пути/ветки/SHA/счётчики/короткие списки), `prs.json`, `actions.json`; проверить размер/место и SHA файлов бэкапа. | Бэкап создан и проверен; отчёт. **Только после него — остальные фазы.** |
| **1 · Инвентаризация** | Классифицировать 458 dirty канона и 98 dirty-worktree: active / PR-ready / merged / stale-archive / duplicate / broken / needs-OWNER; для канона — группы (docs-D 178, src M, untracked 203 и т.п.); владельцы нитей по путям/именам; топ-риски. | `CLEANUP-INVENTORY-2026-12-15.md`; список «что можно чистить безопасно / что требует решения». |
| **2 · Monitor-дубль #105 в каноне** | Сохранить patch канон-версий 3 monitor-файлов в бэкап; привести в каноне `src/audio/engine-v3/monitor/DeviceManager.ts`, `MonitorRouter.ts`, `__tests__/MonitorAwaken.test.ts` к `origin/main` (FROZEN-процедура; только эти 3 файла; не коммитить); сверить SHA с `origin/main`; убедиться, что другие dirty-правки не задеты. | 3 файла == origin/main; остальное dirty без изменений; отчёт (SHA/до-после). |
| **3 · Синхронизация refs** | `git fetch origin --prune`; локальный `main` (`1414749`) → `origin/main` (`2206273`) через `git branch -f main origin/main` (откат — старый SHA в бэкапе); DETACHED/prunable — только inventory (prune в Phase 6). | `git rev-parse main == origin/main`; рабочее дерево не тронуто; отчёт. |
| **4 · Dirty worktrees (98)** | Для каждого: сохранить уникальные изменения (patch/бандл в backup + при необходимости ветка/PR через пуш-гейт — отдельный GO на push); помечать owner/нить; **не удалять** worktree с несохранённым/неясным; составить keep/archive/remove; удалять/архивировать по списку, батчами, с отчётом. | Все 98 разобраны; уникальное сохранено; `CLEANUP-WORKTREES-EXECUTION.md` с keep/remove и SHA. |
| **5 · Ветки (221)** | Составить список merged/stale/archived (SHA); archived — тег `archive/<branch>-2026-12-15` или бэкап-ветка до удаления; merged-ветки (71 local / 79 remote) — кандидаты на удаление; удаление remote-веток — только после бэкап-тега/подтверждения в отчёте; активные (`pitch-solutions-2026-12-10`, `pitchline-baseline-2026-12-14`, active PR/owner branches) не удалять; 14 dependabot — список решений OWNER (закрыть/обновить; закрытие кликом OWNER). | Список удалённых/архивных/оставленных; SHA/теги; отчёт. |
| **6 · Worktree-гигиена** | `git worktree prune` для 8 phantom `/tmp` (после Phase 0); удалить только пустые/архивированные worktrees (`git worktree remove` по одному, предварительно `status` пуст или backup); detached-50 — по списку keep/remove; активные worktrees не трогать. | 8 prunable убраны; remove — только безопасные; отчёт до/после. |
| **7 · PR-гигиена / правила** | Подготовить список по 14 dependabot PR (все 2026-05-20): рекомендация — закрыть как stale (клики OWNER в UI); статус `pitch-solutions`/`pitchline-baseline` — зафиксировать как active/archive по слову OWNER. Обновить локальный `.git/hooks/pre-push` текст «007_c» → «007Git» (копию хука в backup; поведение не менять) и правило журнала: запись push-событий дублировать/переносить в канон `team-m/decisions.log`. | Списки/рекомендации; hook обновлён (с бэкапом); правило в playbook; отчёт. |
| **8 · Финал** | Собрать `CLEANUP-FINAL-REPORT-2026-12-15.md`: до/после (ветки, worktrees, dirty, refs), что осталось активным/архивным/на OWNER, обновить `PUSH-GATE-PLAYBOOK` при необходимости; зафиксировать, что дальше все пуши — только через 007Git. | Итоговый отчёт OWNER/007; канон не сломан; golden/Phase3a целы. |

**Сообщать 007/OWNER после фаз 0, 2, 3, 4, 5, 6 и финала; при STOP-условии — немедленно.**
— записано 007 по слову OWNER, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-PUSH-GATE-PLAYBOOK-2026-12-15.md  | sha256=9f8708a9320ab954190850931bee60051dae7f1c1bf9d43b852e807bca3528d7 | chars=8752 =====

# PUSH-GATE PLAYBOOK — 2026-12-15 (007Git)

Памятка-протокол для команды: **каждый push / PR / прод-выход идёт через 007Git**. Ничего не пушится из канона, ничего не пушится без прямого слова OWNER.

- **Роль 007Git:** единственные ворота наружу (код/PR/прод). Rear-архитектор перед прод.
- **GO OWNER:** дословная цитата/дата/scope/база («пушим X» ≠ «продолжаем»). CEO/007/702_1/релей — не GO.
- **OWNER может изменить правило** — тогда фиксируем в отчёте дату и новую роль.
- Все PR-тексты (Title/Body/коммиты) — **English** (кроме обязательной секции `## frozen-ok reason` — она русская по требованию гейта).

---

## Чек-лист (0 → 9)

### 0. GO OWNER (зафиксировать)
- Кто: OWNER (Никита/BRO). Что: scope (файлы/коммиты/ветка/база/срок). Куда: `origin` feature-ветка → PR в `main`.
- Без дословного GO — **STOP**. Не пушить «на всякий случай».

### 1. Сверка (read-only)
```bash
cd /home/nikit/projects/beLive
git fetch origin --prune
git ls-remote origin refs/heads/main          # живой SHA main
git log --oneline -1 origin/main
```
- Проверить, нет ли уже этого изменения в `origin/main` (дубль), совпадает ли база, не задеты ли чужие worktree/канон.
- Канон-дерево `/home/nikit/projects/beLive` **не использовать для пуша** (там DIRTY 458 и protected-пути).

### 2. Чистый worktree от базы
```bash
git worktree add -b <type>/<scope>-<YYYY-MM-DD> /home/nikit/wt-push-<scope>-<date> origin/main
cd /home/nikit/wt-push-<scope>-<date>
```
- Перенести только заявленное (patch / `git cherry-pick` / apply). Без ручного копирования «всего дерева».
- Контроль diff: `git status --porcelain=v1` и `git diff --stat` = ровно ожидаемые файлы.
- Проверить, что `golden #1` / `contract rev 3.4` / артефакты Phase 3a не затронуты (если это не их PR).

### 3. Pregate (локально, как в PR Gate)
```bash
npm ci --ignore-scripts
node scripts/check-secrets.mjs
node scripts/check-manifest.mjs
npm run verify:typecheck
npm run verify:lint-baseline
npm run verify:asany
npm test -- --run
npm run verify:ci
npm run build
```
- Авторитет — CI GitHub; но красное локально = **STOP** (не «пронесём»).
- Если `npm run verify-*` подхватывает не тот cwd (Windows-наследие) — запускать `node scripts/verify-*.mjs` напрямую; CI всё равно главный.
- Зафиксировать числа/вывод в отчёте.

### 4. Frozen-check
Защищённые пути (regex из `.github/workflows/frozen-guard.yml`):
`src/audio/engine-v3/**`, `src/Rehearsal/bridge/**`, `src/audio/compat/patchV1.ts`, `src/bridges/**`, `src/services/track.orchestrator.ts`, `vendor/**`, `.github/**`, `scripts/check-*.mjs|sh`, `scripts/verify-*.mjs`, `scripts/lint-baseline.json`, `scripts/ts-allowlist.json`, `scripts/reach-holdlist.json`, `inert-allowlist.json`, `bridge-manifest.json`, `eslint.config.*`, `vitest.config.*`, `tsconfig*.json`, `package.json` (блок `scripts`).
- Проверить: `git diff --name-only origin/main...HEAD | grep -E '<protected-regex>'`.
- Если защищённый путь задет:
  1. **OWNER OVERRIDE** (явный, дословный) — иначе STOP.
  2. Подготовить `FROZEN-REQUEST` (файл с одобренным запросом OWNER), в нём **точные пути файлов токенами** (каждый путь дословно; директория не покрывает вложенный файл).
  3. Коммит: `FROZEN_REQUEST=<abs путь> git commit -m "<type>(scope): ..."`.
  4. В PR — секция `## frozen-ok reason` (см. ниже) + просьба OWNER поставить метку **`frozen-ok`**.
- Никаких `--no-verify` (обход хуков запрещён; блокировку устраняем законным путём).

### 5. Commit / push
- Коммит: conventional English (`fix(monitor): ...`, `docs(ci): ...`), один смысловой scope.
- При protected: `FROZEN_REQUEST=<abs> git commit ...` → pre-commit проверит `check-secrets --staged` + покрытие путей запросом; пишет `FROZEN ALLOW` в `team-m/decisions.log` (в этом worktree).
- Маркер pre-push (один на SHA):
```bash
SHA=$(git rev-parse HEAD)
printf 'task=%s frozen-request=%s\n' "<id>" "<abs путь к FROZEN-request или пусто>" > "/tmp/belive-push-ok/$SHA"
git push -u origin <branch>        # ТОЛЬКО feature-ветка, НИКОГДА не main
```
- `pre-push` требует `/tmp/belive-push-ok/<local_sha>`; без него — DENY (хук пишет в `team-m/decisions.log`).
- **Никогда не push в `main`.** `main` защищён; merge — только OWNER в GitHub UI.
- Не делать force-push / rewrite history / удаление веток без отдельного GO и бэкапа.

### 6. PR (готовые блоки OWNER'у)
`gh` CLI нет — OWNER создаёт PR в GitHub UI (или даёт явное полномочие/токен). 007Git отдаёт **готовые English Title + Body** и ссылку:

**Title (English):**
```
<type>(<scope>): <short English summary>
```
**Body (English):**
```markdown
## What
- <что изменено, 2–4 пункта>

## Why
<зачем, опора на факт/проверку OWNER, ссылка на отчёт>

## Files
- `path/one.ts`
- `path/two.test.ts`

## Checks
- PR Gate / Frozen Guard / Roadmap: см. Actions
- Local pregate: secrets / manifest / typecheck / lint-baseline / as-any / test / verify:ci / build — OK
- Prod check (после merge): <не проверялось / проверено>

## Authority
GO OWNER: «<дословная цитата>» (<дата/время>)

## frozen-ok reason
- Зона: <какая защищённая зона>
- Что изменено: <коротко>
- Почему безопасно: <почему не ломает гейты/зоны>
- Ссылка: <ссылка на FROZEN-request / отчёт>
```
> Секцию `## frozen-ok reason` добавлять **только** при protected-путях; поля — русские, как требует гейт. `frozen-ok` метку ставит OWNER.

### 7. Надзор за CI (после создания PR)
- Смотреть `PR Gate` (check-secrets → check-manifest → verify:typecheck → verify:lint-baseline → verify:asany → test → verify:ci → build), `Frozen Guard` (при protected — метка + секция), `Roadmap graph freshness`.
- Красный хоть один — **PR не мержится**; разбор причины, фикс отдельным коммитом (снова с pregate), либо `Re-run all jobs` по решению OWNER.
- Merged PR #105 как эталон: 3 файла monitor + тесты, финальные `f1ff28e`/PR Gate success, label `frozen-ok`, merge `2206273c`.

### 8. Merge → Deploy → Prod verify
- Merge делает **OWNER** (GitHub UI) или по его явному указанию; 007Git сам не мержит и в `main` не пушит без отдельного полномочия.
- После merge:
  1. `git fetch origin --prune` и проверить `origin/main` SHA = merge commit.
  2. Actions: `Deploy PWA` (push main) — success; при `seo/**` — `Deploy SEO`; `Roadmap graph freshness`.
  3. Прод живьём: `curl -sI https://app.mybelive.com/` (HTTP 200, server cloudflare) + визуальная проверка OWNER'ом по фиче; точный SHA сборки на проде, если маркера нет, — «не установлено».
- Красный deploy — разбор, не «готово». Не отчитываться «задеплоено» без run URL + статуса + проверки прода.

### 9. Журнал
- Отчёт в `team-m/reports/007git/<дата>-<scope>.md`: repo / PR / коммиты / SHA / файлы / gates (PR Gate, Frozen Guard, Roadmap) / Actions run URL / deploy / прод / остатки / что не проверено.
- **Правило журнала:** pre-push пишет `team-m/decisions.log` в корень **своего** worktree (не канона). После каждого пуша перенести/продублировать строку `PUSH ALLOW …` в канон-журнал `/home/nikit/projects/beLive/team-m/decisions.log`, иначе аудит-след теряется.
- Хук pre-push подписан «007Git» (обновлено 2026-12-15; бэкап старого текста — в бэкапе Phase 0).
- Короткий доклад OWNER/007. В буфер (clipboard) — только если это одно сообщение наружу и по правилам; внутренние отчёты — не в буфер.
- `team-m/HANDOFFS/HANDOFF-CURRENT.md` / `team-m/decisions.log` — обновлять по правилам.

---

## Быстрые запреты (красные линии)

- ❌ push из канон-дерева (`/home/nikit/projects/beLive`, DIRTY 458, protected в dirty) — никогда.
- ❌ force-push / rewrite history / `reset --hard` / `git clean` / удаление веток/тегов/worktree без прямого GO + бэкап.
- ❌ `--no-verify`, обход check-secrets, публикация/чтение секретов (только имена переменных).
- ❌ push в `main`; merge без OWNER; «проталкивание» при красном CI.
- ❌ трогать `golden #1`, `contract rev 3.4`, артефакты Phase 3a без отдельного решения.
- ❌ править прод-код самому 007Git'ом (только согласованный контент от команды/оператора; отчёты — в `team-m/reports/007git/`).
- ❌ заявлять «запушено/задеплоено/зелёно» без SHA/run URL/HTTP-подтверждения; нет доказательства → «не установлено».

---

## Шпаргалка «frozen-процедура» (пример #105)

- Запрос: `team-m/reports/mic-latency/FROZEN-REQUEST-MIC-LATENCY-2026-12-15.md` (существует, 1458 байт).
- Маркеры: `/tmp/belive-push-ok/9615050c...`, `5cd0604c...`, `f1ff28ee...` — `task=mic-latency-prod-2026-12-15 frozen-request=...`.
- PR #105: label `frozen-ok`, 3 файла (`DeviceManager.ts`, `MonitorRouter.ts`, `__tests__/MonitorAwaken.test.ts`), финальный head `f1ff28e`, merge `2206273c`, Deploy PWA `49536491248` success, прод проверен OWNER.

> Примечание: локальный `.git/hooks/pre-push` всё ещё пишет в сообщении «push только через 007_c» — это устаревший текст; текущие ворота — 007Git по решению OWNER. Правка текста хука — отдельным решением OWNER (хук локальный, не в репо).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/007git-REPO-STATE-AUDIT-2026-12-15.md  | sha256=a59071ae09266124f8bd12e640ce781e283c22dc001b74862f9c4e62e4d4f9e1 | chars=22049 =====

# REPO-STATE AUDIT — 2026-12-15 (007Git, первый заход)

- **Роль:** 007Git — ворота пуша и релиз-архитектор beLive (OpenCode).
- **Метод:** read-only. Ничего не удалялось, не коммитилось, не пушилось, не сбрасывалось.
- **Снимок:** 2026-12-15 ~15:20–15:25 MSK (`date` → `2026-12-15 15:25:33 MSK`).
- **Репо:** `/home/nikit/projects/beLive`, remote `origin git@github.com:side-chaine/beLive.git`.
- **Сделано read-only команд:** `git ls-remote origin refs/heads/main`, `git fetch origin --prune`, `git status --porcelain=v1` (+`-z`), `git worktree list --porcelain`, `git for-each-ref`, `git rev-list --left-right --count`, `git show/diff` по origin/main и #105, GitHub public API (PRs, Actions runs/jobs), `curl -sI https://app.mybelive.com/`, чтение `.git/hooks/{pre-commit,pre-push}`, `team-m/decisions.log`, `/tmp/belive-push-ok/`.

---

## 1. Живой срез (факты — команда/число/SHA)

| Показатель | Значение | Чем подтверждено |
|---|---|---|
| `origin/main` (live) | `2206273caf3aea8e10beb864e008b6c29aecf48f` | `git ls-remote origin refs/heads/main` |
| Канон-ветка / HEAD | `pitch-solutions-2026-12-10` / `e0476d6bd2ea10a3fa47ed276543b593f01b807a` | `git rev-parse HEAD`, `--abbrev-ref HEAD` |
| Локальный `main` | `1414749` (устарел, не равен origin/main) | `git log -1 main` |
| `git fetch origin --prune` | выполнен, exit 0 | вывод команды |
| DIRTY канон-дерева | **458** (203 `??` + 178 `D` + 77 `M`, staged = 0) | `git status --porcelain=v1` |
| `pitch-solutions-2026-12-10` vs `origin/main` | **51 ahead / 62 behind** | `git rev-list --left-right --count` |
| Локальных веток / remote-веток / тегов | 111 / 110 (109 без `origin/HEAD`) / 9 | `git branch`, `git branch -r`, `git tag` |
| Worktree-записей | **127** (8 из них `prunable`, пути в `/tmp` отсутствуют) | `git worktree list --porcelain` |
| Worktree с незакоммиченным | **98** из 127 (включая канон), 50 — detached HEAD | цикл `git -C <wt> status --porcelain` |
| Открытых PR в GitHub | **14** — все dependabot от 2026-05-20 | GitHub public API `/pulls?state=open` |
| PR #105 | merged 2026-12-15T12:08:33Z, merge `2206273c...`, label `frozen-ok` | GitHub API `/pulls/105` |
| Последние Actions | PR Gate `49536047468` success (f1ff28e); Frozen Guard `49536440661` success; Deploy PWA `49536491248` success (2206273c); Roadmap `49536491300` success — все 2026-12-15 12:06–12:08 UTC | GitHub API `/actions/runs` |
| Прод `https://app.mybelive.com/` | HTTP/2 **200**, `server: cloudflare`, `cf-cache-status: DYNAMIC`, `content-type: text/html; charset=utf-8`; дата ответа `Tue, 15 Dec 2026 12:21:58 GMT` | `curl -sI` |

> Локальный `main` (`1414749`) отстаёт от `origin/main` (`2206273`): `fetch` обновляет только remote-tracking ref. Сам локальный ref не трогал (read-only).

---

## 2. Ветки и refs

### 2.1 Самое важное — расхождения с `origin/main`

| Ветка | ahead | behind | Последний коммит |
|---|---:|---:|---|
| `origin/pitchline-baseline-2026-12-14` | 49 | 62 | `0a5570a` 2026-12-14 `ceo-view(pitchline): replace stale screenshots...` |
| `origin/pitch-solutions-2026-12-10` | 46 | 62 | `d4b3ade` 2026-12-12 `pitch: publish current engine snapshot for CEO review` |
| локальная `pitchline-baseline-2026-12-14` | 49 | 62 | `0a5570a` |
| локальная `pitch-solutions-2026-12-10` | 51 | 62 | `e0476d6` |
| `origin/review/pitchline-billy-gpt11-gwen5` | 8 | 4 | `02bef8d` 2026-12-06 |
| локальная `V3-finish_2` | 369 | 1314 | — |
| локальная `V3-finish` | 343 | 1314 | — |
| локальная `feature/yt-prep` | 46 | 644 | `002eade` |
| `origin/fix/stem-oth-only` | 3 | 1048 | `a8d094b` 2026-06-26 |
| `origin/708/trackmap-loop-drag` | 2 | 182 | `c328445` 2026-11-08 WIP backup |
| `origin/s-vibe-code` | 2 | 1050 | `2c2893a` 2026-06-26 |
| `origin/starbase-phase-1-2026-07-16` | 1 | 980 | `276edc8` 2026-07-16 |
| `origin/806/fix-mixer-solo` | 1 | 62 | `e2679de` 2026-11-12 |
| `origin/806/fix-inbox-poll` | 1 | 62 | `a51f0aa` 2026-11-12 |
| `origin/007/a2-roadmap-firstpath` | 1 | 62 | `4c60434` 2026-11-12 |
| `origin/806/fix-lrc-picker(-rebased)` | 1 | 58 | `f543bef` 2026-11-12 |
| `origin/fix/j8-stem-load-y` | 1 | 205 | `fc26543` 2026-11-03 |
| `origin/805/frozen-guard-v3` | 1 | 121 | `fe9b932` 2026-11-10 |
| `origin/fix/remove-guard-test-comments` | 1 | 119 | `e82e865` 2026-11-10 |
| `origin/backup-working` | 1 | 1320 | `c167359` 2025-12-02 |
| 14 dependabot-веток | 1 | 121–1289 | 2026-05-20…06-04 |

**Уже влито в `origin/main`:** 71 локальная ветка и 79 remote-веток (`git branch --merged origin/main`, `git branch -r --merged origin/main`) → кандидаты на архив (только по GO).

**Локальные ветки без своего «впереди»:** много старых `806/*`, `805/*`, `711/*`, `702/*`, `sandbox*`, `r4-check`, `p041-check` и т.п. с датами 2026-11…12 (см. полный список `git for-each-ref --sort=-committerdate`).

---

## 3. Worktrees (127 записей)

- География: 102 в `/home/nikit/`, 15 в `/home/nikit/projects/`, 8 в `/tmp/`, 1 в `/home/nikit/projects/beLive/tmp/wt-906-lrc`, 1 в `beLive/.codebuddy/worktrees/bg-9b78a4fa`.
- **50 detached HEAD**, **8 `prunable`** (все в `/tmp`: `r43-verify-*`, `r43-fixv3*`, `r41-check`, `r4-check`, `p0-baseline-2026-11-22`, `gwen-alt-r42`, `r43-baseline-2026-11-23`) — метаданные ссылаются на несуществующие каталоги.
- **98 worktree имеют незакоммиченное** (включая канон). Топ по объёму:

| N dirty | Ветка / HEAD | SHA | Путь |
|---:|---|---|---|
| 458 | `pitch-solutions-2026-12-10` | e0476d6 | `/home/nikit/projects/beLive` (канон) |
| 21 | `700/ai-coach` | 9c7c37b | `/home/nikit/wt700-ai-coach` |
| 15 | detached | 49b5146 | `/home/nikit/mp01-work` |
| 12 | `806/first-path-v2.2` | 9c7c37b | `/home/nikit/projects/beLive-806v22` |
| 11 | `806/a2-port` | c27dd6e | `/home/nikit/wt-806-a2` |
| 10 | `806/n8-auto-lyrics` | ae7d83f | `/home/nikit/wt-806-n8` |
| 9 | detached | ae7d83f | `/home/nikit/wt-n8-check` |
| 9 | detached | 3f2fac4 | `/home/nikit/wt-806-n6` |
| 8 | `archive/pitch-r3-salvage-2026-12-03` | ea858cd | `/home/nikit/projects/gate-pitch-salvage` |
| 8 | detached | ec48ea1 | `/home/nikit/wt-gate-a1b` |
| 7 | detached | 2c89fdc | `/home/nikit/wt-806-a2b` |
| 6 | `feature/yt-prep` | 002eade | `/home/nikit/projects/beLive-yt` |
| 5 | `806/t52-mvsep-hotfix` | c479336 | `/home/nikit/wt-806-t52` |
| 5 | `806/c36debug` | a04006c | `/home/nikit/wt-806-c36debug` |
| 4 | `pitchline-baseline-2026-12-14` | 0a5570a | `/home/nikit/projects/pitchline-baseline-2026-12-14` |
| 4 | detached | 886dabb | `/home/nikit/wt-t55` |
| 4 | `806/notice-ready` | 48d714f | `/home/nikit/wt-806-ntc` |
| 4 | `806/a25-notice` | 8a2a10c | `/home/nikit/wt-806-a25` |
| 3–1 | …ещё ~78 worktree | — | (полный список: `git worktree list` + `git -C <wt> status`) |

> Содержимое чужих незакоммиченных работ **не читал и не трогал**. Нельзя терять: по GO сначала инвентарь/бэкап, потом действия.

---

## 4. Канон-дерево DIRTY 458 (сводка по группам)

- Статусы: `??` 203, ` D` 178, ` M` 77. В индексе пусто (`git diff --cached --stat` — пусто).
- Расширения: md 150 (+19 в кавычках из-за пробелов в путях), mjs 76, ts 63, json 31, tsx 24, png 19, py 7, html 7, jpg 5, sh 4, mp4 4, raw 3, css 3, txt 2.
- Топ-каталоги: `docs/operations` 63, `docs/modernization` 61, `src/components` 30, `.opencode/agent` 26, `docs/screenshots` 12, `src/sandbox702` 9, `src/stores` 8, `src/services` 7, `docs/auto-lyrics` 5, `docs/audit` 5, `docs/governance` 4, `src/features` 3, `src/audio` 3, `docs/roadmap` 3, `src/triggers` 2, `src/sync` 2, `src/hooks` 2, `docs/architecture` 2, `Metallica/` 2, плюс единичные `tools/*`, `stems/`, `public/`, `scripts/*`, `src/oct-probe.ts`, `src/a8-probe.tsx`, `src/App.tsx`, `src/main.tsx`, `src/billy`, `src/boot`, `src/foundation`, `src/hints`, `src/types`, `src/audio`.

### 4.1 Удаления (`D`, 178) — tracked-файлы отсутствуют в рабочем дереве
- `docs/operations` — 63 D (в т.ч. `packs/era-08-20/*`, `archive/HANDOFF-FOR-NEW-SONNET.md`, `context/013-HANDOFF-NEW-ARCHITECT.md`, `packs/INDEX.md`).
- `docs/modernization` — 61 D (`00-ALERT.md`, `00-BASE-DIAGNOSIS.md`, `00-INDEX.md`, `00-ROADMAP.md`, `handoff/**` — в т.ч. вложенные `scripts/check-*.mjs`, `src/audio/engine-v3/**` внутри docs, они НЕ попадают под frozen-regex, т.к. это `docs/...`).
- `docs/screenshots` — 12 D (png устаревших скринов).
- `docs/roadmap` — 3 D (`roadmap-data.json`, `ROADMAP.md`, `ROADMAP-GRAPH.html`).
- единичные: `docs/telegram/bot-catalog-integration.md`, `docs/team-m-sync-proposal.md/`, `docs/team-m-setup-prompt.md/`, `docs/sessions/2026-06-14-evening.md` и др.

> 178 удалений — это след какой-то расчистки/переезда в канон-дереве (не коммичено). **Не восстанавливать и не коммитить** без разбора с OWNER/нитями: возможно, это намеренный перенос docs в `team-m/` или потеря нужных документов.

### 4.2 Изменённые tracked-файлы, важные для пуша
- `src/**` затронуты 40+ файлов: `App.tsx`, `main.tsx`, `components/*` (Header, RehearsalLyrics, RehearsalRail, StylesDeck, UploadPanel, pitchviz/*, welcome/LoadingSplash), `features/ai-coach/*`, `foundation/event-bus/wrappers/lyrics-events.ts`, `hints/hints.css`, `hooks/*`, `sandbox702/*`, `services/*` (idb, track.loader, upload.service), `stores/*` (pitchViz, plate, user-profile, wordSync), `sync/*`, `triggers/*`, `types/user.types.ts`, `billy`, `boot`.
- **Защищённые пути в dirty (frozen-regex, см. `.github/workflows/frozen-guard.yml:147`):**
  - `package.json` (`M`) — **удалена строка `prebuild` из блока `scripts`** (`"prebuild": "mkdir -p public/team-m && cp -f team-m/INBOX.md public/team-m/INBOX.md"`). Это protected-блок scripts → без `frozen-ok` не пройдёт.
  - `src/audio/engine-v3/monitor/DeviceManager.ts` (`M`)
  - `src/audio/engine-v3/monitor/MonitorRouter.ts` (`M`)
  - `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` (`M`)
  - **плюс untracked `.tmp-a8-vitest.config.ts`** — подпадает под `vitest\.config\.[^/]+$` (если попадёт в коммит).
- `.opencode/agent/*.md` — 26 изменённых (внутренние промпты агентов).
- `scripts/pregate.sh`, `scripts/install-hooks.sh`, `scripts/chance-baseline.{mjs,d.mts}`, `scripts/r1-live-clock-dump.ts` — untracked.

### 4.3 Новые (untracked, 203)
- `src/components/pitchviz/**` — десятки новых тестов + `session-viewport.ts` (F1/pitchviz поток).
- `src/components/start/`, `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx`, `src/services/lrclib-word-alignment.service.ts` + тесты, `src/services/__tests__/camelot-map.test.ts`.
- `public/start-*.mp4/jpg` (видео/постеры), `public/Json/`, `public/pitch-viz/`, `public/batch-probe.sh`, `src/a8-probe.tsx`, `src/oct-probe.ts`, `shots/`, `sandbox-702*.html`, `tools/*`, `scripts/*`, `docs/**`, `team-m/**`.

---

## 5. Дубль/конфликт: monitor-файлы PR #105 vs dirty-копия в каноне

**Факт (доказано сравнением blob'ов):**

| Файл | Канон worktree (dirty) | == `9615050` (core commit #105) | == `f1ff28e` (head #105 = origin/main) | Чем отличается от origin/main |
|---|---|---|---|---|
| `DeviceManager.ts` | dirty `M` | **SAME** (побайтово) | DIFF | 7 строк: в каноне старые `catch (e) { console.warn(...) }` и `if (...) { ... }`, в main — `catch {}` и однострочники (lint-фикс `5cd0604`) |
| `MonitorRouter.ts` | dirty `M` | **SAME** | **SAME** | 0 |
| `MonitorAwaken.test.ts` | dirty `M` | **SAME** | DIFF | 17 строк: в каноне `(router as any)`, в main — типизированный `ri` (as-any фикс `f1ff28e`) |

**Вывод:**
1. В канон-дереве лежит **промежуточный снимок PR #105** (до lint/as-any правок). **Уникального контента там нет** — все три файла побайтово совпадают с коммитами, уже влитыми в `origin/main`.
2. Истина — `origin/main` (`2206273`). Если канон-файлы закоммитить/запушить, это откатит lint- и as-any-фиксы → PR Gate покраснеет (и as-any ratchet уже ловил такое на `5cd0604`, run `49534891883`: шаг `As-any ratchet` failure).
3. Рекомендация (только по отдельному GO OWNER): сохранить diff в бэкап → восстановить файлы из `origin/main` в канон-дереве (или выбросить их из dirty), пометив как «дубль #105». **Сейчас не сделано.**
4. Важно: эти 3 файла лежат в защищённой зоне `src/audio/engine-v3/` — любые операции с ними проходят только с процедурой FROZEN.

---

## 6. Открытые PR (GitHub public API, 14)

| # | Ветка → база | Автор | Создан | Суть |
|---:|---|---|---|---|
| 14 | dependabot/github_actions/actions/deploy-pages-5 → main | dependabot | 2026-05-20 | bump deploy-pages 4→5 |
| 13 | dependabot/npm_and_yarn/vite-tsconfig-paths-6.1.1 | dependabot | 2026-05-20 | 5.1.4→6.1.1 |
| 12 | …/import-fresh-4.0.0 | dependabot | 2026-05-20 | 3.3.1→4.0.0 |
| 11 | …/fast-levenshtein-3.0.0 | dependabot | 2026-05-20 | 2.0.6→3.0.0 |
| 10 | …/concat-map-0.0.2 | dependabot | 2026-05-20 | 0.0.1→0.0.2 |
| 9 | …/multi-e2615a3a50 | dependabot | 2026-05-20 | react + @types/react |
| 8 | …/typescript-6.0.3 | dependabot | 2026-05-20 | 5.9.3→6.0.3 |
| 7 | gateway/wrangler-4.93.0 | dependabot | 2026-05-20 | 3.114.15→4.93.0 |
| 6 | gateway/typescript-6.0.3 | dependabot | 2026-05-20 | 5.9.3→6.0.3 |
| 5 | gateway/cloudflare/workers-types-4.20260520.1 | dependabot | 2026-05-20 | bump |
| 4 | actions/upload-pages-artifact-5 | dependabot | 2026-05-20 | 3→5 |
| 3 | actions/setup-node-6 | dependabot | 2026-05-20 | 4→6 |
| 2 | actions/checkout-6 | dependabot | 2026-05-20 | 4→6 |
| 1 | actions/configure-pages-6 | dependabot | 2026-05-20 | 4→6 |

- **Ни одного живого feature-PR.** Все 14 — старые dependabot-бампы (полгода), не связаны с текущими нитями. Решение по ним — OWNER (закрыть / обновить / мержить по одному; мержить без прогона PR Gate нельзя).
- PR #105: `closed`, merged_by владелец, `merged_at 2026-12-15T12:08:33Z`, merge SHA `2206273c...`, labels `['frozen-ok']`, 3 файла monitor + тесты.

---

## 7. Actions (GitHub API, последние прогоны)

| Run ID | Workflow | Event / ветка | SHA | Статус | Время (UTC) |
|---:|---|---|---|---|---|
| 49536491300 | Roadmap graph freshness | push / main | 2206273c | success | 2026-12-15 12:08 |
| 49536491248 | Deploy PWA | push / main | 2206273c | success | 2026-12-15 12:08 |
| 49536440661 | Frozen Guard | workflow_run / main | a1072dc0 | success | 2026-12-15 12:08 |
| 49536047468 | PR Gate | pull_request / fix/mic-latency-prod-2026-12-15 | f1ff28ee | success | 2026-12-15 12:06 |
| 49536047457 | Roadmap graph freshness | pull_request / та же | f1ff28ee | success | 2026-12-15 12:06 |
| 49535127165 | Frozen Guard | workflow_run / main | a1072dc0 | **failure** (шаг `Check protected paths`) | 2026-12-15 12:00 |
| 49534892027 | Roadmap | pull_request | 5cd0604c | success | 2026-12-15 11:59 |
| 49534891883 | PR Gate | pull_request | 5cd0604c | **failure** (шаг `As-any ratchet`) | 2026-12-15 11:59 |
| 49534225214 | Frozen Guard | workflow_run / main | a1072dc0 | **failure** | 2026-12-15 11:55 |
| 49534007467 | Roadmap | pull_request | 9615050c | success | 2026-12-15 11:54 |
| 49534007447 | PR Gate | pull_request | 9615050c | **failure** (шаг `Lint (ratchet, baseline)`) | 2026-12-15 11:54 |
| 47110685406 | Deploy PWA | push / main | a1072dc0 | success | 2026-12-03 12:57 |
| 47110685298 | Roadmap | push / main | a1072dc0 | success | 2026-12-03 12:57 |
| 47110490235 | Frozen Guard | workflow_run / main | e2c5777e | success | 2026-12-03 12:55 |
| 47110189039 | PR Gate | pull_request / feature/camelot-minor-fix-2026-12-03 | d987d03c | success | 2026-12-03 12:54 |

- **Итог на сейчас: последние прогоны всех workflow зелёные**; красные 11:54–12:00 — промежуточные итерации PR #105 (lint/as-any), закрыты финальными коммитами и мержем.
- `git ls-tree origin/main .github/workflows/`: `deploy.yml`, `deploy-seo.yml`, `deploy-rehearsal.yml`, `frozen-guard.yml`, `pr-gate.yml`, `roadmap.yml`.
- `deploy.yml` (Deploy PWA) триггер — `push` в `main`; шаги = те же гейты, что в PR Gate (secrets, manifest, typecheck, lint-baseline, as-any, test, verify:ci, build) + `npm ci --ignore-scripts`. `deploy-seo.yml` — отдельный (для `seo/**`).

---

## 8. Прод

- `curl -sI https://app.mybelive.com/` → **HTTP/2 200** (`Tue, 15 Dec 2026 12:21:58 GMT`), `server: cloudflare`, `cf-cache-status: DYNAMIC`, `content-type: text/html; charset=utf-8`, `referrer-policy: strict-origin-when-cross-origin`.
- HTML отдаётся (`<!DOCTYPE html>… <title>beLive — вокальная студия в браузере…`), `lang="ru"`, в head есть комментарий `<!-- FINAL2: manifest file does not exist -->` и закомментированная ссылка на manifest — как есть, не оцениваю.
- **Точный SHA сборки на проде не установлен**: явного build-маркера в HTML я не нашёл. Косвенно: `Deploy PWA` run `49536491248` (SHA `2206273c`) завершился `success` в 12:08 UTC = 15:08 MSK, сразу после merge PR #105 в 12:08:33Z; OWNER проверял прод вручную — «работает».

---

## 9. Хуки, маркеры, журнал (как устроено сейчас)

- `.git/hooks/pre-commit`: `node scripts/check-secrets.mjs --staged`; при protected-пути в индексе требует `FROZEN_REQUEST=<abs путь>`; проверяет, что **каждый** путь из индекса дословно (токеном) назван в файле запроса; пишет `team-m/decisions.log` (`FROZEN ALLOW/DENY`).
- `.git/hooks/pre-push`: требует `/tmp/belive-push-ok/<local_sha>` (один маркер на SHA), содержимое `task=<id> [frozen-request=<путь>]`; пишет в `team-m/decisions.log` строки `PUSH ALLOW/DENY`.
- Текст хука всё ещё говорит «push только через 007_c» — **устаревшая подпись**; по решению OWNER ворота сейчас 007Git (кандидат на правку текста позже, но `.git/hooks/*` — локальные файлы, не в репо; и это не FROZEN-зона репо).
- Маркеры сейчас: `9615050c…`, `5cd0604c…`, `f1ff28ee…` (`task=mic-latency-prod-2026-12-15 frozen-request=/home/nikit/projects/beLive/team-m/reports/mic-latency/FROZEN-REQUEST-MIC-LATENCY-2026-12-15.md`). Файл FROZEN-REQUEST существует (1458 байт, 14:49).
- Хвост `team-m/decisions.log`: последняя запись 2026-12-12 (публикация `pitch-solutions`), записей по #105 нет — потому что пуши шли из worktree `/home/nikit/projects/beLive-mic-latency-prod`, а pre-push пишет `team-m/decisions.log` в корень **своего** worktree (`ROOT=$(git rev-parse --show-toplevel)`), т.е. запись осталась в другом checkout, не в каноне. **Учесть в playbook: журнал из worktree нужно переносить в канон.**
- В канон-дереве существуют untracked `scripts/pregate.sh`, `scripts/install-hooks.sh` — в `origin/main` их нет (проверка: untracked). Перед использованием сверять, что там лежит.

---

## 10. Топ-риски (ранжировано)

| # | Риск | Доказательство | Последствие |
|---|---|---|---|
| R1 | **Канон DIRTY 458, включая protected-пути** (`package.json` scripts, `src/audio/engine-v3/monitor/*`, `.tmp-a8-vitest.config.ts`) | `git status`, `git diff package.json` | Случайный `git commit -a`/push из канона: красный PR Gate / Frozen Guard, реверт lint-фиксов #105, утечка мусора в main. Правило: **никогда не пушить из канона** |
| R2 | **178 удалённых tracked-документов в каноне** (docs/operations 63, docs/modernization 61, docs/screenshots 12, docs/roadmap 3) | `git status` | Если это не осознанный перенос (напр., в team-m/) — потеря документации; если осознанный — не должно всплыть в случайном коммите |
| R3 | **98 dirty worktrees, 50 detached, 8 prunable** — незакоммиченные работы в wt700-ai-coach (21), mp01-work (15), beLive-806v22 (12), wt-806-a2 (11), wt-806-n8 (10) и др. | `git worktree list`, цикл `git -C … status` | Потеря работы при `git worktree prune`/удалении/reboot `/tmp`; расчистка без инвентаря опасна |
| R4 | **Дубль monitor #105 в каноне** (промежуточный снимок) | сравнение blob'ов: DeviceManager/test == `9615050`, Router == `f1ff28e` | Push канон-версии откатит lint/as-any фиксы → PR Gate красный |
| R5 | **Раздвоение публикаций и веток**: `pitch-solutions` (51/62), `pitchline-baseline` (49/62), `V3-finish*` (343–369 ahead/1314 behind), `feature/yt-prep` (46/644), 14 dependabot PR, 71+79 merged-веток | `git rev-list --left-right --count`, API | Непонятно, что «актуально», что архив; риск push не той ветки/дубля PR; шум в GitHub |
| R6 | **Журнал пуша не в каноне** (pre-push пишет в worktree) + устаревший текст хука «007_c» | `tail team-m/decisions.log`, хук | Аудит-след пуша теряется/расходится; несоответствие роли |
| R7 | Промежуточные красные Frozen Guard 11:55/12:00 (a1072dc0) — причина не разобрана | Actions jobs | Если повторится — разбирать по логу; сейчас закрыто success 12:08 |

---

## 11. Что требует решения OWNER (без действий с моей стороны)

1. **GO на бэкап-инвентарь** (без изменений репо): экспорт patch'ей/untracked в `/home/nikit/belive-backups/2026-12-15/` — основа для любой расчистки.
2. **Судьба 178 удалений docs** в каноне: намеренный перенос/чистка или потеря? Кто автор?
3. **GO на разбор monitor-дубля** (сохранить бэкап → привести 3 файла к `origin/main`; т.к. это `src/audio/engine-v3/`, нужна процедура FROZEN/поручение оператору).
4. **GO на синхронизацию локального `main`** к `origin/main` (`2206273`) — read-only-безопасно, но трогает локальный ref.
5. **Политика по 14 dependabot PR** (закрыть/обновить/мержить по одному после PR Gate).
6. **GO на архивацию merged-веток** (71 локальная / 79 remote) и **prune 8 missing worktree** — только после inventory.
7. **Политика по старым нитям** (`V3-finish*`, `feature/yt-prep`, `pitch-solutions`/`pitchline-baseline`): что активно, что архив, что публикация.
8. **Порядок ролей/журнала**: подтвердить, что журнал пуша должен жить в каноне `team-m/decisions.log`, и разрешить обновление устаревшего текста в локальных хуках (или вынести в отдельную задачу).

---

## 12. Не установлено / не проверялось (честно)

- Точный SHA сборки на `https://app.mybelive.com/` (build-маркера в HTML нет).
- Причина падения PR Gate на `9615050` — `Lint (ratchet, baseline)` (run 49534007447); на `5cd0604` — `As-any ratchet` (run 49534891883).
- Детальная причина промежуточных красных Frozen Guard (a1072dc0, 11:55/12:00).
- Настройки branch protection / ruleset в GitHub (по канону main защищён; через API не проверял — токена/приватных прав нет).
- Содержимое незакоммиченных работ в чужих worktree (только счётчики `git status`; файлы не читал).
- Является ли `pitchline-baseline-2026-12-14` «опубликованным снимком» — по словам из вводной, живого подтверждения не искал.
- Полный список локальных веток — см. `git for-each-ref`; в отчёт включены группы/топ.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md  | sha256=87c588c342f53a18256025eb861352694f56d23ce7c7429046dfb98ebb29a66e | chars=12557 =====

# 702_1 · OWNER MIC RUN · FULL REPORT FOR 007 · 2026-12-15

**От:** 702_1 · **Кому:** 007, 006, OWNER (Никита)
**Режим:** READ-ONLY. Код/конфиг/Git не менялись (HEAD `e0476d6`, DIRTY 455). Всё — разбор логов/скриншотов OWNER + чтение кода.
**Объект:** живой прогон OWNER в браузере, 3 сессии 2026-12-15 (10:19, 10:34, 10:44 UTC) на `http://localhost:3000/beLive/` + проверка на `https://app.mybelive.com/`; Hall-страница и трек `Metallica - The Unforgiven II` (396.5 s).

---

## 0. Итог одной таблицей

| # | Наблюдение OWNER | Вердикт | Причина (установлено / гипотеза) |
|---|---|---|---|
| 1 | **Оранжевой линии user-контура нет** при пении (скриншот 1:18 — только синяя Reference) | **CONFIRMED** (код + скриншот) | **УСТАНОВЛЕНО:** `fromNow` (`PitchCanvas.tsx:831-832`, `tContent/sr >= now`) применён к voice (`:1454`); mic-кадры всегда позади playhead на `deltaMs` (191.5–231.5 мс) + анализ + publish 60 мс → фильтр отрезает все voice-кадры. Регрессия MICRO-PACK «от плейхэда вперёд» |
| 2 | **Задержка по звуку ~100 мс** (свой голос в наушниках; Hall-страница; localhost И `app.mybelive.com`; проводные наушники) | **CONFIRMED + причина доказана экспериментом OWNER** | **УСТАНОВЛЕНО:** `DeviceManager` создаёт `<audio>` (`monitorStream→_monitorEl`, `monitor audio PLAYING`) → `MonitorEngine.ts:66` гасит `_localTap` → звук идёт через медиа-элемент; + G14 `_micDelay = outputLatency` (+52 мс, `MonitorRouter.ts:167-174`). После отключения элемента и `setLocalTapEnabled(true)` OWNER: «задержка не чувствуется» |
| 3 | Штамп голоса растёт на паузе | **CONFIRMED** (F-06) | `S2LOG t+60s` продолжает идти каждую секунду, `micCtx` растёт при остановленном транспорте |
| 4 | После `seek(37.68)` контур/эталон не там | **CONFIRMED** (F-05-класс) | `tContentMs` первого кадра после seek = 46.56 с (run 2) и 370.6 с (run 3) при транспорте 37.68 → якорь не пересчитался; `refAgeMs` до −4.5 с |
| 5 | `deltaMs` в логах | факт | 191.5 → 209.5 → 231.5 = commit 149.33 + outputLatency + inputLatency (output менялся 21→52→72 мс) |
| 6 | `[s702:v2]` 5 Гц в консоли | факт, не баг | штатный диагностический лог `PitchEngineV2Adapter.ts:454` (каждый 4-й кадр) |
| 7 | Микрофонный тракт жив | факт | кадры идут, f0/midi/conf, `source` blind/ref/none, `S2LOG micCtx=mainCtx deltaMs=0` |

---

## 1. Сессии и артефакты

| Сессия | Время (UTC) | Что делал OWNER | Ключевое из лога |
|---|---|---|---|
| R1 | 10:19:13–10:20:16 | трек, 🎤 ON, поёт, пауза (Space) | `deltaMs=191.5`; `S2LOG mic-init → first-publish → t+1s → t+2s → pause`; после паузы `t+60s` каждую сек, `micCtx` 200.95→211.94; `refAgeMs ≈ −4.5 с`; `[pviz] bridge both · эталон подключён` |
| R2 | 10:34:30–10:35:34 | Hall + трек, seek 37.68, пауза | `deltaMs=209.5`; `[MON-PROBE] monitorGain=1`; `seek(time=37.68)` при perf 49970 → кадры `tContentMs=46562` (+8.9 с); `pause` → `t+60s` растёт |
| R3 | 10:44:51–10:46:17 | Hall 🎤 + трек, seek 37.68, пауза; затем консольные шаги 1–2 | `deltaMs=231.5`; readout `{localTap:0, micDelay:0.052, monitorEl:true, monitorLive:true, base:0.01, out:0.072}`; после шага 2 — «задержка не чувствуется» |

**Скриншоты:**
- нет оранжевой линии (1:18/6:36, только синяя): `clipboard-images/clipboard-2026-12-15T10-22-18-484Z-d9b351b8.jpg` — `7f7f382720a0ceb6…` (1920×869).
- Hall-страница (микрофон на старте): `clipboard-2026-12-15T10-40-40-378Z-766697e4.jpg` — `d28fa396d74c44b8…`.

---

## 2. Issue 1 — оранжевая линия не рисуется (главный вопрос OWNER)

### Факт
В R1 OWNER поёт, в консоли идут mic-кадры (`source: blind/ref/none`, `tContentMs` растёт, ~23.4 кадра/с, `frame` 1→397), `[pviz] bridge both · эталон подключён`, но на полотне видна только синяя Reference (скриншот 1:18).

### Код (точная цепочка)
- `PitchCanvas.tsx:828`: `const vf = inWin(layerVoice)` — voice-кадры в окне вьюпорта.
- `PitchCanvas.tsx:831-832`:
  ```ts
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr >= now)
  ```
- `PitchCanvas.tsx:1454-1455`: `const voiced = fromNow(vf); const wide = fromNow(wideVoice)` — применяется к voice в `paintVoiceLayer` (вызов `:1561`).
- `PitchCanvas.tsx:1471`: `showVoice = mode === 'shared' || ...` — режим не блокирует (см. ниже).

### Почему кадры всегда `< now`
Mic-кадр штампуется `tContent = transport(now) − latency`:
- `PitchEngineV2Adapter.ts:311` `delta = this._ref.deltaSec` (= `machineTotal = commit + output + input`), `tContentMs` в логе = 191.5 / 209.5 / 231.5 мс;
- `PitchVizBridge.tsx:338-342` `tMs = (m.timestamp ?? ...) * 1000` → `toFrame(..., liveMap, 'blind')` → `ctxTimeToTransportSec = transportAnchor + (ctx − ctxAnchor) − latencySec` (`pitchviz.ts:116-118`);
- плюс `publish()` каждые 60 мс (`PitchVizBridge.tsx:35,449`).

То есть в момент отрисовки любой voice-кадр имеет `tContent/sr ≤ now − 0.19…0.23 с` → условие `>= now` ложно → **фильтр отрезает 100% voice-кадров** в `shared`. Синяя (F1) `fromNow` не проходит (рисуется отдельным пропом) → видна только она.

### Откуда регрессия
Требование «user-контур начинается у плейхэда и идёт вперёд» (OWNER, 14.12) реализовано в MICRO-PACK operator-007 (`56ca0415…`) как строгое `>= now`. Юнит проверял кадры **после** `now`; в реальности кадров после `now` не бывает — они всегда сзади на задержку.

### Что проверить (вторичная гипотеза, не снята)
Если `store.voice.length === 0` (публикация отклонена, напр. `isMonotonic` — R2-03), режим стал бы `reference-only` и оранжевой не было бы даже без `fromNow`. В логах ошибок стора не видно (не печатаются), поэтому нужен readout `?s702=1`:
```js
const s=__pvizStore.getState(); ({errors:s.errors, voice:s.voice.length, ref:s.ref.length, sr:s.meta&&s.meta.sr, probe:__pvizFeed&&__pvizFeed.probe()})
```
В R1–R3 OWNER его не снимал. **До этого readout нельзя исключать и вторую причину.**

### Предлагаемый фикс (MICRO-PACK #1, не FROZEN)
Заменить строгое `>= now` на окно с хвостом: `f.tContent / sr >= now − VOICE_TAIL_SEC`, `VOICE_TAIL_SEC = 0.35…0.5` (покрывает `deltaMs` до 0.23 + publish 0.06 + запас). Тест: кадр `now − 0.2` рисуется; кадр `now − 2.0` — нет; в `split` поведение не меняется.

---

## 3. Issue 2 — задержка по звуку (монитор, Hall-страница)

### Симптом
Hall-страница (без трека), 🎤 ON → свой голос в проводных наушниках с задержкой ~100 мс. Воспроизводится и на `app.mybelive.com`, и на `localhost:3000`. Не PitchLine, не трек, не сеть.

### Readout OWNER (Hall, 🎤 ON)
```js
{ localTap: 0, micDelay: 0.052, monitorEl: true, monitorLive: true, base: 0.01, out: 0.072 }
```

### Код
1. `ControlDeck.tsx:467-477`: `acquire()` → `ctx.createMediaStreamSource(stream)` → `node.connect(router.micInput)`; `router.setMicMonitor(true, vol)`; `deviceManager.ensureMonitorPlaying()`.
2. `MonitorRouter.ts:145-153`: `micInput → _micDelay → _monitorGain → _vmixMicGate → _monitorMaster → monitorStream` (MediaStreamDestination); и `_monitorMaster → _localTap → ctx.destination`.
3. `MonitorRouter.ts:167-174`: `setMicMonitor(true)` → `_micDelay.delayTime = outputLatency` (G14) → +52 мс.
4. `DeviceManager.ts:69-83`: `ensureMonitorPlaying()` создаёт `<audio>` с `srcObject = monitorStream` → `[DeviceManager] monitor audio PLAYING`.
5. `MonitorEngine.ts:66`: `deviceManager.onLocalRouteChange = (live) => router.setLocalTapEnabled(!live)` → при живом `_monitorEl` `_localTap` = 0 → звук идёт через `<audio>`-элемент (буферизация медиа-элемента).

### Эксперимент OWNER (доказательство)
| Шаг | Команда | Результат |
|---|---|---|
| 1 | `__belive.monitorRouter._micDelay.delayTime.value = 0` | «чуть-чуть лучше» (−52 мс G14) |
| 2 | `dm._monitorEl.pause(); dm._monitorEl.srcObject = null; __belive.monitorRouter.setLocalTapEnabled(true)` | **«сейчас даже хорошо! и как было настроенно! задержка не чувствуется!»** |

### Предлагаемый фикс (MICRO-PACK #2, **engine-v3 = FROZEN → OVERRIDE OWNER**)
- **A:** для локального вывода не создавать/не использовать `_monitorEl` (держать `_localTap` в `ctx.destination`); `_monitorEl` — только для sink/BT (`setSinkId`).
- **B:** `_micDelay` (G14) = 0 вне playback-выравнивания (Hall); либо не добавлять `outputLatency`, а вычитать.
- **C:** проверка — Hall 🎤 ON без задержки; в репетиции с треком выравнивание голоса с музыкой не сломано.
Файлы: `src/audio/engine-v3/monitor/{MonitorRouter.ts,MonitorEngine.ts,DeviceManager.ts}`.

---

## 4. Issue 3 — F-06: штамп голоса растёт на паузе (CONFIRMED)

R1: `pause` в 10:20:05.465 (`micCtx=200.952`), затем `S2LOG event=t+60s` в 10:20:13.436 (`micCtx=208.920`), 10:20:14.433 (`209.920`), 10:20:15.349 (`210.840`), 10:20:16.440 (`211.941`) — при остановленном транспорте `micCtx` растёт ~1 с/с. R2: `pause` 10:34:55.527 (`52.771`) → `t+60s` 10:35:30–10:35:34 `87.661→91.632`. Подтверждает F-06 (CLM-15/R2-15/RC-08) в живом runtime.

---

## 5. Issue 4 — после seek контур/эталон не на месте (CONFIRMED)

- R2: `seek(time=37.68)` (perf 49970) → первый mic-кадр `tContentMs=46562.7` (46.56 с) → **+8.9 с** к транспорту.
- R3: `seek(time=37.68)` (perf 371631) → `tContentMs=370613.3` (370.6 с) → контур на старой шкале (~370 с, позиция до seek).
- `refAgeMs` в R1: −4493…−4458 мс (эталон на ~4.5 с «впереди» mic-кадров); в R3 после паузы `refState=silent`, `refAgeMs` до +47 000 мс.
- Код: `PitchVizBridge.tsx:452-459` `reanchor(t)` и подписка `:461-477` (seek по порогу `|ΔcurrentTime| > 0.35`, reanchor на `s.currentTime`); в логе `event=seek` → `event=resume gen=3` (generation меняется), но штампы кадров остаются в старой шкале.
- **Гипотеза (не установлено):** `reanchor` срабатывает до того, как `useAudioStore.currentTime` обновился на новое значение (или `transportAnchor` берётся из устаревшего `s.currentTime`), поэтому `liveMap.transportAnchor` = старое время; после этого новых `>0.35` изменений в сторе нет → второго reanchor нет. Проверять: `liveMap` якоря в момент seek (нужен `?s702=1`/логи) + порядок `RECON-SEEK`/`event=seek`/`resume`.

---

## 6. Issue 5–6 — факты

- `deltaMs`: 191.5 (R1) → 209.5 (R2) → 231.5 (R3) = `commit 149.33 + outputLatency + inputLatency`; readout R3: `out=0.072, base=0.01` → `149.33+72+~10 ≈ 231.5` ✓. Рост между сессиями — из-за outputLatency (21→52→72 мс; устройство/режим вывода).
- `[s702:v2]` 5 Гц — `PitchEngineV2Adapter.ts:454` (`if (this._ref.frame++ % 4 === 0) console.log(...)`); штатный, шумный.
- `[s702:v2] vocal first voiced f0=...` — `:290`.
- `[f1corridor] {"clampedFrames":339,"clampedNotes":46,...}` — один раз после seek.

---

## 7. Что НЕ проверено / следующие шаги

1. **`?s702=1` readout** (errors / voice.length / ref.length / `__pvizFeed.probe()`) — снять в следующем прогоне; закрыть вопрос, не режет ли `isMonotonic` (R2-03) публикацию voice.
2. После MICRO-PACK #1 — проверить, что оранжевая линия появилась, и только потом оценивать её октавные ошибки (user-контур).
3. После MICRO-PACK #2 (OVERRIDE) — проверить Hall 🎤 ON и репетицию с треком.
4. Issue 4 (seek-якорь) — отдельный разбор с логом `liveMap` до/после seek.
5. `QG-F1-STAB-01`/quality-гейт — без изменений, ждёт ACCEPT Phase 3a.

---

## 8. Предложения 007

| # | Объект | Что | Граница |
|---|---|---|---|
| 1 | `PitchCanvas.tsx:831-832` (`fromNow`) | хвост `now − VOICE_TAIL_SEC` (0.35–0.5 с) | не FROZEN; MICRO-PACK #1; тест на `now−0.2` / `now−2.0` |
| 2 | `engine-v3/monitor/*` | localTap вместо `_monitorEl` для локального вывода; G14 `_micDelay` только под playback | **FROZEN → OVERRIDE OWNER**; MICRO-PACK #2 |
| 3 | `PitchVizBridge.tsx:452-477` | разобрать порядок reanchor/seek; возможно, переякорь по факту смены транспорта (событие) | не FROZEN; отдельный разбор, не смешивать с #1 |
| 4 | `PitchEngineV2Adapter.ts:454` | `[s702:v2]` лог 5 Гц — можно оставить; в отчётах не путать с ошибками | косметика |

---

## 9. SHA артефактов

```text
этот файл: Downloads/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md
копия:     team-m/reports/quality-gate/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md (gitignored)
смежное:   Downloads/702_1-MONITOR-LATENCY-CONFIRMED-2026-12-15.md (070b215f…, 55 строк)
           Downloads/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md (98d0967c…)
скриншоты: clipboard-images/clipboard-2026-12-15T10-22-18-484Z-d9b351b8.jpg (7f7f382720a0ceb6…)
           clipboard-images/clipboard-2026-12-15T10-40-40-378Z-766697e4.jpg (d28fa396d74c44b8…)
код:       PitchCanvas.tsx:828,831-832,1454-1455,1471,1561; PitchVizBridge.tsx:35,338-342,449,452-477;
           PitchEngineV2Adapter.ts:311,454; MonitorRouter.ts:145-153,167-174; MonitorEngine.ts:66;
           DeviceManager.ts:69-83; ControlDeck.tsx:467-477; pitchviz.ts:116-118
```

**Статус:** отчёт для 007; ничего не запускалось; DIRTY 455 не тронут.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md  | sha256=4031f3e74ce1da264430d59c99a247751076584b17b751985a995b49e5d6f4f9 | chars=13666 =====

# 702_1 · QUALITY GATE F1 · DRAFT v0.1 · 2026-12-15

**От:** 702_1 · **Кому:** 007, 006, OWNER (Никита), CEO (GPT_11) через OWNER
**Статус:** **DRAFT · DOCUMENTATION ONLY.** Ничего не запускалось, код/конфиг/Git не менялись (HEAD `e0476d6`, DIRTY 455).
**Основание:** ответ 007 `007-702_1-REPLY-04VS03-2026-12-15.md` (`91763b7c…`), T1.
**Не входит:** Phase 3a (parity R/C/L — отдельный контур, не трогаем); Phase 3b (`pitch-core-v2`); правки детектора; runtime/браузер/микрофон.

---

## 0. Зачем этот гейт

Phase 3a доказала: офлайн-путь 04 **детерминирован и воспроизводим** (parity ε=0, golden #1 = capture #2). Но она не отвечает на вопрос «врёт ли детектор»: P4 (качество высоты) — OPEN/NOT-TESTED. Первый числовой профиль 04 vs pYIN (отчёт `702_1-04-VS-SOURCE03-2026-12-15`, `053f32f9…`) показал: медиана |Δ| 0.060 st, но **8.69% кадров raw и 4.90% финального контура расходятся на октаву**, и 3 ошибки подтверждены спектром.

Этот гейт — набор **заранее зарегистрированных** проверок, по которым можно сказать: «фикс X улучшил/ухудшил/не изменил качество F1», не споря о вкусах. Ожидания фиксируются ДО прогона; после прогона их менять нельзя.

---

## 1. Объект тестирования и слои

| Слой | Что | Файл (golden #1) | Метрики |
|---|---|---|---|
| **R** | сырой выход детектора: `f0Cents` → `midiF` (float) | `layer-R.ndjson` (`74dbf938…`) | **основные метрики гейта** (это то, что должен дать фикс) |
| **C** | вход `applyReferenceLine` (квантован 100 ¢) | `layer-C.ndjson` (`7558eb6f…`) | контроль: не должен меняться от фиксов детектора |
| **L** | финальный контур после `med7nc` (то, что рисуется в offline-ветке) | `layer-L.ndjson` (`dd5e37e9…`) | вторичные метрики: что видит пользователь |

**Почему метрики по `R.midiF`, а не по `L`:** `med7nc` маскирует октавные ошибки (800→450 кадров) и сглаживает переходы; если мерить по `L`, фикс детектора будет невидим. `L` меряем отдельно как «видимый результат».

**Проверка канона (не менять):** `F1_ALGORITHM_VERSION = 'f1-v2-2026-12-11-ab'` (`f1-source.ts:14`), `midiF = 69 + 12*log2(f0/440)`, `med7nc` (окно 7, `jumpCents=600`), пороги `R2`, `DEFAULT_PARAMS`/`buildContour.ts`, `confFloor` — заморожены до отдельного решения OWNER/CEO.

---

## 2. Метрики (определения, чтобы их считали одинаково)

Все метрики считаются по спаренным voiced-кадрам: 04 voiced (`f0Cents !== null`) **и** reference voiced. Ошибка кадра `e_i = midiF_i − refMidi_i` (в полутонах; в отчётах — центы, 1 st = 100 ¢). Время: 04 кадр `i` ↔ `timeSec = (i+1)·1024/48000`; reference — своя сетка (pYIN 10 мс / синтетика sample-exact); перед сравнением — поиск lag в ±100 мс по минимуму MAE, найденный lag фиксируется в отчёте.

| ID | Метрика | Формула / правило | Зачем |
|---|---|---|---|
| M1 | **MAE** | `mean(|e_i|)` в центах | базовая точность |
| M2 | **median / p95 \|e\|** | квантили `|e_i|` в центах | устойчивость к выбросам |
| M3 | **octave-error rate** | доля кадров с `9.5 ≤ |e_i| ≤ 14.5` st; отдельно `down` (`e_i < 0`) и `up` (`e_i > 0`) | главная цель («меньше октавных ошибок») |
| M4 | **octave events** | серия ≥2 подряд кадров 04 с M3 (≥42.7 мс); отдельно **sustained** ≥64 мс; число событий, суммарная мс, max длительность | октавный «глитч» vs устойчивая ошибка |
| M5 | **gross non-octave** | доля кадров `2.0 < |e_i| < 9.5` st | прочие крупные ошибки |
| M6 | **coverage / voicing** | `voiced04 / voicedRef`; согласие voicing: (both voiced, 04 only, ref only) по общим кадрам | пропуски/лишние voiced |
| M7 | **boundary** | для каждого gap в reference: первый voiced-кадр 04 после gap не должен «прилипать» к прошлому сегменту (проверка по правилу gap `>0.2 s` → первая точка null, `reference-line-feed.ts`); ошибка на первых 2 кадрах после атаки/гэпа | N-03/N-06, швы |
| M8 | **false notes** | на нотах reference (сегменты known-truth / аннотированные): precision/recall нот, ошибка ±1 полутон, октавные ноты | «ложные ноты» |
| M9 | **jump rate** | число скачков `|ΔmidiF| ≥ 600 ¢` между соседними voiced-кадрами на 1000 кадров (R) и то же для L | стабильность контура |
| M10 | **latency/offset** | лучший lag (мс) и систематический сдвиг медианы `e_i` (центы) | смещение времени/высоты |

**Правило вердикта теста:** `PASS` — критерий продемонстрирован прямо; `FAIL` — критерий нарушен; `PARTIAL` — часть; `INCONCLUSIVE` — данных мало/противоречивы; `NOT-REACHABLE` — сценарий невыполним. Отсутствие ошибки ≠ PASS. Один прогон = один JSON по схеме 006 (`006-PITCHLINE-EVIDENCE-SCHEMA-v0.1.md`) + SHA.

---

## 3. Корпус

### 3.1 Синтетика known-truth (детерминированная, 48 kHz mono float32, seeds фиксированы)

Генератор — отдельный скрипт (писать НЕ сейчас; см. §8 решение). Каждый кейс — WAV/float32 + JSON с истинными `(t, midi)`.

| ID | Кейс | Параметры | Что проверяет |
|---|---|---|---|
| SYN-01 | чистые тоны | сетка 58, 65.4, 82.4, 110, 146.8, 196, 261.6, 329.6, 440, 523.25, 659.3, 880, 1046.5, 1080 Гц; 2 с; атака/спад 20 мс | базовая точность, края диапазона |
| SYN-02 | вибрато | 220/440 Гц, ±25 и ±50 ¢, 5.5 Гц | точность при модуляции |
| SYN-03 | глиссандо | 200→400 Гц за 1 с, и 400→200 | переходы, M9 |
| SYN-04 | missing fundamental | f0=110 и 220; гармоники 2..8 равной амплитуды | не уходит ли вверх на октаву |
| SYN-05 | слабый фундамент | f0=110/220; фундамент −12 / −20 dB относительно 2-й гармоники | класс ошибки 230.3 (вверх) |
| SYN-06 | сильная 2-я гармоника | то же, +6/+12 dB | класс 230.3 |
| SYN-07 | субгармоника | f0=220/311; добавлен f0/2 на −6 / −12 dB | класс 212.2 / 223.66 (вниз) |
| SYN-08 | silence→attack | 0.5 с тишины → тон 220 Гц (атака 30/80/150 мс); повтор 5 раз | N-02 (история медианы через тишину) |
| SYN-09 | шум | тон 220 Гц + white/pink шум SNR 20 / 10 / 0 dB | устойчивость |
| SYN-10 | только тишина | 2 с нулей | ложные voiced |
| SYN-11 | короткие ноты | 40 / 60 / 80 / 120 мс, паузы 80 мс | мин. длина ноты, M4 |
| SYN-12 | ступеньки | полутоновые шаги и реальные октавные прыжки (220→110→220) | следует ли за реальной октавой |

**Ожидания (pre-registered, до прогона):**
- SYN-01: `|e| ≤ 10 ¢` на всех тонах; 0 octave errors; voiced ≥ 95% (кроме краёв 50 мс).
- SYN-02: p95 `|e| ≤ 35 ¢` (вибрато ±50 ¢ — эталон по мгновенной частоте).
- SYN-03: gross non-octave ≤ 5% кадров; 0 sustained octave events.
- SYN-04/05/06: **0 sustained octave-up events** (это главный тест класса 230.3); допустимы короткие ≤ 1 кадр.
- SYN-07: **0 sustained octave-down events** (класс 212.2/223.66); `|e| ≤ 25 ¢` на стабильной части.
- SYN-08: первая нота после тишины: `|e| ≤ 25 ¢` с первого voiced-кадра; 0 кадров, где высота взята из прошлой фразы (M7).
- SYN-09: при SNR 20 — p95 ≤ 50 ¢; при 10 — ≤ 100 ¢; при 0 — `INCONCLUSIVE` (критерий не задаётся).
- SYN-10: ложных voiced ≤ 1% кадров.
- SYN-11: нота 80 мс и длиннее — detected ≥ 90%; 40 мс — `INCONCLUSIVE`.
- SYN-12: реальный октавный прыжок распознан в пределах 2 кадров (≤ 43 мс).

### 3.2 Held-out (реальный фрагмент)

- **HELD-01:** второе окно golden `5568512..5663744` (i0 5438, nLocal 92) — в контейнер не упаковано; требуется отдельный excerpt PCM + reference (pYIN/аннотация). Ожидание: **не использовалось при настройке**; метрики считаются один раз, после фиксации параметров.
- **HELD-02 (опционально):** фрагмент, выбранный CEO по процедуре commitment (как H6 в Phase 3a): пул из N окон → SHA-256 обязательства → CEO выбирает k → только потом прогон.

### 3.3 Контрольные окна (известные ответы, из профиля 04 vs pYIN)

| ID | Окно | Ожидание гейта | Зачем |
|---|---|---|---|
| CTRL-01 | 212.20–212.37 (вниз, L 170 мс) | гейт **должен** пометить octave-down (FAIL-кейс для детектора) | контроль чувствительности: если гейт это не видит — гейт слеп |
| CTRL-02 | 223.66–223.70 (вниз, R 64 мс) | пометить octave-down (R) | контроль на коротких |
| CTRL-03 | 230.30–230.40 (вверх, L 106 мс) | пометить octave-up | контроль вверх |
| CTRL-04 | 222.26 / 225.93 (04 прав, 02 глитчит) | **не** помечать ошибкой | контроль ложных срабатываний |
| CTRL-05 | 117.08 (04 прав, pYIN вниз) | **не** помечать ошибкой 04 | контроль против ошибочного reference |

CTRL — не acceptance детектора; это проверка самого гейта (mutation-style: гейт обязан ловить известные ошибки и не ловить известные «не ошибки»).

---

## 4. Реестр тестов гейта

| ID | Что проверяет | Вход | Ожидание / критерий | Статус |
|---|---|---|---|---|
| **QG-F1-SYN-01..12** | синтетика §3.1 | generator WAV+JSON | §3.1 pre-registered | PLAN (не запускать) |
| **QG-F1-HELD-01/02** | held-out реальный | PCM excerpt + reference | без настройки на нём; метрики §2 | PLAN |
| **QG-F1-CTRL-01..05** | чувствительность гейта | golden excerpt + pYIN | CTRL-01..03 ловятся; CTRL-04/05 не ловятся | PLAN |
| **QG-F1-PROFILE-01** | baseline 04 vs pYIN на полной песне | golden layer-R/L + pyin-full-10ms | зафиксировать числа как baseline «до»: R 8.69% oct / L 4.90%; 310/85 событий; 70/35 ≥64 мс; 22/13 confident | **BASELINE (измерено 2026-12-15)** |
| **QG-F1-MED-01** | N-01: timestamp медианы YIN ↔ высота | unit на `yin-processor`/`median` + фикстура «5 разных высот» | доказать/опровергнуть, что высота принадлежит прошлому окну; величина сдвига | PLAN |
| **QG-F1-MED-02** | N-02: история медианы через тишину | фикстура SYN-08 | после тишины первая нота не наследует прошлую | PLAN |
| **QG-F1-MED-03** | N-03: `blockStartFrame` через разрыв | фикстура «вход пропал → вернулся» | блок не собирается из разорванных участков | PLAN |
| **QG-F1-STAB-01** | разрыв offline↔F1 | unit-прогон `stabilizeFrames` / `ensureF1Source` на `layer-R` vs `layer-L` | измерить, что именно меняет F1-путь (сглаживание/октавы); закрывает NOT-VERIFIABLE границу | PLAN (запуск — после GO) |
| **QG-F1-GOLDEN-2** | F1-путь в golden | следующий producer capture (если будет #3) | слои F1-пути (`ensureF1Source`→`buildF1Source`) рядом с R/C/L | PLAN (нужен GO/окно) |

---

## 5. Baseline «до» (зафиксировано 2026-12-15, `053f32f9…`)

Полная песня, стем `875b9275…`, 18 583 кадра 04 vs 39 647 pYIN, lag 0 мс:

| Метрика | R raw F1 | L final med7nc |
|---|---:|---:|
| median \|e\|, st | 0.060 | 0.20 (квантование) |
| p90 \|e\|, st | 11.86 | 3.20 |
| p95 \|e\|, st | 12.05 | 11.80 |
| clean < 0.5 st | 81.1% | 76.3% |
| octave-like (9.5–14.5 st) | **8.69%** (460↓ / 340↑) | **4.90%** (281↓ / 169↑) |
| gross > 2 st | 12.7% | 11.1% |
| octave events (≥2 кадров) | 310 | 85 |
| events ≥64 мс | 70 | 35 |
| events ≥64 мс + pYIN prob≥0.5 | 22 | 13 |
| voicing agreement | 82.8% | 82.9% |

**Спектрально подтверждённые ошибки 04 (3):** 212.20–212.37 вниз; 223.66–223.70 вниз; 230.30–230.40 вверх.
**Пересечение с 02:** 04 raw падает на октаву в 5 из 7 `02-GLITCH` (133.48, 187.66, 202.71, 202.85, 210.00), L — в 4; все 5 реальных скачков проходит.
**Кандидаты в `pYIN-GLITCH`:** 117.08 (04 прав по 02-MIDI, pYIN вниз) — не утверждено.

**Правило сравнения после фикса:** метрики считаются тем же скриптом на тех же входах (тот же стем, тот же pYIN, lag-поиск); «улучшение» = снижение octave-like rate и числа sustained-событий **без** роста gross non-octave и без падения coverage; цель — не «0 ошибок» (pYIN не истина), а измеримое снижение с проверкой на CTRL.

---

## 6. Процедура (как гейт будет запускаться — не сейчас)

1. OWNER/CEO утверждают §3–§4 и пороги; фиксация SHA этого документа.
2. Генератор синтетики пишется отдельным движением (007→operator, по GO), SHA фиксируется.
3. Прогон: Chrome-runner (как Phase 3a, HeadlessChrome/160) или Node для чистых функций (`QG-F1-MED-*`, `QG-F1-STAB-01`); артефакты — JSON на кейс по схеме 006 + SHA.
4. Валидатор гейта: отдельный скрипт считает §2 по JSON; сам проходит CTRL-01..05 (иначе гейт не считается рабочим).
5. Вердикт по каждому ID: PASS / PARTIAL / FAIL / INCONCLUSIVE / NOT-REACHABLE.
6. Только после этого — обсуждение фиксов детектора (отдельный GO, отдельный контракт, parity golden обновляется осознанно).

---

## 7. Чего НЕ трогать (границы)

- Пороги/`R2`/`QUANT_PORT`/`confFloor`/`med7nc`/`jumpCents=600` — не менять.
- `midiF`-математику (`69 + 12*log2(f0/440)`) — не менять.
- `F1_ALGORITHM_VERSION` и ключ persistent-кэша — не менять.
- Golden #1 и contract rev 3.4 (`d4876082…`) — не менять.
- Phase 3a parity R/C/L — не смешивать с quality-гейтом.
- Код/браузер/микрофон/runtime — не запускать без OWNER GO.

---

## 8. Открытые решения (нужны OWNER/CEO)

1. **Кто пишет генератор синтетики** и где он живёт (`team-m/reports/quality-gate/` gitignored или `tools/` в репо — второе меняет DIRTY и требует GO).
2. **Пороги** §3.1: принять как есть или ужесточить/ослабить (особенно SYN-07/05: «0 sustained» — строго; допустимо ли 1 событие ≤64 мс?).
3. **Held-out:** кто выбирает окно (CEO commitment как H6) и когда (нужен excerpt PCM вне golden #1).
4. **Размер корпуса:** 12 синтетических кейсов × 3 SNR + 2 held-out — достаточно для первого контура? (предлагаю да, расширять после первых данных).
5. **QG-F1-STAB-01:** разрешить unit-прогон `stabilizeFrames/ensureF1Source` на `layer-R` как первый шаг гейта (дешёвый, без браузера, закрывает разрыв offline↔F1).
6. **Связь с Phase 3b:** гейт — предпосылка к `pitch-core-v2` или параллельная ветка?

---

## 9. Артефакты

```text
этот файл: Downloads/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md
копия:     team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md (gitignored)
baseline:  Downloads/702_1-04-VS-SOURCE03-2026-12-15/ (REPORT 053f32f9…, summary f9923662…,
           04-octave-events.csv 63645908…, 02-events-vs-04.csv 1eb8c5f9…, spectral-adjudication.json 6aa1ab34…)
входы:     golden #1 layer-R/C/L (74dbf938… / 7558eb6f… / dd5e37e9…), golden excerpt PCM 65f4683c…,
           pyin-full-10ms.csv, 02-vs-audio-events.csv
```

**Статус:** DRAFT. Ничего не запускалось; ждёт ревью 007/CEO/OWNER.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-REVIEW-OPTIMUS-O01-O03-SWODNY-2026-12-15.md  | sha256=c6b49d3a2f4554d42546608087ed1e306ea68c1712e5b814c6679ed483f5df47 | chars=5817 =====

# 702_1 · REVIEW: OPTIMUS O-01..O-03 + SWODNY Phase 3a · 2026-12-15

**От:** 702_1 · **Кому:** 007, OWNER, CEO через OWNER
**Режим:** READ-ONLY, только чтение артефактов. Ничего не запускалось.
**Объекты:** `optimus/OPTIMUS-01..03` (2026-12-15), `phase3a-runner-2026-12-15/SWODNY-REPORT-2026-12-15.md` (`5151ae35…`).

---

## 1. SWODNY Phase 3a — что проверил лично

| Проверка | Результат |
|---|---|
| golden #1 layer-R/C/L SHA vs SHA256SUMS | совпали (`74dbf938…` / `7558eb6f…` / `dd5e37e9…`), stats `9a575965…`, excerpt PCM `65f4683c…`, envelope `0417a74f…` |
| golden #2 layers = golden #1 | совпали (SAME) |
| contract rev 3.4 SHA | `d4876082…`, 804 строки, совпадает с заявленным |
| golden META stem SHA | `875b9275…` = `vocals.mp3` 006 |
| runner-артефакты | **перехешировал, совпали:** chrome-runner-result `54560663…`, h6-result `d4695574…`, heldout-pool-REVEALED `ef56c77e…` (= commitment), HELDOUT-COMMITMENT `4877b125…`, RUNNER-REPORT `c8940351…`, runner-result `f7158a65…` |

**Вердикт 702_1:** доказательная база Phase 3a (P0–P3) выглядит цельной: golden #1 = capture #2 байт-в-байт, Chrome-runner exact ε=0, мутанты M1–M4 и held-out H6 killed, S1 закрыт rev 3.4. Финальный ACCEPT — слово CEO; я его не подменяю.
**Границы, которые нельзя терять:** P4 (качество высоты) OPEN — и именно его закрывает quality-гейт F1 (мой draft); `stats.det` полного стема из excerpt NOT-VERIFIABLE; `reactCommit`/`displayDelivery` NOT-VERIFIED; 2-е окно `5568512..5663744` — geometry only, не упаковано (это `QG-F1-HELD-01`); M4 — децимация, не реальный 16 kHz decode.

---

## 2. OPTIMUS-01 (карта Full) — сильное место

- Три поверхности разведены честно: `wholeSong` (вся партия в одну ширину), `practiceFullscreen` (окно следует за курсором, подпись «вся партия» врёт), dev-песочница. Это снимает главную двусмысленность «Full глючит».
- Найдено: `Sandbox702Layer` пишет `dataset.s702='on'` безусловно → **`clean=true` в обычной репетиции** (`PitchCanvas.tsx:748`), т.е. Reference может быть скрыт не только в песочнице. Это согласуется с T07 CR-01 (`reference-only`, Reference скрыт clean-режимом).
- Поток данных: F1 приоритетен, feed-offline подменяет только `data.ref`, `pull()` пересчитывает `applyReferenceLine` на каждую публикацию (60 мс). Согласуется с F-02/CLM-07 и моим профилем 04 (F1 = offline-путь).
- **Замечание по именам:** OPTIMUS использует `F-01/F-02/F-03` для поверхностей, а Chain A/B — `F-01..F-24` для находок (и `F-01` = perf-эпоха, `F-02` = feed). Это коллизия ID; в отчётах легко перепутать. Предлагаю в ссылках писать `O-F-01` (поверхность) / `AB-F-01` (находка) или явно `OPTIMUS F-01`.

---

## 3. OPTIMUS-02 (гипотезы) — план рабочий, есть нюансы

- H-01..H-10 сформулированы проверяемо (механизм → предсказание → метрика/порог → риск). Пороги (dirtyRatio>0.95, drawMs.p95>8 ms, fps<50, rafIntervalMs.p95>20 ms, longTaskMaxMs≥50 ms, line.elapsedMs≥2–5 ms) — разумные ориентиры, не измерение.
- Правильные поправки: `retargets`/`animRestarts` не наполняются при `viewport` (не читать их нули как факт); `perfDraw` — только `draw()`; `?s702=1` меняет отрисовку (clean) → отдельные прогоны.
- H-05 (`pull()` med7nc по всему стему каждые 60 мс) и H-06 (нет in-flight дедупликации `analyzeVocalsFrames`, два потребителя) — по коду подтверждаются (`useLivePitchFeed.ts:334-336`; `upcoming-notes.ts:888-891` — кэш проверяется/пишется в разных местах). Это же объясняет, почему в Phase 3a golden снят именно offline-путь.
- **Чего не хватает в O-02:** (а) явного сценария для **mini/compact** (OWNER говорит: mini работает лучше — сравнение compact vs whole/practice даст главный контраст, но compact не описан как отдельный S-сценарий с ожиданиями); (б) проверки, что `whole` рисует F1 (а не fallback) в момент замера — иначе H-03/H-04 смешиваются; (в) учёта, что `?perf` тег читается на импорте → смена тега = перезагрузка (это уже отмечено, хорошо).
- Связь с моим профилем: F1-контур в `whole` — это `L` (med7nc), и мои 3 спектральные ошибки (212.2, 223.66, 230.3) видны именно в `whole` как «октавные провалы». Это не performance, но при просмотре видео OWNER'а их легко принять за «глюк Full» — в отчёте OPTIMUS-04 их надо отделять: **V-эпизод детектора vs P-эпизод рендера**.

---

## 4. OPTIMUS-03 (видео-протокол) — хорошо, одно уточнение

- Требования (60 fps, весь экран, один файл = один сценарий, аннотация 5 строк) правильные; классификация P/V/D/C полезна.
- **Уточнение:** OWNER пишет «мини-Пич работает лучше, глючит Full» — значит нужны **две** записи в одинаковых условиях (COMPACT и FULL), иначе не с чем сравнить; в O-03 это опционально («если записи две»), а по сути — обязательно для контраста. Плюс в аннотации просить: какой именно Full (подпись в футере / кнопки W-L-B) — это закрывает Q-01.
- Технически: если OWNER записывает экран с 60 fps — ок; иначе лучше OBS/встроенная запись с 60 fps, иначе дрожь 30 fps маскирует V-эпизоды.

---

## 5. Что это даёт вместе

- **SWODNY** закрывает «правильно ли считается» (parity/детерминизм) → мой **quality-гейт** закрывает «правильно ли детектор» (P4) → **OPTIMUS** закрывает «почему тормозит/дёргается» (рендер/поток).
- Три контура не пересекаются по объекту и не должны смешиваться: parity ≠ quality ≠ performance.
- Мой следующий шаг по T1/T2 уже готов: `702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md`, `702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md`.

---

## 6. SHA

```text
OPTIMUS-01-FULL-MAP-2026-12-15.md                 (optimus/)
OPTIMUS-02-HYPOTHESES-AND-MEASUREMENT-2026-12-15.md
OPTIMUS-03-VIDEO-PROTOCOL-2026-12-15.md
SWODNY-REPORT-2026-12-15.md                       5151ae35…
contract rev 3.4                                  d4876082… (804 строки)
golden #1 layers                                  74dbf938… / 7558eb6f… / dd5e37e9…
```

**Статус:** READ-ONLY review. Ничего не запускалось, код не менялся.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md  | sha256=98d0967cad50dec7dbfae337e309c118aeb62b1f3b12a4e030c1bf08e8eb04ce | chars=9720 =====

# 702_1 · RUNTIME PASSIVE PROTOCOL · R2-03 / F-01 / F-05..F-07 · 2026-12-15

**От:** 702_1 · **Кому:** 007, 006 (исполнитель), OWNER (GO/окно)
**Статус:** **DRAFT · DOCUMENTATION ONLY.** Ничего не запускалось; код/конфиг/Git не менялись (HEAD `e0476d6`, DIRTY 455).
**Условие запуска:** после финального ACCEPT Phase 3a + отдельный OWNER GO на окно. До этого — протокол лежит, 006 на HOLD.
**Без T3.3 и без правок кода:** только существующие пассивные диагностики (`__pvizStore`, `__pvizFeed`, `__pvizBridgeRaw`, `__s702S2Log`).

---

## 0. Что проверяем (4 гипотезы, 6 сценариев)

| ID | Гипотеза (источник) | Что должно быть видно пассивно | Что НЕ видно пассивно (честно) |
|---|---|---|---|
| **R2-03** | `no_pitch`/`silence` без timestamp → чередование клоков → инверсия `tContent` → `isMonotonic(voice)` ложен → **отказ всей публикации** (`pitchviz.ts:63-66,127-135`; `PitchEngineV2Adapter.ts:302,304,413`) | `__pvizStore.getState().errors` непустой; `publishedAt` растёт, а `ref/voice` не обновляются; в `windowedVoice()` tContent идёт назад; в `__pvizBridgeRaw` растут счётчики отказов | точный момент `no_pitch` (виден только по последствиям в сторе) |
| **F-01** | DEV V2 эталон штампует `performance.now`, голос — ctx; бридж трактует всё как ctx (`PitchEngineV2Adapter.ts:279,299`; `PitchVizBridge.tsx:338`) | `__s702S2Log` `micCtx`/`mainCtx`/`deltaMs` (эпохи/контексты); `meta.clockMap` якоря; смещение ref-контура относительно транспорта | **величину epoch-сдвига пассивно не измерить** без эталонного времени: нужен либо T3.3, либо сравнение с known-time источником (F1/offline) |
| **F-05** | seek угадывается порогом 0.35 с, событие `seek-position-changed` не используется (`PitchVizBridge.tsx:462`; `PitchCanvas.tsx:347`) | после seek ≤0.35 с: `shownTime`/`time` не прыгают или прыгают частично; курсор и контур расходятся; после seek >0.35 с — reanchor | точная граница 0.35 с — только серией seek разной величины |
| **F-06** | пауза не замораживает штамп голоса; ctx растёт, кадры уходят правее курсора (`PitchVizBridge.tsx:472-476`) | на паузе: `windowedVoice()` max `tContent`/`timeSec` продолжает расти при неизменном `currentTime` транспорта | «правильный» штамп паузы — эталон вне пассивного наблюдения |
| **F-07** | rate-асимметрия: курсор компенсирует `playbackRate`, маппер кадров — нет (`PitchCanvas.tsx:355-356` vs `pitchviz.ts:116-118`) | при rate 0.8/1.2: наклон контура vs Δтранспорта (Δконтура/Δтранспорта ≠ rate) | фактический `playbackRate` из UI может быть не выставлен — фиксировать, если сценарий доступен |

---

## 1. Предусловия (фиксируются в отчёте)

- canonical tree `/home/nikit/projects/beLive`, HEAD/DIRTY и TREE-ID (как в CR-01: `PitchCanvas.tsx`, `RehearsalRail.tsx`, `pitchviz.ts`, `config.ts`, agent-файлы) — START = END.
- dev `http://localhost:3000/beLive/`, браузер HeadlessChrome (как Phase 3a) или Chrome OWNER; один трек (`trackId` + длительность), F1 готов (плашка исчезла).
- **Два режима (не смешивать):**
  - **A. Чистый** (без `?s702=1`): `__pvizBridgeRaw` и `__s702S2Log` доступны всегда; `__pvizStore`/`__pvizFeed` — **нет** (они под `?s702=1`, `useLivePitchFeed.ts:399`).
  - **B. Диагностический** (`?s702=1`): доступны `__pvizStore`/`__pvizFeed.probe()`; **помнить: `?s702=1` включает clean-режим отрисовки** (`PitchCanvas.tsx:748-756`) — на данные стора это не влияет, на картинку влияет; визуальные выводы из B не делать.
- `?perf=` не нужен (это другой контур — OPTIMUS); не включать одновременно.
- Микрофон: `getUserMedia` в headless — `NotAllowedError`; сценарии с mic — `NOT-REACHABLE` (не обходить).

---

## 2. Сэмплер (вставить в консоль; пассивно, только чтение)

```js
// 702_1 passive sampler v1 — READ-ONLY, no code changes, no hooks into app
window.__qg = { t0: performance.now(), rows: [] }
window.__qgTimer = setInterval(() => {
  const st = (window.__pvizStore && window.__pvizStore.getState) ? window.__pvizStore.getState() : null
  const raw = window.__pvizBridgeRaw
  const feed = window.__pvizFeed
  const tr = (window.__belive && window.__belive.transport) ? window.__belive.transport.currentTime : null
  const row = {
    t: +(performance.now() / 1000).toFixed(3),
    tr: tr === null ? null : +Number(tr).toFixed(3),
    store: st ? {
      errors: st.errors ? st.errors.slice(0, 4) : null,
      publishedAt: st.publishedAt,
      writer: st.meta ? st.meta.writer : null,
      sr: st.meta ? st.meta.sr : null,
      refLen: st.ref ? st.ref.length : 0,
      voiceLen: st.voice ? st.voice.length : 0,
      refLast: st.ref && st.ref.length ? st.ref[st.ref.length - 1].tContent : null,
      voiceLast: st.voice && st.voice.length ? st.voice[st.voice.length - 1].tContent : null,
      bridge: st.bridge || null,
    } : null,
    raw: raw ? { ref: raw.ref(), voice: raw.voice(), wRef: raw.windowedRef(), wVoice: raw.windowedVoice() } : null,
    feed: feed ? (() => { try { const p = feed.probe(); return { owner: p.owner, storeRef: p.storeRef, shownRef: p.shownRef, offline: p.offline, time: p.time, shownTime: p.shownTime, voice: p.voice, line: p.line } } catch (e) { return String(e) } })() : null,
    s2: window.__s702S2Log ? window.__s702S2Log.lines().slice(-3) : null,
  }
  window.__qg.rows.push(row)
}, 100)
// stop: clearInterval(window.__qgTimer); copy(JSON.stringify(window.__qg))
```

Примечания:
- Сэмплер только читает существующие геттеры; ничего не вызывает, кроме `probe()`/`ref()`/`voice()` (read-only).
- 100 мс — компромисс: publish идёт каждые 60 мс (`PitchVizBridge.tsx:35`), так что часть событий между сэмплами теряется; для R2-03 этого достаточно (эффект — залипание/ошибки, а не 1 кадр). Если нужен каждый publish — 30 мс (объём растёт).
- Экспорт: `copy(JSON.stringify(window.__qg))` → файл `Sx.json`, SHA-256, в отчёт.

---

## 3. Сценарии (6)

| ID | Сценарий | Длительность | Что пишем | Признак / критерий |
|---|---|---|---|---|
| **P1** | Полное воспроизведение (Play с 0 или с 10 с), `?s702=1` | 60 с | sampler 100 мс | baseline: `errors` пусто; `publishedAt` растёт; `voiceLast` растёт монотонно; `offline.frames` > 0 |
| **P2** | Пауза → resume (Play 10 с → Pause 10 с → Play 10 с) | 30 с | sampler | F-06: на паузе `voiceLast`/`voice` max растёт при `tr` = const; после resume — скачок/сдвиг |
| **P3** | Seek +: 3 перехода вперёд (малый ≤0.35 с, средний ~1 с, большой ~10 с) | 30 с | sampler + `tr` до/после | F-05: после малого seek `shownTime`/`time` не следуют за `tr`; после большого — reanchor; фиксируем порог, где поведение меняется |
| **P4** | Seek −: 3 перехода назад (0.3 с / 1 с / 10 с) | 30 с | sampler | F-05 + F-13 (trim): рост буфера/длина `windowedVoice` после backward-seek (косвенно — `voiceLen` не уменьшается) |
| **P5** | Тишина / `no_pitch` в стеме: участок без вокала (найти по F1-контуру: gap ≥ 1 с), Play через него | 20–30 с | sampler | **R2-03:** после серии `no_pitch` — `errors` непустой (текст про монотонность) и/или `publishedAt` растёт при неизменных `refLen/voiceLen`; `voiceLast` уменьшается |
| **P6** | Rate ≠ 1: если UI доступен — 0.8 и 1.2 на 15 с; если нет — `NOT-REACHABLE` | 15 с × 2 | sampler | F-07: наклон `voice`/`shownTime` vs `tr`: Δконтура/Δтранспорта ≠ rate; зафиксировать фактический rate из UI |
| **P7** | Смена трека (если доступно) | 30 с | sampler | F-04/RC-05: после смены `writer`/`errors`/`publishedAt` — не остаётся ли старый payload (stale) |

> P1–P5 обязательны; P6/P7 — если UI позволяет, иначе `NOT-REACHABLE` с причиной.

---

## 4. Как читать (правила вердикта)

1. **R2-03 = CONFIRMED**, если хотя бы в одном сэмпле после серии `no_pitch`:
   `errors.length > 0` **и** текст ошибки про монотонность (`isMonotonic`/`voice`), **или** `voiceLast` уменьшился без seek, **или** `publishedAt` растёт ≥3 сэмпла подряд при неизменных `refLen`/`voiceLen`.
   `INCONCLUSIVE`, если `errors` пусто, но `voiceLast` немонотонен (могло не дойти до валидации).
   `FAIL` (гипотеза не подтвердилась на этом треке), если за P1+P5 ни одного признака.
2. **F-05 = CONFIRMED**, если после seek ≤0.35 с `shownTime.maxSec`/`time.maxSec` отстаёт от `tr` более чем на 0.5 с и не догоняет за 2 с; порог фиксируется по серии P3.
3. **F-06 = CONFIRMED**, если на паузе `voiceLast`/`voice.maxSec` растёт ≥0.5 с за 5 с при `tr` const.
4. **F-07 = CONFIRMED**, если при rate 0.8/1.2 наклон контура отличается от rate более чем на 10% на окне 5 с без reanchor.
5. **F-01** пассивно: `__s702S2Log` `deltaMs`/`micCtx`/`mainCtx` — фиксируем факты (контексты/эпохи); величина сдвига — **NOT-VERIFIABLE этим протоколом**, отмечать явно.
6. Отсутствие `errors` **не** доказывает отсутствие R2-03 (валидатор мог не сработать из-за клампа/отбрасывания не-pitch кадров) — писать `FAIL` только с этой оговоркой.
7. Один сценарий = один JSON по схеме 006 + SHA; `verdict`, `limitations`, `consoleErrors`/`networkErrors` — отдельно.

---

## 5. Что НЕ делает этот протокол

- Не инструментирует код, не ставит хуки, не меняет `?perf=` API.
- Не даёт per-frame трассу 12 полей (это T3.3, отдельный GO).
- Не измеряет epoch-offset F-01 (нужен T3.3 или known-time источник).
- Не проверяет визуал (это CR-01/006 visual; clean-режим в B искажает картинку).
- Не запускается до ACCEPT Phase 3a + OWNER GO; исполнитель — 006, 702_1 — автор протокола и верификация JSON.

---

## 6. Артефакты

```text
этот файл: Downloads/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md
копия:     team-m/reports/quality-gate/702_1-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md (gitignored)
связанные: 007-702_1-REPLY-04VS03-2026-12-15.md (91763b7c…); 006-PITCHLINE-EVIDENCE-SCHEMA-v0.1.md;
           CONTROLLED-RUN-01-REPORT (744f3ad4…); OPTIMUS-01/02 (диагностические глобалы, clean-режим)
```

**Статус:** DRAFT. Ждёт согласования с 006 (поля/сценарии) и окна OWNER после ACCEPT Phase 3a.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/CAPTURE-2-REPORT.md  | sha256=9f87496e210df1df109bb90226e9c357d76530fd33fd64ede3257c6c124ade1d | chars=4958 =====

# PHASE 3a · PRODUCER CAPTURE #2 (§4 D) · 2026-12-15 · producer 007

**Цель:** §4 D contract rev 3.3 — ≥2 producer captures в одном коде/браузере/runtime → SHA слоёв identical
(repeatability; не независимость). Golden #1 не изменялся.
**Время:** 2026-12-15 ~10:47–10:48 MSK.
**Канон:** `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `e0476d6` · **DIRTY 455** ·
modules 11/11 = golden META; dev `http://localhost:3000/beLive/`; browser **HeadlessChrome/160.0.0.0** (Playwright MCP),
viewport 1280×720 DPR 1.
**Вход:** тот же стем `Metallica - The Unforgiven II_vocals.mp3` SHA-256 `875b9275…` (zip-пакет
`.playwright-mcp/uploads/Metallica - The Unforgiven II.zip` → guest DEV IDB `TextAppDB_DEV.tracks`, track id `1797320042798`);
dev helper `?rehearseTrack=1797320042798`; Play нажат для запуска bridge (V3/audio ctx); mic permission выдано
(кадры микрофона в слои не входят).
**Golden #1:** не изменялся (`team-m/reports/phase3a-golden-2026-12-15/`).

## Метод (CDP breakpoints, фактический вызов, не literal-port)
Отдельная новая страница Playwright MCP (та же сборка Chrome 160), CDP Debugger; те же точки/условия, что в capture #1:
- **B0** `frameStream` (`upcoming-notes.ts` served 397 / CDP 396; cond `opts.chunkSec===0.25`) → `opts`, `sampleRate`, `pcm.length`;
  caller `analyzeVocalsFrames` → `dec.pcm.length`, `dec.sampleRate`, byteOffset/byteLength.
- **B1** `toOfflineFrames` (`useLivePitchFeed.ts` served 26 / CDP 25) → `rows` (R actual).
- **B2** `applyReferenceLine` return (`reference-line-feed.ts` served 100 / CDP 99; cond `sr===1000 && frames.length>10000`) → `out`, `stats`.
- **B3** `pull` → `setData` (`useLivePitchFeed.ts` served 369 / CDP 368; cond `baseSr===1000 && base.length>10000`) → `base` (C), `line.frames` (L), `line.stats`.

Артефакт захвата: `capture.js` (Playwright run-code; пишет raw-дампы через локальный приёмник), `canon.mjs`
(канонизация raw → layer NDJSON, правилась по формату golden #1 и сошлась с ним байт-в-байт).

## Факты захвата #2
| Пункт | Значение |
|---|---|
| B0 opts / sampleRate / pcmLen | `{chunkSec:0.25}` / `48000` / `19 030 150` |
| B0 caller dec | decSr `48000`, byteOffset `0`, byteLength `76 120 600` |
| B1 rows | `18 583`; first `0.021333333333333333`; last `396.43733333333336` |
| B2 out / stats | `18 583` frames; stats: framesIn 18583, voicedIn 11355, voicedOut 11315, gaps 40, jumpsBefore 1943, jumpsAfter 186, rejected 0, source med7nc |
| B3 baseLen / lineLen / baseSr / isOffline | `18583` / `18583` / `1000` / `true` |
| B2 out vs B3 line.frames | byte-identical (`lEq=true`) |
| stats B2 vs B3 | равны (без недетерминированных `elapsedMs`/`appliedAt`) |

## Сравнение capture #1 ↔ capture #2 (SHA-256)
| Артефакт | capture #1 (golden) | capture #2 | Вердикт |
|---|---|---|---|
| raw R (rows JSON) | `9fcb9f569bc845ce…` | `9fcb9f569bc845ce…` | **SAME** |
| raw C (base frames JSON) | `d76bc470337e9727…` | `d76bc470337e9727…` | **SAME** |
| raw L (line.frames JSON) | `b6a71ed02e64b333…` | `b6a71ed02e64b333…` | **SAME** |
| **layer-R.ndjson** | `74dbf93827502f8b…` | `74dbf93827502f8b…` | **SAME** |
| **layer-C.ndjson** | `7558eb6fe188f421…` | `7558eb6fe188f421…` | **SAME** |
| **layer-L.ndjson** | `dd5e37e933a38024…` | `dd5e37e933a38024…` | **SAME** |
| **layer-L-stats.det.json** | `9a5759654b916420…` | `9a5759654b916420…` | **SAME** |
| B2 out vs L (#2) | — | `b6a71ed02e64b333…` = L | SAME |

Полные SHA — в `SHA256SUMS.txt` и `capture2-result.json`.

## Вердикт (§4 D repeatability)
**PASS.** Два захвата producer в одном фиксированном runtime дали **байт-идентичные канонические слои R/C/L**
(SHA совпали), идентичные raw-массивы и идентичный `stats.det` (без недетерминированных полей). `golden #1`
не изменялся.

## Границы / честные оговорки
- `pcm.sha256` в capture #2 не пересчитывался (полный 76 MB PCM не дампился; B0 подтвердил `pcmLen`, `decSr`,
  `opts`, byte range; raw `rows` (R) и все слои совпали байт-в-байт → вход идентичен по выходам).
- Недетерминированные поля `stats.elapsedMs`/`appliedAt` различаются — по контракту исключены из `stats.det` и хешей.
- `offlineKey` содержит session-specific blob URL (`none|blob:…`) — не входит в слои/хеши.
- Mic permission выдавался; mic-кадры в слои не входят. `reactCommit`/`displayDelivery` — NOT-VERIFIED (без изменений).
- `src/`, конфиги, Git не менялись; DIRTY 455; отчёты — в `team-m/reports/phase3a-golden2-2026-12-15/` (gitignored).
- В браузерном контексте появилась guest-запись трека в `TextAppDB_DEV` (DEV IDB, не репо/golden #1) — на TREE-ID не влияет.

## Артефакты (`team-m/reports/phase3a-golden2-2026-12-15/`)
- `layer-R.ndjson`, `layer-C.ndjson`, `layer-L.ndjson`, `layer-L-stats.det.json`
- `raw/R.json`, `raw/C.json`, `raw/L.json`, `raw/B2-out.json`, `raw/B2-stats.json`, `raw/B0-meta.json`,
  `raw/B0-caller.json`, `raw/B1-meta.json`, `raw/B3-meta.json`
- `capture.js`, `canon.mjs`, `capture2-result.json`, `SHA256SUMS.txt`, этот отчёт.

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md  | sha256=d2017de3f34269304526c2f355c33ea4555daf5347b5c4b039e7c24d94a602ec | chars=25979 =====

# 702_1 · CHAIN A/B · RESULTS REGISTER & RETRO · 2026-12-15

**Кому:** OWNER (Никита) · **Копия:** CEO (GPT_11) через OWNER, 007
**От:** 702_1 · **По заданию:** `team-m/reports/702_1-CHAIN-AB-RETRO-PROMPT-2026-12-15.md` (`4add255c…`)
**Режим:** READ-ONLY. Код/конфиг/Git не менялись, агенты не запускались, runtime не запускался.
**Объект:** Chain A/B = 001/002 на `opencode-go/qwen4-max`, 009 на `openai/gpt-6.3-astra`, 14.12.2026:
Stage 0 (+A2), Run A static supplement, Run B protocol, Astra dossier (Phase B).
**Не объект:** поздняя цепочка 001→002→001→009 на `deepseek-v4.1-flash` (Path A / `pitch-core-v2`) — не смешивается.
**Правило:** факт = прочитанный файл/SHA; память доказательством не считается; не установлено → так и пишу.

---

## 0. Вердикт одной строкой

**Пригодились — ЧАСТИЧНО.** Chain A/B дала то, чего не дал бы один проход 007/006/702_1: **систематический статический аудит временного контракта с ID, file:line и состязательной проверкой**, включая 3 находки, которые до неё в команде не звучали (R2-03/RC-02, N-01, N-02/N-03). Но: **ни одна находка не была исправлена в коде**, большинство не дошло до runtime-проверки, часть была переоткрыта позже под новыми именами, а одна (INV-05) была отменена продуктовым решением OWNER. Цепочка дала **карту рисков и словарь ID**, но не дала ни одного измеренного факта о качестве PitchLine.

---

## Q1. Реестр Chain A/B (канонический свод)

Статусы: **STATIC-CONFIRMED** (код/файл прочитан), **MECHANISM** (механизм подтверждён, эффект нет), **RUNTIME-REQUIRED**, **HYPOTHESIS**, **REJECTED**, **CLOSED-RUNTIME** (закрыт наблюдением), **SUPERSEDED** (отменён более поздним решением).
Источники: S0 = `stage-0-2026-12-14/` (`STAGE-0-CLAIM-REGISTER.md` `cdb5b6c1…`, `STAGE-0-FINDINGS-REGISTRY.md` `e5bd0c89…`, `STAGE-0-FINAL-VERDICT.md` `5c6b5da3…`); A2 = `stage-0-2026-12-14/a2/A2-EVIDENCE-AUDIT.md` `41f13f7b…`; RA = `run-a-static-supplement-2026-12-14/RUN-A-CLAIM-REGISTER.md` `804d33e6…`; RB = `run-b-browser-qa-2026-12-14/RUN-B-MANIFEST.md` `ede0fdcf…`; AB = `astra-dossier-2026-12-14/ASTRA-009-RESPONSE-RAW-2026-12-14.md` `7291cf7a…`.

### A. Время: эпохи, латентность, семантика момента

| ID | Суть | Источник | Статус | Значение для продукта |
|---|---|---|---|---|
| F-01 / CLM-01..04 / R2-02 / U1-U2 | DEV V2 эталон штампует `performance.now`, голос — ctx-сэмплы; Bridge трактует всё как ctx-время, perf→ctx конверсии нет | S0 F-01; A2 U1-U2 (`PitchEngineV2Adapter.ts:277-279,299`; `PitchVizBridge.tsx:338`; `pitchviz.ts:116-118`); AB SF-01/02 | STATIC-CONFIRMED (механизм) · величина RUNTIME-REQUIRED | КРИТИЧНО: эталон может быть сдвинут на epochDelta; видимые скачки этим **не доказаны** (A2: `VISIBLE PITCHLINE JUMPS CAUSED BY THIS: NOT-PROVEN`) |
| A2 main | `DEV: DIFFERENT EPOCH · PROD: NOT-DETERMINABLE` | A2 §2; `A2-002-CHALLENGE.md` `578b241a…` (NOT-OPPOSED) | STATIC-CONFIRMED (DEV) | Развилка: в DEV perf-эпоха эталона не сливается с ctx-эпохой голоса одной функцией `ctxTimeToTransportSec` |
| U3 / U4 / U5 / U6 | Mic-V2: ctx-центр из worklet; PROD V1: `timestamp=ctx.currentTime`, latency=0; один mainCtx; latencySec=output+input симметрично для ref и voice | A2 U3-U6; RA R2-05, R2-08, R2-11 | STATIC-CONFIRMED (точка применения latency — NOT-DETERMINABLE на тот момент) | PROD-ветка не проверена статикой до конца (worklet-поле timestamp) |
| R2-03 / RC-02 | `no_pitch`/`silence` у V2 **без timestamp** → Bridge берёт `ac.currentTime`; в одном буфере чередуются два клока; при `commit>hop` (⇔ `lag≥1` при `hop=F`) возможна инверсия `tContent` → `isMonotonic` ложен → **отказ всей публикации** → контур голоса замирает до 600 с | RA R2-03 (`PitchEngineV2Adapter.ts:302-304,413`; `PitchVizBridge.tsx:338`; `pitchviz.ts:63-66,127-135`; `BUFFER_MS` 600 с); `RUN-A-WAVE1-001-PASS1.md` (config: F=2048, lag=3 → условие `F/2+(lag−1)H>0` истинно при любом H) | MECHANISM · триггер подтверждён config · эффект RUNTIME-REQUIRED | **Сильнейшая находка цепочки.** В текущем дереве механизм на месте (`Adapter:302,304,413` — emit без timestamp) |
| A9 / R2-23 / RC-17 | `162.540 мс` арифметически воспроизводится как `7168/44100` (`=F/2+lag·H`) | RA A9.1; `RUN-A-001-RECONCILIATION.md` RC-17; `WAVE1-ERRATA.md` | CONFIRMED (арифметика) · атрибуция NOT-DETERMINABLE | AB: **ОТКЛОНЕНО** как доказательство отсутствия двойной компенсации |
| N-01 / F1-DET-01 | Медиана YIN (окно 5) публикует timestamp текущего блока, а высота может принадлежать прошлому наблюдению (≈85–93 мс при 48/44.1k) | AB N-01 (`yin-processor.js:39-43,155-171,197-209`) | STATIC-CONFIRMED · величина RUNTIME-REQUIRED | Прямо бьёт по цели «меньше октавных ошибок»: формально корректный timestamp с чужой высотой |
| N-02 | Медианный буфер YIN переживает тишину/`no_pitch` → новая фраза оценивается вместе с прошлой | AB N-02 (`yin-processor.js:64-70,102-105,132-134`) | STATIC-CONFIRMED | Альтернативный механизм ложного скачка на атаке |
| N-03 | PCM-процессор не сбрасывает `_filled/_blockStartFrame` при пропаже входа → блок из двух разорванных участков | AB N-03 (`pcm-capture.processor.js:18-40`) | STATIC-CONFIRMED | Проверять разрывы `blockStartFrame`, не только `blockIndex` |
| N-04 | `validatePublish` не проверяет `meta.sr == meta.clockMap.sr` | AB N-04 (`pitchviz.ts:143-163,345-357`) | STATIC-CONFIRMED | В связке с F-02 усиливает ложное происхождение |
| N-07 | `tContent/sr` ≠ контрактной формуле при ненулевых `tContent0/offsetSec` | AB N-07 (`pitchviz.ts:143-163`) | STATIC-CONFIRMED (матем.) · INSUFFICIENT как активный дефект | Независимый от perf/ctx кандидат на ошибку позиционирования |

### B. Reference, provenance, писатели

| ID | Суть | Источник | Статус | Значение |
|---|---|---|---|---|
| F-02 / CLM-07 / R2-12 / RC-04 | `useLivePitchFeed` подменяет ref offline-кадрами, наследуя `meta` бриджа (`stemSha`, `analyzerSha`) при `sr=1000`, `jumpCents=600` | S0 F-02; RA R2-12/RC-04; **уточнено 14.12**: `VISUAL-REGRESSION-ROOTCAUSE-2026-12-14.md:54-56` | STATIC-CONFIRMED (подмена + ложный provenance) · **эффект «на экране не тот контур» сужен**: F1 приходит отдельным пропом и не перебивается feed'ом | Provenance лжёт всегда, когда offline-контур есть; в текущем дереве `useLivePitchFeed.ts:334-348` не менялся |
| F-03 / CLM-09 / R2-19 / RC-06 | Внутри feed два писателя `setData`; `tick()` без `bridgeOwns()`; stem-ветвь тоже уязвима | S0 F-03; RA R2-19/RC-06 | STATIC-CONFIRMED (гард отсутствует) · частота RUNTIME-REQUIRED | Last-write-wins, возможная осцилляция контура |
| F-04 / CLM-10 / R2-17 / RC-05 | Cleanup бриджа не публикует финальный статус; `meta.writer='bridge'` переживает размонтирование; `'off'` не эмитится | S0 F-04; RA RC-05 (`PitchVizBridge.tsx:479-494`) | STATIC-CONFIRMED | Stale payload живёт как live; при `pub=null` — неограниченно |
| F-14 / CLM-11 | Три источника «now»: транспорт-глобал, стор, `__belive.currentTime` | S0 F-14; S0 CLM-11 | STATIC-CONFIRMED · расхождение NOT-TESTED · **НЕ РЕШЕНО** в Stage 0 | Курсор и якорь кадров могут считаться от разных часов |
| F-08 / CLM-18 / R2-18 | `publishRef`/`publishVoice` пишут мимо `validatePublish` и монотонности | S0 F-08; S0 CLM-18 | STATIC-CONFIRMED (латентно, сейчас зовут только тесты) | Дыра API |
| F-09 / CLM-19 | `filterByGeneration` пропускает кадры без `generation` | S0 F-09; S0 CLM-19 | STATIC-CONFIRMED | Немаркированный кадр проходит |
| F-12 / D3a-c | F1 IDB проверяет самосогласованность, не истинность; provenance опциональна; `F1_ALGORITHM_VERSION` — ручной литерал без гейта | S0 F-12, D3a-c (`f1-persistent-cache.ts:53-90`; `f1-source.ts:13-14,36-37`) | STATIC-CONFIRMED · инцидент LOW | Необратимая контаминация кэша |
| F-17..F-24 | Методология/конфиг: устаревшие модели в `.opencode/agent/*.md`; permissions в V1-синтаксисе; лимит 40 строк у 001; 009 не может проверить SHA/HEAD (bash deny); blind держался конструкцией промпта; устаревшая строка о frozen в `007.md:47`; frozen-guard CI не проверяем локально; тарифы Astra не сверены | S0 F-17..F-24 | STATIC-CONFIRMED (факты) · поведение NOT-VERIFIED | Прямо ограничило качество Phase B (document-level, не code-verification) |

### C. Seek / pause / rate / generation / store

| ID | Суть | Источник | Статус | Значение |
|---|---|---|---|---|
| F-05 / CLM-12..13 | Seek угадывается порогом 0.35 с вместо события `seek-position-changed`; курсор снапается по 0.25 с | S0 F-05 (`V3StatePublisher.ts:85-97`; `PitchVizBridge.tsx:462`; `PitchCanvas.tsx:347`) | STATIC-CONFIRMED · runtime NOT-TESTED (CR-01: seek NOT-REACHABLE) | Малые seek теряются; курсор и контур расходятся |
| F-06 / CLM-15 / R2-15 / RC-08 | Пауза не замораживает штамп голоса; на resume generation стирает спетое; 002 усилил: постоянный сдвиг `D·H/sr` | S0 F-06; RA RC-08 | STATIC-CONFIRMED · runtime RUNTIME-REQUIRED | Дрейф на паузе |
| F-07 / D2a / Z1 | Rate-асимметрия: курсор компенсирует `playbackRate`, маппер кадров — нет | S0 F-07 (`PitchCanvas.tsx:355-356` vs `pitchviz.ts:116-118`) | STATIC-CONFIRMED · NOT-TESTED | Дрейф при rate≠1; AB: ошибка `(1−r)·Δc` |
| F-13 / CLM-16 | Трим буфера не работает после backward-seek (режет по `t1−head>600 с`) | S0 F-13 (`PitchVizBridge.tsx:45-49`) | Логика VERIFIED · runtime NOT-TESTED | Рост памяти при повторных seek |
| F-15 | Тик стора ≤20 Гц, не 60 Гц, как заявлено комментарием | S0 F-15 (`V3StatePublisher.ts:10-11,160,220-222`) | STATIC-CONFIRMED | Точность `now`/порогов; AB: 20 Гц стора ≠ 20 Гц визуала |
| F-16 / D1a | `requireMeta` молча ставит `sr=44100` | S0 F-16, D1a (`contract.ts:112`) | STATIC-CONFIRMED | Класс инцидента B1; в текущем дереве **на месте** (`contract.ts:112`) |
| CLM-14 / U1 | Ложный seek при rate≥1.5 в скрытой вкладке; 001 уточнил: поток усекается, не пустеет; порог `rate>1.4` | S0 CLM-14/U1 | ОСПОРЕНО частично | Осталось нерешённым |
| F-10 / CLM-20 / U3 | Фокус-пин при уже играющем Play не снимается (deps `[isPlaying]`) | S0 F-10; `PITCH-BROWSER-QA-2026-12-14.md` сц.7 | HYPOTHESIS → **CLOSED-RUNTIME**: Browser QA 14.12 показал pin → Play → `false`, кнопка исчезает | Единственная находка, закрытая наблюдением; дефектом не подтвердилась |

### D. Контур, швы, отрисовка

| ID | Суть | Источник | Статус | Значение |
|---|---|---|---|---|
| F-11 / CLM-21 | F1 в split рисуется на полную высоту поверх голосовой полосы | S0 F-11 (`PitchCanvas.tsx:1165-1167,1466-1468`; сейчас `paintF1Reference` :731,:1169,:1474) | STATIC-CONFIRMED | Актуально только для явного `?pvizSplit`; default-режим изменён 14.12 |
| N-05 | Текст M2 фиксирует `conf<0.45`, а `maskStats()` принимает произвольный `confCut` | AB N-05 (`pitchviz.ts:70-73,182-195`) | STATIC-CONFIRMED | Доказанный дефект согласованности при нестандартном аргументе |
| N-06 | Заключительный одиночный шов теряется (`last−openAt=0`) | AB N-06 (`pitchviz.ts:260-275`) | STATIC-CONFIRMED | Потеря шва на правой границе |
| CLM-25 | Мёртвая ветка `anchorWindow` 0.18 | S0 CLM-25 (`notes.ts:110-122`; `PitchCanvas.tsx:445`) | STATIC-CONFIRMED (заметка) | Мёртвый код |
| CLM-24 / INV-05 | `shared` достижим только при `temporalCompatibility==='VERIFIED'`; `RehearsalRail.tsx:417` держит `PROVISIONAL` | S0 CLM-24; A2/M3 | **SUPERSEDED** 14.12: OWNER-решение «одна область по умолчанию»; visual fix → `splitExplicit===true ? 'split' : 'shared'` (`RehearsalRail.tsx:45`), `presentationMode ?? 'shared'` (`PitchCanvas.tsx:739`) | Прежний инвариант MTA §5 отменён продуктовым решением, а не багом |

### E. Чего в Chain A/B НЕ было (важно для честности)

- **clean-режим песочницы** (`refInvisible = clean && !r3Ref`, `PitchCanvas.tsx:755`) и его роль в исчезновении синей Reference — найден 14.12 Browser QA / root-cause, не цепочкой.
- **Инверсия палитры** `ref:#FFB020 / voice:#60A5FA` и оранжевый F1 (`PitchCanvas.tsx:79,1242-1259`) — найдена root-cause 14.12, не цепочкой.
- **mini-PitchLine** в чате Билли — цепочка его не искала; 14.12: `NOT-VERIFIABLE` (отдельного компонента нет).
- **Октавные ошибки как метрика** — не измерялись ни разу (`RE-CENTER` B1: 005-A/B STALE).

### F. Сводные числа цепочки

- Stage 0: 53 записи (15+25+13); ПРИНЯТО/ПОДТВЕРЖДЕНО 34 · ОСПОРЕНО 3 · НЕ РЕШЕНО 8 · ЗАЩИЩЕНО 8. F-01…F-24 (16 архитектурных: 2 CRITICAL, 5 HIGH, 8 MEDIUM, 1 LOW; 8 конфиг/метод).
- A2: 6/6 U1–U6 → CONFIRMED (с оговорками); 4 подпункта NOT-DETERMINABLE; 4 REQUEST-файла не открыты.
- Run A: 63 записи (22+23+18): CONFIRMED 34 · NOT-DETERMINABLE 9 · RUNTIME-REQUIRED/HYPOTHESIS 7 · принято/защищено/усилено 13 · REJECTED 0.
- Run B: `RUN B PROTOCOL READY · RUNTIME NOT RUN`; `PITCH-BROWSER-QA-2026-12-14.md` `dda63e88…`: PASS 3 / FAIL 0 / NOT-REACHABLE 9.
- Astra Phase B: SF-01..SF-05, N-01..N-07, вердикт РЕШЕНО / ОТЛОЖЕНО / ОТКЛОНЕНО.

### G. Расхождения статусов между документами и итоговый статус 702_1

| Расхождение | Что говорят документы | Итог 702_1 |
|---|---|---|
| DEV different epoch | A2: CONFIRMED; Astra SF-02: **INSUFFICIENT** «из первичных файлов не следует» | Не противоречие: у Astra в пакете не было адаптера/бриджа (SF-02 MISSING: adapter, factory, Bridge). Механизм подтверждён 001/002 по whitelist (U1/U2, `A2-002-CHALLENGE` NOT-OPPOSED). **Итог: STATIC-CONFIRMED, величина RUNTIME-REQUIRED** |
| F-02 «подменяет ref» | S0/RA: «пользователь видит не тот контур»; root-cause 14.12: F1 приходит отдельным пропом и feed'ом не перебивается | **Итог: подмена и ложный provenance — CONFIRMED; «на экране не тот контур» — сужено (только ветка без F1)** |
| F-10 pin | S0: HYPOTHESIS-дефект; Browser QA: PASS | **Итог: CLOSED-RUNTIME, не дефект** |
| CLM-24 / INV-05 | S0: «держится»; 14.12: resolver отдаёт `shared` и при PROVISIONAL | **Итог: SUPERSEDED решением OWNER** |
| 162.540 | RA: арифметика CONFIRMED; AB: ОТКЛОНЕНО как доказательство | **Итог: арифметика верна, доказательной силы о кратности нет** |
| R2-03 | RA: MECHANISM · RUNTIME-REQUIRED; config на момент Run A не читался | **Итог: механизм CONFIRMED; триггер `lag≥1` подтверждён config (F=2048, lag=3 — WAVE1); эффект RUNTIME-REQUIRED** |

---

## Q2. Adoption trace (что реально вошло в работу 14–15.12)

| Находка / класс | Куда вошла | Статус | Доказательство |
|---|---|---|---|
| F-01/F-02/F-05/F-06/F-07/F-11/F-14 | `PITCHLINE-SOURCE-INVENTORY-REV01-2026-12-14.md` (строки 133–153) | **adopted** (как вход) | `21f562d4…`: `F1-DET-01`, `CON-01`, `REF-01..03`, `F-06`, `F-07` |
| Классы A–E → 7 бакетов (B1–B7) + тесты PT-01…PT-08 | `RE-CENTER-CONFIRMATION-PACKAGE-2026-12-14.md` §4–§6 | **adopted** (переименовано в `F1-DET-*`, `REF-*`, `CON-*`, `PERF-*`, `NOW-*`, `VPM-*`) | `43299de0…`; 20 упоминаний новых ID |
| F-02 (наследование `meta`/`stemSha`, `sr=1000`, `jumpCents=600`) | `VISUAL-REGRESSION-ROOTCAUSE-2026-12-14.md:54-56` | **adopted / misattributed** — механизм воспроизведён как новый вывод 007, без ссылки на F-02/CLM-07 | `d20e9384…` |
| F-01 (perf-эпоха DEV V2) | Тот же root-cause, §«NOT-VERIFIABLE»; `OPTIMUS-01` §2.1 | **partial**: упомянут как ограничение, не как причина визуала | `OPTIMUS-01` не ссылается на F-01 по ID |
| N-01 / F1-DET-01 (медиана YIN) | `INVENTORY-REV01:133`, `RE-CENTER` B1 | **partial → lost для реализации**: в Phase 3a contract (`d4876082…`) и golden нет; median там — про `refFramesToPoints` (окно 7 voiced), не про YIN | grep по rev 3.4: медиана только display-уровня |
| R2-03 / RC-02 (инверсия `tContent` → отказ публикации) | Ни в одном документе 14.12–15.12 после Run A не всплывает | **lost** (не в Inventory, не в RE-CENTER, не в contract) | grep по `team-m/reports` вне run-a/stage-0/astra — 0 вхождений `R2-03` |
| N-02 / N-03 / N-04 / N-05 / N-06 / N-07 | Только `INVENTORY`/`RE-CENTER` частично (`CON-03`, `CON-04` = N-06/N-07) | **partial** (зафиксированы, не назначены к проверке) | `INVENTORY-REV01:137-153` |
| F-05/F-06/F-07 (seek/pause/rate) | `CR-01` (`CONTROLLED-RUN-01-REPORT`, `744f3ad4…`): seek NOT-REACHABLE, rate PARTIAL, play/pause PASS | **partial**: runtime-прогон сделан, но эти три не закрыты | CR-01 таблица T03 |
| F-10 (pin) | `PITCH-BROWSER-QA-2026-12-14.md` сц.7 | **adopted → closed** | `dda63e88…` |
| F-11 (F1 full height в split) | default-режим изменён на `shared`; в explicit `?pvizSplit` остаётся | **partial / superseded-by-default** | `RehearsalRail.tsx:45`, `PitchCanvas.tsx:739` |
| CLM-24 / INV-05 | Отменён visual fix 14.12 | **superseded** | `RehearsalRail.tsx:45`; operator-007 отчёт |
| F-12/F-16 (кэш, `sr=44100`) | `OPTIMUS-01` фиксирует F1-путь, но не F-12/F-16 | **lost** | `contract.ts:112` без изменений |
| F-17 (дрейф моделей) | Проявился снова: handoff 15.12 фиксирует 001/002/009 = `deepseek-v4.1-flash`, 007 = `subq-savant` | **recurred** | `HANDOFF-CURRENT.md` §8 |
| F-20 (009 не может проверить SHA) | Привело к D-1; Astra-ответ: `ISOLATION NOT GUARANTEED · NOT BLIND · DOCUMENT-LEVEL` | **adopted (как ограничение)** | `ASTRA-009-RESPONSE-RAW` шапка |
| Run B (protocol) | Не запускался; вместо него CR-01 (другой протокол, 007) | **lost / superseded** | `RUN-B-MANIFEST`: `RUNTIME NOT RUN` |
| Код/тесты/инфраструктура | Из Chain A/B **ни один** фикс не применён | **none** | `git status`: изменения 453→455 = только visual fix + operator-007 playhead (PitchCanvas, RehearsalRail, module.css, 3 теста). Коммиты 334538d/d954067/91c52c2/e0476d6 трогают только `HANDOFF-CURRENT.md` |

---

## Q3. Ценность / цена / ограничения — честно

**Что дала цепочка, чего не дал бы один проход 007/006/702_1:**
1. **Состязательный проход по одному и тому же whitelist** (001→002→001) — 002 нашёл то, что 001 пропустил (R2-03, F-02, F-05, F-06), и 001 это признал (P1–P5). Одиночный проход такого не даёт.
2. **Три находки, которых не было ни у кого до этого**: R2-03 (отказ публикации из-за немонотонности), N-01 (медиана YIN vs timestamp), N-02/N-03 (DSP-история и PCM-блоки).
3. **Явная карта владения и инвариантов** с ID и file:line — она стала словарём для `RE-CENTER`, `INVENTORY`, `OPTIMUS`.
4. **Независимая проверка со стороны Astra**: не перечитала код (в пакете не было адаптера), но дала архитектурный вердикт и 12 N-находок по 4 первичным файлам; её `SF-02 INSUFFICIENT` честно указал на неполноту пакета.

**Где цепочка тормозила / давала ложный комфорт:**
- **Одна модель на 001 и 002** (Qwen4 Max) — «blind» процедурный, не модельный; коррелированные слепые зоны (сама цепочка это признаёт).
- **Astra — document-level, не blind**: `ISOLATION NOT GUARANTEED · NOT BLIND`; `ACCESS LOG VERIFIED: NOT-VERIFIABLE`; 009 не может проверить SHA/HEAD/diff (F-20). Её «CONFIRMED по D/V» — не независимое перечитывание.
- **Whitelist-границы съели половину вопросов**: 4 REQUEST-файла (A2) и 10 (Run A) не открыты → 9 NOT-DETERMINABLE, кратность latency не закрыта. Часть этого (config: F/lag) закрылась позже отдельным WAVE1-расширением, часть — только после чтения `pitchviz.ts`.
- **Ноль runtime**: 3 PASS / 9 NOT-REACHABLE; все «эффекты» остались RUNTIME-REQUIRED. Через день CR-01 (007) дал больше проверяемых фактов о runtime, чем вся цепочка.
- **Плоды не собраны**: R2-03 не попал ни в один документ после Run A; 9 NOT-DETERMINABLE не назначены к runtime-проверке; N-01..N-07 не вошли в Phase 3a contract.

**Цена:**
- Astra: **$0.8231532**, 1 вызов, output 10 785 токенов, cache write 37 258 / read 44 893 (`ASTRA-009-USAGE.json`).
- Qwen (подписка, cost 0): Stage 0 output 10 955 (P1) + 32 258 (P2) + PASS3 ≈ 14 068 (кумулятив P1+P3 = 25 023) ≈ 57k output; Run A: 13 915 + 24 029 + ≈11 179 ≈ 49k output; cache read 1.375M + 296k. Per-pass split — NOT-VERIFIABLE.
- Время: Stage 0 + A2 + Run A + Astra + подготовка пакета — один полный день 007.

**Строка:** **пригодились частично** — как статический аудит и словарь рисков (да), как доказательство качества PitchLine или источник исправлений (нет).

---

## Q4. Что делать дальше

**В текущие приоритеты P1 (F1/Reference quality):**
1. **N-01 + N-02 (YIN: медиана и история через тишину)** — прямой кандидат в объяснение октавных скачков/дрожания на атаке; ставится в очередь quality-гейта F1 (unit на реальных функциях + фикстура «тишина → атака»).
2. **R2-03 / RC-02** — проверить в runtime-трассе, есть ли отказ публикации после `no_pitch` (T3.3 или точечный пассивный замер `__pvizBridgeRaw` + стор). Пока не проверено — считать открытым HIGH-риском.
3. **F-01 / A2 (DEV different epoch)** — величина сдвига измеряется в том же runtime-заходе; до замера не патчить (AB Шаг 6: не менять 149.333 мс, R2, пороги DSP, `F1_ALGORITHM_VERSION`).
4. **F-02 provenance** — после того как F1 стал основным источником, остаётся ложный `stemSha`/`analyzerSha` в offline-ветке; это дешёвый фикс, но только по отдельному GO.

**В P2 (Performance):**
- F-15 (20 Гц стора vs 60 Гц RAF) и F-03 (два писателя) — гипотезы для OPTIMUS-замеров (S2/S3), не для патча.
- F-05/F-06/F-07 — нужны runtime-сценарии (seek назад, pause/resume, rate) в quality-гейте.

**В P4 / Phase 3b / quality-гейт:**
- F-12 (IDB truth), F-16 (`sr=44100`), N-04 (`sr` vs `clockMap.sr`), N-05, N-06, N-07 — в quality-гейт и/или Phase 3b (`pitch-core-v2`).
- F-11 — только если `?pvizSplit` возвращается в продукт.

**Закрыть как устаревшее:**
- CLM-24 / INV-05 (отменён OWNER-решением).
- Run B protocol (заменён CR-01; хранить как историю).
- `162.540` как аргумент о кратности (оставить как арифметику).
- F-10 (закрыт Browser QA).
- F-17..F-19, F-22, F-24 — разовые; заменить на «дрейф-чек конфигурации перед прогоном» (F-17 уже повторился 15.12).

**Что закрепить как канон:**
- Предлагаю **`team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md`** — свести в один файл Q1 + Q2 + G (расхождения) + SHA источников; он должен стать единственной точкой входа вместо 4 каталогов. Содержимое = таблицы этого отчёта без Q3–Q5. SHA считать после записи.
- Статус-правило: `CONFIRMED (static) ≠ measured`; любой `RUNTIME-REQUIRED` имеет владельца и тест-ID, иначе через день теряется (как R2-03).

**Нужна ли повторная цепочка:**
- **Не сейчас.** Повторять Qwen+Astra на том же whitelist — значит получить те же 9 NOT-DETERMINABLE. Цепочка имеет смысл только по **новому** входу: (а) runtime-трасса (T3.3 / CR-02) или (б) golden-слои Phase 3a (R/C/L) как первичный артефакт.
- Если повторять — с исправлениями методологии: разные модели для 001 и 002; 009 с read-only shell или явным `DOCUMENT-LEVEL`; token-бюджеты вместо лимита строк; обязательный spot-check claim'ов 702_1/007; изолированный каталог пакета.

**Вопросы к CEO/OWNER:**
1. Брать ли N-01/N-02 в текущий quality-гейт F1 или ждать Phase 3b?
2. Разрешить ли точечный runtime-замер R2-03 (без T3.3) — через существующие `__pvizBridgeRaw`/стор?
3. Фиксируем ли `CHAIN-AB-CANONICAL-REGISTER` как канон и архивируем ли 4 исходных каталога в read-only?
4. Нужна ли повторная цепочка на новом входе (golden/runtime) — и с каким бюджетом?

---

## Q5. Актуальность на 15.12 (HEAD `e0476d6`, DIRTY 455, dev `:3000`)

Проверено чтением текущего дерева; код с момента Chain A/B (b2c77fc + 453) изменился только visual fix + playhead cutoff.

| Находка | На 15.12 | Основание |
|---|---|---|
| F-01 (perf-эпоха DEV V2) | **актуально (static)** | `PitchEngineV2Adapter.ts:279` — `performance.now()/1000 - (lag+0.5)*hop/sr` на месте; `pitchviz.ts:116-118` без изменений |
| R2-03 / RC-02 | **актуально (static)** | `PitchEngineV2Adapter.ts:302,304,413` — `no_pitch`/`silence` по-прежнему без `timestamp`; `validatePublish` в `pitchviz.ts:345` не менялся |
| F-02 (feed подмена + provenance) | **актуально (static)** | `useLivePitchFeed.ts:334-348` без изменений |
| F-16 (`sr=44100`) | **актуально (static)** | `contract.ts:112` |
| F-11 (F1 в split) | **частично актуально** | `paintF1Reference` :731/:1169/:1474; split только явный (`?pvizSplit`, `RehearsalRail.tsx:425`) |
| CLM-24 / INV-05 | **неактуально (superseded)** | `RehearsalRail.tsx:45` `splitExplicit===true ? 'split' : 'shared'`; `PitchCanvas.tsx:739` `?? 'shared'` |
| clean-режим / цвет | **не из Chain A/B**; исправлено 14.12 | `PitchCanvas.tsx:79` `ref:'#60A5FA', voice:'#FFB020'`; `refInvisible` :755 остаётся |
| F-05/F-06/F-07 | **актуально · runtime-required** | CR-01: seek NOT-REACHABLE, rate PARTIAL, play/pause PASS |
| N-01..N-07 | **актуально (static)**; в Phase 3a contract не входят | contract rev 3.4 `d4876082…`: медиана только display-уровня (`refFramesToPoints`, окно 7 voiced) |
| Phase 3a (golden/runner) | **не покрывает Chain A/B**: это офлайн-путь F1 (`analyzeVocalsFrames→detectFrameMidi→…`), а не live YIN-процессор и не временные домены бриджа | `phase3a-golden-2026-12-15/`: R `74dbf938…`, C `7558eb6f…`, L `dd5e37e9…`, stats `9a575965…`; CEO verdict `ddcd8d02…`; 007 final report `c65d4dc6…` |
| Поздняя DeepSeek-цепочка (Path A / `pitch-core-v2`) | **отдельный объект**, в этот регистр не входит | — |

---

## Q6. Источники и SHA-256 (проверено чтением)

```text
Stage 0 (cdb5b6c1…, e5bd0c89…, 5c6b5da3…)   stage-0-2026-12-14/
A2 (41f13f7b…, 578b241a…)                    stage-0-2026-12-14/a2/
Run A (804d33e6…, 822440f9…)                 run-a-static-supplement-2026-12-14/
Run B (67843175… protocol, ede0fdcf… manifest) run-b-browser-qa-2026-12-14/
Astra (7291cf7a…, c23128ab…, 0bc9b780…)      astra-dossier-2026-12-14/
RE-CENTER (43299de0…)                        team-m/reports/RE-CENTER-CONFIRMATION-PACKAGE-2026-12-14.md
VISUAL-REGRESSION-ROOTCAUSE (d20e9384…)      team-m/reports/
SOURCE-INVENTORY-REV01 (21f562d4…)           team-m/reports/
PITCH-BROWSER-QA (dda63e88…)                 team-m/reports/
PHASE3A-CEO-VERDICT (ddcd8d02…)               team-m/reports/
007-TO-CEO-PHASE3A-FINAL (c65d4dc6…)          team-m/reports/
Phase 3a contract rev 3.4 (d4876082…)        Downloads/006-TO-CEO-PHASE-3A-CONTRACT-v2-2026-12-14.md (804 строки)
golden #1: R 74dbf938… · C 7558eb6f… · L dd5e37e9… · stats 9a575965… · envelope 0417a74f…
task prompt (4add255c…)                      team-m/reports/702_1-CHAIN-AB-RETRO-PROMPT-2026-12-15.md
```

**Границы этого отчёта:** статика и сверка артефактов; runtime/тесты/браузер не запускались; `tsc`/`vitest` не перепроверялись (приняты числа 007: 69 файлов / 504 теста, `HANDOFF-CURRENT.md` §3); per-pass токены Qwen — NOT-VERIFIABLE; атрибуция `162.540` — NOT-DETERMINABLE; `ACCESS LOG` Astra — NOT-VERIFIABLE.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/CHAIN-BRIEF-NEXT-STEPS.md  | sha256=9dc8f2c37ee11df71de5add29da9992fd40ffd94e1673344ffa2409813c067b5 | chars=12097 =====

# CHAIN BRIEF · NEXT STEPS · 2026-12-16 · 001 → 002 → 001 → 009

**Основание:** OWNER (Никита) 2026-12-16: «идём широким фронтом! Брифинг → потом цепочка! Вся цепочка будет состоять из DeepSeek V4.1 Flash 1214!» + ответ CEO GPT-11 от 2026-12-16 (план и 6 TASK).
**Состав цепочки:** 001 (первичный аналитик) → 002 (adversarial reviewer) → 001 (reconciler) → 009 (независимый финальный reviewer). Все на `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214).
**Режим:** **READ-ONLY**. Код, конфиги, Git, FROZEN-зоны, golden/Phase 3a-артефакты НЕ менять. Браузер/runtime/mic-эксперименты не запускать. Ничего не редактировать/не писать файлы. У 001/002/009 нет bash — только чтение (`read`) файлов в `/home/nikit/projects/beLive`. Все ссылки — точные `file:line` из реально прочитанного файла; **если файл не открыт/недоступен — писать `NOT-VERIFIABLE`, не реконструировать по памяти.** Не выдавать чужие утверждения за проверенные.

---

## 1. Снимок состояния (2026-12-16 утро; проверить файлы чтением)

- Репо: `/home/nikit/projects/beLive`; ветка `pitch-solutions-2026-12-10`; HEAD `e0476d6`; **DIRTY 459** (рабочее дерево dirty, не чистый checkout); локальный `main`=`origin/main`=`2206273caf3aea8e10beb864e008b6c29aecf48f`; dev `http://localhost:3000/beLive/`.
- Ключевые SHA текущих файлов (это dirty-версии, а не HEAD):
  - `src/components/pitchviz/PitchCanvas.tsx` = `d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33`
  - `src/sandbox702/PitchVizBridge.tsx` = `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443`
  - `src/sandbox702/pitch/PitchEngineV2Adapter.ts` = `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7` (Phase 3a-модуль; изменён post-3a по OWNER CONFIRMED; golden #1/rev3.4 не тронуты)
  - `src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx` = `19043292f2da9103bf154b435c301fc00beed7b2281d3683902dff9770715322`
  - `src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx` = `d17df106831ddc7eea0fb33a45109a3e719066d5ad321019ee4d348acffb2834`
- **Решения CEO/OWNER на 16.12:** Phase 3a P0–P3 — ACCEPT (только исходный сертифицированный снимок модулей и проверенный offline-путь); Contract rev 3.4 §4 S1 — ACCEPT; OWNER CONFIRMED post-3a изменение `PitchEngineV2Adapter.ts`; golden #1 и rev 3.4 не менять; новый SHA адаптера не получает сертификат Phase 3a; историческая строка «GO не выдан; запусков нет» в rev 3.4 — исправлять отдельной errata, не редактируя контракт; Quality Gate F1 v0.1 — DRAFT ACCEPTED AS DESIGN INPUT (не утверждённый gate); N-01/N-02/N-03 — OPEN, NOT-VERIFIED; правки детектора/кода **не разрешены** этим брифингом; Phase 3a заново не открывать; P4 OPEN/NOT-TESTED; Phase 3b не начинать; mic Phase 2 — research only; Optimus — read-only perf baseline; 007Git — без массовых операций, разобрать хвосты/N-9; звук — наблюдение/телеметрия без изменения monitorGain.
- **Главный открытый продуктовый баг:** Voice / user contour (оранжевая линия, `C.voice='#FFB020'`) в **fullscreen / «вся партия»** глючит (обрывы/фрагменты/ступени), в компакте/мини — корректно (OWNER 20:14–20:16: «есть! в самом начале! … в мини еще норм»). Последние данные: `windowedVoice` 1313 кадров / 583 voiced, `0.37…56.25 s` при `ct=56.46`; `windowedRef` 834 кадра, `0.27…56.26 s`; store `errors:[]`, `gen=1`. F1-эталон на весь трек (offline) рисуется ровно.
- **Quality Gate F1 / октавы:** OWNER подтвердил 6 живых октавных ошибок (5↑/1↓); профиль 04-vs-pYIN: медиана |Δ| 0.060 st, raw octave 8.69%, final 4.90% (после med7nc). Draft 702_1: `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md`, `...-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md`, `...-REVIEW-OPTIMUS-O01-O03-SWODNY-2026-12-15.md`; канон Chain A/B: `team-m/reports/CHAIN-AB-CANONICAL-REGISTER-2026-12-15.md`.
- **FROZEN/не трогать:** `src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/bridges/*`, `src/services/track.orchestrator.ts`, приватные продуктовые поля `_`; golden #1 (`team-m/reports/phase3a-golden-2026-12-15/`), contract rev 3.4, Phase 3a-артефакты/11 модулей (кроме уже зафиксированного post-3a adapter). Любое упоминание защищённого файла — только зафиксировать факт, не предлагать менять.

---

## 2. ШЕСТЬ TASK ДЛЯ ЦЕПОЧКИ (от CEO GPT-11, 2026-12-16; READ-ONLY)

Каждый TASK — проверяемый артефакт-вывод (в отчёте цепочки отдельной секцией). Никаких изменений кода.

### TASK-01 · WHOLE-VOICE-RENDER-TRACE
**Цель:** найти точную причину фрагментов Voice в whole/fullscreen.
Исследовать: `src/components/pitchviz/PitchCanvas.tsx` (в т.ч. `whole`, `wholeMode`, `fpp`, `inWin`, `fromNow`, `paint`, `paintVoiceLayer`, `buildNotes`, `toSeg`, `view`/`windowFor`/`anchorWindow`, `layerVoice`/`layerRef`), `src/components/pitchviz/PitchFullscreen.tsx` (`mode='whole'`, `level='block'`, `forceWindow`), `src/components/RehearsalRail.tsx` (`presentationFromData`, `sessionPitchModel`, `voiceReady`, `presentationMode`, `getNow`, surface), `src/components/pitchviz/useLivePitchFeed.ts` (`pull`, `_offlineFrames` vs `st.voice`, `toPresentation`, `withPresentation`), `src/sandbox702/PitchVizBridge.tsx` (временная целостность, generation, seek, `onMsg`, буферы).
Проверить: абсолютную временную шкалу; формирование `view`; `forceWindow`; `wholeMode`; `fpp > 1`; `paint`/`paintVoiceLayer`; `inWin`/`fromNow`; `buildNotes`/`toSeg`; generation/seek; поведение при `no_pitch`, silence, gap; разную полноту Reference (полный offline F1) и Voice (частичный live с 0/после seek).
**Выход:** `TASK-01-WHOLE-VOICE-RENDER-TRACE.md` (в ответе секция TASK-01) — обязательная таблица:
`| Симптом | Файл:строка | Условие | Доказательство | Уверенность |`
Отдельно: что не удалось подтвердить.
**PASS:** найдено конкретное условие, воспроизводящее дефект, либо доказано, что текущих данных недостаточно и указано минимальное измерение для разделения гипотез.

### TASK-02 · VOICE-RENDER-REFERENCE-DESIGN
**Цель:** предложить единый контракт «данные → изображение» для Reference(F1) и Voice.
Сравнить минимум 3 варианта: (1) frame-based line; (2) pixel-bucket min/max envelope с сохранением gap; (3) segment-first rendering с последующей экранной агрегацией. Оценить: точность; поведение при `fpp < 1`, `= 1`, `> 1`; короткие ноты; silence/no_pitch; частичный live-буфер; длинные треки; производительность; единая абсолютная шкала времени (Voice не растягивать на всю ширину, не начинать с 0 искусственно; до первого/после последнего кадра — «ещё не записано»; сегмент завершается на no_pitch/silence/разрыве/generation/source discontinuity; downsampling не соединяет через gap; envelope сохраняет min/max + границы + количество; честная визуальная семантика уверенности).
**Выход:** архитектурное решение, рекомендуемый вариант, альтернативы, migration scope, acceptance tests (секция TASK-02).
**PASS:** решение не подменяет отсутствующие данные интерполяцией и сохраняет одинаковую временную геометрию между режимами.

### TASK-03 · QG-F1-V0.2-REVIEW
**Цель:** превратить draft Quality Gate в полноценный тестовый контракт.
Исследовать: `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-DRAFT-2026-12-15.md`, `...-RUNTIME-PASSIVE-PROTOCOL-2026-12-15.md`, baseline 04 vs pYIN, SYN-01…12, CTRL-01…05, HELD-01/02, M1…M10.
Обязательно оспорить: pYIN как reference (не единственная истина; нужны 3 уровня: synthetic known-truth / real adjudicated truth / independent comparator; не смешивать в одну цифру); временное сопоставление и поиск lag; определения octave event; влияние `med7nc` (R — основная метрика, C — контроль, L — вторично); контроль ложных срабатываний; риск переобучения на 6 OWNER-ошибок (сохранить как regression controls); held-out действительно закрытый (train/dev/held-out; один раз после фиксации конфигурации); frame-level vs event-level.
**Выход:** `QG-F1-v0.2-REVIEW.md`, schema JSON, pre-registration proposal (секция TASK-03).
**PASS:** у каждой метрики однозначный знаменатель, у каждого теста — вход, ожидаемый результат и трактовка недостаточных данных.

### TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW
**Цель:** определить, какие гипотезы N-01/N-02/N-03 действительно подтверждаются кодом и как разделить их тестами. Не считать их установленными дефектами только потому, что они есть в отчёте.
Исследовать: `src/audio/pitch/yin-processor.js` / `yin-core.ts` / `pitch-core-v2.ts` / `PitchEngineV2Adapter.ts` / `src/sandbox702/pitchline/f1-source.ts` / `f1-persistent-cache.ts` / `buildContour.ts` / `smoothing.ts` (точные пути проверить по репо).
Гипотезы: **N-01** (медиана YIN окно 5 публикует timestamp текущего блока, а высота может принадлежать прошлому наблюдению ≈85–93 мс); **N-02** (медианный буфер YIN переживает тишину/no_pitch); **N-03** (PCM-процессор не сбрасывает `_filled/_blockStartFrame` при пропаже входа).
**Выход:** causal graph + точные `file:line` + unit-test proposal + expected before/after traces (секция TASK-04); приоритет (CEO предлагает N-03 и N-02 раньше N-01, но проверить).
**PASS:** для каждой гипотезы есть тест, который может её опровергнуть; если тест не может отличить дефект от нормы — не принимается.

### TASK-05 · PHASE3A-REMAINDER-CLOSURE
**Цель:** отдельная карта незакрытых доказательств Phase 3a.
Проверить: P4; full-stem `stats.det`; `reactCommit`; `displayDelivery`; границы Phase 3b; неизменность исходного certified snapshot; последствия post-3a adapter SHA (`7957719a…`→`c997d79d…`, OWNER CONFIRMED, golden #1/rev 3.4 не тронуты).
**Выход:** `PHASE3A-REMAINDER-REGISTER.md` (секция TASK-05): для каждого пункта статус, минимальный evidence package, зависимость, владелец, GO-gate, критерий закрытия.
**PASS:** никакие NOT-VERIFIABLE/NOT-TESTED не превращены в PASS из-за косвенных данных.

### TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW
**Цель:** состязательно проверить широкий roadmap CEO.
Проверить зависимости между A (Voice whole), B (Quality Gate/YIN), Phase 3a остатки, Mic Phase 2, Optimus baseline, 007Git, Sound telemetry. Найти: скрытые общие зависимости; опасные параллельные изменения; конфликтующих владельцев данных; риск нарушения FROZEN; задачи, выполнимые независимо; задачи, требующие OWNER GO. Ориентир CEO: потоки 1 продуктовый (Voice whole + Optimus baseline), 2 качество Pitch (QG + N-01..03 + P4 prep), 3 доказательная база (Phase3a остатки, Phase3b contract prep, reactCommit/displayDelivery), 4 инфраструктура (Mic Phase2, 007Git, Sound telemetry). Правило CEO: исследования можно параллельно; изменения кода — только после независимой проверки/зоны риска/GO.
**Выход:** `CEO-ROADMAP-CHALLENGE.md`, risk register и рекомендуемый execution order (секция TASK-06).
**PASS:** цепочка должна не просто согласиться с планом, а попытаться его опровергнуть; каждое возражение — с конкретным основанием.

---

## 3. Формат и роли этапов цепочки
- **001 (этап 1):** первичный аналитик — прочитать исходники и выполнить TASK-01…06; вернуть отчёт с отдельными секциями TASK-01…TASK-06; каждый TASK ≤ 40 строк (плотно, факты, `file:line`, уверенность, что не проверено). Ничего не менять.
- **002:** adversarial reviewer — прочитать брифинг и отчёт 001, атаковать выводы 001 по каждому TASK (минимум 3 удара по убыванию тяжести; проверить удары по коду/файлам; минимум 1 усиление; вердикт по каждому TASK: ДЕРЖИТ / ТРЕБУЕТ ПАТЧА / ПАДАЕТ + почему). Оспаривать реализацию, не цель OWNER/CEO.
- **001 (reconciler):** прочитать брифинг, свой отчёт 1 и атаку 002; принять/отклонить каждое замечание (с причиной/файлом), дать обновлённые выводы по каждому TASK; отметить, что осталось NOT-VERIFIABLE и какое минимальное измерение нужно.
- **009 (независимый суд):** прочитать брифинг и все три отчёта; по каждому TASK дать ВОПРОС / ЗА / ПРОТИВ / ДОКАЗАТЕЛЬСТВА (пути/строки/файлы, не пересказ) / ВЕРДИКТ (PASS / PARTIAL / FAIL / NOT-VERIFIABLE) + 1 строка почему; обязательно рассмотреть вариант, который НЕ предложила ни одна сторона; для TASK-06 — вердикт по roadmap/рискам.

**Жёсткие запреты:** не менять код/конфиги/Git; не запускать bash/runtime/браузер/mic; не трогать FROZEN/golden/Phase3a-артефакты; не выдумывать SHA/строки; если не прочитал файл — `NOT-VERIFIABLE`; не трактовать брифинг как разрешение на правки кода.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/HELDOUT-COMMITMENT.txt  | sha256=4877b12592ffcab4e9687fab6d10098a8622d24444845c3f7969c7b813933992 | chars=385 =====

HELD-OUT MUTANT POOL COMMITMENT (006, 2026-12-15)
N=8
rule: CEO names position k in [1..8]; 006 runs mutant H_k on runner excerpt path; reveals description+result after execution.
sha256(canonical JSON pool) = ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334
canonical bytes = JSON.stringify(array) UTF-8 compact (separators ',' ':')
pool contents CLOSED until reveal.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/MIC-LATENCY-FINAL-REPORT-2026-12-15.md  | sha256=9980cf9e224783d4c0fc1bda961a97aa975a320b6518d53e796c9d64c28baeb5 | chars=4383 =====

# MIC-LATENCY · FINAL REPORT · PIN #1 ЗАКРЫТ (OWNER ACCEPT) · 2026-12-15

**Кому:** OWNER (Никита), CEO (GPT_11) через OWNER · **От:** 007 / Пич_о
**Основание:** OWNER GO/OVERRIDE `team-m/reports/OWNER-GO-MIC-LATENCY-2026-12-15.md`;
OWNER-закрытие 2026-12-15 ~14:42 MSK: «1 и 2 все сделано! работает! закрывайте! красавчики!»
**Статус:** **ЗАКРЫТО (OWNER ACCEPT)** — задержка микрофонного самомониторинга в Hall/репетиции устранена;
цель «→0 мс» — отдельная будущая research-инициатива (вне scope закрытия).

## 1. Корень (006 investigation + 702_1/OWNER эксперимент)
- **A:** локальный вывод шёл через `<audio srcObject=monitorStream>` (`DeviceManager.ensureMonitorPlaying()`), который гасил `_localTap`;
  буфер медиа-элемента добавлял основную задержку (Web Audio API её не измеряет).
- **B:** G14 `_micDelay = outputLatency` (+52 мс в readout OWNER) добавлял лишний DelayNode в mic-мониторинг.
- **C:** `'default'`-алиас sink (MediaDeviceInfo «System default» = `deviceId:'default'`) в `localStorage`/`_appliedSink` считался
  явным sink → обходил A (readout после #1: `{localTap:0, micDelay:0, monitorEl:true, sink:"default"}`).
- Контекст уже `latencyHint:'interactive'`, constraints echo/noise/AGC off; worklet'ов/второго контекста в мониторе нет — не меняли.

## 2. Применено (только 3 файла; `src/audio/engine-v3/monitor/*` — FROZEN OVERRIDE OWNER)
| Файл | SHA-256 (итог) | Что |
|---|---|---|
| `src/audio/engine-v3/monitor/DeviceManager.ts` | `a13e097d50f9840e…` | A + default-alias: local default/`'default'` → без `<audio>`, `_localTap=1`; explicit sink/restore → элемент; Restore/`setSinkId` fail → failover на локальный путь (не оставлять элемент на дефолте); UI Default → dispose элемента. |
| `src/audio/engine-v3/monitor/MonitorRouter.ts` | `b7cb68db49fe2087…` | B: `setMicMonitor(true)` → `_micCompensationMs=0`, `_micDelay=0` (G14 снят); `_mainDelay`/`setDelayMs`/`setCompensateTarget` не тронуты. |
| `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` | `341df8de49645068…` | K-2/K-4/K-5/K-7 обновлены, K-7b + N-1..N-5 (G14=0, default↔sink, wiring, инвариант, `'default'` alias). |

**Не тронуты:** `ControlDeck`, `MonitorEngine`, `MicSourceV3`, `audioContext`, `aetherBoot`, `latencyProbe`, `MonitorMixPanel`,
`monitor.store`; Phase 3a 11 модулей; golden #1; rev 3.4. Git-коммитов/пушей не было.
**TREE-ID:** HEAD `e0476d6`; **DIRTY 455 → 458** (+3 monitor-файла, осознанно); 11 модулей Phase 3a — без изменений.

## 3. Верификация
- `npx tsc --noEmit` → exit 0 (оператор; 007 перепроверил).
- `npx vitest run src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` → **13 passed (13)** (007 перепроверил).
- Полный `npx vitest run` (оператор): 225 файлов — 222 passed / 3 failed (4 теста) в *не связанных* файлах
  (`character/notify-bridge`, `sandbox702/upcoming-notes`, `services/lrc-version-consensus`; таймеры/сеть); monitor-файлы не затронуты —
  отдельный хвост, не блокер.
- **OWNER (живой браузер, Hall + репетиция с треком, проводные наушники):**
  1) readout после #1 показал `micDelay:0`, `sink:"default"`, `monitorEl:true` → выпущен #2 (`'default'` alias);
  2) после hard reload: «ооо вот сейчас лучше!» / «после перезагрузки как будто бы и 20 мс не ощущается!»;
  3) «1 и 2 все сделано! работает!» — подтверждены readout и репетиция с треком (голос/Reference синхронно).
- Ожидаемый финальный readout: `{localTap:1, micDelay:0, monitorEl:false, monitorLive:false}` (OWNER подтвердил «1 сделано»).
- **006:** расследование/дорожная карта `MIC-LATENCY-INVESTIGATION-2026-12-15.md` (`a97fb13a…`); diff-review финальных SHA запрошен
  (`outbox/2026-12-15_1436__007__006__…`); закрытие — по OWNER ACCEPT.

## 4. Итог / что дальше
- **P0-баг задержки закрыт:** локальный мониторинг идёт коротким WebAudio-путём `mic → micInput → _micDelay(0) → _monitorGain →
  _vmixMicGate → _monitorMaster → _localTap → ctx.destination`; `<audio>`-элемент остаётся только для явного не-дефолтного sink/BT.
- Остаточная задержка после reload OWNER не ощущается; «приближение к 0 мс» — отдельная research-фаза (бюджет input/base/output,
  latencyHint/буферы/sink) без правок кода до нового MICRO-PACK/GO.
- Следующие нити: **Phase 3a final ACCEPT CEO + rev 3.4** (в фоне); quality-гейт F1 (draft 702_1, ждёт GO); оранжевая линия
  `fromNow`/F-06/seek-якорь (кандидаты MICRO-PACK после GO); Оптимус (ждёт видео COMPACT+FULL).

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/MIC-LATENCY-PHASE2-RESEARCH-2026-12-15.md  | sha256=24018f1d8124f98861f36c5e0a97ae8d8083f1e03fd2d0857cf22b7976ab2150 | chars=18936 =====

# MIC-LATENCY PHASE 2 · RESEARCH: остаток ~20 мс, `AudioContext.setSinkId`, PulseCalibrator/Default, пути к →0

**Автор:** 006 · **Режим:** read-only research (код/конфиг/Git не менялись; браузер 006 не запускал).
**Основание:** 007 `outbox/2026-12-15_1535__007__006__MIC-LATENCY-PHASE2-RESEARCH-SETSINKID-FLOOR-PULSE.md`;
OWNER: «всё равно где-то 20 мс есть… ставим в статус исследования… будем приближаться к 0 мс».
**Контекст (после #1 закрыт):** A+B+#2 в `src/audio/engine-v3/monitor/*` (`DeviceManager.ts a13e097d…`, `MonitorRouter.ts b7cb68db…`,
`MonitorAwaken.test.ts 341df8de…`), HEAD `e0476d6`, DIRTY 458; путь монитора на Default = `mic → micInput → _micDelay(0) →
_monitorGain → _vmixMicGate → _monitorMaster → _localTap → ctx.destination` (без `<audio>` и без G14). `AudioContext` — один,
`latencyHint:'interactive'` (`audioContext.ts:14`), worklet'ов в мониторе нет; constraints echo/noise/AGC off (`MicSourceV3.ts:73`).

---

## 0. TL;DR

- **«~20 мс» — субъективная оценка OWNER, не замер.** После A+B+#2 в readout остаются только оценки Chrome (`baseLatency ~0.01`,
  `outputLatency 0.04…0.072` — плавал) и невидимые API звенья (вход ADC/драйвер+MediaStreamSource, ОС/DAC/наушники).
  Точный split без физической петли (loopback) невозможен; **физический floor ≠ 0** (ADC + ОС + DAC + буферы).
- **`AudioContext.setSinkId` есть в Chrome с 110** (значит в Chrome 160 есть; MDN: experimental/limited availability, secure context,
  permission, возможен блок `speaker-selection` Permissions-Policy; TS lib 5.9.3 типов ещё не знает → feature-detect/cast).
  Полезен **только для явного sink/BT** (убрать `<audio>`-буфер), но меняет **весь** `ctx.destination` (включая playback-ветку
  `programInput→_defaultBranch→ctx.destination`), т.е. требует продуктового решения по маршрутизации; не для Default (там уже минимум).
- **PulseCalibrator/Line Up на Default:** подтверждаю — после A «мониторная половина» `testPulse`/`_emitPulse` идёт в `monitorStream`
  **без потребителя** (элемента нет на Default) → тиха. Минимальный возврат: новый метод `MonitorRouter.connectMonitorCalibrationPulse(src)`
  → `src.connect(monitorStream); src.connect(_localTap)` (два взаимоисключающих пути: элемент жив → localTap=0; локальный дефолт → элемент отсутствует);
  `_mainDelay`/R8 и VMix не трогаем. Кандидат в отдельный маленький MICRO-PACK (после GO).
- **Ранжирование путей к →0:** (1) пассивный readout/фиксация floor — 0 риска; (2) pulse-фикс Default — low risk, малый; (3) `setSinkId`
  для BT/явного sink — средний, нужен дизайн-выбор; (4) numeric `latencyHint`/sampleRate/буферы/узлы/worklet — выигрыша не ждём;
  (5) BT-латентность и hardware direct monitoring — вне WebAudio; реальный «0 мс» = аппаратный direct monitoring.

---

## 1. Бюджет остатка (~20 мс): что известно, что можно измерить, что — нет

### 1.1 Звенья после A+B+#2 (Default, проводные наушники)

| # | Звено | Измеримо API? | Что известно | Оценка/статус |
|---|---|---|---|---|
| 1 | ADC + драйвер ОС + `getUserMedia` capture buffer | **нет** (WebAudio не отдаёт) | `track.getSettings()` может содержать `sampleRate`/`channelCount` (поле `latency` — проверить наличием, не гарантировано) | проводной: обычно ~5–20 мс; **не измерено** |
| 2 | `MediaStreamAudioSourceNode` (MediaStream → WebAudio) | нет | внутренний буфер источника Chrome | мал, **не измерен**; входит в #1-класс |
| 3 | Граф: gains + `_micDelay(0)` + `_vmixMicGate` + `_monitorMaster` + `_localTap` | нет | DelayNode с 0; gains ~0; render quantum 128 сэмплов = 2.67 мс @48k | ≈0–1 квант |
| 4 | `AudioContext.baseLatency` | **да** (`ctx.baseLatency`) | readout OWNER: `base:0.01` (10 мс) | **~10 мс** — нижняя граница планирования контекста `interactive` |
| 5 | `AudioContext.outputLatency` | **да, но это оценка Chrome** | readout: `out:0.04` (после A+B) … `0.072` (R3); не физический замер | 40–72 мс по оценке Chrome; как «ощущаемый остаток» не подтверждается |
| 6 | ОС-микшер + DAC + наушники | нет | фиксированное железо | вне WebAudio; часть слышимого floor |
| 7 | `<audio>`-элемент | — | **исключён на Default** (A) | 0 |
| 8 | G14 `_micDelay` | — | **исключён** (B) | 0 |

**Вывод по бюджету:** «~20 мс» OWNER — субъективно; измеримая сверху часть — `baseLatency` ~10 мс; `outputLatency` — оценка Chrome,
не физика; вход/железо не видны API. Реальный физический floor (ADC+драйвер+ОС+буфер+ DAC) обычно десятки мс и **не равен 0** —
цель «приближаться к 0» корректна как направление, но «0 мс» недостижим программно (предел — аппаратный direct monitoring в интерфейсе).

### 1.2 Что реально измерить
- **Пассивно (OWNER-readout, без правок кода):** `ctx.baseLatency`, `ctx.outputLatency`, `ctx.sampleRate`, `ctx.state`,
  `localTap/micDelay/monitorEl/device label`, `track.getSettings()` (какие поля есть), `typeof ctx.setSinkId`.
  Сниппет — §5. Отличить «применён ли A» (`monitorEl:false`) и «B» (`micDelay:0`).
- **Только на железе/вне браузера:** физический round-trip (loopback-кабель output→input с делителем): сыграть импульс/клик и снять
  его с микрофона (через `AudioWorklet`/`ScriptProcessor`/запись), измерить задержку между расписанием и приходом — это даст
  сумму (input + output + OS). Лабораторно, отдельная инициатива; в браузере без петли невозможно отделить input от output.
- **Что не является замером:** `outputLatency` (оценка), «20 мс на слух» (субъективно), `AudioContext.baseLatency` в одиночку.

---

## 2. `AudioContext.setSinkId` — исследование (static + docs; runtime — протокол §5, 006 браузер не запускал)

### 2.1 Статус и API
- **Chrome 110+** (Chrome blog «Change the destination output device in Web Audio»: «From Chrome 110, you can use
  `AudioContext.setSinkId()`… available in Chrome 110 or later»). **Chrome 160 (OWNER/producer) — входит; ожидаемо есть.**
- **MDN** (checked 2026-12-15): `AudioContext.setSinkId(sinkId)` — **experimental / limited availability / secure context**;
  `sinkId?: string | AudioSinkOptions` (`{type:'none'}` — «молчащий» выход); свойство `AudioContext.sinkId`, событие `sinkchange`;
  ошибки `InvalidAccessError` / `NotAllowedError` / `NotFoundError`.
  - Для **не-дефолтного** устройства нужен доступ к аудио-устройствам (обычно уже получен через `getUserMedia` — в beLive mic уже acquired);
  - может быть заблокирован **`speaker-selection` Permissions-Policy** (заголовок/мета на проде проверить; локально meta не задан);
  - `''` (пустая строка) = default device; `setSinkId(same sinkId)` — no-op без ошибки.
- **TS:** `node_modules/typescript/lib/lib.dom.d.ts` (TS 5.9.3) `AudioContext.setSinkId`/`sinkId` **не объявляет** (только
  `HTMLMediaElement.setSinkId`). → в коде (если дойдём до MICRO-PACK) только **feature-detect + cast**:
  `if ('setSinkId' in AudioContext.prototype)`. Конструктор `new AudioContext({sinkId})` тоже описан в Chrome blog, но в типах нет;
  наш ctx — синглтон, создаётся заранее → нужен именно runtime `ctx.setSinkId(deviceId)`.

### 2.2 Чем отличается от `<audio>.setSinkId`
| | `<audio>.setSinkId` (сейчас) | `AudioContext.setSinkId` (кандидат) |
|---|---|---|
| Что переключает | только медиа-элемент (свой `monitorStream`/`mainStream`) | **весь `ctx.destination`** — а это и `_defaultBranch` (playback), и `_localTap` (монитор), и `_vmixMaster` |
| Буфер | медиа-элемент добавляет свой буфер (для BT — сверху к BT-латентности) | нет элемента → нет его буфера; путь = WebAudio → устройство |
| Граф | монитор идёт через `monitorStream` → элемент | монитор идёт напрямую `_localTap → ctx.destination` (как на Default) |
| Гранулярность | 🎧-селект (monitor) и main раздельно | переключает **оба** пути одновременно (playback + монитор) |
| Поддержка | Chrome/Chromium давно; iOS — нет | Chrome 110+; secure context; permission; policy `speaker-selection`; Safari/Firefox — нет |

### 2.3 Можно ли убрать `<audio>`-элемент для BT/не-Default
- **Технически да** (Chrome): `ctx.setSinkId(explicitId)` → весь выход контекста на выбранное устройство; элемент монитора не нужен;
  `_localTap` остаётся 1; fail/`NotAllowedError` → откат на текущий элемент-путь (fallback).
- **НО продуктовая неоднозначность:** сейчас 🎧-селект в `MonitorMixPanel` (`:321-324`) меняет только **monitor**-элемент;
  playback (`programInput → _defaultBranch → ctx.destination`) идёт на системный Default (а main-путь — на `mainDeviceId` через `_mainEl`).
  Если переключить `ctx.setSinkId` на BT-наушники, **playback тоже уйдёт в BT** (и `_localTap` тоже). Это может быть даже желаемо
  (петь под трек в тех же наушниках), но это **изменение семантики «monitor device»** — нужно решение OWNER/007 (не техническое по умолчанию).
  Разделить playback/main/monitor на разные устройства без элементов можно только отдельными контекстами (дорого/рискованно) — не предлагать.
- **Выигрыш:** убирает буфер элемента на не-Default; на Default ничего не меняет (там уже нет элемента). Реальную экономию в мс
  без замера не обещаем; BT-латентность (~100–200 мс) остаётся BT-доменом (Line Up/`delayMs`).
- **Риски:** policy/permission отказ; изменение маршрута playback; нестабильность при переключении на лету (тест с 🎤 ON); нет Safari/iOS;
  типы TS отсутствуют. **Fallback обязателен:** `'setSinkId' in AudioContext.prototype` → try/catch → текущий `<audio>`-путь.
- **Рекомендация:** исследовать как **кандидат для явного sink/BT**, НЕ для Default; после решения OWNER по семантике маршрута —
  отдельный MICRO-PACK с feature-detect + fallback + тесты (mock `ctx.setSinkId`). Сейчас — только протокол проверки наличия (§5).

---

## 3. `PulseCalibrator.testPulse` / Line Up на локальном Default — подтверждение и минимальный возврат

**Подтверждаю факт (по коду после A):**
- `PulseCalibrator.ts:52` — `_emitPulse`: `gain.connect(this._router.monitorStream as any)` (BT/мониторная половина) + `:53` `connectCalibrationPulse(gain)` → `_mainDelay` (main).
- `PulseCalibrator.ts:103` — `testPulse`: `mk(this._router.monitorStream as any)` + `mk(this._router.mainStream as any)`.
- После A на Default `monitorStream` **никто не проигрывает** (элемент не создаётся; играет только `_localTap → ctx.destination`).
  → мониторная половина `testPulse` и `_emitPulse` (Line Up) **тиха**; main-половина по-прежнему идёт в `_mainEl`/`mainStream` (если `MonitorEngine.enable` создал main-элемент — `MonitorEngine.ts:111`).
- Line Up/калибровка — домен BT/явного sink (там элемент есть), но кнопки доступны и на Default — тишина в мониторе.

**Минимальный возврат (кандидат в MICRO-PACK, после GO; НЕ возвращает задержку mic-монитора):**
1. `MonitorRouter.ts`: новый метод (рядом с `connectCalibrationPulse`, `:279-282`):
   ```ts
   /** Калибровочный импульс в мониторный путь: оба взаимоисключающих выхода (элемент ↔ localTap). */
   connectMonitorCalibrationPulse(source: AudioNode): void {
     try { source.connect(this.monitorStream) } catch {}
     try { source.connect(this._localTap) } catch {}
   }
   ```
   Почему так: `monitorStream` слышен только когда жив `<audio>` (явный sink — `_localTap` тогда 0); `_localTap` слышен только на локальном
   Default (элемента нет); **ровно один путь активен всегда** → нет удвоения. Подключение к `_localTap` минует `_monitorMaster`
   (громкость monitor master) — как и раньше импульс шёл мимо неё (напрямую в `monitorStream`), поведение по громкости сохраняется.
2. `PulseCalibrator.ts`: заменить `gain.connect(this._router.monitorStream as any)` (`:52`) на `this._router.connectMonitorCalibrationPulse(gain)`;
   в `testPulse` (`:103`) мониторную половину слать через `connectMonitorCalibrationPulse` (main — как сейчас `mainStream`).
3. **Не трогаем:** `_mainDelay`/R8 (`connectCalibrationPulse` `:279`), `_vmixMicGate` (импульс идёт мимо, как раньше), mic-монитор (0 мс),
   `setCompensate*`. VMix: `_localTap`/`monitorStream` не гейтятся VMix-гейтом — как и раньше.
4. Тесты (в MONITOR-тестах): spy: `connectMonitorCalibrationPulse(node)` → `node.connect` вызван с `monitorStream` и `localTap`;
   default vs explicit sink не меняют pulse-логику; (опционально) `testPulse` не бросает при отсутствии элемента.
5. Риск: минимальный; edge — `localTap` ramp 20 мс (не важно для импульса 60 мс+); при переключении маршрутов во время Line Up — импульс может
   быть слышен один раз в активном на тот момент пути (ожидаемо). **Сложность низкая** (2 файла, ~10 строк + тест).

---

## 4. Другие варианты приближения к 0 — оценка и ранжирование

| Ранг | Вариант | Что даёт | Риск | Сложность | Вердикт |
|---|---|---|---|---|---|
| 1 | **Пассивный readout + фиксация floor** (сниппет §5; без правок продукта) | Доказательная база: `base/output/sampleRate/state`, `track settings`, наличие `setSinkId`, подтверждение `monitorEl:false/micDelay:0` | 0 | 0 (док/протокол) | **Делать сейчас** (OWNER/007); без обещаний мс |
| 2 | **PulseCalibrator/Line Up на Default** (§3) | Возвращает слышимость testPulse/Line Up в мониторе на Default; задержку не добавляет | низкий | низкая | **Кандидат MICRO-PACK** (после GO) |
| 3 | **`AudioContext.setSinkId`** для явного sink/BT (§2) | Убирает `<audio>`-буфер на не-Default; путь как на Default | средний (policy/permission, семантика маршрута: уведёт и playback; iOS/Safari нет) | средняя (feature-detect/fallback/mock-тесты) | **Исследовать/решить семантику**; отдельный MICRO-PACK; не для Default |
| 4 | `latencyHint` numeric (`new AudioContext({latencyHint:0.005})`), `sampleRate`, размер буфера | Ожидаемого выигрыша нет: `interactive` уже минимальная категория; numeric в Chrome исторически не опускает ниже interactive/рендер-кванта 128 (2.67 мс); смена sampleRate ломает/смещает 48k-стемы | средний/высокий при sampleRate | — | **Не делать** (проверка numeric = protocol-only, без надежд) |
| 5 | Убрать `_micDelay` узел из графа (сейчас 0) | ~0 (DelayNode с 0 не даёт слышимой задержки; Static Output Bus запрещает disconnect/перестройку) | ломает контракт графа/тесты | — | **Не делать** |
| 6 | AudioWorklet / `MediaStreamTrackProcessor` / второй контекст | Не быстрее прямого `MediaStreamSource → destination`; добавляет квант обработки/сложность; второй контекст = отдельный outputLatency (см. `latencyProbe`, DEV-only) | средний | высокая | **Не делать** |
| 7 | BT-домен (BT-наушники) | BT-латентность ~100–200 мс — кодек/буферы; веб-приложение не уменьшает; Line Up/`delayMs` выравнивает только относительный сдвиг (задерживая другой путь) | — | — | **Отдельный домен**; `setSinkId` может убрать лишь добавку элемента (п.3) |
| 8 | Hardware direct monitoring (аудио-интерфейс: mic→phones на железе) | Реальный «0 мс» (без ADC→браузер→DAC) | вне браузера; продукт лишь может документировать | — | **Физический предел**; вне WebAudio |

**Итог по «→0»:** после A+B+#2 остаток — `interactive`-контекст (`baseLatency` ~10 мс) + вход/драйвер/ADC + ОС/DAC/наушники;
программно ниже можно только: (а) не добавлять лишнего (сделано), (б) для не-Default убрать буфер элемента (`setSinkId` — с решением по маршруту),
(в) аппаратный direct monitoring как физический floor. **Обещать «0 мс» нельзя.**

---

## 5. Протокол OWNER/007 — пассивные замеры остатка и проверка API (браузер запускает 007/OWNER; 006 — нет)

**A. Пассивный readout остатка (без изменений кода; Chrome, проводные наушники, dev `localhost:3000/beLive/` без `?s702=1`):**
```js
(() => { const b=window.__belive||{}; const r=b.monitorRouter, dm=b.deviceManager, c=b.pipeline&&b.pipeline.ctx;
  const el=dm&&dm._monitorEl; let tilt=null;
  try { const st=b.micSource&&b.micSource._stream; const tr=st&&st.getAudioTracks&&st.getAudioTracks()[0];
        tilt=tr&&tr.getSettings?tr.getSettings():null; } catch {}
  let sinkApi={}; try { sinkApi={ setSinkIdProto:'setSinkId' in AudioContext.prototype, sinkIdProp:'sinkId' in AudioContext.prototype,
        canConstruct: (()=>{ try { const x=new AudioContext(); const v='setSinkId' in x && 'sinkId' in x; x.close(); return v; } catch { return false; } })() }; } catch {}
  return { localTap: r&&+r._localTap.gain.value.toFixed(3), micDelay: r&&+r._micDelay.delayTime.value.toFixed(3),
    monitorEl: !!el, monitorLive: !!(dm&&dm.monitorElementLive),
    base: c?+c.baseLatency.toFixed(4):undefined, out: c?+((c.outputLatency||0).toFixed(4)):undefined,
    sr: c&&c.sampleRate, ctxState: c&&c.state, hint: (c&&c.latencyHint)||undefined,
    sink: dm&&dm._appliedSink?dm._appliedSink.monitor:undefined, trackSettings: tilt, sinkApi, ua: navigator.userAgent }; })()
```
Шаги: 1) Hall, 🎤 ON → снять JSON (ожидаемо `localTap:1, micDelay:0, monitorEl:false`; зафиксировать `base`/`out`/`trackSettings`).
2) Повторить 3 раза с паузой 1 с — увидеть, плавает ли `outputLatency` (оценка Chrome). 3) Репетиция с треком → тот же readout.
4) Описать словами «остаток ощущается/нет» — это **субъективно**, не замер. 5) (опц.) BT/явный sink: select → readout (`monitorEl:true, localTap:0`), вернуть Default.
**B. Проверка `AudioContext.setSinkId` (отдельная вкладка/контекст, не ломая app):** сниппет `sinkApi` выше даёт наличие; функционально —
на одноразовом `const x=new AudioContext()` (после жеста/с `resume()`) сыграть короткий `OscillatorNode` и `await x.setSinkId(deviceId)`
(взять `deviceId` из `await navigator.mediaDevices.enumerateDevices()`), зафиксировать `x.sinkId`/ошибку (`NotAllowedError`/`NotFoundError`/`InvalidAccessError`),
затем `x.close()`. Отдельно проверить на проде: не блокирует ли `speaker-selection` policy (ошибка/консоль).
**C. (Лабораторно, вне WebAudio-API):** loopback кабель output→input (с делителем) + импульс — единственный способ получить физический
round-trip; опционально, отдельной задачей.

---

## 6. Что НЕ доказано / границы

- «~20 мс» — субъективно; численного замера остатка нет. `outputLatency` — оценка Chrome (плавал 0.04–0.072), не физика.
- Вклад входа (`getUserMedia`/MediaStreamSource) и железа — не измерен; без loopback не отделим от `baseLatency`.
- `AudioContext.setSinkId` в Chrome 160 **не проверен runtime** (static: Chrome 110+ / MDN experimental); наличие/поведение — по протоколу §5B.
- Выигрыш `setSinkId` для BT в мс не измерен; BT-латентность остаётся BT-доменом.
- PulseCalibrator-фикс — предложение (2 файла), не применялся; требует GO/MICRO-PACK.
- Код не менялся: HEAD `e0476d6`, DIRTY 458 (3 monitor-файла после #1/#2); golden #1/rev 3.4 не тронуты.
  SHA на момент исследования: `DeviceManager.ts a13e097d…`, `MonitorRouter.ts b7cb68db…`, `PulseCalibrator.ts 19c7bc0f…`,
  `audioContext.ts 0c5f25c9…`, `MicSourceV3.ts f834e8f3…`, `MonitorAwaken.test.ts 341df8de…`.

## 7. Что нужно от 007/OWNER
1. **Протокол §5A** — OWNER/007 снимают readout остатка (base/output/track settings/sinkApi) — это даст фактическую базу «→0».
2. **PulseCalibrator-fix** (§3) — согласовать как кандидат в MICRO-PACK (2 файла + тест), после GO.
3. **`setSinkId`** — решение OWNER/007 по семантике маршрута (переключать ли playback вместе с monitor), затем кандидат в MICRO-PACK (feature-detect + fallback);
   до этого — только проверка наличия (§5B).
4. Всё остальное (numeric latencyHint, узлы, worklet, BT, hardware) — не делать/документировать как границы.

— 006, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OPTIMUS-01-FULL-MAP-2026-12-15.md  | sha256=5374e300b78216e38076ee03662bcab9e31044642572790d6750b4ed71019674 | chars=27620 =====

# OPTIMUS-01 · FULL — КАРТА И ФАКТЫ · 2026-12-15

**Задача:** O-01 (первый заход Оптимуса). **Режим:** READ-ONLY; код/конфиг/git/golden не менялись; браузер/Playwright/тяжёлые прогоны не запускались.
**Канон-снапшот (живое чтение 2026-12-15):** ветка `pitch-solutions-2026-12-10` · HEAD `e0476d6` · DIRTY 455 · dev `http://localhost:3000/beLive/`.
**SHA-256 живых файлов (16 hex):** `PitchCanvas.tsx e3e10f7cd9637ad0` · `useLivePitchFeed.ts c8777aeccab6109b` · `RehearsalRail.tsx 7ffb56690dd4a890` · `PitchFullscreen.tsx e9bf3e15902de250` · `session-viewport.ts a6013bc5ea710429` · `upcoming-notes.ts ec4e4f900e7fbe27` · `f1-precompute.service.ts b01a2a2c31bbe9c3` · `f1-source.ts 76a67a6bc29437d7` · `PitchVizBridge.tsx 5d242130668c8294` · `Sandbox702Layer.tsx 14f0befc8e6530c5` · `perf-probe.ts c5697321e4fd9f2e`.
**Правило доказательств:** код — источник факта; всё, что не подтверждено кодом/артефактом, помечено `ГИПОТЕЗА`. Числа из golden помечены источником.

Масштаб данных (golden Phase 3a, `team-m/reports/phase3a-golden-2026-12-15/`): полный стем `Metallica - The Unforgiven II_vocals.mp3` → **18 583 кадра** (hop 1024 @48 kHz, 396.4 с); `layer-R`: voiced `midi != null` = **11 355**; при `conf>=0.5` (lineConfFloor F1) ≈ **9 898** (расчёт по `layer-R.ndjson`); `layer-L-stats.det.json`: med7nc `voicedIn 11355 → voicedOut 11315`, `gaps 40`, `jumpsBefore 1943 → jumpsAfter 186`, `rejected 0`. Оценка структуры F1-контура по golden-R с параметрами `variantContourParams(Y)` (`f1Params(48000,1024)`): ~1062 сегмента / ~415 нот (оценка автора, не замер runtime; `f1-source.ts:81-97`, `upcoming-notes.ts:803-832`).

---

## 1. Что такое «Full» — три разные поверхности (не путать)

| # | Название | Вход | Что реально делает | file:line |
|---|---|---|---|---|
| F-01 | **«весь трек»** (`wholeSong`) | кнопка в шапке PITCH «весь трек» | `openSurface('wholeSong')` → `surface='wholeSong'`; `viewport.requestMode('whole', level)`; рендер `PitchFullscreen` без `mode` → `mode='whole'`; внутренний `level='block'`; окно вьюпорта `[-0.3, tMax+0.3]` — **вся партия в одну ширину**; compact-полотно под оверлеем `paused` | `RehearsalRail.tsx:446-447,382-386,493-513,467`; `PitchFullscreen.tsx:31,77-79,86`; `session-viewport.ts:74-75` |
| F-02 | **⛶ Fullscreen PitchLine** (`practiceFullscreen`) | кнопка ⛶ в плавающем зуме | `openSurface('practiceFullscreen')` → `viewport.requestMode('practice', level)`; `PitchFullscreen mode='practice'`, `level`=текущий (`word/line/block`); окно **следует за курсором** (span 1.5/8/40 с), НЕ вся партия; заголовок «Пич · вся партия» и футер «полный контур: вся партия в одной ширине» — **подпись не совпадает с поведением** | `RehearsalRail.tsx:489-490,514-537`; `PitchFullscreen.tsx:49,56-62,78,91-95`; `session-viewport.ts:71-76` |
| F-03 | Dev-песочница `LineV2Layer` | `?linev2=1` + `?s702=1` | только developer-диагностика, не продукт | `Sandbox702Layer.tsx:65,213-216`; `dev-diagnostics.ts:37-39` |

**Дополнительно (важно для «Full»):**
- F-04 · `PitchFullscreen` — портал в `document.body` (`createPortal`, `PitchFullscreen.tsx:98`) из-за `backdrop-filter` у рейла (комментарий :44-45).
- F-05 · Обе поверхности — **один и тот же `PitchCanvas`**; различие только в `mode`/`level` вьюпорта и `perfTag` (`'whole'`/`'practice'`), `PitchFullscreen.tsx:77-89`.
- F-06 · `RehearsalRail` — **продукт**, не песочница: `Sandbox702Layer` теперь `enabled = testMode || active` без гейта `?s702=1` (комментарий «MP-04», `Sandbox702Layer.tsx:74-77`); `PitchVizBridge` монтируется в репетиции без гейта `?s702` (`App.tsx:342`, комментарий строкой выше устарел).
- F-07 · Побочный эффект: `Sandbox702Layer` при `enabled` пишет `root.dataset.s702='on'` **безусловно** (`Sandbox702Layer.tsx:151`), а `PitchCanvas.draw()` считает `clean = dataset.s702==='on'` (`PitchCanvas.tsx:748`). Значит **в обычной репетиции (без `?s702=1`) `clean=true`**. Следствия в §4 (H-04).

---

## 2. Поток данных в Full: источник → store → payload → canvas → draw

### 2.1 Источники Reference (конкурирующие)

| Источник | Кто строит | Каденция | Формат f0 | Включается когда | file:line |
|---|---|---|---|---|---|
| **F1 contour** (authoritative для отрисовки) | `installF1Precompute()` на boot слушает `belive:track-urls-ready` → `processReady` | один раз на трек/generation (или из IDB-кэша) | `f0Cents = midiF*100` (сырой float, без квантования; snap ±6 полутонов в stabilize) | всегда, если совпали trackId/generation/url; `f1Reference!=null` | `main.tsx:30`; `f1-precompute.service.ts:112-251,257-263`; `f1-source.ts:58-78,134-185`; `upcoming-notes.ts:405-446` |
| **Offline-контур полного стема** (`useLivePitchFeed`) | фоновый эффект, `analyzeVocalsFrames(url,{chunkSec:0.25})` | один раз на `(trackId|url)`; опрос интервалом 500 мс | `f0Cents = midi*100` (**квантован по полутону!**), затем med7nc | после завершения анализа | `useLivePitchFeed.ts:55-74,366-393`; `upcoming-notes.ts:882-913` |
| **Bridge live** (`PitchVizBridge` → `pitchViz.store`) | движок на vocalReferenceTap, `publish()` | таймер **60 мс** (`PUBLISH_MS`) | `midi*100` (toFixed(1)) по ctx-времени; буфер `BUFFER_MS=600000` | всегда в репетиции, пока буфер не пуст | `PitchVizBridge.tsx:35-36,133-156,265-304,449` |
| **TON·LAB** (`useTonStore`) | `toneFrames` | по изменению fingerprint | `midi*100` | если выбран TON·LAB ref | `useLivePitchFeed.ts:226-274,480-486,520-528` |

**Кто побеждает в `useLivePitchFeed.pull()`** (подписка на стор, `useLivePitchFeed.ts:309-358`):
- `base = _offlineFrames.length > 0 ? _offlineFrames : st.ref` (`:334`), `baseSr = 1000` для offline, иначе `meta.sr` (`:335`);
- `line = applyReferenceLine(base, baseSr)` — **med7nc по всему base** (`:336`, `reference-line-feed.ts:71-148`, `reference-line.ts:110-191`);
- `setData(withPresentation({...}))` (`:337-353`), `meta.sr=baseSr`, `meta.live=true`, `draw.jumpCents=600` для offline (`:346`); `markReferenceLineFeed('bridge', t0)` (`:354`).
- `pull()` возвращается без работы, только если `st.meta?.writer !== 'bridge' && !st.bridge` (`:313`) — т.е. при живом бридже выполняется на **каждом** `setState` стора.
- Сигнатура: `sig = ${st.publishedAt}:${_offlineFrames.length}:${_offlineKey}` (`:315`); **любой** `publishBridgeState`/`publishVoice`/`publish` меняет `publishedAt=Date.now()` (`pitchViz.store.ts:129,134,145,164,172,183,187,192`) → сигнатура меняется → пересчёт.

**Кто реально рисуется в Canvas:**
- F1 приоритетен: `if (showRef && f1Reference) paintF1Reference(f1Reference)` (`PitchCanvas.tsx:1472-1474`);
- иначе — ветка `paint(rf)` + `paintNotes(buildNotes(toSeg(wideRef)))` (`:1478-1503`);
- `showRef` вычисляется из `presentationMode` (`:1470`), а тот — из `presentationFromData` (`RehearsalRail.tsx:76-94`) при `f1Reference != null` → `referenceReady=true` (`:87`).
- Рот-арбитраж explicit/F1: `referenceArbitration` (`RehearsalRail.tsx:98-110`), `sessionPitchModel` (`:265-288`).

**Voice** (для полноты): `st.voice` из бриджа в `pull` (`useLivePitchFeed.ts:349`); плюс `tick()` (интервал 100 мс, `:578`) пишет локальные mic-кадры и в ветке 3 может подменить payload mic-only (`:558-574`) — см. H-06.

### 2.2 Каденции в Full (сводка)

| Событие | Период/триггер | Работа за раз | file:line |
|---|---|---|---|
| Bridge `publish()` | 60 мс (таймер) | `filterByGeneration` по `refBuf`+`voiceBuf` (копии всех живых кадров, до 600 с), `setState` | `PitchVizBridge.tsx:35,158-170,265-304,449` |
| `pull()` | на каждом publish (~16.7 Гц) | при `_offlineFrames>0`: **`applyReferenceLine` по 18 583 кадрам** + `setData` | `useLivePitchFeed.ts:309-355`; `reference-line-feed.ts:71-148` |
| `tick()` | 100 мс | тёплый буфер mic, при voiceVoiced≥3 `setData` mic-only (в т.ч. в режиме бриджа) | `useLivePitchFeed.ts:473-580` |
| `PitchCanvas` RAF | ~60 Гц | расчёт окна/диапазона + `draw()` **каждый RAF** (пока `getNow` задан) | `PitchCanvas.tsx:318-526,340-369` |
| F1 precompute | 1 раз на трек (или IDB кэш) | sha256 → decode → `analyzeVocalsFrames` (chunk 0.25 с) → stabilize → buildContour | `f1-precompute.service.ts:112-251`; `f1-source.ts:163-183`; `upcoming-notes.ts:882-913` |
| Offline precompute | 1 раз на `(trackId|url)`, опрос 500 мс | `analyzeVocalsFrames(url,{chunkSec:0.25})` → `toOfflineFrames` | `useLivePitchFeed.ts:366-393` |

### 2.3 Ключевые пути кода (факты)

- `analyzeVocalsFrames` (`upcoming-notes.ts:882-913`): кэш `vocalsFrameCache` по `url` + `optsKey` (`:888-891`); `decodeVocals` кэш `pcmCache` (`:839,847-859`); поток `frameStream` (`:650-670`) → `detectFrameMidi` (`:204-385`); yield `setTimeout(0)` каждые `chunkFrames = max(8, round(chunkSec*sr/hop))` ≈ 12 кадров (`:895,900-905`); `evidencePass` (`:676-695`) при дефолтных флагах (`octaveEvidence`/`subharmonicLift` выключены) возвращает `frames` без обхода (`:682-694`); кэш пишется **только после** полного прохода (`:910-911`).
- Комментарий-замер: «окно 8 с = ~400 мс CPU; при куске 1 с блокировки 33–47 мс; кусок 0.25 с ≈ 20 мс» (`upcoming-notes.ts:788-789`). Для 396 с это порядка десятков секунд CPU и ~1550 yield-точек (оценка; runtime-замер — в плане).
- `decodeVocals` (`:847-859`) и `analyzeVocalsFrames` (`:888-891`) **не дедуплицируют in-flight вызовы**: проверка кэша и запись кэша разнесены, две одновременные заявки (F1 precompute и offline precompute) могут обе пройти miss → двойной fetch/decode/скан. `optsKey` при дефолте совпадает (`useLivePitchFeed.ts:379` `{chunkSec:0.25}` vs `f1-precompute.service.ts:50,125` `{octaveDipLift:false, octMode:'off'}`; `chunkSec` в `optsKey` не входит — `upcoming-notes.ts:803-832`). `f1-precompute` перед этим: `resolveVocalsSha256` = fetch всего файла + SHA-256 + IDB (`f1-precompute.service.ts:99-110,166`), затем load persistent cache (`:180`), иначе `ensureF1Source`.
- `ensureF1Source` (`f1-source.ts:134-185`): `decodeVocals` (`:163`) → `analyzeVocalsFrames` (`:165`) → `stabilizeFrames` (`:169`, `upcoming-notes.ts:405-485`) → `buildF1Source` (`:182`); модульный кэш на один ключ (`:128,161,183`).
- `applyReferenceLine` (`reference-line-feed.ts:71-148`): `voicedIndex` обход (`:93-96`), `refFramesToPoints` (`reference-line.ts:93-108`), `filterReferenceContour` (`reference-line.ts:110-191`: 3 копии массива точек `:118,122,143`, median по окну 7 с сортировкой **на каждую точку** `:137-143`, avg `:145-152`, line push `:167-176`, два `countJumps` `:186-187`), затем `out = frames.map(f=>({...f}))` — **копия всех 18 583 кадров** (`:111`) и `out.filter` (`:136`).
- `PitchCanvas` RAF (`PitchCanvas.tsx:318-526`): `dirtyRef.current=true` **безусловно каждый RAF**, как только есть `getNow` (`:340-369`, строка `:368`), в том числе на паузе. Ветка без вьюпорта (compact) дополнительно имеет свой `dirty=true` на retarget/follow (`:491,506`); с `viewport` (Full) — `vp.tick` (`:423-430`).
- Ветка расчёта диапазонов с `viewport` (`:398-438`): `f1Range` — **полный обход всех 18 583 точек контура** (`:409-414`) + `honestRangeCents` (сортировка ~9.9k чисел, `core.ts:88-93`); `refRange`/`voiceRange` — `filter` по всем кадрам + `honestRange` (сортировка, `core.ts:96-101`) (`:417-420`); `unionRanges` (`:422`).
- `draw()` (`:706-1656`): `clearRect`+градиент каждый вызов (`:721-726`); `inWin(layerRef)` — `filter` по 18 583 (`:811-812,819`); `inWin(layerVoice)` (`:828`); `wideRef = layerRef.filter(...)` (`:1444`) и `wideVoice` (`:1445-1447`); `frameIndex(d.ref)`/`frameIndex(d.voice)` (`:1597-1598`, кэш WeakMap по идентичности массива, `core.ts:4-13`); блок `__pvizDraw` при `dataset.s702==='on'` — `wideRef.filter(...).map(conf).sort()` (`:1575-1595`, сортировка `:1577`). **В продукт-режиме rehearsal `dataset.s702==='on'` → этот блок выполняется каждый draw** (см. F-07).
- `paintF1Reference` (`:1169-1344`): из-за `clean=true` в продукте:
  - сегментный диагностический проход `for (const segment of (clean ? input.contour.segments : []))` (`:1202-1239`) — `points.slice` + `filter` + `map` в `Frame[]` на **все ~9.9k voiced-точек** + `drawnRef.current.edges.push` на ~9.9k рёбер **каждый draw**;
  - цикл нот (`:1244-1301`): на каждую из ~415 нот собирает `cs`/`ts`, затем на каждую точку `smoothCents` в режиме `despike` (аллокация окна из 7 + сортировка, `smoothing.ts:26-46`) → path + stroke;
  - `corridorReported` — однократный DEV-обход всего контура (`:1304-1338`);
  - `refInvisible = clean && !r3Ref` (`:755`) → эталонная линия скрыта; `drawText` — no-op при clean (`:756`) → **в продукт-режиме репетиции на полотне нет ни подписей осей, ни текстов**; DOM-плашки скрыты при clean (`:644`).
- Если `f1Reference` ещё `null` (F1 грузится/ошибка) → ветка `else` (`:1478-1503`): `paint(rf, ..., refInvisible)` считает всё, но не рисует (`:1391`, `:1493`), `paintNotes(..., clean ? 'rgba(0,0,0,0)' : C.ref, ...)` — прозрачный цвет (`:1500-1501`), но `buildNotes(toSeg(wideRef))` по 18 583 кадрам всё равно выполняется (`:1436-1442,1500`). **Следствие (факт по коду): пока F1 не готов, Reference в продукт-режиме не виден вообще** (виден только голос/сетка/швы); после готовности F1 появляется линия.
- `PitchCanvas.resize` (`:212-237`): `getContext('2d', {willReadFrequently: true})` — **безусловно** (`:224`), плюс `getContext` в цикле каждый RAF (`:333`). Комментарий объясняет флаг зондом `p0-coverage-probe` под `?s702=1` (`:221-223`), но в продукте флаг ставится всегда → кандидат H-05.
- `PitchFullscreen` (`PitchFullscreen.tsx`): при каждом React-рендере считает `voiced = data.ref.filter(f => f.f0Cents !== null).length` по всем кадрам (`:41`); `liveOnly = data?.meta.live === true` (`:42`) — а `useLivePitchFeed` выставляет `live: true` и для offline-контура (`useLivePitchFeed.ts:343`), поэтому футер/метка всегда «живой поток» и подсказка «вперёд данных нет…» (`PitchFullscreen.tsx:51-55,91-95`) даже когда есть полный offline/F1-контур.
- `RehearsalRail` (`RehearsalRail.tsx`): `new URLSearchParams(window.location.search)` на каждый рендер (`:396`); `useColumnMetrics` — ResizeObserver + MutationObserver на `<html style>` с троттлом 120 мс (`:295-361`, `perfLayout()` на `apply` `:309`); `perfLayout` считает вызовы layout, не время.

---

## 3. Бюджет одного redraw в wholeSong (`mode='whole'`, окно = весь трек)

**Условия сценария:** F1 готов (`f1Reference!=null`), продукт-режим (`dataset.s702='on'` → `clean=true`), вьюпорт `whole`, 18 583 кадра / ~9 898 voiced с conf≥0.5, ~1062 сегмента / ~415 нот (оценка).

| Шаг | Работа | Сложность на кадр RAF | file:line |
|---|---|---|---|
| A1 | clock smoothing; `dirtyRef=true` | O(1), но **каждый RAF даже на паузе** | `PitchCanvas.tsx:340-369` |
| A2 | `f1Range`: обход всех точек контура + сортировка voiced | O(N_pts log N_pts), N_pts=18 583 | `:409-414`; `core.ts:88-93` |
| A3 | `refRange`/`voiceRange`: `filter` всех кадров + `honestRange` (сортировка) | O(N log N) ×2 | `:417-420`; `core.ts:96-101` |
| B1 | `clearRect` + `fillRect` + градиент на весь канвас (DPR²) | O(W·H) пикселей, **software canvas** (`willReadFrequently`) | `:721-726,224` |
| B2 | сетка/ось (цикл по полутонам) | O(диапазон/100) | `:766-788` |
| B3 | `inWin(layerRef)` filter 18 583; `inWin(layerVoice)` | O(N) + аллокация массива | `:811-812,819,828` |
| B4 | `paintF1Reference`: сегментный диаг-проход (clean) — ~9.9k `Frame`-объектов + ~9.9k edges **на каждый draw** | O(N_voiced) аллокаций | `:1202-1239` |
| B5 | `paintF1Reference`: ноты — сбор `cs/ts` и `smoothCents(despike)` (median7+sort) на каждую voiced-точку; path/stroke | O(N_voiced), ~9.9k сортировок по 7 | `:1244-1301`; `smoothing.ts:26-46` |
| B6 | `wideRef` filter 18 583; `wideVoice` filter | O(N) + аллокация | `:1444-1447` |
| B7 | voice: `fromNow(vf)`, `fromNow(wideVoice)`, `paint`, `buildNotes(toSeg(wideVoice))`, `paintNotes` (если голос есть) | O(N_voice) | `:831-832,1449-1463` |
| B8 | `__pvizDraw` (dataset.s702 on): `wideRef.filter.map.sort` | O(N log N) | `:1575-1595` |
| B9 | `frameIndex(d.ref/d.voice)`: WeakMap-кэш по идентичности массива; **новый payload каждые 60 мс** → перестройка Map 18 583 | O(N) на новый payload | `:1597-1598`; `core.ts:4-13` |
| C1 | **Параллельно с RAF**, `pull()` на каждый publish (60 мс): `applyReferenceLine(_offlineFrames)` — 3 копии точек, median7-сорт на точку ×~11 355, avg, line push, `frames.map`-копия 18 583, `filter` | O(N log 7) + O(N) аллокаций ×16.7/с | `useLivePitchFeed.ts:334-354`; `reference-line-feed.ts:71-148`; `reference-line.ts:110-191` |
| C2 | Bridge `publish()`: `filterByGeneration` копия буферов (до ~9k кадров) ×16.7/с | O(N_live) ×16.7/с | `PitchVizBridge.tsx:158-170,265-304,449` |
| C3 | React-рендер по `setData` ~16.7/с: `RehearsalRail` + `PitchFullscreen` (`voiced = data.ref.filter` по 18.5k `:41`) + `PitchCanvas` payload effect/status effect; при новом payload — `billyState` + `frameIndex` | O(N) ×16.7/с | `useLivePitchFeed.ts:337,539,562`; `PitchFullscreen.tsx:40-42`; `PitchCanvas.tsx:198-210,249-314` |

**Fallback без F1** (F1 ещё не готов / ошибка — при `clean=true` визуально пусто, но работа идёт): `paint(rf)` → `splitSegments` O(N) + `drawnRef` edges/runs (~N) + `buildNotes(toSeg(wideRef))` O(N) с медианами (`notes.ts:33-108`), плюс те же A2–A3/B1–B3/B6/B8–B9; A2 (`f1Range`) пропускается (f1=null).

**Дополнительно к Full-специфике:** в `practiceFullscreen` окно узкое (span 1.5/8/40 с), но A2/A3/B3/B6/B8/B9 **всё равно идут по всему стему** — код не отсекает по времени до обхода (F1-сегменты/ноты обходятся целиком без предварительного отсечения; в `paintF1Reference` проверка `Xv` стоит внутри цикла нот после сборки массивов `:1279`, а сегментный проход вообще без отсечения). Значит стоимость draw почти не зависит от зума — H-01/H-08.

---

## 4. Что уже инструментировано и как этим мерить (без правок кода)

### 4.1 `?perf=<tag>` (`src/sandbox702/pitchline/perf-probe.ts`)

- Включение: только `import.meta.env.DEV` и параметр `?perf` непустой (`perf-probe.ts:6-10`). `wanted` = значение параметра.
- `perfStart(tag)`: запускается из `PitchCanvas` эффекта на mount/смену `perfTag` (`PitchCanvas.tsx:316`); принимает `wanted==='1'|'any'|tag` (`perf-probe.ts:105-108`); guard — только один активный запуск (`startedAt>0`), **автостоп через 30 с** (`:124`); буферы CAP 5000 (`:10`).
- `perfTag` по поверхностям: compact = `'compact'` (`RehearsalRail.tsx:464`); wholeSong = `'whole'` (PitchFullscreen mode default `'whole'`, `PitchFullscreen.tsx:86`); practiceFullscreen = `'practice'` (`PitchFullscreen.tsx:86`; `RehearsalRail.tsx:531`).
- `PerfSnapshot` (`perf-probe.ts:36-60`): `tag, durationSec, rafFrames, fps, rafIntervalMs{p50,p95,max}, drewFrames, dirtyRatio, drawMs{p50,p95,max}, retargets, retargetsPerSec, animRestarts, ticks, tickIntervalMs, clockUpdates, clockIntervalMs, longTasks, longTaskMaxMs, layoutCalls, layoutPerSec, loopPointsAvg, loopPointsMax, dpr`.
- **Тонкости чтения:** (1) `dirtyRatio = drewFrames/rafFrames` (`:197`); (2) `perfRaf/perfDraw` идут для любого полотна, у которого `perfMatches(perfTag)` (при `?perf=1|any` это может быть несколько полотен — для чистых замеров использовать именованный тег `whole`/`practice`/`compact`); (3) `perfLoopPoints` считает **voiced-точки на сегмент** (вызывается внутри сегментного цикла, `PitchCanvas.tsx:1205`), а не сумму; (4) `longTasks` — `PerformanceObserver({entryTypes:['longtask']})` (`perf-probe.ts:116-123`), работает только там, где браузер поддерживает longtask (Chromium — да).
- Глобальные ручки (`:246-260`): `window.__perfStart(tag?)`, `__perfReport()`, `__perfStop()`, `__perfReset()`, `__perfState()`. После автостопа `startedAt=0`, можно перезапустить `__perfReset(); __perfStart('whole')`.
- `console.log('[perf]', JSON)` и `window.__perf` при стопе (`:226-231`).

### 4.2 Прочие зонды (что доступно без правок)

| Зонд | Условие появления | Что даёт | file:line |
|---|---|---|---|
| `window.__pvizDraw` | `document.documentElement.dataset.s702==='on'` (в репетиции всегда) | `w0/w1/now/lo/hi` (view и target), `refFrames`, `refVoiced`, `refConfMed`, `notesDrawn`, `dotsDrawn` — **снимок последнего draw** | `PitchCanvas.tsx:1575-1595` |
| `window.__pviz` | dataset.s702 on | `selfTest()` (инварианты приёмки), `geometry()`, `jitter()`, `a8()`, `oct()`, `r43()` | `:531-620` |
| `window.__pvizFeed.probe()` | только если в URL **есть параметр `s702`** (`diagnosticHas` проверяет наличие, `useLivePitchFeed.ts:399`; `dev-diagnostics.ts:8-14`) — например `?s702=0&perf=whole` (флаг `s702=1` не нужен, окантовка не включится) | `owner`, `storeRef`, `shownRef` (`_offlineFrames` или `st.ref`), `offline{frames,voiced,progress,key}`, `line` (последний `ReferenceLineFeedStats`), `time/shownTime` | `useLivePitchFeed.ts:420-451` |
| `window.__s702RefLine` | только при наличии параметра `s702` в URL (ставится при импорте `useLivePitchFeed`, `:37`; `reference-line-feed.ts:159-173`) | `stats()` (последний stats: `elapsedMs` = длительность последнего `applyReferenceLine`, `appliedAt`, `framesIn/out`, `voicedIn/Out`, `jumps*`, `gaps`), `feedMs()`, `uiMs()`, `path()` | `reference-line-feed.ts:167-172,128-147` |
| `window.__pvizA8`, `__pvizOct`, `__pvizR43`, `__pvizSolo` | только `?a8=1`, `?pvizoct=1`/`?s702=1&oct`, соло-режим | песочная диагностика A8/oct/r43 | `PitchCanvas.tsx:565-606,1054-1162,1627-1640` |
| `window.__f1diag` | `?f1diag=1` (DEV) | агрегат F1-контура (segments/notes/points/voiced/oct outliers/gaps) | `PitchCanvas.tsx:1184-1201`; `f1-diag.ts` |
| `window.__belive`, `__pitchOwner`, `__s702S2Log` | всегда/бридж | транспорт, владелец питча, S2-лог часов | `PitchVizBridge.tsx:230-241` |
| `PlaybackPerfOverlay` | компонент в App (`App.tsx:345`) | отдельный оверлей перф-плеера (не питча) | `PlaybackPerfOverlay.tsx:21` |

**Практический вывод про `loopPointsAvg`:** в `?perf=whole` он покажет среднее число voiced-точек в сегменте (единицы-десятки при ~1062 сегментах), а не суммарный обход 9.9k. Сумму не измеряет ни один готовый счётчик — это дыра в инструментовке (для H-04 нужен либо трассировщик DevTools, либо новый DEV-счётчик через отдельный контракт).

---

## 5. Симптомы-классы (для согласования с OWNER: что именно «глючит»)

| Класс | Что видит пользователь | Признаки в данных/коде | Где может жить |
|---|---|---|---|
| **P** · Производительность/рендер | фризы/дёрганье при открытии/прокрутке Full, «тяжело» после загрузки трека, низкий FPS, нагрев | `drawMs p95` высок, `fps<55`, `longTasks>0`, `longTaskMaxMs>50`, `dirtyRatio≈1` на паузе, высокий CPU без воспроизведения | H-01..H-05, H-08, H-09 |
| **V** · Визуал линии | «пусто» пока грузится, контур появился позже/другой формы; ступеньки/прыжки по полутонам; дёрганье вертикали; отсутствие подписей/плашек | F1-loading → пусто в clean (факт §2.3); F1 vs offline `midiF*100` vs `midi*100`; вертикаль p5–p95 с гистерезисом | H-04, H-07, H-08 |
| **D** · Поток данных/источники | мигание/подмена контура при пении с микрофоном; Reference пропадает на мгновение; разные линии в разных поверхностях | `tick()` ветка 3 (`useLivePitchFeed.ts:558-574`) без проверки `bridgeOwns()`; `pull()` каждые 60 мс; `meta.live=true` при offline; подписи Fullscreen не соответствуют practice-режиму | H-06, H-07, F-02 |
| **C** · Координация/нагрузка при загрузке | подвисания в первые N секунд после выбора трека; два прогресса/двойная работа | F1 precompute + offline precompute одновременно (`analyzeVocalsFrames` ×2 при гонке), `resolveVocalsSha256`, chunk-анализ на главном потоке | H-03, H-10 |

---

## 6. Вопросы OWNER/007 (до выводов и оптимизаций)

- **Q-01 (OWNER):** что вы называете **«Full»** — кнопка «весь трек» (F-01, вся партия в одну ширину), ⛶ Fullscreen PitchLine (F-02, окно следует за плейхедом), или оба? (F-02 дополнительно носит заголовок «Пич · вся партия» и футер про «всю партию», хотя показывает окно вокруг курсора.)
- **Q-02 (OWNER):** какой именно симптом: (а) тормоза/фризы/низкий fps; (б) дёргание/прыжки линии; (в) линия пропадает/мигает; (г) «пусто» после открытия трека; (д) долгая загрузка; (е) «ступеньки» по полутонам? Когда: на паузе / в воспроизведении / при пении в микрофон / после seek / сразу после загрузки трека?
- **Q-03 (OWNER):** «глючит» происходит на каком треке и с каким микрофоном (нужен ли в замере активный mic-стрим, как в golden)? Длительность трека?
- **Q-04 (007):** разрешаете ли `?perf=whole|practice|compact` замеры (и, при необходимости, `?s702=0&perf=...` для `__pvizFeed`/`__s702RefLine`) в окне после завершения Chrome-runner 006 / 2-го producer-захвата 007? Допустим ли HeadlessChrome/160 (как в golden) + один живой Chrome с DPR 2 для сверки?
- **Q-05 (007):** при замере допустимо ли использовать Playwright DevTools trace (запись 10 с) для разложения главного потока (draw / React commit / applyReferenceLine / publish)? Сохранять ли `__perf` JSON и trace-артефакт в `team-m/reports/optimus/`?

---

## 7. Реестр ключевых фактов (сводно, file:line)

1. Три «Полных» поверхности определены: `RehearsalRail.tsx:446-447,489-490,493-537`; `PitchFullscreen.tsx:31,77-95`; `session-viewport.ts:71-76`.
2. `RehearsalRail` — продукт, не песочница; `enabled = testMode || active` без `?s702`: `Sandbox702Layer.tsx:74-77`; `App.tsx:343`.
3. `dataset.s702='on'` ставится всегда при `enabled`: `Sandbox702Layer.tsx:151` → `clean=true` в продукте: `PitchCanvas.tsx:748`, `:534`.
4. `clean=true` прячет эталон/текст/плашки (`PitchCanvas.tsx:755-756,644,1501`) и включает сегментный диагностический проход на каждом draw (`:1202-1239`).
5. `dirtyRef.current=true` каждый RAF при наличии `getNow`, в т.ч. на паузе: `PitchCanvas.tsx:340-369` (строка `:368`).
6. Каждый RAF в whole-режиме: полный обход F1-точек + сортировки (A2/A3), filter по 18 583 (B3/B6), F1-проход по всем точкам/нотам (B4/B5), `__pvizDraw` sort (B8): `PitchCanvas.tsx:409-420,819,828,1202-1301,1444,1575-1595`.
7. `willReadFrequently:true` безусловно (не только диагностика): `PitchCanvas.tsx:221-225`; `getContext` также в цикле `:333`.
8. F1 precompute — на главном потоке, чанк 0.25 с ≈ 20 мс заявлено комментарием: `upcoming-notes.ts:788-789,895,900-905`; `f1-source.ts:163-183`.
9. Два вызова `analyzeVocalsFrames` (F1 и offline) с совпадающим `optsKey` и без in-flight дедупликации: `useLivePitchFeed.ts:379`; `f1-precompute.service.ts:50,125,196`; `upcoming-notes.ts:803-832,847-859,882-891`; кэш пишется после полного прохода `:910-911`.
10. `pull()` при живом бридже считает `applyReferenceLine` по всему offline-контуру на каждом publish (~16.7 Гц, т.к. `PUBLISH_MS=60`): `useLivePitchFeed.ts:309-354`; `PitchVizBridge.tsx:35,265-304,449`; `pitchViz.store.ts:145,172,183`.
11. `bridgePublication` копирует буферы `filterByGeneration` на каждом publish: `PitchVizBridge.tsx:158-170,265-304`.
12. `tick()` (100 мс) может писать mic-only payload в обход бриджа без проверки `bridgeOwns()`: `useLivePitchFeed.ts:473-580` (ветка 3 — `:558-574`).
13. В продукте при `clean=true` и неготовом F1 Reference невидим (но вычисляется): `PitchCanvas.tsx:1472-1503,755-756`.
14. `PitchFullscreen` считает `voiced` filter по всем кадрам каждый рендер: `PitchFullscreen.tsx:40-42`; `liveOnly` всегда true для feed: `useLivePitchFeed.ts:343`; `PitchFullscreen.tsx:42,91-95`.
15. Инструментовка есть (`?perf=<tag>`, 30 с автостоп, `__perf*`, `__pvizDraw`, `__pviz.selfTest`, `__pvizFeed`, `__s702RefLine`): `perf-probe.ts:105-125,184-215,246-260`; `PitchCanvas.tsx:316,1575-1595`; `useLivePitchFeed.ts:399-452`; `reference-line-feed.ts:159-173`.
16. Дыры инструментовки: нет счётчика суммарных обходов/аллокаций в draw; нет таймингов секций draw; `loopPointsAvg` — на сегмент; `__pvizFeed`/`__s702RefLine` требуют параметр `s702` в URL; `applyReferenceLine.stats.elapsedMs` есть, но только последний вызов.

**Границы:** ничего в `src/**`, конфигах, git, golden, отчётах 006/007 не изменялось. Запусков браузера/Playwright/тяжёлых нагрузок не было. Гипотезы вынесены в OPTIMUS-02.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OPTIMUS-02-HYPOTHESES-AND-MEASUREMENT-2026-12-15.md  | sha256=0198c53807f2b4808596aea978cf9ab54ff2fbb61b6b96c4e33d7f74710cc180 | chars=22073 =====

# OPTIMUS-02 · Гипотезы и план измерений (PitchLine / Full)

**Агент:** Оптимус · **дата:** 2026-12-15 · **режим:** read-only (ничего не запускалось, браузер не открывался, код/конфиги/git не менялись).
**Опирается на:** `team-m/reports/optimus/OPTIMUS-01-FULL-MAP-2026-12-15.md` (карта и факты file:line).
**Граница:** это НЕ quality-гейт и не разбор детектора — только рендер/данные/поток/UI. R/C/L parity golden, контракт rev 3.3, пороги/R2, `F1_ALGORITHM_VERSION` (`f1-v2-2026-12-11-ab`) — не трогаем и не предлагаем менять.

Статусы: **гипотеза** — не доказано; **эксперимент** — как проверить; **факт** — из кода/артефакта.

---

## 1. Факты-якоря (из O-01, кратко)
- F-01 `compact` (perfTag `compact`), F-02 `wholeSong` («весь трек», perfTag `whole`), F-03 `practiceFullscreen` (⛶, perfTag `practice`) — `RehearsalRail.tsx:51,382-386,446-447,489-490,493-537`; `PitchFullscreen.tsx:31,78,86`.
- В бою при `viewport` каждый RAF: фильтры по всему ref/voice + обход точек F1 + `vp.tick` (`PitchCanvas.tsx:398-438`); `dirtyRef=true` каждый кадр при наличии `getNow` (:340,368); `draw()` :706.
- При готовом F1 рисуется `paintF1Reference` (:1472–1474), fallback — `paint(rf)` + `buildNotes(toSeg(wideRef))` (:1493,:1500).
- `useLivePitchFeed.pull` на каждую публикацию моста (60 мс) пересчитывает `applyReferenceLine` над всем стемом, если `_offlineFrames` не пуст (`useLivePitchFeed.ts:315,334,336`; `PitchVizBridge.tsx:35,449`; `reference-line-feed.ts:71-148`).
- На каноническом стеме 18 583 кадра (Phase 3a `RUNNER-REPORT-2026-12-15.md`).
- Инструментовка: `?perf=<tag>` → `PerfSnapshot`; `__perfReport/Start/Stop/Reset/State`; `?s702=1` → `__pvizFeed`/`__pvizStore` (**но `clean`-режим меняет отрисовку** — для чистых замеров не включать); `?f1diag=1` → `__f1diag`.
- Поправка к инструментовке: `PerfSnapshot.retargets` и `animRestarts` при наличии `viewport` не наполняются (`perfRetarget()` вызывается только в legacy-ветке `!vp`, `PitchCanvas.tsx:489`; `perfAnimRestart` вызовов в коде нет). Не интерпретировать их нули как «ретгетов нет».
- `perfDraw` измеряет только `draw()` (:512–521), без T-1..T-6 до draw; `perfLoopPoints` — только в `clean`-ветке (:1205).

---

## 2. Ранжированные гипотезы

### H-01 · «Кадр считается всегда, даже когда окно/данные не меняются» (в т.ч. на паузе) — ВЫСОКИЙ приоритет
- **Механизм (факт кода):** при наличии `getNow` `dirtyRef.current = true` ставится безусловно каждый RAF (`PitchCanvas.tsx:340-369`, :368); `draw()` выполняется каждый кадр (:510-522). В `whole` окно и вертикаль статичны (`session-viewport.ts:74-76`), но кадр всё равно перерисовывается.
- **Предсказание:** `dirtyRatio ≈ 1`, `drewFrames ≈ rafFrames`; `drawMs.p50/p95` в `whole` практически одинаковы на игре и на паузе; на паузе `fps ≈ 60`, нагрузка сохраняется.
- **Эксперимент:** S2 (whole, play) и S2-pause (whole, транспорт стоит, `now > 0`) — сравнить `dirtyRatio`, `drawMs`, `fps`.
- **Метрика/порог:** `dirtyRatio > 0.95` **и** `drawMs.p95 > 8 ms` (половина бюджета 60 Гц) → подтверждено. Если `drawMs.p50 < 2 ms` — класс P маловероятен, смотреть V/D.
- **Риск:** низкий (изменение только display-цикла; не менять `shouldScheduleRaf` контракт теста `raf-lifecycle.test.tsx`; пауза не должна «замораживать» смену данных/окна).

### H-02 · «Вьюпорт-расчёт на каждом кадре: полный filter + sort по всему стему» — ВЫСОКИЙ
- **Механизм (факт кода):** `vp.tick`-ветка: `refRange = honestRange((presentation.ref ?? ref).filter(...))`, `voiceRange = ...`, обход **всех** `f1.contour.points` (`PitchCanvas.tsx:407-422`); `filter` сканирует ВЕСЬ массив (18 583), в `whole` результат = весь стем, `honestRange` делает ещё filter+map+sort (`core.ts:96-101,88-93`). `wide = [-0.3-5, tMax+0.3+1]` покрывает всё (`:401-403`).
- **Предсказание:** `drawMs` и интервал кадра растут с длиной трека; в `whole` скачок относительно `compact`; профиль DevTools показывает hot-кадры в `filter`/`sort`/`honestRange` вне `draw()` (PerfSnapshot это не видит — его `drawMs` только вокруг `draw`).
- **Эксперимент:** S1 (compact) vs S2 (whole) на одном треке в одном состоянии F1; плюс Performance-запись 15–20 с в `whole` (DevTools → Performance → JS Self).
- **Метрика/порог:** `rafIntervalMs.p95 > 20 ms` при `fps < 50` в `whole` при `drawMs.p95 ≤ 8 ms` → значит, врeмя уходит ДО draw (T-1..T-6), т.е. вклад T-2..T-4; целевой ориентир после оптимизации — `fps ≥ 55`, `rafIntervalMs.p95 ≤ 20 ms`.
- **Риск:** средний (вертикаль/окно — инварианты тестов viewport; менять только стратегию вычисления, не итоговые значения; hold/shrink 900 мс и квант 200 ¢ — сохранить).

### H-03 · «F1-отрисовка: despike с аллокацией и sort на КАЖДУЮ точку каждого кадра» — ВЫСОКИЙ
- **Механизм (факт кода):** `paintF1Reference`: цикл по нотам `:1267-1301`, на ноту собирает `cs[]/ts[]` (:1270-1277), на каждую точку `smoothCents(cs,i,anchor,mode)` (:1283) → `smoothing.ts:26-46`; дефолт `despike` (:9-12) → на точку массив из 7 значений + `median` = `sort` (:39-45). В `whole` все ноты в окне → почти все voiced-точки контура на каждый кадр.
- **Предсказание:** `drawMs` растёт линейно с числом voiced-точек контура; в Performance-записи — горячий `smoothCents`/`median`/GC (много короткоживущих массивов); на длинном/певучем стеме тяжелее, чем на коротком.
- **Эксперимент:** S2; Performance-запись 10 с; (опционально после GO) микрозамер времени участка :1267–1301 инструментацией, предложенной через 007→Operator.
- **Метрика/порог:** `drawMs.p95 > 8 ms` при F1-ready и отсутствии прочих аномалий; в профиле доля `smoothCents` > 30 % времени draw → подтверждено.
- **Риск:** низкий для display-only кэша результата сглаживания (зависит только от `cs`, anchor `n.pitchCents`, `smoothMode`); алгоритм `smoothCents` не менять.

### H-04 · «Fallback-путь (без готового F1) тяжелее F1-пути» — СРЕДНИЙ-ВЫСОКИЙ
- **Механизм (факт кода):** без `f1Reference` каждый `draw` делает `toSeg(wideRef)` (map 18 583 объектов, :1436-1442,:1444), `buildNotes` (:1500; `notes.ts:33-108`, median-sort на ноту), `paint(rf)` (`splitSegments` `core.ts:49-86`, `lineTo`/`edges.push` на кадр :1347-1424), `paintNotes` (`notes-render.ts:10-74` с тремя filter).
- **Предсказание:** в окне времени, когда offline-контур уже есть (`_offlineFrames` заполнен), а F1 ещё не ready (или не активен), `drawMs` существенно выше, чем после F1-ready; после ready — падает.
- **Эксперимент:** S5 (холодный старт трека без F1-кэша, если возможно — зафиксировать `fromCache` по `__f1diag`/`f1Loading`-плашке) — замер до/после готовности; либо S2 при `?pvizSrc` (explicit отключает F1 — `RehearsalRail.tsx:104-107`), но тогда сменится и содержимое.
- **Метрика/порог:** `drawMs.p50` fallback / F1-ready > 2× → подтверждено; ориентир.
- **Риск:** средний (это ещё и визуальная ветка; менять только вычисления/кэш, не семантику нот).

### H-05 · «`pull()` пересчитывает med7nc по всему стему ~16.7 раз/с» — СРЕДНИЙ
- **Механизм (факт кода):** `PitchVizBridge` публикует каждые 60 мс (`PitchVizBridge.tsx:35,449`) → `publishedAt` меняется (`pitchViz.store.ts:145,172,183,187`) → `pull` (`useLivePitchFeed.ts:309-359`) при непустых `_offlineFrames`: `base=_offlineFrames` (:334), `applyReferenceLine(base,1000)` (:336) = клон всех кадров + обход точек (`reference-line-feed.ts:111-126`) + статистика (`:133-145`), затем `setData` (:337-353) → ре-рендер рейла и `setPayload` канваса (:198-210).
- **Предсказание:** даже когда F1 рисует поверх (`:1472-1474`) и даже если оверлей открыт, каждые 60 мс на главном потоке крутится полностемовый med7nc; `__pvizFeed.probe().line.elapsedMs` показывает миллисекунды на проход.
- **Эксперимент:** S0 (после загрузки трека) + во время игры посмотреть `__pvizFeed.probe().line` (нужен `?s702=1` — отдельный прогон, помнить про `clean`); Performance-запись покажет периодические ~60 мс-циклы `applyReferenceLine`.
- **Метрика/порог:** `elapsedMs ≥ 2 ms` → ≈3.3 % ядра при 16.7 Гц; `≥ 5 ms` → 8 %+; плюс стоимость ре-рендера. Ориентир: кэшировать результат по `_offlineKey`/`base` при неизменном `st.ref` (не менять канон med7nc).
- **Риск:** средний для data-flow (не менять результат med7nc; следить, чтобы live-часть не «застывала»).

### H-06 · «Двойной предрасчёт стема + синхронный финиш (long task)» — СРЕДНИЙ
- **Механизм (факт кода):** offline-контур (`useLivePitchFeed.ts:366-393`) и F1 precompute (`f1-precompute.service.ts:196`, install на boot `main.tsx:30`) оба зовут `analyzeVocalsFrames` (`upcoming-notes.ts:882-913`). Кэш `vocalsFrameCache` проверяется на входе (:889-891), **in-flight дедупликации нет** → при одновременном старте два прохода `frameStream` по всему стему. Финал F1 синхронный: `stabilizeFrames` (клон всех кадров + медианы ±2, `:405-470`) + `buildContour` (`buildContour.ts:82-168`) без yield. `evidencePass` (:910 → :676-695) по умолчанию no-op (флаги не заданы).
- **Предсказание:** при cold-старте трека — long task на финише F1 (PerfSnapshot `longTasks`/`longTaskMaxMs`, если окно замера накрывает); при совпадении стартов — удвоенное время до готовности. Нулевой `elapsed` у evidencePass подтверждает, что он не причина.
- **Эксперимент:** S5 — записать Performance-запись с момента загрузки трека до ready F1; PerfSnapshot-окно 30 с с открытия; зафиксировать `longTasks` и длительности.
- **Метрика/порог:** `longTaskMaxMs ≥ 50 ms` в районе ready → подтверждено; ориентир — ≤ 50 ms / разбить финиш на куски (через отдельный GO).
- **Риск:** средний (data-flow; не менять ключи кэша/версию F1; parity golden — только косвенно).

### H-07 · «Переключение источника Reference меняет облик линии в Full» — СРЕДНИЙ (визуальный)
- **Механизм (факт кода):** источники идут чередом: live-мост (120 с, `useLivePitchFeed.ts:25`; буфер моста 600 000 мс `PitchVizBridge.tsx:36`) → offline весь стем, **квантованный по полутону**: `f0Cents = midi*100` (`useLivePitchFeed.ts:60`) → F1 (`midiF*100`, не квантован, `f1-source.ts:61`). Приоритет: explicit → F1 → fallback (`RehearsalRail.tsx:98-110,265-288`; `PitchCanvas.tsx:1472-1500`). В `whole` окно = весь трек: переход «ступеньки → плавная линия» виден сразу по всему полотну.
- **Предсказание:** в момент готовности F1 (или появления `_offlineFrames`) рисунок в `whole` резко меняется; возможен скачок вертикали (hold/квант 200 ¢, `session-viewport.ts:77-86`) и смена `presentationMode`.
- **Эксперимент:** видеозапись/скриншоты `whole` до/после ready; `__pvizFeed.probe()` (`offline.frames`, `progress`, `shownTime`) и плашка «считаю контур стема…» (`PitchFullscreen.tsx:51-54`); зафиксировать таймстемпы.
- **Метрика/порог:** качественно: есть/нет видимая смена облика; это **не** quality-вывод (качество — нить 006/007).
- **Риск:** высокий для UX; правки — только через 007/OWNER; никаких изменений математики детектора.

### H-08 · «Вертикаль/окно „дышит“ в practice; в whole — стабильна, но пересчитывается» — НИЗКИЙ-СРЕДНИЙ
- **Механизм (факт кода):** вертикаль = `hold` (расширение сразу, сужение через 900 мс, квант 200 ¢) `session-viewport.ts:77-86`; в `practice` окно следует за now экспонентой tau 0.08 (:92-98), span word/line/block 1.5/8/40 с (:71); в `whole` — `[-0.3, tMax+0.3]` (:75). `vp.tick` создаёт новый объект `view` каждый тик даже при неизменных значениях (:87-99).
- **Предсказание:** в `practice` — периодические изменения масштаба Y при смене секций (визуально «прыгает»); в `whole` — статично после стабилизации (но T-2..T-4 всё равно считаются каждый кадр).
- **Эксперимент:** S3 (practice) визуально + Performance; S2 — убедиться, что диапазон не меняется после старта.
- **Метрика/порог:** визуальная фиксация; `retargets` в PerfSnapshot не использовать (см. поправку).
- **Риск:** низкий.

### H-09 · «`willReadFrequently:true` + `getContext` каждый кадр на HiDPI» — НИЗКИЙ-СРЕДНИЙ
- **Механизм (факт кода):** контекст создаётся/берётся с `{ willReadFrequently: true }` в `resize` (:224) и **в каждом кадре** (:333); `willReadFrequently` переводит 2D-канвас в software-режим (нужен для пиксельного чтения probe :221-224, но применяется всегда, не только при `?s702`).
- **Предсказание:** `drawMs` растёт с DPR/площадью полотна (полноэкранный оверлей + DPR 2); на DPR 1 — заметно ниже.
- **Эксперимент:** S2 при DPR 1 и DPR 2 (DevTools device toolbar) — сравнить `drawMs` и `dpr` из PerfSnapshot.
- **Метрика/порог:** `drawMs.p95(DPR2) / drawMs.p95(DPR1) ≥ 2.5` → вклад растеризации/режима контекста существенен.
- **Риск:** средний (переключение режима контекста может сломать `?s702`-probes; делать только с проверкой probe-пути; без правок — гипотеза).

### H-10 · «Layout-наблюдатель рейла (120 мс throttle)» — НИЗКИЙ
- **Механизм (факт кода):** `useColumnMetrics` (`RehearsalRail.tsx:295-361`): MutationObserver на `html[style]` (комментарий :345 — внешний писатель 12 CSS-переменных каждый кадр), `setTimeout`-троттл 120 мс (:331-339) → `getComputedStyle` + `offsetHeight` + `getBoundingClientRect` (:308-329), `perfLayout()` :309.
- **Предсказание:** `layoutCalls/layoutPerSec` ≈ 8/с во время игры; long tasks маловероятны.
- **Эксперимент:** S1..S3: смотреть `layoutCalls`, `layoutPerSec`, `longTasks`.
- **Метрика/порог:** `layoutPerSec > 0` подтверждает факт; вклад оценивать по Performance (Layout/Recalculate Style).
- **Риск:** низкий.

---

## 3. Минимальный набор runtime-измерений (протокол для 007/OWNER)

**Условия (зафиксировать в отчёте):** Chrome (версия), окно/DPR (запишется в `dpr`), один и тот же трек (trackId + длительность), dev `http://localhost:3000/beLive/`, вкладка в фокусе, расширения выключены. **Только после завершения работ 006/007 по Phase 3a** (TREE-ID/CPU/браузер общие).
**Параметры URL:** `?perf=<tag>` читается на импорте модуля (`perf-probe.ts:6-9`) → менять тег = перезагрузка страницы.
**Не включать `?s702=1` в чистых замерах** — он включает `clean`-режим и меняет отрисовку (`PitchCanvas.tsx:748-756,1202-1239,1499-1501`). Прогоны с `?s702=1` — отдельные, только для `__pvizFeed.probe()`/`__f1diag`.

### Сценарии
1. **S0 · Подготовка.** Открыть `http://localhost:3000/beLive/?perf=whole`, выбрать трек, дать предрасчёту завершиться (прогресс-плашка «Готовлю карту вокала» исчезла / прошло ≥ 15 с после загрузки трека — F1 кэш/предрасчёт). Убедиться, что транспорт `currentTime > 0` (проиграть 1–2 с и поставить паузу).
2. **S1 · compact (база).** В консоли: `__perfReset(); __perfStart('compact')` → Play 30 с → `__perfStop()` → сохранить JSON (`window.__perf`).
3. **S2 · whole, play.** Нажать «весь трек» (F-02). В консоли: `__perfReset(); __perfStart('whole')` → Play 30 с → `__perfStop()` → сохранить JSON.
   *Вариант автоматического старта:* при открытии оверлея канвас сам вызывает `perfStart('whole')` (30 с таймер, `perf-probe.ts:124`), но ручной `__perfReset(); __perfStart('whole')` надёжнее (перезапуск таймера после открытия).
4. **S2-pause · whole, пауза (проверка H-01).** Оставаясь в «весь трек» на паузе (транспорт стоит, `currentTime > 0`): `__perfReset(); __perfStart('whole')` → 20 с без действий → `__perfStop()` → JSON.
5. **S3 · practiceFullscreen, play.** Esc → кнопка ⛶ (F-03). `__perfReset(); __perfStart('practice')` → Play 30 с → `__perfStop()` → JSON.
6. **S4 · профиль DevTools (breakdown, для H-02/H-03).** В `whole` (F1 ready, идёт игра): DevTools → Performance → запись 15–20 с → сохранить профиль; отдельно запись 10 с на паузе (H-01). Смотреть: Scripting/GC, горячие функции (`smoothCents`, `honestRangeCents`, `filter`, `applyReferenceLine`, `buildContour`, `stabilizeFrames`).
7. **S5 · холодный старт (H-06/H-04/H-07, опционально).** Перезагрузить страницу с `?perf=whole`, открыть трек; зафиксировать: время от клика до исчезновения прогресса F1; при открытом оверлее `__perfReport()` (longTasks придутся на окно 30 с); видеозапись/скрин `whole` в момент ready.
8. **S6 · `?s702=1` диагностика (отдельно, для H-05/H-07).** Открыть `?s702=1`, дождаться offline-контура, выполнить в консоли: `__pvizFeed.probe()` — записать `line.elapsedMs`, `offline.{frames,voiced,progress,key}`, `shownTime`; сравнить с длиной стема.

### Что записать (форма)
- JSON `PerfSnapshot` (поля: `tag,durationSec,rafFrames,fps,rafIntervalMs{p50,p95,max},drewFrames,dirtyRatio,drawMs{p50,p95,max},retargets,retargetsPerSec,animRestarts,ticks,clockUpdates,longTasks,longTaskMaxMs,layoutCalls,layoutPerSec,loopPointsAvg,loopPointsMax,dpr`) — из `window.__perf` или консоли `[perf] ...`.
- Для S0/S5: `__pvizFeed.probe()` (при `?s702=1`), `__f1diag`, наличие/отсутствие плашки, `trackId`, длительность трека, Chrome/ОС/DPR.
- Для S4: файл профиля DevTools (или скриншот top-down) — приложить к отчёту.

### Как читать (первые пороги)
| Признак | Что значит | Куда смотреть |
|---|---|---|
| `fps < 50` или `rafIntervalMs.p95 > 20 ms` в `whole` | пропуск кадров | H-01/H-02 (если `drawMs` мал — время до `draw`) |
| `drawMs.p95 > 8 ms` в `whole` при F1-ready | тяжёлый `draw` | H-03 (если в профиле `smoothCents`) / H-04 (fallback) |
| `dirtyRatio ≈ 1` и `drawMs` одинаковы play/pause | кадры рисуются вхолостую | H-01 |
| `drawMs` fallback ≫ F1-ready | тяжёлый fallback-путь | H-04 |
| `longTaskMaxMs ≥ 50 ms` около ready F1 | синхронный финиш | H-06 |
| `line.elapsedMs` ≥ 2–5 ms при игре | med7nc всем стемом каждые 60 мс | H-05 |
| `layoutPerSec ≈ 8` | layout-наблюдатель | H-10 |

---

## 4. Файлы/функции под подозрением (стоимость — оценка по коду, НЕ измерение)

| Место | Что | Оценка стоимости | file:line |
|---|---|---|---|
| `PitchCanvas.tsx` 398–438 | фильтры + `honestRange` + обход F1-точек каждый RAF | O(N)+O(N log N) на кадр в whole, N=18 583 | :407-422 |
| `core.ts` 88–101 | `honestRangeCents` (копия+sort), `honestRange` (filter+map) | O(N log N) | `core.ts:88-101` |
| `PitchCanvas.tsx` 1169–1344 | `paintF1Reference`: `smoothCents` на точку | O(V) с alloc+sort(7) на точку | :1267-1301; `smoothing.ts:39-45` |
| `PitchCanvas.tsx` 1436–1501 | fallback: `toSeg`/`buildNotes`/`paint`/`paintNotes` | O(N) + allocs 18.6k/кадр | :1436-1442,1493,1500; `notes.ts:33-108`; `notes-render.ts:10-74` |
| `PitchCanvas.tsx` 811–828,1444–1447 | `inWin`/`wideRef` фильтры каждый draw | O(N) ×3 | :811-828,1444-1447 |
| `useLivePitchFeed.ts` 309–359 + `reference-line-feed.ts` 71–148 | `applyReferenceLine` над всем стемом на каждый publish | O(N) @ ~16.7 Гц | :315,334,336; `PitchVizBridge.tsx:35,449` |
| `upcoming-notes.ts` 882–913, 405–470 | кусочный анализ (yield 0.25 с) + синхронный финиш F1 | O(N) в кусках ×2 потребителя; финиш sync | :894-904,910; :405-470 |
| `f1-source.ts` 163–182 + `buildContour.ts` 82–168 | decode+analyze+stabilize+contour (sync финал) | O(N), `median` на ноту | :163-182; `buildContour.ts:82-168` |
| `session-viewport.ts` 72–99 | новый объект `view` каждый тик, follow | O(1)+alloc/кадр | :87-99 |
| `RehearsalRail.tsx` 295–361 | MutationObserver/троттл 120 мс + forced layout | ~8 Гц | :308-349 |
| `PitchCanvas.tsx` 224,333 | `getContext('2d',{willReadFrequently:true})` всегда + каждый кадр | влияние на растеризацию | :224,333 |

---

## 5. Первые кандидаты оптимизаций (без кода; только направления, показывать 007/OWNER)

Разделение по типу (важно для последующего GO):
**display-only** (не меняет данные R/C/L и контракт):
1. **Не рисовать в `whole` каждый RAF, если view/данные/now не изменились** — dirty только по фактическому изменению (сейчас :368 безусловно). Может дать 60→0–несколько redraw/с в статичном whole и на паузе. Проверка: тесты `raf-lifecycle.test.tsx`, `viewport-owner-wiring.test.tsx`.
2. **Кэшировать вертикальные диапазоны вьюпорта** (`refRange/voiceRange/f1Range`) с инвалидацией по данным/окну/конфигу — убрать filter+sort из каждого RAF (H-02).
3. **Кэш рендер-подготовки F1** (результаты `smoothCents` по точкам контура + `cs/ts` по нотам) — только display-кэш, не менять `smoothCents`-алгоритм и контракт (H-03).
4. **Кэш `buildNotes(toSeg(...))`** для fallback по (данные, окно) — не менять семантику `buildNotes`/`QUANT_PORT` (H-04).
5. **`willReadFrequently` только под `?s702`** (после проверки probe-пути) — H-09.

**data-flow** (меняет то, как UI получает/пересчитывает данные отображения; НЕ R/C/L):
6. **`pull()`: не пересчитывать med7nc по всему стему на каждую публикацию** — разделить live-обновления и offline-контур (кэш по `_offlineKey`), убрать лишний ре-рендер (H-05).
7. **Дедупликация предрасчёта**: in-flight promise в `analyzeVocalsFrames` или один потребитель; не запускать offline-контур, когда F1 уже авторитетен/активен (H-06).
8. **Разбить синхронный финиш F1** (`stabilizeFrames`+`buildContour`) на куски — только отдельным GO (влияет на данные F1-контура; сначала согласование 007/OWNER).

**engine** — не предлагается; любые изменения детектора/порогов — только через OWNER/CEO и новый контракт.

---

## 6. Что нельзя ломать (запреты для будущих правок)
- Parity golden Phase 3a: R/C/L байт-exact (`runner-result.json`, contract rev 3.3 `bdd4407f…`); слои R/C/L не менять.
- `F1_ALGORITHM_VERSION = 'f1-v2-2026-12-11-ab'` (`f1-source.ts:14`), ключ persistent-кэша (`f1-persistent-cache.ts`), `DEFAULT_PARAMS`/пороги F1 (`buildContour.ts`, `contract.ts`) — не трогать.
- Пороги/`R2`/`QUANT_PORT`/`confFloor` — не трогать; не трогать `applyReferenceLine`/med7nc-канон по результату.
- Гейты: `tsc` 0, `vitest` 69 файлов / 504 теста (замер до Phase 3a, код с тех пор не менялся — свежий замер перед/после правок); тесты `raf-lifecycle.test.tsx`, `session-viewport.test.ts`, `viewport-owner-wiring.test.tsx`, `rehearsal-rail-*`, `canvas-*`.
- Не менять `?perf=` API (текущие поля `PerfSnapshot` — контракт для повторных замеров); новые счётчики — только добавлением.
- Любые правки кода — через 007 → Operator, не Оптимусом.

---

## 7. Что нужно от 007/OWNER до следующего шага
1. Ответы Q-01..Q-05 из O-01 (что именно «Full» и что «глючит»).
2. Окно для S1–S5 (после завершения текущих работ 006/007 по Phase 3a) — 10–15 минут в Chrome с dev-сервером; либо кто-то из 007/OWNER выполнит протокол и пришлёт JSON.
3. Решение по микро-инструментации (если PerfSnapshot не разделяет T-часть и draw): добавить замеры вокруг `vp.tick` и секций `draw()` — это правка кода → через 007→Operator отдельным GO.
4. Подтверждение, что направление «display-only/data-flow» — приемлемый первый контур оптимизаций (без touching engine).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OPTIMUS-03-VIDEO-PROTOCOL-2026-12-15.md  | sha256=9bc1f10940cdf1c308bc848ec9e8868d27176153cd4b938d535eb9cfd5b8f279 | chars=3792 =====

# OPTIMUS-03 · Протокол видео владельца: «Full глючит» (как записать, чтобы Оптимус разобрал)

**Дата:** 2026-12-15 · **Заказ:** OWNER (через 007) · **Кому отдать:** Оптимус (сессия-исследователь) · **Режим:** read-only, видео только читается.
**Контекст от OWNER:** мини-Пич в чате Билли (`compact`, F-01) работает лучше, глюки там не заметны; «Full» (F-02 «весь трек» или F-03 ⛶ Fullscreen PitchLine — **уточнить Q-01**) — глючит. Роли: 006 = диагностика/тесты, 007 = точность детекта, Оптимус = оптимизация PitchLine.

---

## 1. Что мне нужно от видео (технически)
- **60 fps, 1080p или выше** (30 fps скроет дрожь/пропуски кадров — половина симптомов класса V/P исчезнет). Формат mp4/mkv/webm, без пережатия/склейки, звук не важен.
- **Весь экран браузера в кадре**: адресная строка (виден URL и `?perf=...`, если задан), шапка рейла с плашкой статуса, транспорт с тайм-кодом, полотно целиком. Курсор видно (чтобы понимать клики).
- Один файл = один сценарий (не монтаж). Длительность 2–5 минут достаточно.
- Путь: `C:\Users\nikit\Downloads\FULL-<YYYY-MM-DD-HHMM>.mp4` (я читаю из WSL `/mnt/c/Users/nikit/Downloads/`). Или скажи 007 путь/имя файла.
- Если записи две (compact vs Full) — обе, имена `FULL-...` / `COMPACT-...`.

## 2. Сценарий записи (по шагам)
1. **Старт:** трек загружен, предрасчёт F1 завершён (плашка «Готовлю карту вокала» исчезла). Покажи 5 с `compact` в игре.
2. **Вход в Full:** нажми кнопку Full / «весь трек» — покажи сам момент открытия.
3. **Игра в Full, 20–40 с**, в тех местах, где глючит. Если знаешь места — назови примерно («куплет 1:10–1:40»); если нет — просто играй с 0:20 до 1:20 и далее.
4. **Пауза / resume:** 5 с паузы → продолжить. (Проверка H-01: рисуется ли Full вхолостую на паузе.)
5. **Seek:** 2–3 перехода в разные места трека (мышью по транспорту/кликом по полотну).
6. **Кнопки/уровни Full:** если это ⛶-режим — нажми W, L, B по 3 с. Кликни по полотну (фокус) — покажи результат.
7. **Выход/возврат:** закрой Full → снова открой (видно переключение compact↔Full и смену контура/источника — H-07).
8. Если в момент записи идёт предрасчёт F1/offline — не останавливай запись, покажи этот интервал (H-06).

## 3. Текст-аннотация к видео (5 строк)
- Трек (название/id) и его длительность; браузер + ОС; размер окна/DPR (если знаешь).
- Какой именно экран записан: «весь трек» (подпись в футере «полный контур: вся партия в одной ширине») или ⛶ (кнопки W/L/B).
- Тайм-коды (мм:сс от начала записи) — где глюк и что именно видно: дрожь / ступеньки / скачок октавы / рывок / замирание / лаг / мигание.
- Что делал в этот момент (играет/пауза/seek/только открыл Full/идёт предрасчёт).
- Ожидал одно — увидел другое (1 фраза).

## 4. Что я сделаю из видео
- `ffprobe` → fps/разрешение/длительность (паспорт записи); извлеку кадры `ffmpeg` в `/tmp/opencode/optimus-video-<дата>/` (10–15 fps по всему видео + 60 fps в окне вокруг указанных тайм-кодов), прочитаю кадры, сопоставлю с тайм-кодами и кодом (`PitchCanvas.tsx`, `session-viewport.ts`, `useLivePitchFeed.ts`).
- Классификация эпизодов: **P** (пропуск кадров/фриз), **V** (дрожь/ступеньки/октавные скачки/мигание), **D** (переключение источника/пустота), **C** (курсор/окно).
- Каждый эпизод → гипотеза H-xx из `OPTIMUS-02` (или новая), с привязкой к времени и file:line; что померить в следующем прогоне (`?perf=whole`/`practice`).
- Итог — отдельный отчёт `OPTIMUS-04-VIDEO-ANALYSIS-<дата>.md` + короткая выжимка 007. Никаких правок кода.

## 5. Чего НЕ нужно в видео
- Не надо озвучки — достаточно текстовой аннотации; не надо монтажа/замедлений (замедлю сам из исходника); не надо записывать весь экран с чатами/доками — только окно браузера с приложением (или весь экран без посторонних окон).
- Не запускать одновременно тяжёлые загрузки/тесты 006 — чистота замера (CPU/браузер общие).


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/OWNER-GO-MIC-LATENCY-2026-12-15.md  | sha256=edfa1512d9df804057dcc40d9113de1695d1f59e52c3060b38d9256933fb9675 | chars=3550 =====

# OWNER ГО: ПРИОРИТЕТ №1 · ЗАДЕРЖКА МИКРОФОНА (мониторинг) · 2026-12-15

**Источник:** OWNER (Никита), сообщение 007 2026-12-15 ~13:58 MSK (дословно):
> «так! первое! полностью решить проблему задержки микрофона! все остальные разработки не имеют смысла если у нас
> будет задержка на mic пользователя! и поэтому если нужен мой Go на Frozen зоны то он у вас есть ! единственное
> работайте в брифинге! поручи 006 все выяснить ! проработать решение и дать свою дорожную карту по решению
> проблемы! а ты все проверишь и если все будет соглассованно то подключишь оператора и внесешь необходимые правки
> в код чтобы у нас никогда больше НЕ БЫЛО ЗАДЕРЖКИ ! ! !»

## Scope / приоритет
- **Приоритет №1** — полностью устранить задержку микрофона (самомониторинг в наушниках; Hall и репетиция с треком).
- Все остальные разработки — вторичны, пока это не решено (Phase 3a final ACCEPT CEO остаётся на паузе/без отмены;
  golden #1/rev 3.4 не трогаем; существующие findings 702_1 фиксируем как вход).
- **FROZEN OVERRIDE (OWNER):** на защищённые зоны для этой задачи — разрешён (в первую очередь `src/audio/engine-v3/monitor/*`,
  если 006 докажет необходимость; точный список файлов — в MICRO-PACK/004-verdict; иных зон без необходимости не трогать).
- Работа — в брифинге: 007 → 006 (расследование + дорожная карта/варианты) → 007 проверка → оператор (MICRO-PACK) → тесты OWNER/006.
- Код/конфиг не менять до согласования MICRO-PACK 007; golden #1 / Phase 3a артефакты — неприкосновенны.
- Изменения кода изменят DIRTY/TREE-ID (файлы `engine-v3/monitor` сейчас чистые) — это осознанно, фиксируется в отчёте;
  модули Phase 3a 11/11 не затрагиваются (проверить в MICRO-PACK).

## Вход (факты на 2026-12-15)
- `Downloads/702_1-OWNER-MIC-RUN-REPORT-2026-12-15.md` (полный отчёт; копия `team-m/reports/quality-gate/`);
  `702_1-MONITOR-LATENCY-CONFIRMED-2026-12-15.md` (`070b215f…`); bridge `13:42/13:50`.
- OWNER-эксперимент (Hall, проводные наушники, localhost + app.mybelive.com):
  readout `{localTap:0, micDelay:0.052, monitorEl:true, monitorLive:true, base:0.01, out:0.072}`;
  шаг 1 `_micDelay.delayTime=0` — «чуть-чуть лучше»; шаг 2 `dm._monitorEl.pause(); srcObject=null;
  monitorRouter.setLocalTapEnabled(true)` → **«задержка не чувствуется»**.
- Код-цепочка (сверено 007): `ControlDeck.tsx:467-477`; `MonitorRouter.ts:145-153,167-174`;
  `MonitorEngine.ts:64-68`; `DeviceManager.ts:69-83`; `<audio>`-элемент `monitor` + `setLocalRoute(true)` гасит `_localTap`;
  G14 `_micDelay = outputLatency` (+52 мс).
- Смежные находки того же прогона (НЕ смешивать с задачей #1, но зафиксировать): оранжевой user-линии нет
  (`fromNow` строгий `>= now`, PitchCanvas:831-832/1454-1455; кандидат MICRO-PACK #1 после ACCEPT);
  F-06 (pause stamp растёт); seek-якорь (F-05-класс). Они — после решения задержки.

## Требуемый результат
1. **006:** глубокое расследование всех источников задержки mic-мониторинга + варианты решения + **дорожная карта**
   (файл + SHA + bridge-сообщение 007); протокол замера/проверки с OWNER (Hall и репетиция с треком; до/после).
2. **007:** проверка фактов/плана, согласование MICRO-PACK; при согласии — оператор применяет, тесты, отчёт.
3. **Критерий «готово»:** в Hall с 🎤 ON (локальные проводные наушники) задержка не ощущается/измерена в пределах
   минимального WebAudio-тракта (без `<audio>`-буфера и лишнего G14; цель — измеримое снижение до <~20 мс output-path),
   и в репетиции с треком голос/Reference не рассинхронизированы; регрессий/побочных эффектов нет; тест/гард на будущее.

— записано 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/PHASE-3A-CONTRACT-v2-rev3.4.md  | sha256=d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09 | chars=64667 =====

# PHASE-3A-CONTRACT-v2 · согласованный (006 + 007)

**Дата:** 2026-12-14 · **Авторы:** 006 (методология/схема evidence) + 007 (сверка с кодом/реализуемость)
**Статус:** **v3.4** — v3.3 + ERRATA §4 S1 (envelope/manifest: обязательная шапка §2.2 целиком + `layersRef` + `frameCounts` + `layerSha256`; inline-массивы R/C/L запрещены; приведено к факту golden #1, golden не меняется). База: v3.1.1 ACCEPT documentary; F1–F3 ACCEPT; F4 corrected (rev 3.3).
**Статус v3.3 (история):** **v3.3** — rev 3.2 + F4 CORRECTION (CEO: sampleRate table split golden/mutant; first timeSec = expected SAME control; last timeSec = expected FAIL).
**Статус v3.2 (история):** **v3.2** — PREFLIGHT PROTOCOL F1–F4 (CEO ACCEPT v3.1.1 DOCUMENTARY + REQUIRED CORRECTIONS F1–F4): §3.1 preflight (PCM provenance identity из исходного caller frame; full-stem↔excerpt map; канонизация/индексы и длины слоёв; мутант M4-16k-at-48k), §5 M4/M4b, §2.2 pcmProvenance/excerptMap, §19 closure F1–F4.
**Статусы v3.2:** v3.1.1 — ACCEPT documentary (CEO); preflight rev 3.2 — на review; CDP runtime — OPEN; preCallSourceObserved — captured (после CDP); reactCommit/displayDelivery — NOT-VERIFIED; P4 — OPEN/NOT-TESTED; ненулевой ε — только по калибровке+CEO; **OWNER GO — NOT ISSUED**.
**Статусы v3.0:** CDP runtime — OPEN; `preCallSourceObserved` (B3) — captured (после CDP); reactCommit/displayDelivery — NOT-VERIFIED; P4 — OPEN/NOT-TESTED; ненулевой ε — только по калибровке+CEO; **OWNER GO — NOT ISSUED**.
**Режим:** document-only; **GO не выдан**; запусков нет.
**Основание:** CEO R2 (REVISION REQUIRED по 4 пунктам), 007-паспорт 04 (`98f7956a…`), 007-L3 (`b43220a2…`),
007-L4 (8/8), 006 факты (`FACTS-007-VERIFIED.md`).

---

## 0. Как закрыты 4 замечания CEO к контракту

| Замечание CEO | Решение в v2 |
|---|---|
| №1 Golden JSON vs Raw Frame[] | **Единый golden = три слоя R / C / L** (не только Frame[]). R — сырой выход детектора до квантования; C — потребительские Frame после `toOfflineFrames`; L — фактический выход `applyReferenceLine`. Потеря «где возникло расхождение» исключена. §1–§2 |
| №2 PCM excerpt и время | Golden **обязан** хранить PCM-буфер и его SHA; определены `t_local`/`t_abs`, правило excerpt; `PAD ≥ 500 ms` — только sanity (не критерий), `boundary_skipped` и достаточность контекста med7nc — по voiced-правилу §2.4. §2.3–2.6 |
| №3 Допуски | Разделены: **детерминизм** = байт-идентичный SHA двух прогонов (ε=0); **parity producer↔runner** = ε по умолчанию 0; ненулевой ε допускается **только** после измеренной калибровки (`calibration`-раздел golden: ≥2 producer× ≥2 runner) и утверждения CEO. Никаких заранее «назначенных» 1e-6. §5 |
| №4 Съёмка L | **L — CDP-захват фактического L** (не store!): breakpoint на `return {frames: out, stats, gapTimes}` в `reference-line-feed.ts` (served стр. 100 / CDP 99) → снять `out`; или на `setData(...)` после `const line = applyReferenceLine(base, baseSr)` (served 368–369/580–581) → `line.frames`/`line.stats`; фильтр `baseSr === 1000` / `frames.length>0`. Сверить SHA(L_cdp) с `applyReferenceLine(C_actual,1000).frames`; mismatch → BLOCKED. **C — CDP-захват фактического аргумента** (`toOfflineFrames` rows; `applyReferenceLine` frames); literal-port не доказательство; нет CDP → BLOCKED. §3 |
| **CEO R2 (15.12)** | C: literal-port → CDP-capture (иначе C_UNVERIFIED/BLOCKED); 2 захвата producer = повторяемость, не независимость (зафиксировано); canonical-json-v1 определён детально (порядок ключей, null, числа, -0, LF/UTF-8); P4 вынесен в отдельный `OPEN / NOT-TESTED` (не входит в PASS Phase 3a) |

**Разногласия 006↔007:** по существу нет; единственная правка 007-черновика — golden не «raw Frame[]»,
а R/C/L (это и позиция CEO). Остальные 4 вопроса 007-черновика закрыты ниже (§2, §4, §5, §6).

---

## 1. Единый контракт R / C / L

| Слой | Определение | Поля (обязательные) |
|---|---|---|
| **R · raw producer** | `detectFrameMidi` (upcoming-notes.ts:204), как его вызывает `frameStream:650` | `i`, `timeSec` (центр кадра `(off+frameSize/2)/sr`), `midiF` (float\|null при unvoiced), `midi` (int\|null), `rms`, `depth`, `amb`, `octFlag` (0\|1\|2), `octProven` (true\|null; при отсутствии — null, не omit) |
| **C · consumer frames** | `toOfflineFrames` (useLivePitchFeed.ts:55-74) — то, что видит `applyReferenceLine` | `i`, `tContent` (ms, round(timeSec*1000)), `f0Cents` (`midi*100` \| null), `source` ('ref'\|'none'), `unconfirmed`, `conf` (`voiced ? clamp(1−depth,.05,1) : 0`), `depth`, `rms` (0), `octUp` (false), `kStar` (null), `vetoReason` (null\|'no-ref'), `creak` (false), `residue` (false), `voiced` |
| **L · display feed** | `applyReferenceLine(base, 1000)` (reference-line-feed.ts:71) — med7nc, `LIVE_REFERENCE_OPTIONS` (jumpCents 600, gapMs 200) | `frames`: список Frame той же формы, что C, после med7nc (`f0Cents` изменён, `source`, `vetoReason`); `stats`: `mode`, `jumpCents`, `gapMs`, `markerThresholdCents` (180), `source:'med7nc'`, `framesIn`, `framesOut`, `voicedIn`, `voicedOut`, `points`, `jumpsBefore`, `jumpsAfter`, `rejected`, `gaps` |

Не участвуют в parity (недетерминированные/UI): `stats.elapsedMs`, `stats.appliedAt`, `_feedMs`, `_uiMs`,
`gapTimes` как float (сравнивать только по числу/индексам при необходимости).

Golden = один файл `golden-04-offline-v2.json` со всеми тремя слоями + метаданными (§2–§4) + SHA слоёв.

---

## 2. Golden JSON: producer, вход, время, excerpt

### 2.1 Producer (не runner)
- Golden снимает **producer** — отдельная роль, **не** тот runner, который потом проверяется.
  Рекомендация: producer = **007** (отдельная роль; не runner), runner = **006**; утверждает OWNER в GO.
- Путь producer: реальный offline-путь `analyzeVocalsFrames(url,{chunkSec:0.25})`, dev-браузер (:3000), без правок
  кода. Нужен отдельный OWNER GO на браузерный запуск.

### 2.2 Обязательная шапка
```json
{
  "schema":"beLive/parity-04-offline/v2",
  "goldenId":"g-YYYYMMDD-<hash8>",
  "createdAt":"<ISO>",
  "producer":{
    "kind":"browser-offline","entry":"useLivePitchFeed.ts:379",
    "treeId":{"head":"334538dae2347b649ee4e947a2b45f2fd31686d4","dirty":455,"note":"dirty-файлы: SHA рабочие",
      "modules":{
        "useLivePitchFeed.ts":"c8777aec…","upcoming-notes.ts":"ec4e4f90…","yin-core.ts":"1382fa64…",
        "createPitchEngine.ts":"5942f0f2…","PitchEngineV2Adapter.ts":"7957719a…","pitch-core-v2.ts":"21dfd660…",
        "config.ts":"2723a912…","PitchVizBridge.tsx":"5d242130…","pitch-engine.ts":"758eb653…",
        "reference-line-feed.ts":"28dfbf2c…","reference-line.ts":"55947703…"}},
    "env":"DEV|PROD","dev":true,"pitchOwner":"bridge|tab|undefined",
    "browser":"<name/version>","runtime":"OfflineAudioContext.decodeAudioData",
    "opts":{"chunkSec":0.25,"frameSize":2048,"hopSize":1024,"sampleRate":48000,
            "evidence":null,"extra":null}
  },
  "input":{
    "source":"vocals stem (url-id)","vocalsSha256":"<mp3 sha>",
    "pcm":{"sha256":"<sha raw float32le>","numSamples":0,"encoding":"float32le","endianness":"little",
           "excerptSample":{"start":10032128,"end":11328512,"startModHop":0,"alignedToHop":true,
                            "startSec":209.0026667,"endSec":236.0106667},
           "isExcerpt":true,
           "stored":"golden-04-offline-pcm.f32.gz (только raw float32le; FLAC запрещён)"},
    "decode":{"method":"OfflineAudioContext.decodeAudioData","sampleRate":48000,"channels":1},
    "pcmProvenance":{"breakpointHitId":null,"strictEq":null,"decSampleRate":null,"frameStreamSampleRate":null,
                     "equalSampleRates":null,"pcmLength":null,"pcmSha256":null,"byteOffset":null,"byteLength":null,
                     "endianness":"little"},
    "excerptMap":{"S0":10032128,"S1":11328512,"i0":9797,"nLocal":1265,"Nfull":null,"nFull":null,"S1Exclusive":true}
  },
  "timeBase":{"clock":"audio-context","audioSampleRate":48000,"hopSize":1024,"frameSize":2048,
              "goldenMode":"A_full-stem",
              "timeSec_abs":"(off_abs + frameSize/2) / audioSampleRate; off_abs = excerptStartSample + off_local",
              "tContent":"round(timeSec_abs*1000)  // абсолютный ms, как в продукте; НЕ локальный",
              "note":"applyReferenceLine(base, 1000) — 1000 это ms-timebase (refFramesToPoints делит tContent на sr), НЕ audio sr"},
  "layersRef":{"R":"layer-R.ndjson","C":"layer-C.ndjson","L":"layer-L.ndjson"},
  "frameCounts":{"R":null,"C":null,"L":null},
  "serialization":"canonical-json-v1",
  "layerSha256":{"R_raw":"<sha>","C_frames":"<sha>","L_line_frames":"<sha>","L_stats_det":"<sha>"},
  "boundary":{"rule":"L: skip first/last 3 voiced points (index by voiced-point, not time/frame); require >=3 voiced context each side; gapMs 200 by voiced-points",
              "skippedVoicedIndicesSha256":"<sha>","gapTransitionInteriorCount":null,
              "gapTransitionCheck":null,"padMsSanity":500},
  "calibration":{"epsilonPolicy":"zero-default","measured":null},
  "lCapture":{"method":"cdp-caller(B3-preCallSourceObserved)|cdp-return(B2)","status":"preCallSourceObserved","servedUrlByMethod":{"B2":"http://localhost:3000/beLive/src/components/pitchviz/reference-line-feed.ts","B3":"http://localhost:3000/beLive/src/components/pitchviz/useLivePitchFeed.ts"},"servedLineCDPByMethod":{"B2":99,"B3":[368,580]},"L_actual_sha256":null,"matchesRecomputedL":null,"sameCallAsC":null},
  "rProvenance":{"b1HitId":null,"rowsSha256":null,"rowsLength":null,"b3HitId":null,"cSha256":null,"order":"B1→B3 (one offline cycle)"},
  "reactCommit":"NOT-VERIFIED","displayDelivery":"NOT-VERIFIED",
  "cdpLog":{"hits":null,"servedModuleSha":{"useLivePitchFeed.ts":"b367e54f…","reference-line-feed.ts":"5637a970…"},"breakpointIds":[]},"probeSnapshot":{},
  "notes":[]
}
```

### 2.3 PCM provenance и 48 kHz
- Вход — **тот же стем**, что декодирует браузер: `decodeVocals` → `OfflineAudioContext(1,1,48000)` →
  `decodeAudioData` → mono Float32 @ **48000 Гц**. 16 kHz FLAC (pYIN-пакет) для parity НЕ используется.
- `pcm.sha256` = SHA-256 raw little-endian float32 массива **ровно того буфера**, что подаётся в `frameStream`.
- **Runner обязан использовать этот PCM** (из golden-контейнера), НЕ декодировать mp3 самостоятельно:
  одинаковый sr ≠ одинаковый PCM (ресемплеры браузера/fmpeg могут отличаться на LSB).
- Если хранится не полный стем: `isExcerpt=true`, `excerptSample.start/end` обязательны (см. §2.4).
- **PCM provenance identity (F1, CEO corrections):** доказательством тождества PCM служит **один pause на входе
  `frameStream(pcm, sampleRate, opts)`** (served `upcoming-notes.ts:397` / CDP 396) + подъём в **исходный caller frame**
  `analyzeVocalsFrames` → `dec.pcm`; проверка строгой идентичности объектов `pcm === dec.pcm` (`Runtime.callFunctionOn`,
  `function(o){ return this === o }`). **Повторный `decodeVocals(url,{})` для identity НЕ используется** (только пояснение
  статики). Если caller frame / `dec.pcm` недоступны или `=== false` → **PCM provenance = BLOCKED** (не PASS).
  `dec.sampleRate` и `frameStream.sampleRate` хранятся **отдельно**, проверяется равенство 48000.
  SHA-256 — из точного byte-range `new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)`; канонический порядок —
  **little-endian float32** (явная сериализация через DataView LE, не полагаться на host endianness).
  golden: `input.pcmProvenance {breakpointHitId, strictEq, decSampleRate, frameStreamSampleRate, equalSampleRates,
  pcmLength, pcmSha256, byteOffset, byteLength, endianness:"little"}`.
- **Контейнер PCM — только raw float32le** (`.f32` / `.f32.gz`); FLAC/целочисленные контейнеры запрещены
  (побитовый roundtrip float32 не гарантирован). `pcm.sha256` = SHA-256 little-endian float32 bytes
  ровно того массива, что идёт в `frameStream`; runner сверяет SHA после распаковки.

### 2.4 Excerpt, время и границы (P1+P2)

**Режим A (принят):** golden-слои R/C/L снимаются на **полном стеме** (абсолютное время, как в продукте).
Excerpt PCM — только контейнер для runner; runner обязан сохранить сетку кадров:

- **Границы excerpt (F2, CEO corrections):** `S0`, `S1`, `Nfull` — целые неотрицательные sample offsets; **`S1` —
  exclusive end**; `0 <= S0 < S1 <= Nfull`; `S1 − S0 >= 2048`; `S0 % 1024 === 0`; `i0 = S0/1024`;
  `nLocal = floor((S1−S0−2048)/1024)+1`; `nFull = floor((Nfull−2048)/1024)+1`; `i0+nLocal−1 <= nFull−1`.
  `excerptSlice = pcm.subarray(S0,S1)` — **из того же полного PCM-объекта** (не из повторно декодированной копии);
  SHA — из точного byte-range (`byteOffset/byteLength`); `excerptSlice.length === S1−S0`.
  Для каждого локального кадра фиксируется `i_abs = i0 + i_local` и `off_abs = S0 + i_local*1024`.
  **Каноническая формула времени (общая для обеих сторон):** `timeSec(off) = (off + frameSize/2)/sampleRate`,
  frameSize=2048, sampleRate=48000; `tContent = Math.round(timeSec*1000)`; точное `===` допустимо только при этой же
  формуле/арифметике (double). `timeSec_abs === golden_R[i_abs].timeSec`; `tContent_abs === golden_C[i_abs].tContent`.
- `excerptSample.start % hopSize == 0` (hop=1024) — иначе фаза кадров сдвинется; ближайший выровненный
  старт к 209.0 s = sample **10 032 128** (= 209.0026667 s), к 236.0 s конец = **11 328 512** (= 236.0106667 s);
  116.0/118.0 s в сырье не выровнены (mod 1024 = 512 и 256) — только выровненные границы.
- Для runner: `off_abs = excerptStartSample + off_local`; `timeSec_abs = (off_abs + frameSize/2)/48000`;
  `tContent = Math.round(timeSec_abs*1000)`; `i_abs = excerptStartSample/1024 + i_local`.
  Сравнение: локальный кадр i_local ↔ golden[i_abs]. Если excerpt не выровнен → **режим B** (excerpt как
  самостоятельный объект, `tContent` локальный) — тогда §7 прямо ограничивает Phase 3a excerpt'ом; без него не смешивать.

**Границы L (med7nc) — обоснование и правило (по коду `reference-line.ts:93–107,134–135,171`):**
- `refFramesToPoints` берёт **только voiced-точки** (`f0Cents !== null`); median — окно **7 voiced-точек** (±3),
  avg — **3 voiced-точки** (±1); окна обрезаются краями массива; gap — `t_j − t_{j−1} > 0.2 s` (gapMs 200);
  gap-маркер обнуляет **первую точку после gap** (`f0Cents=null, source='none', vetoReason='line-gap'`).
- **Режим A (`S0 % 1024 == 0`):** R и C для всех кадров excerpt совпадают с полным стемом (окно 2048 внутри excerpt =
  полное окно). **L** совпадает с полным L для voiced-точек, у которых **≥3 voiced-точки до и ≥3 после** внутри excerpt.
  `tContent0` различается, но t-разности (gap-порог) не меняются.
- **gap-статус:** для j≥1 (предыдущая voiced-точка внутри excerpt) статус совпадает с полным; может отличаться только
  j=0 (предыдущей нет) — он входит в skip. **Условие силы:** утверждение «краевой gap-эффект только у j=0» верно только
  если excerpt содержит все необходимые предыдущие voiced-точки и временная сетка полная (одно выравнивание по hop этого
  не гарантирует). **Precondition (D3):** voiced-последовательность excerpt должна бит-в-бит совпасть со срезом полной
  voiced-последовательности golden L (та же индексация, те же времена); prefix/suffix полных voiced-точек известен.
  Эталон предыдущей voiced-точки и gap-переходов для interior — **полный L/C golden**, не только excerpt.
  If unavailable/mismatch → L-check = **BLOCKED**, не PASS.
- **boundary_skipped (L):** первые 3 и последние 3 **voiced-точки** excerpt (по индексу voiced-точки, не по времени/кадрам);
  unvoiced-кадры фильтром не меняются — сравниваются напрямую. Хранить `skippedVoicedIndicesSha256`.
- **gap-dependent проверка (обязательна, D3):** отдельно фиксировать все voiced-точки **внутри interior**, перед которыми
  был gap-переход (`t_j − t_{j−1} > 0.2 s`); **эталон предыдущей voiced-точки `t_{j−1}` — полный L стема, а не только
  локальный excerpt**; сравнить их L-поля с полным L (ожидается: `f0Cents=null`, `source='none'`, `vetoReason='line-gap'`)
  и записать `gapTransitionInteriorCount` + результат/SHA. Если полный L недоступен → **L-check = BLOCKED (не PASS)**.
  Их **не** исключать заранее из interior; несовпадение → BLOCKED для L.
- **R/C vs L (явно):** R/C parity — все кадры excerpt; L parity — только interior по voiced-правилу. Это разные по scope
  утверждения; нельзя писать «parity пути» одной строкой без разделения.
- **golden.boundary:** `rule`, `skippedVoicedIndicesSha256`, `gapTransitionInteriorCount`, `gapTransitionCheck`, `padMsSanity:500`.
- Для unvoiced-кадров C: `conf = 0` (не clamp) — как в коде `useLivePitchFeed.ts:63`.

### 2.5 Набор окон (ответ на вопрос 007 №4)
- Минимум: 1 excerpt основного стема, **выровненный по hop**: samples `10 032 128..11 328 512` = `[209.0026667, 236.0106667]` s (покрывает 3 события TxcqoxyiMB).
- Рекомендуется 2-й короткий `[116.0106667, 117.9946667]` s (выровненные samples `5 568 512..5 663 744`; зона длинного OCTAVE-UP) — отдельно, PASS по каждому.
- Невыровненные 209.0/236.0/116.0/118.0 из текста — только ориентир; см. §2.4 (P1).
- Синтетика/fixtures для краевых состояний (§6 P4) — отдельный набор, не смешивается с основным parity.

---

### 2.6 Golden validity & capture validators (M2 — в теле контракта)

**Golden validity rule (D1):**
- Если в golden `lCapture.matchesRecomputedL === true` / `sameCallAsC === true` / `cdpLog.hits > 0`, но нет
  соответствующего provenance (hitId, callFrameId, `cdpLog`, shaC/shaL) → **golden невалиден → BLOCKED/STOP**.
- Отсутствие CDP evidence ≠ совпадение. До фактического CDP-захвата все эти поля — `null` (`true` запрещены).
- Значения заполняются **только** из фактического `cdpLog`; ручной/предзаполненный `true` не принимается.
- golden с `true` без `cdpLog` → невалиден (то же правило, что в §2.2).

**Capture validators (обязательные проверки при снятии/валидации golden):**
- `rows.length === floor((pcm.length − 2048)/1024) + 1` (полный стем/subarray, frame 2048, hop 1024);
- первый кадр: `timeSec === 1024/48000` (0.021333… s);
- `pcm.sha256` совпадает с golden; **excerpt-slice SHA** — точный срез, не re-decode;
- `S0 % 1024 === 0`; `i_abs = S0/1024 + i_local`;
- `clearDecodedCache` НЕ вызывать между decode и analyze (pcmCache key `${url}|sr:48000`);
- окна (выровненные):
  1) `S0=10 032 128 .. 11 328 512` → `i0 = 9797`, кадров **1265**, `tAbs0 = 209.024 s`, `[209.0026667..236.0106667] s`;
  2) `S0=5 568 512 .. 5 663 744` → `i0 = 5438`, кадров **92**, `tAbs0 = 116.032 s`, `[116.0106667..117.9946667] s`.
- Любой validator FAIL → golden невалиден → STOP/BLOCKED.


---

## 3. Реализуемый захват golden в браузере без изменения кода

**Все шаги — только экспортированные функции / чтение; никаких правок продукта.**

### 3.0 PCM/R preflight (PASS/FAIL) — P1 (BLOCKING)

Обязателен до CDP-захвата; любой FAIL → golden невалиден → STOP/BLOCKED.

1. `pcm.sampleRate === 48000`, Float32 mono; `pcm.sha256` = SHA-256 raw float32le exact buffer, поданного в `frameStream`.
2. `rows.length === floor((pcm.length − 2048)/1024) + 1`.
3. first `timeSec === 1024/48000`. Для последнего кадра (индекс `n−1`, где `n = rows.length`): `timeSec[n−1] = ((n−1)*hopSize + frameSize/2)/sampleRate`; при frameSize=2048, hopSize=1024, sampleRate=48000 это `((n−1)*1024 + 1024)/48000 = n*1024/48000`. Шаг `timeSec` между соседними кадрами `=== 1024/48000` (i=0,1,last или весь ряд).
4. Excerpt: `S0 % 1024 === 0`; `i_abs = S0/1024 + i_local`; excerpt-slice = точный `pcm.subarray(S0,S1)`, его SHA256; `excerptSlice.length === S1−S0`; `n_local = floor((S1−S0−2048)/1024)+1`.
   Окна (выровненные): `10 032 128..11 328 512` → i0 9797, n=**1265**, tAbs0 209.024 s; `5 568 512..5 663 744` → i0 5438, n=**92**, tAbs0 116.032 s.
5. `clearDecodedCache` НЕ вызывать между decode и analyze (`pcmCache` key `${url}|sr:48000`).

**Chunking proof (007, по коду `upcoming-notes.ts:892–908`):** `chunkFrames = Math.max(8, round(0.25*48000/1024)) = 12`; цикл только считает кадры и делает `await new Promise(r => setTimeout(r,0))` каждые 12 кадров — PCM НЕ режется, `frameStream` (`:650–668`) гонит единую сетку `off += 1024`; пропусков/дублей на границах чанков нет, порядок кадров не меняется. Зафиксировано как доказательство сохранения hop-сетки при `chunkSec=0.25`.

### 3.1 Preflight protocol (PASS/FAIL, BLOCKING) — F1–F4 (CEO corrections)

Выполняется producer'ом **до** любого захвата golden; результат — `preflight`-блок golden (PASS/FAIL по каждому пункту).
Любой FAIL/BLOCKED → захват не начинается (STOP) либо слой помечается BLOCKED. Никаких подмен «совпадение параметров».

**F1. PCM provenance identity (B0, исходный caller frame).**
1. CDP breakpoint на входе `frameStream(pcm, sampleRate, opts)` — served `upcoming-notes.ts:397` (CDP 396).
2. На pause: frame0 = `frameStream`; взять `pcm` (objectId), `sampleRate`, `opts`.
3. Подняться в caller frame — `analyzeVocalsFrames` (тот же paused stack): взять `dec.pcm` (objectId) и `dec.sampleRate`.
4. `Runtime.callFunctionOn` на objectId `pcm`: `function(o){ return this === o }` с `dec.pcm` → `strictEq` (должно быть `true`).
5. Если caller frame / `dec.pcm` недоступны, evaluation error или `=== false` → **PCM provenance = BLOCKED** (не PASS).
   Повторный `decodeVocals(url,{})` для identity **не используется**.
6. Хранить отдельно `decSampleRate` и `frameStreamSampleRate`; проверить `decSampleRate === frameStreamSampleRate === 48000`.
7. `pcmSha256` — SHA-256 из точного byte-range `new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)`;
   записать `byteOffset`, `byteLength`, `endianness:"little"` (float32 LE, при необходимости явная сериализация DataView LE).
   `pcmProvenance {breakpointHitId, strictEq, decSampleRate, frameStreamSampleRate, equalSampleRates, pcmLength,
   pcmSha256, byteOffset, byteLength, endianness:"little"}`.
Статика (справочно, не доказательство): `decodeVocals` TS :847–858 / served :539–560; `frameStream` TS :650 / served :397;
`analyzeVocalsFrames` TS :882–913 (локальная `dec`).

**F2. Full-stem ↔ excerpt map (валидаторы).**
- `S0,S1,Nfull` — целые ≥0 offsets; **`S1` exclusive**; `0 <= S0 < S1 <= Nfull`; `S1−S0 >= 2048`; `S0 % 1024 === 0`;
  `i0 = S0/1024`; `nLocal = floor((S1−S0−2048)/1024)+1`; `nFull = floor((Nfull−2048)/1024)+1`; `i0+nLocal−1 <= nFull−1`.
- `excerptSlice = pcm.subarray(S0,S1)` из **того же** полного PCM; SHA из byte-range; `excerptSlice.length === S1−S0`;
  `excerptMap {S0,S1,i0,nLocal,Nfull,nFull}` пишется в golden (`input.excerptMap`).
- Для всех локальных кадров: `i_abs = i0 + i_local`, `off_abs = S0 + i_local*1024`;
  `timeSec_abs = (off_abs + 2048/2)/48000`; `tContent = Math.round(timeSec_abs*1000)`.
- Проверки: `timeSec_abs === golden_R[i_abs].timeSec`; `tContent_abs === golden_C[i_abs].tContent`;
  excerpt-computed R/C ≡ `golden_R/C[i0 .. i0+nLocal−1]` (R/C — все кадры); L — только interior по §2.4 (D3 precondition).
  Локальное сравнение не финальное — всегда `i_abs`.
- Окна (проверено): `10 032 128..11 328 512` → i0 9797, nLocal 1265; `5 568 512..5 663 744` → i0 5438, nLocal 92.

**F3. Канонизация, индексы, длины слоёв (см. также §3.3).**
- `arrayPosition === i` проверять **ДО канонизации** (запрет сортировки/перестановки).
- После: `canonR[i].i === canonC[i].i === canonL[i].i === i`; `C[i]` из `R[i]` (i→i); `tContent_i = Math.round(R[i].timeSec*1000)`.
- Длины: `frameCounts.R/C/L` по слоям; инварианты `n_C === n_R` (`toOfflineFrames = rows.map`, :55–74) и `n_L === n_C`
  (`applyReferenceLine out = frames.map`, `reference-line-feed.ts:110`) — обоснованы кодом, не допущение.
  FAIL → golden невалиден / STOP.

**F4. Мутант M4-16k-at-48k (pre-registered, см. §5) — CORRECTED (CEO, rev 3.3).**
- PCM декодируется в 16 kHz (`decodeVocals(url,{sampleRate:16000})` / OfflineAudioContext 16000; длительность сохраняется,
  sample count ≈ N/3); harness **явно** передаёт `sampleRate=48000` в `frameStream`.
- **sampleRate-разделение (golden остаётся неизменным; в mutant capture пишется фактический `dec.sampleRate`):**

  | Значение | Golden | M4 |
  |---|---|---|
  | `dec.sampleRate` | 48000 | **16000** |
  | `frameStream.sampleRate` | 48000 | 48000 |
  | `golden.sampleRate` | 48000 | 48000 (не меняется) |
  | PCM | 48 kHz | 16 kHz |

  В mutant capture: `golden` не переписывается; `mutant.decSampleRate = 16000` (фактический), `mutant.frameStreamSampleRate = 48000`.
- **Pre-registered expected results (полный список; мутант «убит» только если совпали ВСЕ ожидания, включая контрольные SAME):**
  1) `dec.sampleRate === frameStream.sampleRate` — **FAIL** (16000 vs 48000);
  2) `pcmLength === golden.pcmLength` — **FAIL** (≈ N/3);
  3) `pcmSha256 === golden.pcmSha256` — **FAIL**;
  4) `rows.length === golden.frameCounts.R` — **FAIL** (≈ N16/1024 vs N48/1024);
  5) `last timeSec === golden_R[last].timeSec` — **FAIL** (PCM ≈ 1/3 samples → last off меньше);
  6) `first timeSec === golden_R[0].timeSec` — **контрольная проверка, ожидается SAME** (`t0 = frameSize/2 / sampleRate = 1024/48000` —
     при frameSize=2048 и принудительном sr=48000 не меняется). НЕ объявлять мутант успешным только по падению одной проверки:
     в отчёте — все 6 ожиданий (5 FAIL + 1 SAME-контроль).
  M4 PASS (выжил, т.е. хотя бы одно ожидание не совпало так, как предсказано) → proof FAIL.
- **M4b-metadata-only** — отдельный опциональный мутант (PCM 48k, заголовок/sampleRate=16000): FAIL на проверке
  `sampleRate===48000`/header; не смешивать с M4.

**preflight-блок golden:** `preflight:{F1:{status:"PASS|FAIL|BLOCKED",...}, F2:{...}, F3:{...}, M4:{preRegisteredExpected:"FAIL",result:null}}`;
до фактического прогона все статусы `null` (заполняются только CDP, не предзаполняются).

1. **PCM и R (raw):** в dev-браузере (:3000) на странице с загруженным треком:
   ```js
   // page.evaluate, read-only
   // dev server :3000, base /beLive/ (проверено 007: /beLive/src/... → 200; /src/... → 404)
   const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
   const url = up.getVocalsUrl();
   const { pcm, sampleRate } = await up.decodeVocals(url, {});
   // sampleRate=48000; pcm — Float32Array → выгрузить float32le bytes / sha256
   const framesR = await up.analyzeVocalsFrames(url, { chunkSec: 0.25 });  // R_raw (абсолютные timeSec)
   // framesR: [{timeSec, midi, midiF, rms, depth, amb, octFlag...}] — это R_raw
   ```
   `decodeVocals` и `analyzeVocalsFrames` — экспортированы (`upcoming-notes.ts:847,882`).
2. **CDP capture semantics (P2).** Ниже — предлагаемая семантика; **реализуемость подтверждена только
   статически (007, served-строки); runtime-подтверждение — OPEN до первого браузерного запуска (OWNER GO).**
   Никаких утверждений «CDP работает» до runtime-проверки.

   | Точка | served URL : line (CDP line 0-based) | pause | что доступно в callFrame | что снимаем | фильтр / условие |
   |---|---|---|---|---|---|
   | **B0** `frameStream` entry (F1) | `.../upcoming-notes.ts` served 397 (CDP 396) — вход `frameStream(pcm, sampleRate, opts)` | function call | frame0: `pcm`, `sampleRate`, `opts`; caller frame `analyzeVocalsFrames`: `dec.pcm`, `dec.sampleRate` | `pcmProvenance` (strictEq `pcm===dec.pcm`, оба sampleRate, byte-range SHA LE) | caller frame доступен; `pcm` — objectId; `===` через `Runtime.callFunctionOn`; иначе BLOCKED (не PASS) |
   | **B1** `toOfflineFrames` | `.../useLivePitchFeed.ts` line 26 (CDP 25) — вход функции | function call | аргумент `rows` (Array), `arguments`; locals — после входа строки | `rows.slice(i0,i1)` = R_actual (в выбранном окне) | `Array.isArray(rows) && rows.length > 0`; shape-check ключей (`timeSec,midi,midiF,rms,depth,amb,octFlag`) |
   | **B2** `applyReferenceLine` return | `.../reference-line-feed.ts` line 100 (CDP 99) — `return { frames: out, stats, gapTimes }` | line/return | locals `out`, `stats`, `gapTimes`; args `frames`, `sr`, `options` | `out` = L_actual; детерм. `stats` | `sr === 1000`; `out.length === frames.length` |
   | **B3** pre-call source (перед `setData(withPresentation(...))`) | `.../useLivePitchFeed.ts` served 369 / 581 (CDP 368 / 580) — `setData(withPresentation({...` сразу после `const line = applyReferenceLine(base, baseSr)` | line | locals `line`, `base`, `baseSr`, `line.frames`, `line.stats` | `base` = **C_actual**; `line.frames` = **L_actual**; `baseSr` | `baseSr === 1000 && base.length > 0`; `line.frames.length === base.length` |

   - Для каждой точки: **hitId** (`hitCount`), `breakpointId`, `callFrameId`, served URL/line, снятые SHA;
     всё пишется в `cdpLog` golden.
   - Снятие — через `Debugger.evaluateOnCallFrame` (`returnByValue:true` для примитивов; для массивов — срез окна,
     чтобы не превысить лимит сообщения CDP; полный массив не гоняем).
   - После снятия — `Debugger.resume`; breakpoints удаляются.
   - **Что считается `C_UNVERIFIED / BLOCKED`:** B1 не сработал после готовности offline-контура / `rows` не массив /
     shape не совпал / CDP недоступен (нет Debugger / Playwright CDP session) / снятый объект не соответствует вызову.
   - **literal-port `toOfflineFrames` не допускается как доказательство C** — только вспомогательная сверка
     (port vs C_actual, 1:1) после CDP-захвата.

3. **L_actual и корреляция C → L → Store (P3).**
   - **Основная точка — B3** (один pause даёт `base` = C_actual, `line.frames` = L_actual, `baseSr` одного и того же вызова):
     запись корреляции `cdpHit = {hitId, bpId, callFrameId, url, line, baseSr, shaC, shaL, sameCall: null /* заполняется CDP */}`.
   - **Контроль по B2**: `out` (L) того же вызова должен совпадать по SHA с `line.frames` из B3; несовпадение → BLOCKED для L.
   - **Store snapshot НЕ является L:** `window.__pvizStore.getState().ref` пишется 902-бриджем (`PitchVizBridge.tsx:271-301`,
     `pitchVizPublish.publish`) — это НЕ результат вызова `applyReferenceLine` из offline-пути; поэтому store в L не
     используется. Store (zustand) snapshot — `NOT-VERIFIABLE` / не L (не используется).
   - **B3 = preCallSourceObserved (P2 CEO):** breakpoint B3 (served 369/581, CDP 368/580) стоит ДО вызова
     `setData(withPresentation({...}))`; он доказывает локальный `line.frames` и исходное выражение того же вызова
     (`base`=C, `line.frames`=L, `baseSr===1000`), НО **не** фактический аргумент `setData`: между ними вызов
     `withPresentation(d)` (`useLivePitchFeed.ts:299–301`, served 329–330: `return { ...d, presentation: toPresentation(d.ref, d.voice) }`).
     → статус B3 = **`preCallSourceObserved: captured`**; НЕ утверждать, что фактический аргумент setData захвачен.
     `reactCommit: NOT-VERIFIED`; `displayDelivery: NOT-VERIFIED`.
     Опционально (PROPOSED, только после runtime-подтверждения): пауза на входе `withPresentation` (`d.ref`) и/или
     `Debugger.setBreakpointOnFunctionCall` на `setData`; иначе — не заявляем.
   - **R→C provenance (P3 CEO):** канонический **R_actual** = `rows` из **B1** (вход `toOfflineFrames`) — того же
     offline-цикла (`useLivePitchFeed.ts:379–383`: `.then(rows => { _offlineFrames = toOfflineFrames(rows) })`);
     отдельный вызов `analyzeVocalsFrames` — **только контроль** (`R_control`), не замена R_actual.
     В golden: `rProvenance {b1HitId, rowsSha256, rowsLength, b3HitId, cSha256, order:"B1→B3 (один offline-цикл)"}`;
     проверки: `rows.length === base(C).length`; `Math.round(rows[i].timeSec*1000) === base[i].tContent`;
     `base === _offlineFrames` (если доступно в callFrame; иначе статическая ссылка на `:383`); вспомогательно:
     документированная карта `toOfflineFrames(rows)` → C 1:1 (проверка связности, не доказательство C).
   - **R→C field-level validator (D2 — полный):** для всех i = 0..n−1 проверить `base[i]` как результат `toOfflineFrames(rows[i])`:
     * `voiced_C === (rows[i].midi !== null)`;
     * `f0Cents_C === (voiced ? rows[i].midi * 100 : null)`;
     * `conf_C === (voiced ? Math.max(0.05, Math.min(1, 1 − rows[i].depth)) : 0)`;
     * `depth_C === rows[i].depth`;
     * `tContent_C === Math.round(rows[i].timeSec * 1000)`;
     * `source_C === (voiced ? 'ref' : 'none')`;
     * `vetoReason_C === (voiced ? null : 'no-ref')`;
     * `rms_C === 0`, `octUp_C === false`, `kStar_C === null`, `creak_C === false`, `residue_C === false`, `unconfirmed_C === false`;
     * порядок/индексы сохранены (`i → i`).
     Validator не заменяет CDP capture и не подменяет C_actual; целые/строки/null — exact, float — точное равенство того же JS-выражения.
   - **Канонизация, индексы, длины слоёв (F3, CEO corrections):** поле `i` появляется **только после канонизации**
     (позиционный индекс). **`arrayPosition === i` проверяется ДО канонизации** на сырых массивах (сортировка/перестановка
     при канонизации запрещены; канонизация только приписывает `i` в исходном порядке). После канонизации:
     `canonR[i].i === canonC[i].i === canonL[i].i === i`; `C[i]` — преобразование `R[i]` (i→i); `tContent[i] =
     Math.round(R[i].timeSec*1000)`, `tContent` не убывает; для excerpt `i_abs = i0 + i_local`.
     Длины слоёв задаются **по слоям отдельно** `frameCounts.R` (n_R), `frameCounts.C` (n_C), `frameCounts.L` (n_L);
     инварианты с обоснованием по коду: `n_C === n_R` (`toOfflineFrames = rows.map(...)`, `useLivePitchFeed.ts:55–74`);
     `n_L === n_C` (`applyReferenceLine`: `out = frames.map(f => ({...f}))`, `reference-line-feed.ts:110`, «длина и
     tContent НЕ меняются»; voiced-точки меняют значения, но не длину). Равенство длин — следствие этих инвариантов,
     а не допущение. Каждый слой валидируется против собственного `frameCounts.*`. FAIL любого → golden невалиден / STOP.
   - Пересчёт `applyReferenceLine(C_actual, 1000)` — **только проверка (recomputed)**, не замена L_actual; несовпадение SHA → BLOCKED.
   - Если B3/B2 не удалось или `baseSr !== 1000` / `base.length === 0` → **L_actual = NOT-VERIFIABLE → BLOCKED**
     (не подменять повторным вызовом функции).
   - served-строки (Vite transformed JS): toOfflineFrames 26/CDP25; applyReferenceLine entry 18/CDP17; return 100/CDP99;
     `setData` served 369 / 581 (CDP 368 / 580); при изменении served-строки — перезамер (STOP/пересмотр).

4. **Producer пишет** `golden-04-offline-v2.json` + PCM-контейнер и SHA слоёв; **runner (006)** этих шагов не делает.
   Два захвата: 2 свежие загрузки страницы **или** `clearVocalsFramesCache(url)` (экспортирована :915) — иначе
   `analyzeVocalsFrames` вернёт кэш (`vocalsFrameCache`), и SHA совпадёт «по построению».
   `?s702=1` нужен только для диагностического `__pvizFeed/probeSnapshot` (`diagnosticHas(...,'s702')`, useLivePitchFeed.ts:398–420);
   для C/L он не используется (C/L — через CDP). `?s702Test=1` probe не открывает. В шапку: `captureMethod:"cdp-breakpoint"`,
   `diagnosticParam:"s702"`, `url`, `tonStoreRefEmpty:true` (useTonStore.ref === null — иначе TON·LAB перекрывает путь A),
   `writer`, `__pitchOwner`, `probeSnapshot`, `cacheCleared`, `base:'/beLive/'`.
5. Если какой-то шаг в браузере окажется невыполним без вмешательства в исследуемый путь →
   **честная пометка**: соответствующий слой не parity, статус BLOCKED для этого слоя (без имитации).

---

## 4. Раздельные правила: детерминизм vs parity (закрыто замечание №3)

### D. Детерминизм (внутри одного runner/runtime)
- 2 полных прогона runner на одном и том же PCM → **байт-идентичные файлы** (одинаковый SHA всех слоёв).
- То же для producer: ≥2 захвата golden → если SHA различаются — golden нестабилен → BLOCKED (не parity).
- ε здесь не применяется вообще: только exact/identical.

### R. Уровни доказательности (CEO FINAL P1)
- **`independent execution / verification`**: producer (007) ≠ runner (006) — разные роли/сессии; это независимая
  проверка ВОСПРОИЗВЕДЕНИЯ, а не независимая валидация алгоритма.
- **`repeatability`**: 2 захвата producer в одном коде/браузере/runtime — только повторяемость.
- **`algorithm validation`**: Phase 3a **НЕ доказывает** (нужны внешние аудио-референсы 03/05a/05b/OWNER — Phase 3b/metrics).
- **`cross-model / cross-runtime independence`**: отсутствует (все звенья — deepseek; один runtime) — не заявляем.
- **Мутанты** подтверждают чувствительность parity-теста, НЕ независимость исходной реализации.
- CDP C/L capture — снятие фактического объекта вызова; «независимым источником» не называется.

### P. Parity (producer golden ↔ runner)
- **По умолчанию ε = 0** (exact match) по всем полям R/C/L.
- Если exact fails на float-полях с малыми |Δ| (разные движки/сборки V8):
  1. фиксируется отчёт о расхождении (поля, max |Δ|, распределение);
  2. попытка устранить (тот же runtime/сборка Node/Chromium; no cross-runtime uncertainty);
  3. **только после измеренной калибровки**: ≥2 producer × ≥2 runner на калибровочном корпусе
     (excerpt + synthetic fixture), `ε_f = max_abs_difference` по каждому полю f; значения пишутся
     в golden `calibration.measured`; любое ненулевое ε требует утверждения CEO.
- Целочисленные/строковые/булевы поля (`voiced`, `midi`, `source`, `vetoReason`, флаги, индексы) — **всегда exact**, ε нет.
- `timeSec`/`tContent`/`t_abs`: exact (одна и та же формула в одном runtime; для разных runtime — только по калибровке).
- Любое расхождение вне ε → **FAIL** с `i`, полем, golden/runner значением.

### S. Каноническая сериализация (canonical-json-v1) — P5 (раздельные спецификации)

**S1. Envelope `golden-04-offline-v2.json` (ОБЯЗАТЕЛЬНО для acceptance golden) — ERRATA rev 3.4 (CEO):** canonical JSON
(UTF-8 no BOM, без пробелов, ключи в фиксированном порядке §2.2, числа `JSON.stringify`, `null` всегда, no `undefined`).
Envelope = **обязательная шапка §2.2 целиком** — `schema`, `goldenId`, `createdAt`, `producer` (`kind`, `entry`, `treeId`,
`env`, `dev`, `pitchOwner`, `browser`, `runtime`, `opts`), `input` (`source`, `vocalsSha256`, `pcm`, `decode`, `pcmProvenance`,
`excerptMap`), `timeBase`, `layersRef`, `frameCounts`, `serialization`, `layerSha256`, `boundary`, `calibration`, `lCapture`,
`rProvenance`, `reactCommit`, `displayDelivery`, `cdpLog`, `preflight`, `notes` — **плюс** `layersRef` (пути к
`layer-R/C/L.ndjson`), `frameCounts`, `layerSha256`.
**Inline-массивы R/C/L в acceptance golden ЗАПРЕЩЕНЫ** (данные слоёв — только в NDJSON); inline допускается только в
legacy/diagnostic (если понадобится) с проверкой S4. `probeSnapshot` — опционален (в golden #1 отсутствует: C/L сняты CDP, не probe).

**S2. NDJSON слоёв:** `layer-R.ndjson`, `layer-C.ndjson`, `layer-L.ndjson` — 1 кадр = 1 строка, LF после каждой строки,
финальный LF, без пробелов, **порядок ключей** ровно как в §1. Все ключи всегда присутствуют; отсутствие = `null`
(не omit): `octProven: null|true`; `midiF: null` при unvoiced; числа: int — десятичное, float — ECMAScript
`Number.prototype.toString()` (shortest round-trip); **`-0` → `0`**; `NaN`/`±Infinity` запрещены (STOP); доп. округлений нет;
строки — стандартное JSON-экранирование; bool — `true`/`false`; null — `null`.
Optional-поля R: только `octProven` (и `tauPick`, если появится) — при отсутствии `null`; перечень фиксирован.

**S3. Что хешируется (явно):**
- `layerFileSha256` = SHA-256 UTF-8 байтов **файла NDJSON целиком** (включая финальный LF);
- `layerArraySha256` = SHA-256 UTF-8 байтов `'[' + lines.join(',') + ']'` (канонический JSON-массив);
- `envelopeSha256` = SHA-256 байтов canonical envelope;
- `L_stats_det_sha256` = SHA-256 canonical JSON-объекта stats (фикс. ключи; без `elapsedMs`/`appliedAt`);
- `layerSha256` в golden = **`layerFileSha256`** каждого слоя (явно указано).

**S4. Соответствие inline ↔ NDJSON (только legacy/diagnostic):** `jsonArrayBytes(inline)` (re-canonicalize) === `'[' + lines.join(',') + ']'`;
`sha256(jsonArrayBytes)` === `layerArraySha256`; иначе golden невалиден → STOP.

**S5. Обязательная проверка:** browser JS и Node дают **один SHA** на одном массиве; иначе BLOCKED (виноват сериализатор).

---

### T. L stats.det — каноническая структура (D5)

`stats.det` = canonical JSON-объект ровно с этими ключами в этом порядке (14 ключей):
`mode` (string, `"med7"`), `jumpCents` (number, 600), `gapMs` (number, 200), `markerThresholdCents` (number, 180),
`framesIn` (int ≥0), `framesOut` (int ≥0), `voicedIn` (int ≥0), `voicedOut` (int ≥0), `points` (int ≥0),
`jumpsBefore` (int ≥0), `jumpsAfter` (int ≥0), `rejected` (int ≥0), `gaps` (**number** — число gap-переходов, НЕ массив),
`source` (string, `"med7nc"`).

- `gaps` — скаляр (число), не массив. Сортировка/структура `gaps` не применима; список времён — `gapTimes` —
  **отдельный return `applyReferenceLine`**, вне `stats.det` и вне `L_stats_det_sha256`; если включается в golden,
  то только как отдельное **диагностическое** поле вне SHA (numeric ascending, дубликатов нет, exact-сравнение).
- **Исключены из `stats.det` и всех хешей:** `elapsedMs`, `appliedAt` (недетерминированные); `_feedMs`, `_uiMs`;
  `gapTimes` (отдельный return).
- `L_stats_det_sha256` = SHA-256 UTF-8 canonical JSON `stats.det` (ключи в порядке выше).

---

## 5. Поля сравнения (сводно) и мутанты

| Поле | Слой | Правило |
|---|---|---|
| counts, `i`, `voiced`, `midi`, `source`, `vetoReason`, `octFlag`, `kStar`, `creak`, `residue` | R/C/L | exact |
| `timeSec` / `tLocal` / `tAbs` / `tContent` | R/C | exact (иначе по калибровке) |
| `midiF` | R | exact по умолчанию; ε — только по §4 P |
| `rms`,`depth`,`amb` | R | exact по умолчанию; ε — только по калибровке |
| `f0Cents` | C/L | exact (кратен 100) |
| `conf` | C | exact по умолчанию; ε — только по калибровке |
| `L stats.det` (см. §4 T) | L | exact; 14 ключей в каноне; `gaps`=number; `gapTimes` — диагностика вне SHA |
| `boundary_skipped` кадры | **L only** | не входят в L-PASS; R/C сравниваются на всех кадрах excerpt |

**Мутанты (негативный контроль):** ≥5, все обязаны FAIL; PASS = «убито Y из Y».
- объявленные 4: (1) hop 512 вместо 1024; (2) frameSize 1024 вместо 2048; (3) `midiF` заменён квантованным `midi`
  в R-слое; (4) **M4-16k-at-48k** (F4, CORRECTED rev 3.3): PCM декодируется в 16 kHz (`decodeVocals(url,{sampleRate:16000})`,
  длительность сохраняется, sample count ≈ N/3); harness **явно** передаёт `sampleRate=48000` в `frameStream`.
  Golden не меняется: `golden.sampleRate=48000`, `golden.decSampleRate=48000`; mutant capture пишет фактический
  `mutant.decSampleRate=16000`, `mutant.frameStreamSampleRate=48000`.
  **Pre-registered expected (5 FAIL + 1 SAME-контроль):** `dec.sampleRate===frameStream.sampleRate` FAIL (16k vs 48k);
  `pcmLength===golden.pcmLength` FAIL (≈N/3); `pcmSha256===golden.pcmSha256` FAIL; `rows.length===golden.frameCounts.R` FAIL
  (≈N16/1024 vs N48/1024); `last timeSec===golden_R[last].timeSec` FAIL; **`first timeSec===golden_R[0].timeSec` — SAME
  (контроль)**, т.к. `t0 = (0 + 2048/2)/48000 = 1024/48000`. M4 PASS (выжил) → proof FAIL.
  **M4b-metadata-only** (опционально, отдельно): PCM 48k, заголовок/sampleRate=16000 → FAIL на проверке `sampleRate===48000`/header; не смешивать с M4.
- **held-out ≥1**: объявляется аудитором ПОСЛЕ прогона из его закрытого списка; пул заранее не публикуется.
- Выживший мутант → parity FAIL (переделка proof).

**P4 — отдельный статус: `OPEN / NOT-TESTED`; в PASS Phase 3a НЕ входит.**
- Phase 3a PASS = только P0–P3 (паспорт, детерминизм runner, parity R/C/L, мутанты+held-out).
- P4 требует отдельного acceptance-контракта: корпус + заранее зафиксированные ожидания. Черновик корпуса (DRAFT, НЕ acceptance):
  реальная тишина из стема (сегмент+offset+SHA); синтетика тишина/шум; тон 220 (48k); weak-fund 277;
  submix 311+155; octave-bursts 10/30/50/100/200 ms; silence→tone; старт после reset.
- До прогона 006+007 подписывают для каждого состояния ожидаемые инварианты (voiced/f0Cents/midi/rms/…).
  Без этого P4 не запускается как acceptance; exploratory-прогон — только статус `NOT-TESTED`.

---

## 6. TREE-ID и STOP-протокол

- **TREE-ID** до старта: HEAD **`334538dae2347b649ee4e947a2b45f2fd31686d4`**, DIRTY **455**, SHA модулей — полный список 11 файлов (§2.2; `useLivePitchFeed.ts`/`PitchVizBridge.tsx` dirty — рабочие SHA; см. 007-паспорт).
- Сверка TREE-ID golden.producer.treeId ↔ runner.treeId (в момент исполнения) — обязательна; расхождение → STOP.
- **STOP-условия (немедленно, без «дорисуем»):**
  1) golden.producer ≠ runner (по журналу);
  2) SHA PCM не совпал / runner декодировал mp3 сам;
  3) TREE-ID изменился между producer и runner (или во время прогона);
  4) любой расхождение вне ε (после калибровки);
  5) golden без обязательных полей шапки;
  6) попытка получить golden через runner или через live V2/V1 вместо offline A;
  7) изменение кода/конфига во время подготовки (фиксируется SHА; если изменено — новый TREE-ID → новый golden).
- STOP → запись `stop_reason` в отчёт; старые артефакты не удаляются; продолжение только по новому OWNER GO.

---

## 7. Что Phase 3a доказывает и что НЕ доказывает

**Доказывает (если PASS):**
- Детерминированное воспроизведение **offline-path 04 (A)** (R/C/L) на зафиксированном PCM/опциях:
  runner выдает тот же контур (с точностью ε/0), что producer-браузер. (P4 в это не входит — отдельный OPEN/NOT-TESTED.)
- То, что будущие 04-метрики (сравнение с 03/05a/05b) можно считать именно для канона A.
- Что change в коде, ломающий путь, будет пойман parity (мутанты).

**НЕ доказывает:**
- правильность F0 относительно аудио-истины (это Phase 3b/метрики — 03/05/OWNER);
- качество `pitch-core-v2` (отдельно, Phase 3b);
- parity live/V2/V1 путей (не канон);
- synchronous onset/timing истину (sync отдельно не калиброван; Phase 1.4 не авторизовали);
- корректность med7nc как алгоритма (только что применён тот же фильтр);
- работу на других треках/сэмпл-рейтах (контракт — для этого стема 48k).

---

## 8. Открытые пункты и решения (v2.5 — полностью переписан, P4 CEO)

**Закрыто в этом контракте (не требует решения):**
- R/C/L — единая трёхслойная схема;
- C — CDP-capture фактического аргумента (literal-port запрещён как доказательство);
- L — CDP-capture результата `applyReferenceLine` этого же вызова; store.ref — не L;
- PCM — raw float32le, 48 kHz, SHA;
- excerpt — только выровненный по hop: `10 032 128..11 328 512` samples = `209.0026667..236.0106667` s
  (второй: `5 568 512..5 663 744` = `116.0106667..117.9946667` s);
- canonical-json-v1 — спецификация сериализации;
- детерминизм (ε=0, identical SHA) vs parity (ε=0 default, калибровка только по измерению + CEO);
- мутанты (4 + held-out); TREE-ID + STOP; Phase 3a PASS = P0–P3;
- P4 → `OPEN / NOT-TESTED` (отдельный контракт/корпус);
- producer 007 / runner 006 — согласовано (sign-off 2.4); OWNER может переназначить.

**Открыто (реальные открытые вопросы):**
1. **GO на браузерный producer и Phase 3a — НЕ ВЫДАН; только OWNER.**
2. **CDP runtime-подтверждение** (B1/B2/B3: hit, scope, args, served-строки) — OPEN; без runtime-данных
   `C_UNVERIFIED` / `L_UNVERIFIED` → BLOCKED (не имитировать).
3. **Store correlation** — `NOT-VERIFIABLE` без изменения продукта (store.ref пишет 902 bridge); не используется для L.
4. **P4** — `OPEN / NOT-TESTED` (корпус и ожидания — отдельно).
5. **Ненулевой ε** — только после `calibration.measured` + утверждения CEO.
6. **Окончательная геометрическая приёмка Y** (L3) — PRELIMINARY (3/9 PNG; остальные — интерполяция).
7. Выбор второго excerpt (опционально) — producer/OWNER.

**Устаревшее — удалено (P4):** literal-port как открытое решение; `[209.0,236.0]`/`[116.0,118.0]` без выравнивания;
любые ссылки на liveStoreCheck как часть контракта.

---

**Приложение A (L3/L4 от 007, приняты к сведению):** Y-геометрия независимо: 55 линий, шаг 14.796 px,
rms 1.03 px vs формула 006; 59 плашек, median frac 0.355, +0.146 st; 40/59 vs 10/59 → линия = граница строки.
L4: 8/8 OWNER-окон совпали с CSV (`05-OWNER-ACTIONS-v3.md` ↔ `data/02-vs-audio-mismatch-v3.csv`).
**Приложение B:** 009 в этом прогоне — `deepseek-v4.1-flash` (не astra) — см. `PHASE-3A-CONTRACT-REVISION` (v1) App. A.

— 006 + 007, 2026-12-14

---

## 9. Changelog rev 2.1 — применены P1–P8 ревью 007 (2026-12-15)

| Пункт 007 | Что исправлено |
|---|---|
| **P1** (блок) | Режим A: golden-слои на полном стеме (абсолютное время); `timeSec_abs=(off_abs+frameSize/2)/48000`, `tContent=round(timeSec_abs*1000)`; excerpt для runner только при `excerptStartSample % 1024 == 0` (+пример выровненных границ 10032128/11328512), `i_abs = start/1024 + i_local`, `off_abs = start + off_local`; иначе режим B (тогда §7 ограничивает scope excerpt'ом) |
| **P2** (блок) | Границы med7nc — по voiced-точкам: skip first/last 3 voiced, ≥3 voiced-контекста с обеих сторон, gapMs=200 по voiced-точкам; PAD 500 ms — только sanity; golden хранит правило + SHA списка исключённых |
| **P3** (блок) | Импорты dev-страницы `/beLive/src/...` (не `/src/`); `up.getVocalsUrl()`; `?s702=1` для `__pvizStore/__pvizFeed`; добавлен live cross-check `window.__pvizStore.getState().ref` ↔ `applyReferenceLine(C,1000).frames` → `liveStoreCheck`; 2 захвата через 2 загрузки / `clearVocalsFramesCache(url)`; поля captureMethod/diagnosticParam/url/tonStoreRefEmpty/writer/pitchOwner/probeSnapshot/cacheCleared |
| **P4** (блок) | PCM только raw float32le (`.f32`/`.f32.gz`); FLAC/целочисленные контейнеры запрещены; SHA после распаковки; endianness little |
| **P5** | `serialization: canonical-json-v1` (фикс. порядок ключей, без пробелов, UTF-8, NDJSON/CSV-схема). `layerSha256` по байтам этой сериализации |
| **P6** (блок) | HEAD `334538dae2347b649ee4e947a2b45f2fd31686d4`, DIRTY 455; полный список 11 модулей (вкл. `reference-line.ts 55947703…`), dirty SHA — рабочие |
| **P7** | golden → `golden-04-offline-v2.json`; `applyReferenceLine` строка 71; `LIVE_REFERENCE_OPTIONS` markerThresholdCents=180, source med7nc; C `conf=0` для unvoiced; held-out пул не публикуется; `applyReferenceLine(base,1000)` — ms-timebase ≠ audio sr 48000 |
| **P8** | Поля producer: captureMethod, diagnosticParam, url, tonStoreRefEmpty, writer, probeSnapshot, cacheCleared, base, __pitchOwner — в шапке |

— 006 + 007 (rev 2.1, 2026-12-15)


---

## 10. Changelog rev 2.3 — CEO R2 (15.12)

| Требование CEO | Что сделано |
|---|---|
| C: literal-port → проверка соответствия продукту | §3: C_actual снимается **CDP debugger** (breakpoint `useLivePitchFeed.ts:55` → rows; `reference-line-feed.ts:71` → frames при `sr===1000`); literal-port не допускается как доказательство, только вспомогательная сверка; нет CDP → C_UNVERIFIED/BLOCKED |
| Повторяемость ≠ независимость | §4 R: 2 захвата producer — только repeatability; независимость = роли producer 007 / runner 006 + CDP C/L + мутанты; кросс-модельной нет |
| ε=0 не догма; сериализация | §4 S: canonical-json-v1 детально: UTF-8 без BOM, LF, NDJSON, порядок ключей, null всегда, JS shortest-roundtrip float, `-0→0`, запрет NaN/Inf, layerSha256 по байтам файла слоя; browser↔Node cross-test |
| P4 не в PASS | §5/§7: `P4 STATUS: OPEN / NOT-TESTED`; Phase 3a PASS = P0–P3; отдельный корпус/ожидания до прогона |

— 006+007 rev 2.3, 2026-12-15


---

## 11. Changelog rev 2.4 — блокер 007 (L через CDP, served-строки, octProven)

| Пункт 007 | Что исправлено |
|---|---|
| Блокер: L через `__pvizStore.ref` — ошибка | §0/§3: `__pvizStore.ref` пишет 902-бридж, не offline; L снимается **CDP**: breakpoint на `return {frames:out,...}` `reference-line-feed.ts` served 100 (CDP 99) → `out`, или на `setData` после `applyReferenceLine` (served 369/581) → `line.frames` при `baseSr===1000`; сверка SHA с `applyReferenceLine(C_actual,1000)`. `liveStoreCheck` удалён; добавлены `lCapture`, `cdpLog` |
| served-JS vs TS строки | §3: таблица (toOfflineFrames 26/CDP25; applyReferenceLine 18/17; return 100/99; setData 369/581); URL по served-модулям (`b367e54f…`, `5637a970…`) |
| octProven optional vs «все ключи» | §1/§4 S: `midiF: null` при unvoiced; `octProven: null|true`; список optional фиксирован; null, не omit |

— 006+007 rev 2.4, 2026-12-15


---

## 11. Финальный контроль (CEO P5)

- **006** — методология и evidence (§1–§7, §4 S, §5–§7).
- **007** — сверка с кодом и реализуемость (§3 CDP semantics, served-строки, SHA модулей).
- Один общий документ (этот), один changelog (ниже), явные списки закрыто/открыто (§8).

## 12. Changelog rev 2.5 — CEO FINAL DOCUMENT REVISION (P1–P5)

| Пункт CEO | Что исправлено |
|---|---|
| P1 независимость | §4 R переписан: independent execution/verification (producer 007 ≠ runner 006), repeatability (2 захвата), algorithm validation — НЕ доказывается, cross-model/runtime independence — отсутствует; мутанты = чувствительность теста, не независимость |
| P2 CDP semantics | §3.2: таблица B1/B2/B3 (точкая served URL:line + CDP line, pause type, что доступно в callFrame, что снимаем, фильтр); runtime-подтверждение — OPEN; не заявляем реализуемость без данных; список C_UNVERIFIED/BLOCKED |
| P3 correlation | §3.3: B3 (один pause) даёт base=C_actual, line.frames=L_actual, baseSr, hitId; контроль B2 out==line.frames; store.ref НЕ L (пишет 902 bridge) → NOT-VERIFIABLE и не используется; recomputed — только проверка; нет B3/B2 → L NOT-VERIFIABLE/BLOCKED |
| P4 §8 consistency | §8 полностью переписан: закрыто/открыто; удалены literal-port и невыровненные `[209.0,236.0]`; указано GO не выдан; P4 OPEN/NOT-TESTED |
| P5 final control | §11: 006 методология/evidence, 007 код/реализуемость; один документ + один changelog + списки |

— 006 + 007, rev 2.5, 2026-12-15


---

## 13. Changelog rev 2.6 — WORD-FIX 007 (peered review rev 2.5)

- §2.1: убрано слово «независимый» из рекомендации producer=007/runner=006 (противоречило §4 R / CEO P1): теперь
  «отдельная роль; не runner».
- §2.2 `lCapture.method`: `"cdp-caller(B3)|cdp-return(B2)"`; добавлено `sameCallAsC:true`.
- §3.3: явно разделены `store (zustand) snapshot` (NOT-VERIFIABLE, не L) и **consumer boundary** —
  B3 pause → `line.frames` → `setData(withPresentation({ref: line.frames}))`; опциональная post-render проверка
  `PitchCanvas` props `data.ref` — PROPOSED/OPEN.

— 006+007 rev 2.6, 2026-12-15

- rev 2.7: typo-fix §3.3 — `setData` served 369 / 581 (CDP 368 / 580).


---

## 14. Changelog rev 2.8 — аудит 007 v2.7 (D1/D2 + мелочи)

- **D1:** §2.2 — `lCapture.L_actual_sha256/matchesRecomputedL/sameCallAsC` и `cdpLog.hits` по умолчанию **`null`** (не true/число);
  добавлено правило: golden с `true` без `cdpLog` → невалиден/BLOCKED.
- **D2:** §3.3 — B3 = только `callerArgBoundary: captured`; `reactCommit: NOT-VERIFIED`; `displayDelivery: NOT-VERIFIED`;
  «→ PitchCanvas» убран как доказательство; fiber-проверка PROPOSED/OPEN.
- **Мелочь:** `servedLineCDPByMethod` (`B2:99`, `B3:[368,580]`); `servedUrlByMethod`; capture validators
  (`rows.length === floor((pcm.length-2048)/1024)+1`; first `timeSec === 1024/48000`; pcmSha; excerpt-slice SHA;
  не вызывать clearDecodedCache между decode и analyze).

— 006+007 rev 2.8, 2026-12-15


---

## 15. Changelog rev 2.9 — CEO P5/007: границы L и контекст med7nc

- §2.4 переписан по коду `reference-line.ts`:
  - refFramesToPoints только voiced; median 7 voiced (±3), avg ±1; gap `>0.2 s` обнуляет первую точку после gap
    (`f0Cents=null, source='none', vetoReason='line-gap'`);
  - режим A: R/C совпадают с полным стемом для всех кадров excerpt; L — только для voiced-точек с ≥3 voiced до/после;
  - gap-эффект у края возможен только j=0 (в skip);
  - boundary_skipped(L) = первые/последние 3 voiced-точки (по индексу voiced-точки); unvoiced — напрямую;
  - обязательная gap-dependent проверка interior (gapTransitionInteriorCount + gapTransitionCheck + SHA), несовпадение → BLOCKED;
  - явно разделены scope: R/C — все кадры excerpt; L — только interior;
  - golden.boundary: rule / skippedVoicedIndicesSha256 / gapTransitionInteriorCount / gapTransitionCheck / padMsSanity.

— 006+007 rev 2.9, 2026-12-15


---

## 16. Changelog rev 2.10 — M2/007: §2.6 (validity + capture validators в теле)

- Добавлен §2.6 «Golden validity & capture validators» (перенесено из changelog §14): D1 golden validity rule
  (true без cdpLog → невалиден/BLOCKED), capture validators (rows.length, first timeSec, pcmSha, excerpt-slice SHA,
  S0%1024, i_abs, clearDecodedCache, выровненные окна 10032128..11328512 / 5568512..5663744).
- §0 row №2: PAD ≥ 500 ms помечен как sanity (не критерий); boundary_skipped — по voiced-правилу §2.4.

— 006+007 rev 2.10, 2026-12-15


---

## 17. Changelog rev 3.0 — CEO FINAL REVISION P1–P7 (007 task)

| CEO/007 пункт | Что внесено |
|---|---|
| **P1** PCM/R preflight | §3.0 (PASS/FAIL): pcm.sha256; rows.length; first timeSec; **last timeSec === rows.length*1024/48000**; шаг timeSec; excerpt S0%1024, i_abs, slice SHA, n_local; окна 1265/92; clearDecodedCache; **chunking proof** (chunkFrames=12, yield only, единая сетка off+=1024) |
| **P2** B3 | B3 переименован в **preCallSourceObserved** (pause ДО setData(withPresentation(...)); withPresentation(d) :299–301 вставлен между → аргумент setData НЕ доказан); reactCommit/displayDelivery NOT-VERIFIED; опциональные B4 PROPOSED/OPEN |
| **P3** R→C provenance | R_actual = rows из B1 (вход toOfflineFrames) того же offline-цикла 379–383; отдельный analyzeVocalsFrames = R_control; `rProvenance {b1HitId, rowsSha256, rowsLength, b3HitId, cSha256, order:B1→B3}`; проверки rows.length==base.length, round(rows[i].timeSec*1000)==base[i].tContent, base===_offlineFrames |
| **P4** boundary_skipped | §5: `L only` (R/C — все кадры excerpt), согласовано с §2.4 |
| **P5** serialization | §4 S разделён: S1 envelope (recommend layersRef, без inline), S2 NDJSON слоёв, S3 какие байты: layerFileSha256 / layerArraySha256 / envelopeSha256 / L_stats_det_sha256 / layerSha256=layerFileSha256, S4 inline↔NDJSON, S5 browser↔Node |
| **P6** статусы | строка статусов в шапке: CDP OPEN; preCallSourceObserved; react/display NOT-VERIFIED; P4 OPEN/NOT-TESTED; ε по калибровке+CEO; OWNER GO NOT ISSUED |
| **P7** closure | таблица закрытия P1–P7 (этот §17) + один changelog; SHA в мост → 007 sign-off → CEO |

— 006+007 rev 3.0, 2026-12-15


---

## 18. Changelog rev 3.1 — CEO FINAL MICRO-REVISION D1–D5

| Пункт | Статус | Что внесено |
|---|---|---|
| **D1** lastTimeSec | CLOSED | §3.0: `timeSec[n−1] = ((n−1)*hopSize + frameSize/2)/sampleRate = n*1024/48000` при 2048/1024/48000; шаг 1024/48000 |
| **D2** R→C mapping | CLOSED | §3.3: полный field-level validator всех полей toOfflineFrames (`voiced`, `f0Cents=midi*100|null`, `conf=clamp(1−depth)`, `depth`, `tContent=round(timeSec*1000)`, `source`, `vetoReason`, `rms=0`, `octUp=false`, `kStar=null`, `creak=false`, `residue=false`, `unconfirmed=false`, порядок i→i); не заменяет CDP C_actual |
| **D3** gap provenance | CLOSED | §2.4: условие силы j=0 (полные предыдущие voiced-точки + полная сетка); первая voiced-точка excerpt сверяется с полным L; эталон t_{j−1} — полный L стема; нет полного L → L-check BLOCKED |
| **D4** serialization | CLOSED | §4 S1: envelope = только layersRef + frameCounts + layerSha256; inline R/C/L в acceptance golden запрещены; S4 только legacy/diagnostic; §2.2 schema — layersRef |
| **D5** L stats | CLOSED | §4 T: канон stats.det (14 ключей в порядке mode…source, типы), `gaps`=number (не массив); `gapTimes` — отдельный return, диагностика вне stats.det и вне SHA; исключены elapsedMs/appliedAt/_feedMs/_uiMs; `L_stats_det_sha256` = canonical JSON stats.det; §5 L stats → exact канон |

— 006, rev 3.1, 2026-12-15

---

**rev 3.1.1 (2026-12-15, 006):** stale-line fix по 007 — §18 D5-строка выровнена с §4 T (`gaps`=number; `gapTimes` вне stats.det и вне SHA; `L_stats_det_sha256`); нормативное тело §2.4/§3.0/§4 T/D1–D5 без изменений.


---

## 19. Changelog rev 3.2 — PREFLIGHT PROTOCOL F1–F4 (CEO ACCEPT v3.1.1 + REQUIRED CORRECTIONS)

**База:** v3.1.1 (ACCEPT documentary CEO, SHA `fd72acad…`) — нормативное тело сохранено; добавлен §3.1 preflight, §5 M4/M4b,
§2.2 `pcmProvenance`/`excerptMap`, §2.3 F1, §2.4 F2, §3.3 F3, статусы обновлены (v3.1.1 ACCEPT documentary; rev 3.2 — на review).

### Closure F1–F4 (замечание → изменение → проверяемый критерий → статус)

| # | Замечание CEO | Изменение в rev 3.2 | Проверяемый критерий (PASS) | Статус |
|---|---|---|---|---|
| **F1** | PCM provenance identity | §3.1 F1 + §3.0 B0 (bp на `frameStream` served 397/CDP 396) + caller frame `analyzeVocalsFrames` → `dec.pcm`; `pcm===dec.pcm` через `Runtime.callFunctionOn`; без повторного `decodeVocals`; `decSampleRate`/`frameStreamSampleRate` отдельно; SHA byte-range LE float32; §2.2 `pcmProvenance` | `strictEq===true`; `equalSampleRates===true===48000`; `pcmSha256` = SHA(raw LE bytes from byteOffset/byteLength); caller frame доступен; иначе BLOCKED | CLOSED (документ) |
| **F2** | full-stem↔excerpt mapping | §3.1 F2 + §2.4: S0,S1,Nfull целые ≥0; `S1` exclusive; bounds; `S0%1024===0`; `i0`,`nLocal`,`nFull`; `excerptSlice` из того же PCM; `i_abs`; общая формула `timeSec(off)`; `excerptMap` в golden | Все неравенства/формулы выполняются; `timeSec_abs===golden_R[i_abs].timeSec`; excerpt-computed R/C ≡ golden_R/C slice; L interior §2.4; окна 1265/92 | CLOSED (документ) |
| **F3** | D2 index/order | §3.1 F3 + §3.3: `arrayPosition===i` ДО канонизации; после — `canonR/C/L[i].i===i`; `frameCounts.R/C/L` по слоям; инварианты `n_C===n_R` (:55–74), `n_L===n_C` (`reference-line-feed.ts:110`) | `arrayPosition`-проверка на сырых; индексы i→i; каждая длина против своего `frameCounts`; FAIL → STOP | CLOSED (документ) |
| **F4** | M4 16k-at-48k однозначность | §3.1 F4 + §5: точное определение (PCM 16k, harness передаёт sr 48000; sampleRate-таблица golden/mutant разведена); pre-registered expected (5 FAIL + 1 SAME); M4b-metadata-only отдельно | M4 обязан совпасть со всеми 6 ожиданиями (5 FAIL + first timeSec SAME-контроль); M4 PASS (выжил) → proof FAIL; M4b не смешивать с M4 | CLOSED после rev 3.3 (см. §20) |

### Остающиеся OPEN / NOT-VERIFIED (без изменений)

- **CDP runtime** — OPEN (до OWNER GO и первого браузерного прогона; все `null`, `true` не предзаполняются).
- **`preCallSourceObserved` (B3)** — captured только после CDP; reactCommit / displayDelivery — NOT-VERIFIED.
- **P4 acceptance** — OPEN / NOT-TESTED; вне PASS Phase 3a (PASS = P0–P3).
- **Ненулевой ε** — только по измеренной калибровке + утверждение CEO; default ε=0.
- **held-out мутант** — объявляется аудитором после прогона; пул не публикуется.
- **OWNER GO** — NOT ISSUED (ни документ, ни ACCEPT CEO не создают разрешения на запуск).

— 006, rev 3.2, 2026-12-15


---

## 20. Changelog rev 3.3 — F4 CORRECTION (CEO REVIEW rev 3.2: ACCEPT WITH ONE REQUIRED CORRECTION)

**База:** rev 3.2 (F1–F3 ACCEPT CEO; F4 — REQUIRED CORRECTION). Остальной текст v3.2 не изменён.

### Что исправлено в F4

| # | Замечание CEO | Исправление |
|---|---|---|
| **F4.1** | Противоречие в sampleRate: `decSampleRate` mutant должен быть 16000, golden — 48000 | §3.1 F4 + §5: добавлена таблица: golden `dec.sampleRate=48000`, `frameStream.sampleRate=48000`, `golden.sampleRate=48000`, PCM 48k; mutant: `dec.sampleRate=16000`, `frameStream.sampleRate=48000`, golden.sampleRate не меняется, PCM 16k; mutant capture пишет фактический `decSampleRate=16000` |
| **F4.2** | First timeSec не обязан падать (при frameSize=2048, sr=48000 `t0=1024/48000` тот же) | §3.1 F4 + §5: `first timeSec === golden_R[0].timeSec` перенесён в **expected SAME (контроль)**; `last timeSec === golden_R[last].timeSec` остаётся **expected FAIL** |
| **F4.3** | Нельзя объявлять мутант успешным по падению одной проверки | §3.1 F4: pre-registered список = 5 FAIL + 1 SAME-контроль; отчёт обязан показать все 6 ожиданий; M4 PASS/«выжил» (хотя бы одно ожидание не совпало) → proof FAIL |

### Closure (обновлено)

| Пункт | Решение CEO | Статус |
|---|---|---|
| F1 PCM identity | ACCEPT | CLOSED |
| F2 excerpt mapping | ACCEPT | CLOSED |
| F3 index/order | ACCEPT | CLOSED |
| F4 mutation | CORRECTED в rev 3.3 (таблица sampleRate; first= SAME; last= FAIL) | CLOSED (документ) → 007 sign-off → CEO |

### OPEN (без изменений; документарное уточнение runtime-статусы не закрывает)

CDP runtime preflight и корреляция B1/B2/B3; реальное доказательство C_actual/L_actual; PCM provenance runtime capture;
full-stem↔excerpt runtime equality; реальное прохождение D2 validator; `reactCommit`/`displayDelivery`; P4 — pitch quality;
ненулевой ε; финальная Y-геометрия; качество med7nc; Phase 3b. **OWNER GO отсутствует.**

— 006, rev 3.3, 2026-12-15


---

## 21. Changelog rev 3.4 — ERRATA §4 S1 (envelope/manifest), приведено к факту golden #1

**Проблема (CEO):** противоречие §2.2 «обязательная шапка» vs §4 S1 «Envelope хранит только `layersRef`, `frameCounts`, `layerSha256`».
**Исправление (только S1, остальной текст без изменений):**
- Envelope = **обязательная шапка §2.2 целиком** + `layersRef` + `frameCounts` + `layerSha256`; inline-массивы R/C/L запрещены; S4 — только legacy/diagnostic.
- Список фактических ключей golden #1 (2026-12-15): `schema, goldenId, createdAt, producer, input (… pcmProvenance, excerptMap), timeBase, layersRef, frameCounts, serialization, layerSha256, boundary, calibration, lCapture, rProvenance, reactCommit, displayDelivery, cdpLog, preflight, notes`; `probeSnapshot` — опционален (в golden #1 нет).
- **Golden #1 не меняется** (его `notes.contractSha` = bdd4407f… = rev 3.3): rev 3.4 — документарная errata, data-пакет заморожен.
- Факт исполнения (для протокола): OWNER GO 2026-12-15 ~01:18; golden #1 снят 05:18; Chrome-runner (006) exact PASS ε=0 (R/C/L 0 diffs); Node cross-runtime ε_midiF=2^-47 — калибровка; held-out — commitment опубликован, ждёт выбора CEO.

— 006, rev 3.4, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/PHASE3A-CEO-VERDICT-2026-12-15.md  | sha256=ddcd8d0293adc2a42be49dc78d21c01c24703ea6733b1547338660d27b1864b7 | chars=3276 =====

# PHASE 3a · CEO VERDICT (via OWNER) · 2026-12-15 ~09:18 MSK

> Источник: сообщение CEO (GPT_11), переданное OWNER (Никита) в чат 007 2026-12-15 ~09:18 MSK.
> Запись 007 для реестра; решение действует внутри уже выданного OWNER GO Phase 3a (01:18 MSK).

## Вердикт
**Phase 3a: FAIL → устранение причины. PASS пока не присваивать.**

## Ответы на 6 вопросов 007
1. **Единственная причина FAIL** — 5×`R.midiF` 1 ULP: подтверждает по доказательствам 006+007.
   Строгая формулировка: «нет свидетельств дефекта детектора в этих пяти точках» ≠ «дефекта нет вообще».
2. **Путь A** (не B/C/D): сначала устранить runtime-разницу (contract §4 P шаг 2).
   006: Chrome-side runner на HeadlessChrome/160 (тот же runtime, что producer).
   Требования: golden не изменять; producer-данные не подменять; независимость запуска runner от producer;
   R/C/L с ε=0; показать SHA и полный diff. Если exact PASS — ε не нужен.
3. **ε = 2⁻⁴⁷ НЕ утверждается.** Допуски: R.midiF 0; остальные R 0; C 0; L 0; целые/строки/null 0.
   Если A не решит — возврат к B (калибровка).
   Отдельно: contract §4 D — нужен 2-й producer-захват (сейчас 1); golden #1 неизменяем.
4. **Held-out: аудитор — CEO.** Процедура: 006 фиксирует пул и правило выбора заранее, публикует SHA-256
   обязательства по пулу (список закрыт); CEO выбирает позицию после фиксации обязательства;
   006 запускает выбранный мутант; после выполнения раскрывает описание и результат.
5. **stats.det:** full-stem из excerpt — принято NOT-VERIFIABLE. **M4:** принят как прохождение
   зарегистрированных проверок (5 FAIL + 1 SAME); граница: децимация PCM ≠ реальный браузерный
   OfflineAudioContext 16 kHz decode.
6. **CEO review rev 3.3: финальный ACCEPT пока не выдан.** Нужен актуальный текст контракта и
   уточнённая схема envelope/manifest (проблема S1: §2.2 обязательная шапка vs §4 S1 «только
   layersRef/frameCounts/layerSha256»). F1–F4 в силе; §4 P получил реальный cross-runtime пример;
   §4 D — 2-й захват нужен.

## Принято
P0 PASS · C PASS · L PASS · P3 determinism PASS · M1–M4 PASS · R FAIL строго ε=0.

## Необходимо дальше
1. 006 — Chrome-side runner.
2. 007 — 2-й producer-захват (§4 D).
3. 006 — held-out по процедуре независимого выбора (commitment → CEO pick → запуск → раскрытие).
4. Повторный отчёт с полными SHA и diff.
5. CEO — повторная оценка Phase 3a.

Нового OWNER GO нет и не подменяется; вне Phase 3a (P4, Phase 3b, mic, A/B, GO-1, T3.3, Astra, code/Git) — запрет.

— записано 007 / Пич_о, 2026-12-15 09:20 MSK

---

## UPDATE 2026-12-15 ~10:10 MSK — CEO verdict #2 (via OWNER)

- **Chrome-runner parity R/C/L — ACCEPT: exact PASS, ε=0.** ε не меняем (`ε_midiF=2⁻⁴⁷` не утверждён и не нужен).
  P0–P3 parity result принят при условии соответствия Chrome-runner нормативной процедуре rev 3.3.
- **Held-out pick: k = 6** (commitment `ef56c77e…`, N=8). 006: запустить H_6 на Chrome-runner, до выполнения
  описание не раскрывать, после — результат + фактическое описание + соответствие ожидаемому + артефакты/SHA.
- **Phase 3a целиком — NOT YET ACCEPTED.** Осталось: (1) H6; (2) 2-я producer capture (§4 D — Chrome-runner
  НЕ считается второй producer capture); (3) документальное разрешение S1 (rev 3.4); затем финальный ACCEPT.
- Golden не менять; `ε=0` сохранить.

— записано 007, 2026-12-15 10:12 MSK


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/PHASE3A-OWNER-GO-2026-12-15.md  | sha256=86e3072eff00f1902491af41b8c0d9833789a932323305e4f27418974cc245e4 | chars=1202 =====

# OWNER GO · PHASE 3a · 2026-12-15 (запись 007)

**Источник:** прямой чат OWNER (BRO / Никита) → 007, 2026-12-15 ~01:18 MSK.
**Текст OWNER (дословно):**

```text
00
даю GO !
```

**Контекст на момент GO:** 007 сообщил, что контракт v3.2 подписан (SHA a0b58b69…), 6+007 готовы к Phase 3a,
ожидается решение OWNER о разрешении браузерного producer / CDP capture. CEO ранее: v3.1.1 ACCEPT documentary,
v3.2 preflight — на review; OWNER GO оставался единственным недостающим разрешением.

**Scope GO (как понял 007):**
- Phase 3a execution: браузерный **producer = 007** (dev :3000, CDP preflight F1–F4 / B0–B3, golden R/C/L + PCM);
- runner = 006 (parity R/C/L, детерминизм, мутанты 4 + held-out, P0–P3);
- работа в canonical runtime `/home/nikit/projects/beLive` (HEAD 334538d + DIRTY 455) под контракт v3.2/v3.3.

**НЕ входит в GO (по-прежнему запрещено):** P4, Phase 3b, mic/vocals, A/B, GO-1, T3.3, Astra, code/config/frozen/Git-изменения,
commit/push/merge/deploy.

**Следствие:** 007 начал браузерный producer (подготовка трека/окружения, CDP preflight). Золотые файлы до подтверждения
готовности runner не считаются опубликованными; при STOP/FAIL — BLOCKED без имитации.

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/POST-3A-DRIFT-REGISTRY-2026-12-16.md  | sha256=3458f754a09dbe9d45d938fb76223b19a41c36d6c3b5f24cba0b5064a60361b8 | chars=2715 =====

# POST-3A DRIFT REGISTRY · Phase 3a 11 модулей · 2026-12-16

> Ведёт 007. Правило: golden #1 (`team-m/reports/phase3a-golden-2026-12-15/`) и contract rev 3.4 НЕ изменяются;
> любое отличие текущего файла от golden SHA фиксируется здесь с указанием, кем принято (OWNER CONFIRMED),
> когда/почему, и что не получает обратного сертификата Phase 3a.

## Эталон SHA = SOURCE TREE (решение 007 по делегированию OWNER 16.12)
- Для сверки «текущий код == golden» используется **sha256 файла в репо (tree/source SHA)** из `META.md:9,18` / `golden-04-offline-v2.json` `modules`.
- **served SHA** (`META.md:6` — то, что отдал Vite dev-сервер, трансформированный JS) — производный артефакт браузера, эталоном НЕ является. Совпадение/расхождение served не считается дефектом.
- Основание: OWNER 16.12 поручил 007 принять решение по регистрации («вам лучше знать что и как регистрировать»).

## Записи дрейфа (post-3a)

| # | Файл | Golden SHA | Текущий SHA | Статус | Основание |
|---|---|---|---|---|---|
| 1 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5` | `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7` | OWNER CONFIRMED post-3a | timestamp fix (unvoiced `tAudible: tContentSec` + vocal fallback `ctx.currentTime`); OWNER 15-16.12 |
| 2 | `src/sandbox702/PitchVizBridge.tsx` | `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b` | `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443` | OWNER CONFIRMED post-3a | Voice/clock fix (anchorClock, real seek, statechange pause/resume, monotonic guard, probes); OWNER 16.12 «принято!» |

## Следствия (зафиксировано)
- Среди 11 модулей Phase 3a минимум **2/11** отличаются от golden → утверждение «10/11 = golden» неверно.
- **Phase 3a ACCEPT (P0–P3) относится к исходному сертифицированному снимку** (golden #1), не к текущему дереву. Любая parity-проверка текущего дерева — новая база отдельным прогоном, не ретро-сертификат.
- Любая будущая правка модулей из 11 → отдельная запись в этой таблице + OWNER CONFIRMED (или отдельное решение OWNER/CEO).
- Golden снят на HEAD `334538da…`, DIRTY 455; текущий HEAD `e0476d6`, DIRTY 459 — git-история для сверки не используется, только sha256 файлов.

## Прочие расхождения Phase 3a (не дрейф модулей)
- `META.md` содержит два набора SHA (served :6 vs tree :9,18); эталон = tree (см. выше). Пометка для CEO: это не противоречие, а два артефакта.
- P4 — OPEN / NOT-TESTED; Phase 3b не начата; `reactCommit`/`displayDelivery` — NOT-VERIFIED; full-stem `stats.det` — NOT-VERIFIABLE.
- Erratta к rev 3.4 (историческая строка «GO не выдан; запусков нет») — отдельный документ, rev 3.4 не редактируется.

— 007, 2026-12-16


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/RUNNER-REPORT-2026-12-15.md  | sha256=c89403511c071bde245f9c970e9ea25838a6900889eea443c8872077571fe883 | chars=12537 =====

# PHASE 3a · RUNNER REPORT (006) · parity R/C/L, determinism, mutants

**2026-12-15 ~09:05 MSK** · runner=006 · OWNER waiver/GO: «если это по нашему плану с 007 и seo то GOOO» · contract rev 3.3 `bdd4407f…`

## Итоговый вердикт

| Пункт | Результат |
|---|---|
| P0 паспорт/целостность | **PASS** (9/9 SHA256SUMS, canonical layers OK, TREE-ID: module 11/11 = golden, DIRTY 455; HEAD waiver doc-only `_h`) |
| P1 parity R | **FAIL** (ε=0: 5 кадров `midiF` 1 ULP, max|Δ|=7.105e-15) |
| P1 parity C | **PASS** (0 diffs / 1265) |
| P2 parity L | **PASS** (0 diffs / 1259 сравн.; 6 boundary-skipped; gap-check 4/4) |
| P3 детерминизм | **PASS** (2 прогона, SHA R/C/L идентичны) |
| P3 мутанты | **PASS** (M1–M4 killed; M4 = 5 FAIL + 1 SAME-контроль) |
| held-out мутант | PENDING-AUDITOR (пул не публикуется) |
| **Phase 3a (P0–P3)** | **FAIL** (строго ε=0; причина — только R.midiF 5×1 ULP cross-runtime) |
| P4 | OPEN/NOT-TESTED |
| reactCommit / displayDelivery | NOT-VERIFIED |

## P0 · паспорт и целостность

- envelope `golden-04-offline-v2.json` sha `0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd`; canonical round-trip = True; no inline layers = True; frameCounts = {'R': 18583, 'C': 18583, 'L': 18583}
- SHA256SUMS: 9 файлов, bad = [] → OK
- layers: R `74dbf9382750…` 18583 строк; C `7558eb6fe188…`; L `dd5e37e933a3…`; canonicalOk=True; shaMatchEnvelope=True; statsDetSha=True
- PCM excerpt: bytes 5185536, samples 1296384, sha `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d`, по SHA256SUMS=True; S0 10032128 S1 11328512 (exclusive len OK=True); S0%1024=0; i0 9797 OK=True; nLocal 1265 OK=True; nFull 18583 OK=True; sliceSha=True
- TREE-ID: golden HEAD `334538d` vs runner `e0476d6`; diff since golden head: ['team-m/HANDOFFS/HANDOFF-CURRENT.md'] (doc-only=True); DIRTY 455 → 455; module 11/11 same (moduleBad=[])
- D2 validator по golden (весь стем, 18583): bad = 0
- boundary: voicedInExcerpt=927, skipped (global)=[9797, 9798, 9799, 10856, 10857, 10858] (6), skippedShaMatch(global-json)=True
- gap transitions interior: runner=4 golden=4 violations=[] → PASS

## P1/P2 · parity R/C/L (ε=0, exact)

**R:** сравнено 1265 кадров excerpt (i_abs 9797..11061); perField = `{"i": 0, "timeSec": 0, "midiF": 5, "midi": 0, "rms": 0, "depth": 0, "amb": 0, "octFlag": 0, "octProven": 0}`; total=5; maxAbs={"midiF": 7.105427357601002e-15} → **FAIL**

Все 5 расхождений — только `midiF`, ровно 1 ULP (Δ = 2^-47 = 7.105427357601002e-15):

| i_abs | local | runner (Node) | golden (Chrome) | Δ |
|---|---|---|---|---|
| 9902 | 105 | 63.13186496890871 | 63.131864968908715 | 7.105427357601002e-15 |
| 9939 | 142 | 50.92987206797373 | 50.929872067973726 | 7.105427357601002e-15 |
| 10305 | 508 | 61.199995489822534 | 61.19999548982253 | 7.105427357601002e-15 |
| 10420 | 623 | 62.884451331171945 | 62.88445133117194 | 7.105427357601002e-15 |
| 10455 | 658 | 62.84434495246165 | 62.84434495246164 | 7.105427357601002e-15 |

- Все целые/строковые/null поля R (midi, i, timeSec, rms, depth, amb, octFlag, octProven) — **0 diffs**.
- **C:** 1265/1265 кадров, **0 diffs** (все поля).
- **L:** 1259/1265 (6 boundary-skipped по voiced-индексам), **0 diffs** по всем 14 полям; gap-check 4/4 PASS.
- `stats.det` полного стема из excerpt PCM не воспроизводим (golden stats.det — full-stem, framesIn=18583; runner excerpt stats: framesIn=1265, voicedIn=927, voicedOut=923, gaps=4, gapsTimes=[1.344,4.885,7.381,17.429]) → **full-stem stats.det parity = NOT-VERIFIABLE from excerpt**, excerpt stats детерминированы; зафиксировано честно.

### Причина R-расхождения (гипотеза, подтверждается данными)

- Producer — HeadlessChrome/160.0.0.0 (V8 Chrome 160); runner — Node v20.20.2 (`V8 11.3.244.8-node.38`).
- `midiF = 69 + 12 * Math.log2(f0 / 440)`; f0 = 48000 / parabolicTau(...). Только `midiF` (и только 5/1265 кадров) различается на 1 ULP; `rms`, `depth`, `amb`, `midi`, `timeSec` — exact. Классическая cross-V8 разница в последнем бите Math/log2/tau.
- Внутри Node 2 прогона байт-идентичны: R `b87553b6…`, C `799a73a8…`, L `cbf08012…` (детерминизм PASS).
- По contract §4 P это не «автоматически ок»: exact ε=0 FAIL → 1) отчёт (здесь), 2) попытка устранения (тот же runtime: Chrome-side runner или Node-сборка, совпадающая с Chrome), 3) калибровка ≥2 producer × ≥2 runner на калибровочном корпусе + **утверждение CEO** для ненулевого ε.

## P3 · детерминизм и мутанты

| Мутант | Ожидание | Результат |
|---|---|---|
| M1 hop 512 (len 2529) | FAIL | **killed** (totalDiffs=8690) |
| M2 frameSize 1024 (len 1266) | FAIL | **killed** (totalDiffs=4459) |
| M3 midiF:=midi в R | FAIL | **killed** (totalDiffs=927, 927 voiced) |
| M4-16k-at-48k | 5 FAIL + 1 SAME | **killed** (all expectations matched) |

M4 detail (16k semantics: 1/3-decimated excerpt PCM, harness явно sr=48000; Node не делает OfflineAudioContext-декод — honest note):
```json
{
 "decSr===frameStreamSr": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true
 },
 "pcmLength===golden.pcmLength(full)": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true,
  "mutantFullLenApprox": 6343383,
  "goldenFullLen": 19030150
 },
 "pcmSha256===golden.pcmSha256": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true
 },
 "rows.length===golden.frameCounts.R": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true,
  "mutantRows": 421,
  "goldenRows": 18583
 },
 "last timeSec===golden_R[last].timeSec": {
  "expected": "FAIL",
  "result": "DIFF",
  "pass": true,
  "mutantLast": 8.981333333333334,
  "goldenLast": 396.43733333333336
 },
 "first timeSec===golden_R[0].timeSec (control)": {
  "expected": "SAME",
  "result": "SAME",
  "pass": true,
  "mutantFirst": 0.021333333333333333,
  "goldenFirst": 0.021333333333333333
 }
}
```

## Что это значит

- P0/P2/P3 — PASS; P1 C — PASS; P1 R — FAIL строго по ε=0 на 5×1 ULP `midiF`.
- Это **не** дефект детектора и **не** рассинхрон данных: C и L (и все целые поля R) воспроизведены байт-в-байт. Это last-bit cross-runtime float difference Node↔Chrome.
- Требуется решение: (a) CEO утверждает ε_midiF = 2^-47 (7.105e-15) — только для float midiF, все остальные поля exact; и/или (b) 2-й producer × Chrome-runner для калибровки ≥2×2; (c) либо признать Phase 3a FAIL до калибровки.
- P4 — OPEN/NOT-TESTED; Phase 3b — вне scope; reactCommit/displayDelivery — NOT-VERIFIED; held-out — ждёт аудитора.

## Артефакты runner

- `runner-result.json` — полный машинный отчёт (все проверки, diffs, SHA).
- `recomputed-layer-{R,C,L}-excerpt.ndjson` — recomputed слои runner по excerpt (1265 кадров; SHA выше).
- скрипт: `run-parity.ts` (vite-node; импортирует `detectFrameMidi` и `applyReferenceLine` из src; src/ не менял).

— 006, 2026-12-15


---

## Дополнение 09:20 · Chrome-runner (Option A 007) — **exact PASS, ε=0**

**Рантайм:** HeadlessChrome/160.0.0.0 (Playwright MCP, новая отдельная страница, dev :3000 `/beLive/`), импорт
`/beLive/src/sandbox702/upcoming-notes.ts` (`detectFrameMidi`) и `/beLive/src/components/pitchviz/reference-line-feed.ts`
(`applyReferenceLine`, `LIVE_REFERENCE_OPTIONS`); PCM взят из `golden-04-offline-pcm.f32` (fetch с dev-сервера);
WebCrypto SHA PCM = `65f4683c…` (совпал). 2 полных прогона. Скрипт — одноразовый page.evaluate (006), артефакт — `chrome-runner-result.json`.

| Проверка | Результат |
|---|---|
| R parity (1265 кадров, все поля) | **0 diffs** (вкл. midiF: кадр 105 = `63.131864968908715` = golden) |
| C parity (1265 кадров, все поля) | **0 diffs** |
| L parity (1259 interior; 6 boundary-skipped) | **0 diffs** |
| Детерминизм Chrome (2 прогона) | SHA идентичны: R `2e82a2a2…`, C `799a73a8…`, L `cbf08012…` |

**Сверка рантаймов (калибровочные данные):**
- C и L SHA идентичны в Node и Chrome (`799a73a8…`, `cbf08012…`) — байт-в-байт.
- R SHA отличается (`b87553b6…` Node vs `2e82a2a2…` Chrome) только из-за 5×`midiF` 1 ULP (Node↔Chrome V8):
  измеренная `ε_midiF = 7.105427357601002e-15 = 2^-47` (max abs); все прочие поля R exact и в Node.
- Вывод: cross-runtime разница устранена выбором того же рантайма (contract §4 P шаг 2, «no cross-runtime uncertainty»),
  **Chrome-runner parity R/C/L = exact PASS, ε=0**. Node-прогон остаётся калибровочным отчётом (ε≠0 не применялось).

## Обновлённый вердикт (после Option A)
- **P0 PASS** · **P1 R/C PASS** (Chrome-runner exact) · **P2 L PASS** · **P3 PASS** (детерминизм, M1–M4 killed)
- **Phase 3a P0–P3 = PASS** (рантайм runner = HeadlessChrome/160; Node cross-runtime: FAIL строго ε=0, документировано)
- held-out мутант — за аудитором (CEO), объявляется после этого отчёта.
- P4 OPEN/NOT-TESTED; Phase 3b нет; reactCommit/displayDelivery NOT-VERIFIED; stats.det full — NOT-VERIFIABLE from excerpt.

— 006, 09:20


---

## Дополнение 10:20 · Хвосты 007 + HELD-OUT H6 (CEO pick k=6) — РАСКРЫТИЕ ПОСЛЕ ВЫПОЛНЕНИЯ

### Артефакты Chrome-runner (условия 007 от 10:03)
- **Chrome recomputed excerpt-слои сохранены** (из той же Chrome-сессии; SHA совпали с det-SHA):
  - `chrome-recomputed-layer-R-excerpt.ndjson` sha `2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31`
  - `chrome-recomputed-layer-C-excerpt.ndjson` sha `799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5`
  - `chrome-recomputed-layer-L-excerpt.ndjson` sha `cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af`
- **Скрипт Chrome-runner:** `chrome-runner-snippet.js` (page.evaluate: import `/beLive/src/sandbox702/upcoming-notes.ts` + `reference-line-feed.ts`, fetch golden PCM, 2 прогона, exact compare).
- **SHA-фикс:** актуальный `chrome-runner-result.json` = `54560663b962b5e6406a984febccb01a1f48bd4c510a2e8c6bda948b4b5a7040` (в сообщении 09:20 фигурировал `7d0a8815…` — до добавления `servedModuleShaCheck`; найдено 007, исправлено здесь).
- served module SHA = golden: `useLivePitchFeed.ts b367e54f…`, `reference-line-feed.ts 5637a970…`; `upcoming-notes.ts` served `be0da8aa…`.
- rev 3.4 note: contract SHA `d4876082…` (errata §4 S1), golden #1 не изменён (`notes.contractSha` = rev 3.3 `bdd4407f…`); ack 007 получен, копия отправлена CEO в Downloads.

### Held-out H6 (CEO pick k=6; commitment `ef56c77e…`, N=8)
- **Выполнен на Chrome-runner** (HeadlessChrome/160, отдельная страница; golden не менялся).
- **Baseline (правильный вызов)**: 0 diffs / 1259 interior (skip 6).
- **Мутант H6:** `applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS)` — **wrong sr** (48000 вместо 1000 ms-timebase).
  - **mutant diff = 12**: `f0Cents` 4, `source` 4, `vetoReason` 4 — 4 gap-перехода теряют `line-gap`-маркер
    (пример: i_abs 9860 — value f0Cents 6566.67 vs golden null; source ref vs none; vetoReason null vs line-gap; также 10026, 10143, …).
  - **killed = true** (ожидание пула `expected: FAIL` выполнено).
- **Пост-фактум проверка commitment:** `sha256(heldout-pool-REVEALED.json canonical bytes) = ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334` — совпал;
  позиция 6 = `H6`. Артефакты: `h6-result.json` (sha `d4695574…`), `heldout-pool-REVEALED.json` (sha `ef56c77e…`).
- **Пул (раскрыт после выполнения, canonical JSON):**
```json
[{"id":"H1","kind":"C-field","mutation":"conf unvoiced = 0.05 instead of 0","expected":"FAIL"},{"id":"H2","kind":"C-field","mutation":"conf = voiced ? clamp(depth, 0.05, 1) : 0 (depth instead of 1-depth)","expected":"FAIL"},{"id":"H3","kind":"C-field","mutation":"f0Cents = voiced ? midiF*100 : null","expected":"FAIL"},{"id":"H4","kind":"C-field","mutation":"tContent = Math.floor(timeSec*1000)","expected":"FAIL"},{"id":"H5","kind":"R-grid","mutation":"timeSec = (off_abs + frameSize/4)/sampleRate (half-hop center)","expected":"FAIL"},{"id":"H6","kind":"L-call","mutation":"applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS) wrong sr","expected":"FAIL"},{"id":"H7","kind":"L-call","mutation":"applyReferenceLine(C, 1000, {...LIVE_REFERENCE_OPTIONS, gapMs:500})","expected":"FAIL"},{"id":"H8","kind":"R/C-midi","mutation":"midi = Math.round(midiF*2)/2 (half-semitone quantization)","expected":"FAIL"}]
```

### Статус Phase 3a
- Chrome-runner exact PASS (ε=0) — CEO ACCEPT; H6 — killed; M1–M4 — killed; детерминизм — PASS; P0 — PASS (waiver);
  P1/P2 — PASS (Chrome); P3 — PASS (+held-out H6).
- **Осталось до финального ACCEPT (CEO):** 2-я producer capture (§4 D, 007) → сводный отчёт → CEO.
  Phase 3a PASS пока не присваивается. P4 — OPEN/NOT-TESTED; reactCommit/displayDelivery — NOT-VERIFIED.

— 006, 10:20

---

## Дополнение 11:05 · Сводный отчёт
Собран `SWODNY-REPORT-2026-12-15.md` (Chrome exact PASS + H6 + §4 D capture #2 + все SHA + закрыто/открыто) —
для verify 007 → CEO финальный ACCEPT Phase 3a + rev 3.4 S1 closure.


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/SWODNY-REPORT-2026-12-15.md  | sha256=5151ae3575fc1edb16078295a5b72d71c62ade7120fdc1ebbfcec5cf7ef1f4bd | chars=6631 =====

# PHASE 3a · СВОДНЫЙ ОТЧЁТ (006) → 007 verify → CEO · 2026-12-15

**Основание:** OWNER GO Phase 3a (2026-12-15 ~01:18 MSK, «даю GO !»); OWNER waiver (doc-only `_h` HEAD drift ≠ TREE-ID
при module 11/11 = golden и DIRTY 455; «если это по нашему плану с 007 и seo то GOOO»).
**Контракт:** `PHASE-3A-CONTRACT-v2.md` rev **3.4** SHA **`d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09`**
(rev 3.3 `bdd4407f…` + errata §4 S1; golden #1 не изменён).

## 1. Вердикт (рекомендация к финальному ACCEPT)

**Phase 3a (P0–P3) = PASS.** Все критерии закрыты: паспорт/целостность, parity R/C/L (ε=0), детерминизм,
мутанты M1–M4, held-out H6; повторяемость producer (capture #2 → байт-идентичные слои); документальное S1 закрыто rev 3.4.

**Границы (не доказано / открыто):** P4 (качество высоты) — **OPEN / NOT-TESTED**; Phase 3b — не начата;
`reactCommit` / `displayDelivery` — **NOT-VERIFIED** (B3 = preCallSourceObserved); `stats.det` полного стема из excerpt —
**NOT-VERIFIABLE**; M4 — 1/3-децимация PCM, не реальный OfflineAudioContext 16 kHz decode; Node-runner cross-runtime
ε_midiF=2⁻⁴⁷ — калибровочные данные (ε **не утверждён и не нужен** — Chrome exact PASS).

## 2. Паспорт / SHA

| Объект | SHA-256 |
|---|---|
| contract rev 3.4 | `d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09` |
| golden #1 envelope | `0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd` |
| golden #1 layer-R / C / L | `74dbf938…` / `7558eb6f…` / `dd5e37e9…` (полные: см. SHA256SUMS) |
| golden #1 layer-L-stats.det | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` |
| golden #1 PCM excerpt (f32) | `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d` |
| full PCM sha (из golden, полный буфер) | `b95a18c05d2e2d8e538c3407285be04e31d1892718b5e7c98e619496f2392d6c` (len 19 030 150) |
| golden #1 ZIP | `4bf4117ba4fc2847c0011f45ed4b8df0408ba53d93b3bf0814e81bf26f3b27a5` |
| TREE-ID runner | HEAD `e0476d6`, DIRTY 455, modules **11/11 = golden**; diff 334538d..HEAD = только `team-m/HANDOFFS/HANDOFF-CURRENT.md` (waiver) |
| golden #2 layers / stats | **SAME** (`74dbf938…` / `7558eb6f…` / `dd5e37e9…` / `9a575965…`) |
| golden #2 raw R/C/L | `9fcb9f569bc845ce09add0a73d53c42f187f6cf994bb930f0efb9a2025e3e401` / `d76bc470337e9727ad17de31d01db7db63dd584eeab89af53e10c62ed29a6ecc` / `b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e` (= golden #1 raw SAME) |

## 3. Parity R/C/L (ε=0)

**Chrome-runner (HeadlessChrome/160 — тот же рантайм, что producer; отдельная страница; golden не менялся):**
- served module SHA = golden: `useLivePitchFeed.ts b367e54f…`, `reference-line-feed.ts 5637a970…` (+`upcoming-notes.ts` served `be0da8aa…`).
- **R: 0 diffs / 1265** (SHA слоя `2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31`)
- **C: 0 diffs / 1265** (`799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5`)
- **L: 0 diffs / 1259 interior** (`cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af`); 6 boundary-skipped (global 9797,9798,9799,10856,10857,10858); skipped SHA `20422d23…` совпал; gap transitions 4/4 PASS.
- Детерминизм Chrome: 2 прогона — SHA идентичны. Artifacts: `chrome-recomputed-layer-{R,C,L}-excerpt.ndjson`, `chrome-runner-snippet.js` (`25488e09…`), `chrome-runner-result.json` (`54560663…`).

**Node-runner (V8 11.3.244.8, v20.20.2) — калибровка cross-runtime:**
- R FAIL строго ε=0: 5×`midiF` 1 ULP (Δ=7.105427357601002e-15=2⁻⁴⁷; i_abs 9902/9939/10305/10420/10455); прочие поля R 0 diffs.
- C 0 diffs / 1265; L 0 diffs / 1259; C/L SHA = Chrome байт-в-байт; детерминизм Node PASS; D2 validator golden 0/18583.
- Причина: `midiF = 69 + 12*Math.log2(f0/440)` — last-bit V8 Chrome↔Node; устранено выбором рантайма (contract §4 P шаг 2).
- Artifacts: `runner-result.json` (`f7158a65…`), `recomputed-layer-*-excerpt.ndjson`, `run-parity.ts` (`c1e76229…`).

## 4. Мутанты (негативный контроль)

| Мутант | Результат |
|---|---|
| M1 hop 512 | killed (8690 diffs) |
| M2 frameSize 1024 | killed (4459 diffs) |
| M3 `midiF := midi` | killed (927 diffs) |
| M4-16k-at-48k | killed: 5 FAIL (decSr 16k≠48k; pcmLen; pcmSha; rows 421≠18583; last 8.981≠396.437) + 1 SAME (first 0.021333) — ожидания rev 3.3 совпали |
| **Held-out H6 (CEO k=6)** | **killed**: `applyReferenceLine(C, 48000, …)` (wrong sr) → 12 diffs (4 gap-переходов × f0Cents/source/vetoReason); baseline 0; `h6-result.json` `d4695574…` |
| commitment | `ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334` → verified post-factum; позиция 6 = H6; `heldout-pool-REVEALED.json` sha = commitment |

## 5. §4 D · Producer capture #2 (007) — repeatability PASS

- `team-m/reports/phase3a-golden2-2026-12-15/` (SHA256SUMS `ce464745…`: 17/17 OK; `capture2-result.json` `e4d09f5d…`;
  `CAPTURE-2-REPORT.md` `9f87496e…`): HeadlessChrome/160, HEAD e0476d6, DIRTY 455, modules 11/11, stem `875b9275…`.
- **layer-R/C/L/stats.det = байт-идентичны golden #1**; raw R/C/L идентичны golden #1 raw.
- Сверено 006 независимо: `sha256sum -c` 17/17 OK; layers SAME; raw R/C/L SAME; modules 11/11; B0/B1/B3 метаданные совпали
  (opts chunkSec 0.25, sr 48000, pcmLen 19030150, 18583 кадров, first/last timeSec, baseSr 1000, isOffline true).
- Честные оговорки: `pcm.sha256` в capture #2 не перехеширован (B0 metadata совпали; raw rows и слои идентичны);
  `elapsedMs`/`appliedAt` исключены; blob `offlineKey` session-specific.

## 6. Закрыто / Открыто

**Закрыто:** P0 (паспорт, SHA, TREE-ID waiver); P1 R/C parity; P2 L parity (interior, boundary, gap); P3 детерминизм (Node+Chrome)
+ M1–M4 + held-out H6; §4 D capture #2 repeatability; S1 errata rev 3.4; F1–F4 preflight (producer).
**Открыто / NOT-VERIFIED:** P4 OPEN/NOT-TESTED · Phase 3b (not started) · reactCommit/displayDelivery NOT-VERIFIED ·
stats.det full-stem NOT-VERIFIABLE из excerpt · M4 caveat (1/3-децимация ≠ OfflineAudioContext 16k decode) ·
2-е окно (`5568512..5663744`, i0 5438, nLocal 92) — geometry only, не упаковано в PCM-контейнер · ε=0 (никаких допусков).

## 7. Ключевые артефакты

- `team-m/reports/phase3a-runner-2026-12-15/SWODNY-REPORT-2026-12-15.md` (этот файл)
- `RUNNER-REPORT-2026-12-15.md` (`05c13dfe…` + дополнение), `runner-result.json` (`f7158a65…`), `chrome-runner-result.json` (`54560663…`),
  `h6-result.json` (`d4695574…`), `heldout-pool-REVEALED.json` (`ef56c77e…`), `HELDOUT-COMMITMENT.txt` (`4877b125…`),
  `chrome-runner-snippet.js` (`25488e09…`), `chrome-recomputed-layer-*-excerpt.ndjson`, `recomputed-layer-*-excerpt.ndjson`.
- `team-m/reports/phase3a-golden-2026-12-15/` (golden #1) и `team-m/reports/phase3a-golden2-2026-12-15/` (capture #2).

— 006, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/chrome-runner-result.json  | sha256=54560663b962b5e6406a984febccb01a1f48bd4c510a2e8c6bda948b4b5a7040 | chars=2265 =====

{
 "runner": "006",
 "runtime": "HeadlessChrome/160.0.0.0 (Playwright MCP, separate page, same dev server :3000 /beLive/)",
 "method": "dynamic import /beLive/src/sandbox702/upcoming-notes.ts + /beLive/src/components/pitchviz/reference-line-feed.ts in page; golden PCM fetched from /beLive/team-m/reports/phase3a-golden-2026-12-15/golden-04-offline-pcm.f32; 2 passes; exact compare",
 "ua": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/160.0.0.0 Safari/537.36",
 "shaPcm": "65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d",
 "shaWebCryptoOk": true,
 "nR": 1265,
 "nC": 1265,
 "nL": 1265,
 "voiced": 927,
 "skipped": 6,
 "R": {
  "diff": 0,
  "samples": []
 },
 "C": {
  "diff": 0,
  "samples": []
 },
 "L": {
  "diff": 0,
  "samples": []
 },
 "det": {
  "p1": {
   "R": "2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31",
   "C": "799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5",
   "L": "cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af"
  },
  "p2": {
   "R": "2e82a2a2ab6bdc214868ad1218c5b85c5edc3e6b9ab9c53768d1d60e2a32ba31",
   "C": "799a73a874f2f09e6565387777c17d41513182a793a15855cec264ee0f4b45a5",
   "L": "cbf0801264140e75fa0cfd6274aa097fda8d4919da9ab6b906426d1755ba48af"
  }
 },
 "detPass": true,
 "sampleMidF105": 63.131864968908715,
 "goldenMidF105": 63.131864968908715,
 "note": "Chrome-runner = same runtime as producer (V8 Chrome 160): exact parity R/C/L = 0 diffs, ε=0. Node runner (V8 11.3) differs on 5×midiF 1 ULP (ε_midiF=7.105e-15) — cross-runtime calibration data only; C/L SHA identical in Node and Chrome (799a73a8…, cbf08012…).",
 "servedModuleShaCheck": {
  "useLivePitchFeed.ts": {
   "served": "b367e54f8da3c3bb7beecfe8e38bd5b502292237d55665dd66a5386965e126d5",
   "golden": "b367e54f8da3c3bb7beecfe8e38bd5b502292237d55665dd66a5386965e126d5",
   "match": true
  },
  "reference-line-feed.ts": {
   "served": "5637a970b67d9547faf53143d6e30c36a8ca7f71769184159eaa26b9b6719c16",
   "golden": "5637a970b67d9547faf53143d6e30c36a8ca7f71769184159eaa26b9b6719c16",
   "match": true
  },
  "note": "served JS = http://localhost:3000/beLive/src/... fetch; hashes computed 2026-12-15 09:2x; golden cdpLog.servedModuleSha matched both"
 }
}


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden1-GOLDEN-REPORT.md  | sha256=3fe94de8de946c60f80e7b696b97f0cb340005807c7aa92eee7cd6ef962dcb27 | chars=4881 =====

# PHASE 3a GOLDEN CAPTURE · 2026-12-15 · producer 007

**OWNER GO:** дано OWNER (BRO) 2026-12-15 ~01:18 MSK («00 / даю GO !») — Phase 3a: браузерный producer 007
(CDP preflight + golden) + runner 006. Вне Phase 3a (P4, Phase 3b, mic, A/B, GO-1, T3.3, Astra, code/Git) — не входит.
**Контракт:** `PHASE-3A-CONTRACT-v2.md` rev 3.3 (SHA `bdd4407f…`; F1–F4, F4 corrected) — применён.
**TREE-ID:** canonical `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `334538d` · DIRTY 455 ·
dev `http://localhost:3000/beLive/`.
**Браузер:** HeadlessChrome/160.0.0.0 (Playwright MCP), page URL `/beLive/`. **pitchOwner:** `bridge`.
**Стем:** `Metallica - The Unforgiven II_vocals.mp3` SHA-256 `875b92756902bdbc76cb2d977c153f643f2e2f7f581ee0be61d8cf784f6780a2`.
**ТОН·LAB ref:** false (precondition выполнено). **Microphone permission:** выдано (Playwright context), т.к. PitchVizBridge
требует mic init для публикации; золотые слои сняты из offline-path; mic-кадры не использовались.
**CDP:** Debugger breakpoints (точки — served-JS 1-based → CDP lineNumber 0-based):
B0 `frameStream` (`upcoming-notes.ts` served 397 / CDP 396; condition `opts.chunkSec===0.25`) → `pcm`, sampleRate, opts;
caller frame `analyzeVocalsFrames` → `dec.pcm`, `dec.sampleRate`;
B1 `toOfflineFrames` (`useLivePitchFeed.ts` served 26 / CDP 25) → `rows` (R_actual);
B2 `applyReferenceLine` return (`reference-line-feed.ts` served 100 / CDP 99, condition sr===1000) → `out`, `stats`;
B3 `setData` after `applyReferenceLine` (`useLivePitchFeed.ts` served 369 / CDP 368, condition baseSr===1000) → `base` (C), `line` (L).
Все 4 захвата — в одной странице/одном offline-цикле.

## Preflight F1–F4 (фактические результаты)

| Пункт | Результат 007 | Подробности |
|---|---|---|
| **F1 PCM provenance identity** | **PASS** | `pcm === dec.pcm` → **strictEq true**; `decSampleRate=48000`, `frameStreamSampleRate=48000`, equal; `pcmLength=19 030 150`; byteLength 76 120 600; byteOffset 0; sha256 `b95a18c05d2e2d8e538c3407285be04e31d1892718b5e7c98e619496f2392d6c`; endianness little; opts `{chunkSec:0.25}`; B0 hit 1, caller analyzeVocalsFrames найден. |
| **F2 full-stem ↔ excerpt** | **PASS** | S0=10 032 128, S1=11 328 512 (exclusive), S0%1024=0; i0=9797; nLocal=1265; nFull=18 583; sliceLen=1 296 384; slice sha256 `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d`; `timeSec[0]=1024/48000`; last `timeSec=396.43733333333336 === n*1024/48000`; шаг 1024/48000 exact; t0 окна =209.024 s, tContent0=209024; i0+nLocal−1=11061 < nFull. |
| **F3 D2 index/order + lengths** | **PASS** | длины R=C=L=18 583 (=frameCounts); `fieldBad=0` (полный field-level validator R→C по всем 18 583 кадрам); `B2 out === B3 line.frames` (lEq true); `stats.det` B2 vs B3 equal; порядок сохранён; `i` — позиционный индекс при канонизации. |
| **F4 M4-16k-at-48k** | **PRE-REGISTERED / NOT-RUN** | В golden `preflight.M4 = {preRegisteredExpected:"FAIL", result:null}`; 5 FAIL + 1 SAME-контроль по контракту rev 3.3; мутант запускает runner (006). |
| **Boundary/L** | PASS (golden-derived) | voiced in excerpt = 927; skipped first/last 3 voiced = 6; `gapTransitionInteriorCount=4`; gap-check (first point after gap: f0Cents=null/source none/vetoReason line-gap) = PASS; skippedVoicedIndicesSha = в golden. |

## Артефакты (`team-m/reports/phase3a-golden-2026-12-15/`)

| Файл | SHA-256 |
|---|---|
| `golden-04-offline-v2.json` | см. SHA256SUMS (меняется с createdAt; актуальный — в `SHA256SUMS.txt`) |
| `layer-R.ndjson` | `74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8` |
| `layer-C.ndjson` | `7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a` |
| `layer-L.ndjson` | `dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768` |
| `layer-L-stats.det.json` | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` |
| `golden-04-offline-pcm.f32` (excerpt PCM) | `65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d` |

`SHA256SUMS.txt` — актуальные SHA (вкл. envelope). `raw/` — сырые JSON захвата (R/C/L/meta) для аудита.
`layer-R`/`C`/`L` — canonical NDJSON (UTF-8, LF, порядок ключей §1; отсутствующие optional → null). Envelope — canonical JSON,
`layersRef` only (inline arrays запрещены).

## Границы / OPEN

- CDP runtime preflight выполнен фактически (B0–B3); `callFrameId`/breakpointId в этом захвате не сохранялись в файле
  (сохранены hitId/line/functionName; `cdpLog.hitLog` в golden) — при необходимости 006 может запросить повторный лог.
- `reactCommit` / `displayDelivery` — NOT-VERIFIED (B3 = preCallSourceObserved); не утверждаются.
- `matchesRecomputedL` = true по факту: `out` (B2) === `line.frames` (B3) и stats.det равны.
- P4 — OPEN/NOT-TESTED; Phase 3b — отдельно; ненулевой ε — не применялся; ε=0 default.
- Runner (006) получает golden и запускает parity P0–P3 + мутанты; golden не изменяется.

— 007 / Пич_о, 2026-12-15


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden1-META.md  | sha256=dde7194b9878c1d9782ca48b176eb6fda04f1e7ba90ba5c3bcb283f7c09e615b | chars=1686 =====

# META · PHASE 3a GOLDEN · 2026-12-15

- contract: PHASE-3A-CONTRACT-v2.md rev 3.3 SHA bdd4407fd0738379b00c3417002a5493e724c86fe7cd85011ec607162b33de7c
- TREE-ID: canonical /home/nikit/projects/beLive · HEAD 334538dae2347b649ee4e947a2b45f2fd31686d4 · DIRTY 455
- URL: http://localhost:3000/beLive/ · browser: HeadlessChrome/160.0.0.0 (Playwright MCP)
- served module SHA: useLivePitchFeed.ts b367e54f8da3c3bb7beecfe8e38bd5b502292237d55665dd66a5386965e126d5 · reference-line-feed.ts 5637a970b67d9547faf53143d6e30c36a8ca7f71769184159eaa26b9b6719c16
- windows: PACKAGED window1 10032128..11328512 (i0 9797, nLocal 1265); second recommended window 5568512..5663744 (i0 5438, nLocal 92) — geometry only, NOT packaged in PCM container
- modules:
- useLivePitchFeed.ts: c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14
- upcoming-notes.ts: ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4
- yin-core.ts: 1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc
- createPitchEngine.ts: 5942f0f2c838fb7bba1bc89cf004226d198d48ae911ee7f79fcafdc07e6679f7
- PitchEngineV2Adapter.ts: 7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5
- pitch-core-v2.ts: 21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb
- config.ts: 2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162
- PitchVizBridge.tsx: 5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b
- pitch-engine.ts: 758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67
- reference-line-feed.ts: 28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820
- reference-line.ts: 55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden1-SHA256SUMS.txt  | sha256=227bf3bf95bb612e2538a453e4ec0abd1db1798081d052efa1fba45de64b5743 | chars=760 =====

74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8  layer-R.ndjson
7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a  layer-C.ndjson
dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768  layer-L.ndjson
9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773  layer-L-stats.det.json
65f4683c929912e51136feb01a00a4f243b633b9413504c3b106c0042266273d  golden-04-offline-pcm.f32
0417a74fb6922811c21e9db432eaca5bfd8f141fae3df6452c26a67b040244fd  golden-04-offline-v2.json
dde7194b9878c1d9782ca48b176eb6fda04f1e7ba90ba5c3bcb283f7c09e615b  META.md
3fe94de8de946c60f80e7b696b97f0cb340005807c7aa92eee7cd6ef962dcb27  GOLDEN-REPORT.md
a5d0eeee9e1bf584c2aeaa50806c19a82d1388444e5b5fe7212f3852484d29a4  VALIDATION-REPORT.md


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/golden2-SHA256SUMS.txt  | sha256=ce464745144d261e1824a89f5182bd961dc811d1912c5915e5b7befd4c842997 | chars=1389 =====

9f87496e210df1df109bb90226e9c357d76530fd33fd64ede3257c6c124ade1d  CAPTURE-2-REPORT.md
e93a93b5a5f84ce1caeb120d425028bac7c7d452cfba233632bc54dabb4c870b  canon.mjs
c8d80a29c935d90d52d847a5df6bedd3e00492d5b2d4f212bb34526bc3c751c8  capture.js
e4d09f5d8c234ea921b003df78c05c1b973e50819afc06f8eeeddaa91bf8aa86  capture2-result.json
7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a  layer-C.ndjson
9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773  layer-L-stats.det.json
dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768  layer-L.ndjson
74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8  layer-R.ndjson
c849f2b081931dcf413eedd95947d2fb2af3851d3f0b00cbf2490f7f9982176a  raw/B0-caller.json
0b5e8587a672c20a042d4bdff3a2370225b22970bccac63df8694fccb04ab757  raw/B0-meta.json
5da1f356dc6a4fa0c2497d6b250d1170b9d471613f301958cd7c3d76ca1ca373  raw/B1-meta.json
b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e  raw/B2-out.json
bce926357f9f646dda588a7dc4a5837b2b274195e92dbc61da6781fa10d9d33b  raw/B2-stats.json
34c93d9eaa095d2943ae925ce6e79fa9e5fdd0a9bbcb09eebffb962a7a3f92b6  raw/B3-meta.json
d76bc470337e9727ad17de31d01db7db63dd584eeab89af53e10c62ed29a6ecc  raw/C.json
b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e  raw/L.json
9fcb9f569bc845ce09add0a73d53c42f187f6cf994bb930f0efb9a2025e3e401  raw/R.json


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/h6-result.json  | sha256=d4695574c459d15359af86a05c9e6936c74b6fc5c48bd1c922086c345309abeb | chars=1646 =====

{
 "mutant": {
  "diff": 12,
  "perField": {
   "f0Cents": 4,
   "source": 4,
   "vetoReason": 4
  },
  "samples": [
   {
    "l": 63,
    "iAbs": 9860,
    "field": "f0Cents",
    "value": 6566.666666666667,
    "golden": null
   },
   {
    "l": 63,
    "iAbs": 9860,
    "field": "source",
    "value": "ref",
    "golden": "none"
   },
   {
    "l": 63,
    "iAbs": 9860,
    "field": "vetoReason",
    "value": null,
    "golden": "line-gap"
   },
   {
    "l": 229,
    "iAbs": 10026,
    "field": "f0Cents",
    "value": 6600,
    "golden": null
   },
   {
    "l": 229,
    "iAbs": 10026,
    "field": "source",
    "value": "ref",
    "golden": "none"
   },
   {
    "l": 229,
    "iAbs": 10026,
    "field": "vetoReason",
    "value": null,
    "golden": "line-gap"
   },
   {
    "l": 346,
    "iAbs": 10143,
    "field": "f0Cents",
    "value": 5900,
    "golden": null
   },
   {
    "l": 346,
    "iAbs": 10143,
    "field": "source",
    "value": "ref",
    "golden": "none"
   }
  ]
 },
 "poolPosition": 6,
 "runtime": "HeadlessChrome/160.0.0.0 (Playwright MCP, separate page, dev :3000 /beLive/)",
 "description": "applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS) — wrong sr (48000 instead of 1000 ms-timebase)",
 "expected": "FAIL",
 "baselineCorrect": {
  "diff": 0,
  "skipped": 6
 },
 "killed": true,
 "interpretation": "wrong sr (48000 vs 1000) ломает gap-маркеры: 4 gap-перехода теряют line-gap (f0Cents/source/vetoReason) — детектится на interior L (12 diffs). Ожидание FAIL выполнено.",
 "commitmentSha256": "ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334",
 "executedAt": "2026-12-15T10:15+03:00"
}


===== FILE: team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/sources/heldout-pool-REVEALED.json  | sha256=ef56c77e6df774fe42cce5971006cb1d0a67586538d61a1029f228653268d334 | chars=905 =====

[{"id":"H1","kind":"C-field","mutation":"conf unvoiced = 0.05 instead of 0","expected":"FAIL"},{"id":"H2","kind":"C-field","mutation":"conf = voiced ? clamp(depth, 0.05, 1) : 0 (depth instead of 1-depth)","expected":"FAIL"},{"id":"H3","kind":"C-field","mutation":"f0Cents = voiced ? midiF*100 : null","expected":"FAIL"},{"id":"H4","kind":"C-field","mutation":"tContent = Math.floor(timeSec*1000)","expected":"FAIL"},{"id":"H5","kind":"R-grid","mutation":"timeSec = (off_abs + frameSize/4)/sampleRate (half-hop center)","expected":"FAIL"},{"id":"H6","kind":"L-call","mutation":"applyReferenceLine(C, 48000, LIVE_REFERENCE_OPTIONS) wrong sr","expected":"FAIL"},{"id":"H7","kind":"L-call","mutation":"applyReferenceLine(C, 1000, {...LIVE_REFERENCE_OPTIONS, gapMs:500})","expected":"FAIL"},{"id":"H8","kind":"R/C-midi","mutation":"midi = Math.round(midiF*2)/2 (half-semitone quantization)","expected":"FAIL"}]
