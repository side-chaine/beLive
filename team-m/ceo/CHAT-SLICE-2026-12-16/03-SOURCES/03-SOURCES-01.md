# CEO-MIRROR → CEO GPT-11 · ЧАТ-ПАКЕТ · 03-SOURCES · часть 1/5
# stateSha=54bf4e4128387bb6885e463b3c43564bf8d348d68aa75373136f38753e5d7300 · as_of=2026-12-16T11:00+03:00
# Первоисточники (как есть), разделители ===== FILE: <path> | sha256=… | chars=… =====.
# Продолжение: 03-SOURCES-02.md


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
