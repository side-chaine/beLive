# CEO-MIRROR → CEO GPT-11 · ЧАТ-ПАКЕТ · ЧАСТЬ 2/3 · CHAIN (цепочка 001→002→001→009 + PROBE-006)
# stateSha=54bf4e4128387bb6885e463b3c43564bf8d348d68aa75373136f38753e5d7300 · as_of=2026-12-16T10:55+03:00
# Итог 009 (reported; вывод цепочки, не вердикт CEO/OWNER): TASK-01 PASS · 02 PASS(усл.) · 03 PARTIAL · 04 PARTIAL · 05 PASS(усл.) · 06 PASS(усл.).
# Вся цепочка — DeepSeek V4.1 Flash 1214, READ-ONLY. PROBE-006 — read-only замер 006 (OWNER GO).


===== FILE: team-m/reports/chain/2026-12-16/CHAIN-BRIEF-NEXT-STEPS.md  | sha256=9dc8f2c37ee11df71de5add29da9992fd40ffd94e1673344ffa2409813c067b5 | chars=12097 =====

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


===== FILE: team-m/reports/chain/2026-12-16/STAGE1-001.md  | sha256=15e853d10f982588d41c31439fd16113b75a08891bec4e348eeedcd4aaaf9edb | chars=20510 =====

# TASK-01 · WHOLE-VOICE-RENDER-TRACE

**Вывод:** отдельного «whole-поломанного» рендера нет. Whole-режим честно показывает весь live-буфер Voice (583 voiced / 1313 кадров за 56 с); дефект — в правилах склейки/стилей `paint` + второй слой нот-кирпичей, которые в компакте почти не видны (окно 8 с), а в «всей партии» сжимаются в 57 с и рассыпаются.

| Симптом | Файл:строка | Условие | Доказательство | Уверенность |
|---|---|---|---|---|
| Окно whole = весь трек | `session-viewport.ts:72-76`; `RehearsalRail.tsx:385`; `PitchFullscreen.tsx:31,77-89` | surface='wholeSong' → requestMode('whole') | `mode==='whole' ? [-0.3, tMax+0.3]` | Высокая |
| Voice и Ref в одном абсолютном X | `PitchCanvas.tsx:742-747,745-747` | shared (не split) | `vModel = view`, `Xv=X` | Высокая |
| `fromNow` режет только будущее, историю не режет | `PitchCanvas.tsx:831-834,1456-1457` | now≈ct=56.46 | `f.tContent/sr <= now+0.05` → все кадры 0.37–56.25 проходят | Высокая |
| Любой unvoiced кадр рвёт сегмент | `core.ts:56-58`; вызов `PitchCanvas.tsx:1358` | `f0Cents===null` в окне | 730 null из 1313 → сотни коротких сегментов | Высокая (код) / Средняя (визуал) |
| Смена стиля solid↔uncertain дробит линию; одиночные run (len=1) не рисуются; uncertain — пунктир | `PitchCanvas.tsx:1377-1412` (1381,1387,1406-1410); `core.ts:185-187` | conf пересекает confFloor=0.12 (`config.ts:19`, `PitchVizBridge.tsx:310`) или vetoReason='scream' | flush до проверки run; `run.length>1` | Средняя (нужно распределение conf — NOT-VERIFIABLE) |
| Второй слой «ступеней»: нотные кирпичи Voice | `PitchCanvas.tsx:1458-1464`; `notes.ts:20-23,62-65`; `notes-render.ts:19,35-49` | `buildNotes(toSeg(wide))`, gap=0.15 с, alpha 0.16/0.8, body 5 px при span>12 | квантованные плашки по midi → горизонтальные ступени | Высокая (слой есть) / Средняя (что видел OWNER) |
| `stepSec` бриджа = 1 с при реальном шаге ~43 мс | `PitchVizBridge.tsx:309` (sr=hop=1000); `core.ts:21,70`; каденция `windowedVoice` 1313/56 с ≈42.7 мс | `gap > step*1.5 = 1.5 с` в `splitSegments` | порог разрыва в 23× грубее каденции; в `frameAt` lim=0.6 с | Высокая |
| `fpp` envelope не включается | `PitchCanvas.tsx:1165,1359` | fpp≈span/1/≈W → 0.02–0.05 < 1 (whole и compact) | рисуется покадровая линия, не колонки | Высокая |
| Почему compact «норм» | `session-viewport.ts:71-76` (span 8 с); `PitchCanvas.tsx:1453-1457` (split не режет fromNow и своя шкала) | только 8 с вокруг курсора | длинные voiced-сегменты выглядят целой линией | Высокая |

**Минимальное измерение (разделить гипотезы):** на `__pvizStore.getState().voice` в whole-момент посчитать: число сегментов по правилу `core.ts:56-58`, гистограмму длин, число смен solid↔uncertain (conf<0.12), `fpp` и `W`; повторить для compact. Без этого нельзя отделить «обрывы от null-кадров» от «пунктира стилей» и «кирпичей».
**NOT-VERIFIABLE:** фактическая картинка/пиксели; распределение `conf`/`vetoReason` в кадре; был ли presentationMode=shared; какие слои доминировали визуально; не открыт `paintNotes`-рендер в реальном браузере.

---

# TASK-02 · VOICE-RENDER-REFERENCE-DESIGN

**Решение:** единый контракт «данные → сегменты → экран»: обе дорожки (F1 Reference и Voice) проходят одну чистую функцию сегментации и один painter; решение «линия/конверт» — только по `fpp`, а не по поверхности. Рекомендован вариант (3) segment-first + экранная агрегация.

**Варианты:**
1. **frame-based line** (как сейчас `paint`, `PitchCanvas.tsx:1349-1426`): точно при fpp≤1, просто; но при сжатии теряет min/max, рвётся на unvoiced, дропает одиночные run, нет политики разрывов. Не годится.
2. **pixel-bucket min/max envelope**: дёшево и честно по min/max/границам при fpp>1; но без идентичности сегмента склеивает через разрыв; нужен как агрегатор **внутри** сегмента, не как первичная модель.
3. **segment-first + экранная агрегация** — **выбрано**: сначала сегменты (континуити-предикат), потом LOD-отрисовка. Даёт одинаковую временную геометрию Reference/Voice во всех режимах и не подменяет отсутствие данными.

**Контракт (структура, не код):**
- Время: абсолютное `tSec = tContent/meta.sr`; вьюпорт задаёт `[w0,w1]` один раз; оба слоя используют одну `X(t)=(t-w0)/(w1-w0)*W`. Voice не растягивается на ширину и не начинается с 0 искусственно. `split` может иметь свой вьюпорт, но тоже абсолютный.
- Сегмент = максимальный run: `f0Cents≠null && conf≥confFloor && source≠'none'`, шаг ≤ `gapLimit` (из реальной медианы Δt кадров, а не из `hopSamples/sr` бриджа=1 с), нет смены generation/sourceInstance, нет подтверждённого скачка > jumpCents. Разрыв/тишина/no_pitch/generation/source discontinuity → новый сегмент; downsampling никогда не соединяет сегменты.
- Отсутствие: до первого кадра — «ещё не записано», после последнего — «дальше нет данных» (маркер/пусто), не интерполяция и не линия к нулю. Live-буфер после seek честно начинается со своего первого кадра.
- LOD: `fpp≤1` — ломаная по кадрам; `fpp>1` — по колонкам внутри сегмента: min/max cents + count + границы; колонка с несколькими сегментами — без соединения; сегмент короче 1 px — тик/точка с alpha по conf.
- Уверенность: `solid | uncertain` — только прозрачность/пунктир; одиночный кадр рисуется точкой, а не выбрасывается.
- Reference(F1) уже имеет `Contour.points/segments/notes` (`pitchline/contract.ts:70-74`) — брать его модель за образец.

**Migration scope:** новый чистый модуль `pitchviz/render/model` (сегментация+агрегация+геометрия) + один painter `paintTrack`; `PitchCanvas.paint/paintVoiceLayer` переводится на него; `core.splitSegments` и `buildNotes` остаются/адаптируются; нотные кирпичи — отдельный переключаемый слой (для Voice в whole — выключен). FROZEN/Phase 3a-модули не затрагиваются.

**Acceptance tests:** (1) одинаковая X-геометрия Ref/Voice в compact/whole/practice; (2) 0 соединений через gap/no_pitch/generation; (3) fpp<1/=1/>1 дают min/max+count+границы; (4) короткая нота <1 px видима; (5) частичный Voice не начинается с 0; (6) нет дропа одиночных кадров при смене стиля; (7) синтетика: silence→атака, ступенька, октавный прыжок.

**NOT-VERIFIABLE:** реальная производительность агрегации на 100k кадров в браузере (не запускалось).

---

# TASK-03 · QG-F1-V0.2-REVIEW

**Вывод:** v0.1 — хороший каркас, но как «тестовый контракт» не готов: pYIN де-факто единственная истина, слои/знаменатели местами противоречивы, C описан неверно, риск переобучения на 6 OWNER-ошибок не закрыт, статистического критерия «улучшения» нет.

**Возражения по существу:**
- **pYIN не истина.** Нужны 3 раздельных уровня и раздельные отчёты, не одна цифра: (A) synthetic known-truth (SYN-01..12) — истина из генератора; (B) real adjudicated truth (спектр/аудио-разметка, напр. 3 подтверждённых кейса и CTRL) — малый, только как adjudication; (C) independent comparator pYIN — только как comparator (recall/precision октавных событий), не как истина. Смешивать A+B+C в один «octave-error rate» нельзя (`QG DRAFT:34,40,112`).
- **Временное сопоставление.** Lag-поиск по минимуму MAE в ±100 мс (`DRAFT:34`) цикличен: MAE зависит от lag и от того же сигнала; результат зависит от реализации. В v0.2: pre-register сетку/метод (кросс-корреляция по voiced-маске, не по cents), фиксировать lag в JSON, запрещать пересчёт lag под метрику, отдельно M10, кап ±100 мс; для событий — окно толерантности ±1 hop.
- **Определение octave event.** M4: «≥2 кадров» = 42.7 мс при hop 1024/48000 — корректно, но знаменатель не задан (кадры/кГц voiced? все voiced 04?). Задать: events на 1000 voiced-кадров R и на 60 с voiced; sustained ≥64 мс = 3 кадра; отдельно R (raw) и L (med7nc).
- **Роль med7nc.** R — основная метрика фикса детектора; L — «что видит пользователь»; C — **не контроль «не должен меняться»**: C = квантованный вход `applyReferenceLine`, он производен от R и обязан меняться при фиксе детектора (`DRAFT:23`). C — контроль parity golden/Phase 3a, а не quality.
- **Ложные срабатывания.** CTRL-04/05 опираются на «04 прав / pYIN глитчит» — это adjudication, нужен SHA-зафиксированный разбор (спектр/аудио) и запрет на их FAIL от comparator без adjudication (`DRAFT:98-99`).
- **Переобучение на 6 ошибок.** 6 OWNER-ошибок (212.20, 223.66, 230.30, 117.08…) — только regression controls (CTRL), не критерий PASS и не тюнинг-цель. Held-out: HELD-01 открыт окном из golden (`DRAFT:88`) — правильнее закрыть его до фиксации параметров и прогнать один раз (`DRAFT:88-89`); HELD-02 commitment — ок.
- **Frame-level vs event-level.** Не смешивать в одном критерии: M1–M3/M5/M9 — frame; M4/M8 — event; M6/M7 — boundary. У каждой метрики явный знаменатель (04 voiced? paired voiced? reference voiced? total frames?) и missing-политика (ref-only / 04-only).
- **Критерий улучшения.** Нет статистики: v0.2 — paired McNemar/бутстрап CI на parных кадрах, предзарегистрированный «PASS = снижение M3 и sustained M4 без роста M5 и падения M6, CI не пересекает 0»; multiple-testing по 12 SYN — Bonferroni или rank.
- **M7 boundary** ссылается на правило `reference-line-feed.ts` (gap >0.2 c → первая точка null) — сверить с фактическим кодом перед pre-registration (в этом сеансе не открыт: NOT-VERIFIABLE).

**Ожидаемый результат (schema JSON, минимум полей):** `{id, task, corpus, inputSha, layer(R/C/L), detector/commitSha, paramsSha, lagMs, denominators, metrics{M1..M10}, events[], adjudication, verdict∈{PASS,PARTIAL,FAIL,INCONCLUSIVE,NOT-REACHABLE}, limitations[], artifactsSha[]}`.
**Pre-registration proposal:** отдельный файл с SHA до прогона: §2-метрики+знаменатели, §3-корпус, §4-критерии PASS/FAIL, CTRL-набор, запрет правок после старта; затем фиксация SHA документа; прогон; отчёт — только по нему.
**NOT-VERIFIABLE:** фактические числа baseline (взяты из DRAFT, сам пересчёт не запускался), `reference-line-feed.ts` правило gap не прочитано.

---

# TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW

**Вывод:** N-01/N-02 статически подтверждаются **в legacy `yin-processor.js`** (mic-worklet путь `PitchEngine`), но этот код **не участвует в offline F1 (04)** — путь F1 идёт через `yin-core.computeCmnd` + parabolicTau + `stabilizeFrames` (upcoming-notes.ts:22,364,405-485; f1-source.ts:169) и `med7nc` (reference-line.ts:68,134-143). N-03 статически подтверждается в `pcm-capture.processor.js` (V2 live bridge, mic-путь) и касается общего клока/таймстемпов.

**Causal graph / file:line:**
- **N-01** (timestamp ≠ момент высоты): `yin-processor.js:40-43` (median ring `_medW=5`), `:156` (`freq=_median(freq)`), `:170` (`timestamp: currentTime` — конец текущего блока). Медиана 5 значений может отдать значение давностью до 4 hop'ов: 4×1024/48000=85.0 мс, 4×1024/44100=92.9 мс (типично 2 hop'а ≈43–46 мс). `PitchEngine` mic-worklet грузит именно этот процессор (`pitch-engine.ts:139-144`); passive-путь `YinDetector` — та же медиана (`yin-detect.ts:180-191`). Уверенность: высокая (static). В **F1 offline** медианы по времени кадров нет (grep `median` в upcoming-notes.ts — только `segmentByHysteresis`), поэтому N-01 **не объясняет** 8.69% raw octave в F1-профиле.
- **N-02** (медиана переживает тишину/no_pitch): `yin-processor.js:102-106` (silence: postMessage + `_prevFreq=0`, `_medBuf/_medIdx/_medN` НЕ трогает), `:132-135` (no_pitch: return без сброса `_prevFreq` и медианы), сброс только по сообщению `reset` `:64-71`, а `PitchEngine` шлёт reset только в `destroy()` (`pitch-engine.ts:257`), не на pause/retarget/тишину. Значит первые 1–3 кадра новой фразы после тишины получают медиану из прошлой фразы (median остаётся старым, пока не наберётся ≥3 новых значений).
- **N-03** (PCM-блок через разрыв): `pcm-capture.processor.js:18-22` — `if (!input || !input[0]) return true` без обнуления `_filled/_blockStartFrame`; при возврате входа новые сэмплы доклеиваются к старому `_buf`, а `blockStartFrame` (`:26-29`) мисштампует начало блока (timestamp блока уедет в прошлое на длину разрыва). Потребляется в `PitchEngineV2Adapter._tick` (`PitchEngineV2Adapter.ts:248-274`, `contentCenterOfBlock`) и штампует `tContentSec`/`tAudible`. Условие: реальное исчезновение `inputs[0]` (обрыв/остановка/конец трека/дисконнект), не тишина (нули — это канал с нулями).

**Unit-test proposal (сначала оспаривающие):**
- N-01: подсунуть 5 разных высот в `_median`/процессор, проверить, что заявленный `timestamp` относится к значению медианы (или тест фиксирует, что нет); expected before: value=медиана прошлых, ts=now; after (если фиксим): ts сдвинут к центру окна или value=текущая. Если тест не отличает «сглаживание» от «дефекта» — не принимать.
- N-02: фикстура silence(≥5 кадров)→тон 220 Гц (SYN-08): before — первые кадры после тишины наследуют старую частоту (медиана); after — сброс медианы на silence/no_pitch (или на первом не-null) → с первого voiced-кадра 220 Гц ±25 ¢.
- N-03: фикстура «1000 сэмплов → вход пропал N квантов → 2048 сэмплов»: before — `blockStartFrame` второго блока указывает на старую позицию; after — блок начинается с реального первого сэмпла (сброс `_filled`/`_blockStartFrame` в early-return). Проверка через `currentFrame`-шим.

**Приоритет (согласен с CEO, с уточнением):** N-03 → N-02 → N-01, потому что N-03 искажает timestamp общего клока (влияет на монотонность/привязку Voice/Ref в live V2), N-02 даёт ложный скачок на атаке, N-01 — задержка/сглаживание. Но: **все три не закрывают P4/offline F1**; их фиксы требуют отдельного GO (правки детектора запрещены брифингом) и не должны выдаваться за причину 8.69%.
**NOT-VERIFIABLE:** фактический runtime-эффект N-01/N-02/N-03 (величины, частота), поведение `inputs[0]` в Chrome на пропаже трека; не открыт `pitch-core-v2.ts` целиком (grep `median` — совпадений нет, но полный файл не прочитан).

---

# TASK-05 · PHASE3A-REMAINDER-CLOSURE

**Вывод:** Phase 3a P0–P3 ACCEPT относится только к исходному сертифицированному снимку 11 модулей и offline-пути; ниже — что не закрыто, без превращения NOT-VERIFIABLE в PASS.

| Пункт | Статус | Мин. evidence package | Зависимость | Владелец | GO-gate | Критерий закрытия |
|---|---|---|---|---|---|---|
| P4 (качество высоты) | OPEN / NOT-TESTED (`SWODNY:13,73`; `OPTIMUS-REVIEW:20`) | quality-гейт v0.2 + прогон SYN/HELD/CTRL + JSON по schema | утверждение §3–4 QG v0.2 (OWNER/CEO) | 702_1/006 | OWNER GO на окно/раннер | PASS/FAIL по предзарегистрированным критериям, не «0 ошибок» |
| `stats.det` полного стема | NOT-VERIFIABLE из excerpt (`SWODNY:14,73`) | либо полный stem-прогон детектора с SHA, либо остаётся NOT-VERIFIABLE | нет входа полного стема/GO на прогон | 006/007 | OWNER GO | либо артефакт+SHA, либо зафиксированный отказ |
| `reactCommit` | NOT-VERIFIED (B3 = preCallSourceObserved, `SWODNY:14`) | B3-артефакт с наблюдаемым reactCommit в том же рантайме | раннер + окно | 006 | OWNER GO | артефакт с реальным commit-значением |
| `displayDelivery` | NOT-VERIFIED (`SWODNY:14`) | артефакт доставки до экрана (кадр/тайминг) | браузер/окно | 006 | OWNER GO | наблюдаемая доставка + SHA |
| M4 caveat (16 kHz) | Принят с границей: децимация 1/3 ≠ реальный OfflineAudioContext 16k (`SWODNY:15,74`) | реальный 16k decode-прогон в браузере | окно/раннер | 006 | OWNER GO | отдельный прогон по rev-процедуре |
| 2-е окно 5568512..5663744 | geometry only, не упаковано (`SWODNY:75`) | PCM excerpt + reference (HELD-01) | сборка контейнера | 006 | GO на прогон | упаковано + SHA, один прогон после фиксации |
| Границы Phase 3b | не начата (`SWODNY:13,73`; брифинг:18) | contract rev Phase 3b + pre-registration | QG F1 v0.2 принят | CEO/OWNER | отдельное решение | запрет старта до QG |
| Неизменность certified snapshot | 10/11 = golden; `PitchEngineV2Adapter.ts` `7957719a…`→`c997d79d…` OWNER CONFIRMED | diff 4 строки/3 хунка + SHA + запись в реестр (есть: `006-ORANGE-LINE:59`) | 0 | 007/006 | уже CONFIRMED | новый SHA не получает сертификат 3a; 11-й модуль считать post-3a |
| Историческая строка «GO не выдан; запусков нет» в rev 3.4 | Исправить отдельной errata, не редактируя контракт (`007-TO-CEO:12`) | errata-документ со ссылкой на rev3.4 SHA `d4876082…` | решение формы errata | 007/CEO | doc-only | errata+SHA, rev3.4 не изменён |
| Golden #1 / rev 3.4 | не менять (`SWODNY:22-31`) | SHA-сверка `74dbf938…/7558eb6f…/dd5e37e9…`, `d4876082…` | — | все | запрет | SHA совпадают на каждом отчёте |

**NOT-VERIFIABLE:** реальные прогоны/окна; сверить SHA всех 11 модулей по списку (в этом сеансе читал только отчёты и adapter); `SWODNY:36` упоминает served `useLivePitchFeed.ts b367e54f…` — фактический SHA текущего файла не пересчитывал (нет bash).

---

# TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW

**Вывод:** «широкий фронт» CEO реален, но в предложенной нарезке есть 4 скрытые зависимости и 1 конфликт владельцев; я бы поменял порядок: сначала зафиксировать временной контракт TASK-02 (малый фикс в pitchviz UI) и pre-registration QG v0.2, затем исследования, и только потом любые правки детектора.

**Скрытые зависимости / возражения:**
1. **A (Voice whole) ≠ независим от B (QG F1).** Оба используют один путь `useLivePitchFeed.applyReferenceLine`/`med7nc` (`reference-line.ts:68`, `f1-source.ts:169`) и `pitchline/*`; правка сегментации/сглаживания в «A» заденет offline-путь и golden/rev3.4 и сломает кэш F1 (`f1-source.ts:120`). Вывод: A чинить **только в слое рендера/модели** (`components/pitchviz/*`), не в `sandbox702/pitchline/*` и не в `PitchEngineV2Adapter.ts` (иначе снова поедет SHA 11-го модуля и статус 3a).
2. **B: N-01/N-02 лежат в `yin-processor.js` (legacy PitchEngine/V1), а P4/8.69% — в offline `yin-core`/F1.** Поток «QG + N-01..03 + P4 prep» смешивает два разных детектора; если не разделить, можно «починить» N-01/N-02 и не сдвинуть P4. N-03 (`pcm-capture.processor.js`) — V2 live bridge, влияет на Voice/Ref timestamp (пересечение с A и Phase 3a golden-путь V2).
3. **Поток 3 (Phase 3a остатки) и поток 2 (правки детектора):** `PitchEngineV2Adapter.ts` уже вне сертификата (SHA `c997d79d…`); любая правка `pcm-capture.processor.js`/`pitch-core-v2.ts`/адаптера меняет 11-модульный снимок → нужен OWNER CONFIRMED и отражение в реестре; правки `sandbox702/pitchline/*` запрещены до QG (иначе golden/F1-кэш/`F1_ALGORITHM_VERSION`).
4. **Поток 1 (Optimus baseline) конфликтует по данным с A:** OPTIMUS H-05/H-06 (`useLivePitchFeed` med7nc по всему стему каждые 60 мс, два потребителя `analyzeVocalsFrames` без in-flight дедупликации, `OPTIMUS-REVIEW:37`) — это тот же код, который A будет менять; базовый замер надо снять до фикса A, иначе baseline несравним. `?s702=1` включает clean-рендер (`PitchCanvas.tsx:748-756`), визуальные выводы из него не делать (уже отмечено `OPTIMUS-REVIEW:27,36`).
5. **Конфликт владельцев данных:** `pitchViz.store` пишет только bridge (`pitchViz.store.ts:125-188`), `useLivePitchFeed` — только читатель/override `_offlineFrames`; рендер-фикс не должен писать в стор; 007Git — единственный на git-операции; звук — только наблюдение без `monitorGain`; FROZEN (`AudioEngineV2`, `patchV1`, `bridges/*`, `track.orchestrator`) не трогать.
6. **007Git N-9 / sound telemetry** — независимы, read-only, можно параллельно, но не через `team-m/reports/phase3a-*`/golden.

**Risk register (кратко):** R1 правка `pitchline/*` до QG → ломает golden/parity (вероятность средняя, урон высокий) → запрет, только UI-слой. R2 новый SHA 11-го модуля без записи → ложная сертификация 3a (низк./высок.) → реестр OWNER CONFIRMED на каждую правку. R3 фикс A на данных live без контракта TASK-02 → регресс compact/split (сред./сред.) → тесты TASK-02 до кода. R4 ранние runtime-прогоны без GO (сред./высок.) → стоп-лист. R5 смешение V-эпизодов детектора и P-эпизодов рендера в выводах OWNER (высок./сред.) → разделять в отчётах (`OPTIMUS-REVIEW:39`).

**Потоки, выполнимые независимо сейчас (read-only/docs):** TASK-02 контракт/тесты-дизайн; QG v0.2 schema+pre-registration (doc); OPTIMUS протокол видео/сценарии; 007Git N-9 разбор бэкапа; звук-телеметрия наблюдение. **Требуют OWNER GO:** любой runtime/браузер; unit-прогоны QG; правки `pcm-capture`/`yin-processor`/адаптера; прод-деплой.

**Рекомендуемый execution order:** (0) принять решение по TASK-02 и сделать малый фикс A только в `components/pitchviz` + тесты; (1) утвердить QG v0.2 pre-registration и разрешить unit-тесты MED-01..03 на фикстурах (без правок детектора); (2) снять OPTIMUS read-only baseline до/после A раздельно compact/whole/practice; (3) закрыть/явно заморозить Phase 3a остатки (errata S1, реестр SHA); (4) только после QG — Phase 3b contract prep и, отдельным GO, правки детектора (N-03→N-02→N-01, с проверкой, что они не про F1 offline).

**NOT-VERIFIABLE:** состав 11 модулей Phase 3a (не открывал манифест); фактические OPTIMUS-цифры; состояние 007Git/N-9 (читал только сводку брифинга/007-брифинга).


===== FILE: team-m/reports/chain/2026-12-16/STAGE2-002.md  | sha256=27ee860fcc112e9b63ed92db9f3a0ae3a0cccf3a033d33540c86f805fb66c72b | chars=22718 =====

I'll start by reading the briefing and the report.

# 002 · АТАКА НА ОТЧЁТ 001 (STAGE1-001.md)

Проверял по коду и артефактам: `PitchCanvas.tsx`, `session-viewport.ts`, `core.ts`, `notes.ts`, `notes-render.ts`, `PitchVizBridge.tsx`, `PitchFullscreen.tsx`, `RehearsalRail.tsx`, `contract.ts`, `useLivePitchFeed.ts`, `reference-line-feed.ts`, `config.ts`, `yin-processor.js`, `yin-detect.ts`, `pcm-capture.processor.js`, `PitchEngineV2Adapter.ts`, `pitch-engine.ts`, `createPitchEngine.ts`, `upcoming-notes.ts`, `f1-source.ts`, `reference-line.ts`, `golden-04-offline-v2.json`, `SWODNY-REPORT`, `QG DRAFT`, `OPTIMUS-REVIEW`.

---

## TASK-01 · WHOLE-VOICE-RENDER-TRACE

УДАР 1 (тяжёлый): **whole-окно считается ТОЛЬКО по `ref`, не по `voice` и не по `dur`.** `session-viewport.ts:74-76` даёт `[-0.3, tMax+0.3]`, а `tMax` в `PitchCanvas.tsx:380` — это `p.data.ref[last]` (0, если ref пуст/закорочен). Сценарий: бридж в состоянии `mic-only`/`waiting-tap` (`PitchVizBridge.tsx:418,466`), `presentationFromData` → `voice-only` (`RehearsalRail.tsx:47`), Voice-буфер 0.37–56.25 с → окно `[-0.3,+0.3]`, `inWin` (`PitchCanvas.tsx:811-812`) режет всё → на экране только первые 0.3 с или ничего. Второй вход: `_offlineFrames` уже загружен (полная песня ~396 с), Voice живой 0…ct → Voice занимает 14 % ширины слева («в самом начале»). `getDur` в вьюпорт не передаётся вообще (`PitchCanvas.tsx:398-430` передаёт только `tMax` от ref). → Последствие: вывод 001 «whole честно показывает весь live-буфер» неверен для voice-only и для ref≠voice-длительности; это отдельный, более дешёвый сценарий «в самом начале». → Патч: в `tick` считать `tMaxDrag = max(tMax_ref, tMax_voice, dur)` и брать его для whole (`w1 = tMaxDrag+0.3`); `voiceRange` уже есть в `tick` — достать верхнюю границу или добавить `tMaxVoice` в `SessionViewportInput` (контракт не ломается).

УДАР 2 (тяжёлый): **второй слой кирпичей НЕ «приглушённый фон 0.16» — внешний alpha НЕ работает.** `PitchCanvas.tsx:1460-1463` делает `ctx.save(); ctx.globalAlpha=0.16; paintNotes(...)`, но внутри `notes-render.ts:47` жёстко ставит `ctx.globalAlpha = track === 'ref' ? 0.95 : 0.8` и `:49` сбрасывает в 1. То есть Voice-кирпичи в whole рисуются рядом `5 px` (`notes-render.ts:35` coarse=span>12) с alpha 0.8, поверх линии 1.8 px. Плюс `buildNotes` в вызове `:1462` берёт дефолт `QUANT_PORT.confFloor=0.5` (`notes.ts:21,57`), тогда как линия и стиль Voice используют `meta.confFloor=0.12` (`PitchVizBridge.tsx:310`, `config.ts:19`) → «ступени» = квантовка в целые полутона (`notes.ts:59`) у кадров conf≥0.5. → Последствие: 001 записал «alpha 0.16/0.8» как факт, не заметил, что 0.16 мёртв, и в attribution «кирпичи — фон» недооценил их вес; и «почему compact норм» получает второе объяснение (в compact 1 с = ~110 px, кирпич сливается в полосу). → Патч: считать причиной «квантовка midi + confFloor 0.5 + clobber alpha минимум 0.8», и в минимальном измерении мерить число `fillRect` и `notesOut` по track='voice'.

УДАР 3 (средний): **«отдельного whole-поломанного рендера нет» не доказано, а условие «смена стиля solid↔uncertain дробит линию» противоречит контрасту compact/whole.** При смене стиля `flush()` (`PitchCanvas.tsx:1407-1408`) закрывает путь; следующий `moveTo` стартует в кадре смены стиля без соединителя → разрыв длиной в шаг кадра. В compact шаг ~5 px (8 с/900 px × 42.7 мс), в whole ~0.75 px — значит при частых сменах conf<0.12 компакт был бы ХУЖЕ, а OWNER говорит «в мини норм». Вывод: либо смены стиля редки (001 сам признаёт NOT-VERIFIABLE), либо этот кандидат не основной; таблица выдаёт 6 кандидатов «Средняя» без ранжирования, одновременно заявляя PASS-условие «найдено конкретное условие». → Патч: разделить гипотезы одним прогоном на одном и том же буфере: (a) число сегментов `splitSegments` (core.ts:56-58), (b) число смен `voiceStyleOf`, (c) `__pviz.selfTest()`/`__pvizDraw.byTrack` (PitchCanvas.tsx:565-566,1581-1596, works under s702) — и только потом формулировать вывод.

УСИЛЕНИЕ: использовать уже существующий read-only зонд `window.__pviz.selfTest()` (`PitchCanvas.tsx:565-566`) — он возвращает `drawn` (`voiceC`, `runs`, `edges`) и `notesOut` по трекам; `notesRef` и `drawnRef` уже пишутся в `paint` (`:1402,1424`) и `paintNotes` (`notes-render.ts:68-73`) → число Voice-сегментов, dashed-runs, одиночных run (len=1, `:1381`) и кирпичей считается без нового кода и без браузерного эксперимента. Дополнительно: проверка `accept7-no-glue` (`:1686`) уже использует `st=stepSec(d)` — на бридже это 1 с и проверка вакуумна; при смене `st` на медиану Δt она станет настоящей.

ВЕРДИКТ: **ТРЕБУЕТ ПАТЧА** — добавить сценарий «okно whole от tMax только по ref» (voice-only/длинный F1) и снять clobber alpha 0.16 в attribution; иначе верхняя причина дефекта может остаться незамеченной.

---

## TASK-02 · VOICE-RENDER-REFERENCE-DESIGN

УДАР 1 (тяжёлый): **контракт сегментации для Voice опирается на поле, которого у `VoiceFrame` НЕТ.** `contract.ts:28-35` (VoiceFrame) не содержит `source`, `unconfirmed`, `residue`; `PitchCanvas.tsx:1438-1444` (`toSeg`) для Voice подставляет `source:'ref'`; а `useLivePitchFeed.ts:290-293` (`toPresentation`/`toVoice`) вообще выкидывает `source` у blind-кадров. Значит предикат 001 «`f0Cents≠null && conf≥confFloor && source≠'none'`» для Voice не имеет поля входа, а `source !== 'none'` на `toSeg` всегда true. → Последствие: реализация буквально по контракту даст сегменты по `f0Cents`, не отличая «нет звука» от «отказ детектора» — 001 сам назвал это ценностью сегментного контракта. → Патч: в контракте явно задать Voice-предикат от имеющихся полей (`f0Cents≠null && conf≥confFloor && vetoReason!=='scream'`) либо явно расширить `VoiceFrame` полем `source/analyzed` (это правка контракта/бриджа, см. TASK-05/06 — не в UI-слое).

УДАР 2 (тяжёлый): **«нет смены generation» в сегменте не наблюдаемо из данных полотна.** `filterByGeneration` (`PitchVizBridge.tsx:167`) уже отфильтровал кадры чужого поколения при публикации; в массиве `d.voice` остаются только кадры одного generation, границы между поколениями в данных нет — есть только дыра во времени. При этом `VoiceFrame.generation` (`contract.ts:34`) в tab-пути (`useLivePitchFeed.toVoice:277-282`) не заполняется вовсе. → Последствие: пункт контракта «сегмент рвётся при смене generation» нереализуем; и acceptance test №2 «0 соединений через generation» не умеет поймать нарушение. → Патч: заменить условие на «разрыв по времени `> gapLimit` / неупорядоченность `t` назад», а generation проверять только там, где поле реально есть (bridge voice) или убрать из критерия.

УДАР 3 (средний): **«единый painter для Reference(F1) и Voice» не сходится с migration scope.** В контракте: «обе дорожки проходят одну чистую функцию и один painter»; в migration scope: меняются `PitchCanvas.paint/paintVoiceLayer`, `paintF1Reference` не тронут — а F1 рисуется своей функцией по `input.contour.points/notes` с собственным smooth/коридором (`PitchCanvas.tsx:1171-1346`). Кроме того `fpp` для LOD сейчас считается от `stepSec = hopSamples/sr` (`:1165`), который на бридже = 1 с (`PitchVizBridge.tsx:309`) → `fpp ≈ 0.03–0.06`, и если новый контракт не переопределит `fpp` через медиану Δt (как он делает для `gapLimit`), вариант (2) не включится и в whole останется покадровая линия. → Патч: в контракт добавить «fpp = span / hop(df) / W, где hop(df) — медиана Δt кадров», и либо включить F1 в тот же painter, либо честно назвать 2 painter'а с общим ядром сегментации; acceptance test №1 явно исключить split (у него своя шкала, «одинаковая X-геометрия» для split ложно).

УСИЛЕНИЕ: в migration scope явно сохранить инварианты `drawnRef`/`selfTest` (`accept7-no-glue`, `bug4-no-edge-over-seam`, `uncertain-not-solid` — `PitchCanvas.tsx:1686-1719`) и `port-conf-floor` (`note-checks.ts:95`) или явно поставить им замену; иначе миграция молча ломает приёмочный контур (тот, что уже подключён к `__pviz.selfTest`). Выгода: фикс A не потребует переписывать приёмку задним числом.

ВЕРДИКТ: **ТРЕБУЕТ ПАТЧА** — Voice-предикат без `source/generation` нереализуем на текущем `VoiceFrame`; нужен явный предикат по имеющимся полям и переопределение `fpp` через медиану Δt.

---

## TASK-03 · QG-F1-V0.2-REVIEW

УДАР 1 (тяжёлый): **001 подписал «M4: ≥2 кадров = 42.7 мс — корректно», не увидев, что 04-окно = `frameSize 2048, hopSize 1024`.** В `golden-04-offline-v2.json` opts: `frameSize:2048, hopSize:1024`; кадр `i` ↔ `timeSec=(i+1)*1024/48000` (DRAFT:34) → шаг 21.33 мс, но покрытие одного кадра 2048/48000 = 42.67 мс, а двух подряд кадров = (2*1024+2048)/48000 = **85.3 мс**, не 42.7. То есть в DRAFT метка «≥2 кадров (≥42.7 мс)» и «sustained ≥64 мс» схлопывают разные вещи: две соседние 2048-окна на шаге 1024 уже дают 85 мс контента, а 2 хопа = 42.7 мс. → Последствие: M4 и «sustained» в протоколе v0.2 будут считать разное в зависимости от толкования, и числа «310/85 событий, 70/35 ≥64 мс» (DRAFT:133-134) невоспроизводимы без точного определения длительности события. → Патч: определить событие как `t_end - t_start` по `timeSec` кадров + `frameSize`, зафиксировать в pre-reg: длина = `(last_i - first_i + 1)*hop` или `(last_i - first_i)*hop + frameSize`, и пересчитать пороги 42.7/64 под это.

УДАР 2 (средний): **CTRL-01..03 = ровно те 3 спектрально подтверждённые ошибки, что лежат в baseline, — и 001 не заметил двойного использования.** DRAFT:95-97 (CTRL-01 212.20, CTRL-02 223.66, CTRL-03 230.30) = DRAFT:138 «спектрально подтверждённые ошибки 04 (3)»; а метрики §5 считаются по всей песне, включая их (DRAFT:125-136, 460↓/340↑ кадров). → Последствие: фикс, который уберёт именно эти 3, одновременно улучшит baseline M3/M4 И пройдёт CTRL — контроль не независим от измерения; риск «тюнинга под контроль» остаётся, хотя 001 пишет, что 6 OWNER-ошибок — только regression controls (а про эти 3 / CTRL-01..03 этого не написано). → Патч: в pre-reg явно исключить окна CTRL-01..03 из primary metric (или считать метрики «на полной песне минус CTRL-окна» и отдельно «с CTRL»), и добавить в schema поле `excludedWindows`.

УДАР 3 (средний): **001 возвращает список вопросов вместо знаменателей, а PASS требует однозначного знаменателя у каждой метрики.** В §«Frame-level vs event-level» у 001: «у каждой метрики явный знаменатель (04 voiced? paired voiced? reference voiced? total frames?)» — это вопросы, а не выбранные значения; при этом DRAFT:34 уже задаёт базу «спаренные voiced-кадры» (04 voiced ∩ reference voiced), значит реальный пробел — не кадровый знаменатель, а знаменатель событий (на 1000 voiced-кадров / 60 с voiced) и missing-политика для ref-only/04-only. Плюс критерий PASS у 001 («снижение M3 и sustained M4 без роста M5 и падения M6, CI не пересекает 0») не задаёт величину non-inferiority для M5/M6, не включает M1/M2 и говорит «CI не пересекает 0» без поправки на множество метрик (multiple-testing упомянут только для 12 SYN). → Патч: таблица «Метрика → числитель → знаменатель → missing-политика» на M1–M10 (10 строк) + численные margin'ы для M5/M6/M1 + Bonferroni/Холм на все семейства, а не только SYN.

УСИЛЕНИЕ: 001 пометил как NOT-VERIFIABLE «M7 ссылается на `reference-line-feed.ts` (gap >0.2 с → первая точка null)» — файл лежит в репо и читается: правило в каноне `reference-line.ts:67-72` (`REFERENCE_CANON.gapMs=200`, `markerThresholdCents=180`), а `reference-line-feed.ts:100-126` ставит `f0Cents=null, source='none', vetoReason='line-gap'` именно на первом voiced-кадре после гэпа (`gapAtPoint.add(next.frame)`). Это можно зафиксировать в pre-reg дословно с `file:line` и снять NOT-VERIFIABLE. Выгода: M7 перестаёт быть «повисшим» пунктом, и тест на N-02/SYN-08 получает точную привязку к коду.

ВЕРДИКТ: **ТРЕБУЕТ ПАТЧА** — M4/sustained надо пересчитать под frameSize 2048/hop 1024; добавить исключение CTRL-01..03 из primary; выдать таблицу знаменателей и margin'ы.

---

## TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW

УДАР 1 (тяжёлый): **N-01-тайминг занижен ровно в 2 раза — 001 считал по hop 1024, а процессор копит блок 2048.** `yin-processor.js:19` `this._size = 2048`, `:76-88` `_analyze()` вызывается только когда `_pos >= _size` (раз в 2048 сэмплов; комментарий `:9` «~21.5 Hz (44100/2048)»), и `:170 timestamp: currentTime` — это конец блока. Значит 4 записи медианной истории (при `_medW=5`, `:40-43`) отстоят на `4*2048/sr`: **170.7 мс @48k, 185.8 мс @44.1k**, типично 2 блока = **85–93 мс**, а не «85–93 макс / 43–46 типично». Passive-путь `YinDetector(2048)` + `setInterval(...,46)` (`pitch-engine.ts:180-185`) даёт ту же картину. → Последствие: `QG-F1-MED-01` («5 разных высот») и SYN-08, написанные под hop 1024, зафиксируют неверную величину сдвига вдвое меньше и могут «пройти» при реальном дефекте 150+ мс. → Патч: пересчитать все ожидания N-01 на период блока 2048/sr, в тесте задавать `sampleRate` явно и проверять `ts - t(value) ≤ 4*2048/sr`.

УДАР 2 (тяжёлый): **001 не развёл V1/V2 по сборкам, а приоритет N-03→N-02→N-01 от этого переворачивается.** `createPitchEngine.ts:18`: `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()` — в **проде** бридж получает V1 `PitchEngine`: mic — worklet `yin-processor` (N-01/N-02 активны, `pcm-capture` не используется), vocal — `YinDetector` passive (та же медиана, `yin-detect.ts:180-191`). В **DEV** (где OWNER и смотрит, golden `env:DEV`, `pitchOwner:bridge`) — `PitchEngineV2Adapter`: mic — `pcm-capture` (N-03 активен), а `yin-processor` не подключён (N-01/N-02 отсутствуют) и `pitch-core-v2.ts` без медианы. → Последствие: приоритет «N-03 первым» оптимизирует DEV-only путь; если OWNER смотрит прод-артефакт, там N-03 не существует, а N-01/N-02 дают 2× больший сдвиг, чем думает 001. → Патч: в отчёте зафиксировать матрицу «гипотеза × путь (prod V1 / DEV V2 bridge / tab passive)» и выбирать приоритет по тому, какой путь сейчас у OWNER.

УДАР 3 (средний): **N-03 описан неполно: блок не только мисштампуется — он СПЛАВЛЕН из старых и новых сэмплов; а триггер (`!input[0]`) не проверен и может не срабатывать в Chrome.** `pcm-capture.processor.js:18-22` при пропаже входа делает `return true`, оставляя `_filled` и `_buf`; при возврате новые сэмплы дописываются ПОСЛЕ старых (индексы `_filled..`) → кадр YIN = хвост до разрыва + начало после (скачок фазы), а `_blockStartFrame` (`:26-29`) — старый → `contentCenter` в прошлом; далее `PitchVizBridge.tsx:380` (`frame.tContent <= last.tContent → return`) выбрасывает этот кадр целиком, значит последствие — дыра в Voice, а не только сдвиг метки. При этом в Chrome при `MediaStream`-mute/тишине обычно приходят нули (канал есть), а при остановке потока ворклет отключается (`destroy` `:643-647`) — реальность `!input[0]` не установлена и 001 сам пишет NOT-VERIFIABLE. → Патч: в unit-test proposal N-03 проверять не только `blockStartFrame`, но и «блок не содержит сэмплов до разрыва» (это 001 не написал) и в тесте N-03 отдельно: «два сегмента сигнала в одном блоке запрещены»; в приоритете пометить N-03 как «если триггер достижим», с минимальным измерением достижимости (счётчик `inputs[0]===undefined` в проде).

УСИЛЕНИЕ: N-02 001 описал верно (`:102-106` silence чистит `_prevFreq`, но не `_medBuf/_medIdx/_medN`; `:132-135` no_pitch не чистит и `_prevFreq`; reset только в `destroy` `pitch-engine.ts:257`), но «первые 1–3 кадра» лучше заменить точным: медиана 5-ширинного кольца выходит из старого значения только после 3 новых voiced значений (`_median`, `:197-208`), т.е. при 46.4 мс кадра это до ~139 мс ложной высоты — это надо вписать в SYN-08 как ожидаемую величину до фикса. Выгода: SYN-08 перестаёт быть качественным «не наследует», становится количественным тестом.

ВЕРДИКТ: **ТРЕБУЕТ ПАТЧА** — исправить 2048-период в N-01 (иначе тесты заложат половину реального сдвига), добавить матрицу V1/V2/prod и расширить N-03 на спавленный блок.

---

## TASK-05 · PHASE3A-REMAINDER-CLOSURE

УДАР 1 (средний): **001 не заметил, что `PitchVizBridge.tsx` — один из 11 сертифицированных модулей.** В `phase3a-golden-2026-12-15/golden-04-offline-v2.json` (`producer.treeId.modules`) 11 файлов: `useLivePitchFeed.ts`, `upcoming-notes.ts`, `yin-core.ts`, `createPitchEngine.ts`, `PitchEngineV2Adapter.ts`, `pitch-core-v2.ts`, `config.ts`, **`PitchVizBridge.tsx`** (`5d242130…`), `pitch-engine.ts`, `reference-line-feed.ts`, `reference-line.ts`. 001 в TASK-05 пишет только про adapter (7957719a→c997d79d), а `PitchVizBridge.tsx` и `useLivePitchFeed.ts`/`reference-line-feed.ts` в перечень и в «границы» TASK-05/TASK-06 не попадают. → Последствие: любая будущая правка TASK-01 (мета `hopSamples:1000`, `toFrame` source) или TASK-02 (VoiceFrame) в бридже снова меняет снимок 11 модулей — а реестр её не увидит. → Патч: выписать все 11 имён+SHA в строку «Неизменность certified snapshot» и пометить `PitchVizBridge.tsx` как «11-й модуль в риске».

УДАР 2 (средний): **Строка «реальные прогоны/окна; сверить SHA всех 11 модулей — в этом сеансе читал только отчёты и адаптер» частично ложна: список 11 SHAs лежит в отчёте, который читается без bash.** `golden-04-offline-v2.json` и `META.md:6,9,16` содержат SHA (`useLivePitchFeed.ts b367e54f…` served / `c8777aec…` tree, `PitchVizBridge.tsx 5d242130…`, `PitchEngineV2Adapter.ts 7957719a…`, `reference-line-feed.ts 28dfbf2c…`). 001 мог сравнить 11 SHA с brief'ом (только adapter изменён) и закрыть пункт без bash. → Последствие: TASK-05 PASS-критерий «не превращать NOT-VERIFIABLE в PASS» соблюдён, но минимальный evidence package завышен: «не читал» выдано за «не могу». → Патч: привести таблицу 11 модулей «golden SHA / текущая файловая версия из brief / статус», отделив то, что реально требует хеширования (пересчёт SHA текущих файлов — да, без bash нельзя), от того, что уже в отчётах.

УДАР 3 (лёгкий): **Владелец/GO-гейт для P4 зациклены.** В таблице P4: «Зависимость — утверждение §3–4 QG v0.2 (OWNER/CEO)», «Владелец 702_1/006», «GO-gate OWNER GO на окно/раннер», а QG v0.2 сам ждёт решения OWNER по §8 открытым вопросам (DRAFT:168-175: кто пишет генератор синтетики, пороги, held-out, MED-01..03). 001 не выделил это в отдельный пункт «решение OWNER по §8 — есть ли оно до GO»: без него P4 не закрывается, потому что нечего запускать. → Патч: добавить строку «QG v0.2 §8 (6 решений) — OPEN, владелец OWNER/CEO, блокирует P4» и указать, что TASK-03 — не только review, а запрос на эти решения.

УСИЛЕНИЕ: в таблице TASK-05 явно добавить столбец «не закрывается этим отчётом / кто должен перезапросить» к строкам «stats.det полного стема», «reactCommit», «displayDelivery»: по SWODNY:14,73-75 это B3 = preCallSourceObserved и excerpt-прогон; выгода — повторные круги не будут ждать от 006 того, что требует нового окна/браузера, а не артефакта.

ВЕРДИКТ: **ТРЕБУЕТ ПАТЧА** — добавить все 11 модулей (включая `PitchVizBridge.tsx` и два файла в `components/pitchviz/`) в реестр и развести «нет bash» от «нет данных».

---

## TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW

УДАР 1 (тяжёлый): **«Безопасная зона A = components/pitchviz/*» — не безопасна: в ней лежат 2 из 11 сертифицированных модулей.** `useLivePitchFeed.ts` (`c8777aec…` tree / `b367e54f…` served) и `reference-line-feed.ts` (`28dfbf2c…`) находятся в `src/components/pitchviz/`, и оба в `golden-04-offline-v2.json producer.treeId.modules`. 001 пишет «A чинить только в слое рендера/модели (components/pitchviz/*), не в питчлайне и не в адаптере» — это разрешает правку двух golden-модулей, которые входят в parity R/C/L (SWODNY:36-39, `golden-04-offline-v2.json`). → Последствие: наивный исполнитель A полезет в `useLivePitchFeed.ts` (например, чинить `stepSec`/toPresentation) → SHA двух модулей уезжает от golden, parity 11/11 ломается без OWNER CONFIRMED. → Патч: сузить зону до конкретных файлов, которых НЕТ в списке 11: `PitchCanvas.tsx`, `notes.ts`, `notes-render.ts`, `core.ts`, `session-viewport.ts`, `PitchFullscreen.tsx`, `RehearsalRail.tsx` (и, если нужен, новый модуль). Явно перечислить «разрешено/запрещено» списком, а не глобом.

УДАР 2 (тяжёлый): **Скрытая зависимость №1 сформулирована неверно: F1 не использует med7nc.** 001 пишет «Оба используют один путь `useLivePitchFeed.applyReferenceLine`/`med7nc` (`reference-line.ts:68`, `f1-source.ts:169`)». Но `f1-source.ts:169` — это `stabilizeFrames(raw as F1Row[], {octaveDipLift:false})`, а `applyReferenceLine` вызывается только в `useLivePitchFeed.ts:336,538` на live-бридже (`st.ref`), и результат `d.ref` используется в `PitchCanvas` только когда `f1Reference == null` (`PitchCanvas.tsx:1474-1495`); при наличии F1 рисуется `paintF1Reference(f1Reference)` (`:1171-1346`), и `d.ref` в нём не участвует. → Последствие: вывод «правка A заденет offline-путь и golden» верен не потому, что F1 идёт через med7nc, а только потому, что `useLivePitchFeed.ts` — общий файл и golden-модуль; 001 может направить усилия не туда (например, запретить правки `reference-line.ts`, которая на F1-рендер не влияет, и пропустить связь через `upcoming-notes.ts`/`stabilizeFrames`). → Патч: переписать зависимость: A → `useLivePitchFeed.ts` (golden) → `applyReferenceLine` (live ref) и отдельно A → `PitchCanvas.paintF1Reference` (не golden, но контракт F1); F1 → `upcoming-notes.ts` (golden) + `stabilizeFrames` + `buildContour` (pitchline, не golden в 11-списке).

УДАР 3 (средний): **В risk register нет риска DIRTY-дерева и 007Git, а он важнее половины R1–R5.** В `golden-04-offline-v2.json` все SHA сняты с dirty-дерева (`dirty:455`) — `META.md:9,16` показывает и «tree» SHA, и «served» SHA, и они различаются (`useLivePitchFeed` tree `c8777aec` vs served `b367e54f`); сейчас brief фиксирует DIRTY 459. Любой `git checkout/stash/branch switch/reset` со стороны 007Git меняет файловое содержимое → пересчёт SHA golden-модулей невозможен без восстановления; 001 пишет лишь «007Git — без массовых операций, не через team-m/reports/phase3a-*/golden», но в R1–R5 этого нет и владелец не назначен. → Патч: R6 «DIRTY-459 + любые git-операции → потеря верифицируемости TREE-ID/golden SHA; вероятность средняя, урон высокий; правило: до закрытия реестра SHA — только read-only git (status/log), запрет checkout/stash/reset; владелец 007Git, контроль 007».

УСИЛЕНИЕ: в execution order 001 ставит «(0) малый фикс A» раньше «(1) QG pre-registration», но сам же в скрытой зависимости №4 пишет, что OPTIMUS baseline надо снять ДО фикса A — значит порядок должен быть «0: OPTIMUS baseline (read-only) → 1: решение по TASK-02 + фикс A → 2: QG v0.2», иначе baseline снимается после изменения кода и перестаёт быть «до». Плюс явно указать, что исследования TASK-01/04 в этой цепочке READ-ONLY и не дают права трогать `PitchVizBridge.tsx`/`useLivePitchFeed.ts` до записи в реестр SHA. Выгода: baseline остаётся сравнимым, а «широкий фронт» не задевает golden.

ВЕРДИКТ: **ТРЕБУЕТ ПАТЧА** — сузить безопасную зону до конкретных не-golden файлов, исправить неверную зависимость F1↔med7nc, добавить риск DIRTY/007Git и исправить порядок baseline ДО фикса A.


===== FILE: team-m/reports/chain/2026-12-16/STAGE3-001-RECONCILE.md  | sha256=99eaa4f28b130335c5657dad428feadf8a56db901f3491d72d5c90d76b6e1f3a | chars=12425 =====

# 001 · RECONCILER · ОТВЕТ НА АТАКУ 002

Все замечания 002 проверены по исходникам/отчётам чтением. Ниже — приём/отклонение по каждому удару, обновлённый вывод и остаток NOT-VERIFIABLE.

## TASK-01 · WHOLE-VOICE-RENDER-TRACE

**У1 (whole-окно по ref) — ПРИНЯТО.** `session-viewport.ts:74-76` берёт `[-0.3, tMax+0.3]`; `PitchCanvas.tsx:380` — `tMax` = последний кадр `p.data.ref` (`[]`→0); в `vp.tick` идёт только `tMax` (`:425`), `dur`/`getDur` в вьюпорт не передаётся (`:515` — только в `draw`). `RehearsalRail.tsx:47,87-89` действительно даёт `voice-only`. Сверх 002: при пустом `p.data.ref` и полном F1 окно всё равно `[-0.3,0.3]` — `f1Range` (`:407-415`) влияет только на вертикаль/hold, не на горизонталь whole. Патч-концепт (`tMaxDra=max(ref,voice,dur)`) — в план правок, не в эту сессию.

**У2 (alpha 0.16 мёртв) — ПРИНЯТО.** `PitchCanvas.tsx:1461` ставит 0.16, но `notes-render.ts:47` жёстко `globalAlpha = 0.8` для voice и `:49` сбрасывает в 1; `coarse` body=5 (`:35`); `buildNotes` вызван без opts (`:1462`) → дефолт `QUANT_PORT.confFloor=0.5` (`notes.ts:21`), тогда как линия — `meta.confFloor=0.12`; `toSeg` для Voice ставит `source:'ref'` (`:1441`). Формулировку «кирпичи — приглушённый фон» снимаю.

**У3 + УСИЛЕНИЕ — ПРИНЯТО частично.** Смена стиля рвёт run (`PitchCanvas.tsx:1407-1408`), контраст compact/whole не опровергает, а требует замера; зонд `__pviz.selfTest()` (`:565-566`) + `__pvizDraw` (`:1581-1596`) реально считают `runs/edges/notesOut` без нового кода. `accept7-no-glue` (`:1686`) на бридже вакуумен: `st=stepSec=1000/1000=1 с` (`PitchVizBridge.tsx:309`). Отклоняю только жёсткость «условие не доказано ⇒ PASS не выполнен»: PASS допускает «данных мало + минимальное измерение» — оно и остаётся.

**Обновлённый вывод.** «Отдельного whole-поломанного рендера» по-прежнему не видно, но у дефекта минимум 3 слоя: (а) фрагменты от null-кадров (`core.ts:58`, 730/1313 null); (б) кирпичи с alpha 0.8 + квантовка в midi + confFloor 0.5 — вероятные «ступени»; (в) отдельный сценарий «в самом начале»/пустое полотно при `ref` короче `voice` или пустом (`tMax` только по ref). Приоритет — (б)+(а) для shown OWNER сессии, (в) — отдельный баг вьюпорта.

**NOT-VERIFIABLE:** доминирование слоёв в пикселях; распределение `conf/vetoReason`; фактический `presentationMode`; реальный `W/fpp`. **Минимальное измерение:** в существующем DEV-зонде на том же буфере снять `__pviz.selfTest()` (`drawn.runs/edges` по track), `__pvizDraw` (`w0/w1`, `byTrack`, `notesDrawn`), `__pvizStore.getState().voice` (гистограмма null и `conf<0.12`); файл — отчёт TASK-01, без правок кода.

## TASK-02 · VOICE-RENDER-REFERENCE-DESIGN

**У1 (предикат Voice без `source`) — ПРИНЯТО.** `contract.ts:28-35` (`VoiceFrame`) не имеет `source/unconfirmed/residue`; `toSeg` (`PitchCanvas.tsx:1441-1443`) подставляет `source:'ref'`; `useLivePitchFeed.ts:277-282,290-293` выбрасывают `source` у blind. Предикат для Voice: `f0Cents!==null && conf>=confFloor && vetoReason!=='scream'` (как `voiceStyleOf`, `core.ts:185-187`). Расширять `VoiceFrame` = менять golden-модуль бриджа → только отдельным GO.

**У2 (generation не наблюдаемо) — ПРИНЯТО.** `filterByGeneration` уже в `bridgePublication` (`PitchVizBridge.tsx:167`); `toVoice`/`toPresentation` не заполняют `generation` (хотя поле есть, `contract.ts:34`). Условие сегмента: `Δt > gapLimit` или немонотонный `t` + no_pitch/silence; generation — только там, где поле реально есть (bridge-voice), иначе убрать из критерия.

**У3 (один painter vs migration, fpp) — ПРИНЯТО.** `fpp` считается от `stepSec` (`PitchCanvas.tsx:1165`), на бридже `stepSec=1 с` → `fpp≈0.02-0.06`, envelope не включается; в контракт: `fpp = span / median(Δt) / W`. `paintF1Reference` (`:1171-1346`) — отдельная функция; честно фиксирую «2 painter'а с общим ядром сегментации» либо явный перевод F1. Тест №1: исключить `split` (`voicePanelModel`, `:744`).

**УСИЛЕНИЕ — ПРИНЯТО.** Инварианты `accept7-no-glue` (`:1686`), `bug4-no-edge-over-seam` (`:1687`), `uncertain-not-solid` (`:1715-1719`), `port-conf-floor` (`note-checks.ts:95`) сохранить или дать замену в migration scope.

**Обновлённый вывод.** Контракт «сегменты → LOD-рендер → один X(t)» остаётся; правки: Voice-предикат по имеющимся полям, разрыв по времени/монотонности вместо generation, `fpp` по медиане Δt, явные 2 painter'а и приёмочные инварианты в scope.

**NOT-VERIFIABLE:** реальная производительность агрегации (не запускалось); фактический `W` и `fpp` в whole. **Минимальное измерение:** запись `__pvizDraw.w0/w1`+`W`+`span` на той же сессии; бенч чистой функции на 100k синтетических кадров — отдельным GO.

## TASK-03 · QG-F1-V0.2-REVIEW

**У1 (M4: frameSize 2048/hop 1024) — ПРИНЯТО.** В golden `opts.frameSize=2048, hopSize=1024`; `DRAFT:34` — `timeSec=(i+1)*1024/48000`; `DRAFT:41` «≥2 кадров (≥42.7 мс)» смешивает 2 хопа (42.7 мс) и покрытие двух 2048-окон (85.3 мс). В pre-reg задать формулу длительности события (`n*hop` или `(n-1)*hop+frameSize`) и пересчитать 42.7/64.

**У2 (CTRL-01..03 двойного использования) — ПРИНЯТО.** `DRAFT:95-97` = те же окна, что `DRAFT:138`; baseline `DRAFT:125-136` считается по всей песне. В pre-reg: primary-метрики «минус окна CTRL-01..03» + отдельный отчёт «с CTRL»; в schema — `excludedWindows`.

**У3 (знаменатели/маргины) — ПРИНЯТО.** `DRAFT:34` уже фиксирует базу frame-метрик = спаренные voiced-кадры; пробел — знаменатель событий и missing-политика. Добавляю таблицу «M1–M10 → числитель → знаменатель → missing-политика», численные non-inferiority margins для M5/M6/M1, поправку на множественность по всем семействам (не только SYN).

**УСИЛЕНИЕ (M7/reference-line) — ПРИНЯТО, NOT-VERIFIABLE снят.** Прочитано: `reference-line.ts:67-72` (`gapMs:200`, `markerThresholdCents:180`), `reference-line-feed.ts:100-126` (`gapAtPoint` → на первом voiced после гэпа `f0Cents=null, source='none', vetoReason='line-gap'`). Правило в pre-reg дословно с `file:line`.

**Обновлённый вывод.** v0.1 — каркас, не контракт; v0.2 обязателен с 5 закрытыми дырами (длительность события, CTRL-окна в primary, таблица знаменателей+missing, margin'ы+mult-testing, M7-правило из кода).

**NOT-VERIFIABLE:** числа baseline пересчитаны не мной (взяты из `DRAFT:121-140`); `SYN/HELD` не существуют как файлы. **Минимальное измерение:** один прогон baseline-скрипта с SHA (`053f32f9…`) и утверждённый §8-решения OWNER (генератор, пороги, held-out).

## TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW

**У1 (период блока 2048, ×2) — ПРИНЯТО, моя ошибка.** `yin-processor.js:19` `_size=2048`, `_analyze()` раз в 2048 (`:80-85`), комментарий `:9` ~21.5 Hz@44.1k. Значит 4 записи кольца = `4*2048/sr` = **170.7 мс@48k / 185.8 мс@44.1k**, типично 2 блока ≈85-93 мс (не 85-93 макс/43-46 тип). `YinDetector(2048)` + `setInterval 46` (`pitch-engine.ts:174,180-185`) — та же величина. Ожидания MED-01/SYN-08 пересчитать на 2048/sr.

**У2 (матрица V1/V2/prod) — ПРИНЯТО.** `createPitchEngine.ts:18`: прод → V1; DEV → V2. Матрица: прод-mic = `yin-processor` (N-01/02, N-03 нет); прод-vocal = `YinDetector` (N-01/02, N-03 нет); DEV-mic = `pcm-capture` (`PitchEngineV2Adapter.ts:585-588`, N-03); DEV-vocal = `pitch-core-v2` без YIN-медианы (grep adapter/core — совпадений нет; полный файл ядра не прочитан). Приоритет N-03/N-02/N-01 верен для DEV-пути OWNER (`localhost`+golden `env:DEV`), но для прод-артефакта переворачивается.

**У3 (N-03 спавл + дыра) — ПРИНЯТО.** `pcm-capture.processor.js:20-22` ранний `return` без сброса `_filled/_buf/_blockStartFrame` → блок склеен из до- и после-разрыва, метка старая (`:26-29`); `PitchVizBridge.tsx:380` отбрасывает `tContent<=last` → дыра в Voice. В тест N-03 добавить «блок не содержит сэмплов до разрыва»; триггер `!input[0]` — помечен «если достижим».

**УСИЛЕНИЕ (количественный N-02) — ПРИНЯТО.** При `_medW=5` (`:40-43`) медиана выходит из старого значения только на 3-м новом voiced (`_median`, `:197-208`) → до 3 периодов блока ≈128-139 мс ложной высоты (42.7/46.4 мс ×3) до фикса; вписать в SYN-08 как before.

**Обновлённый вывод.** N-01/N-02 статически подтверждены (V1-путь), N-03 — в V2-mic (`pcm-capture`); ни один не объясняет offline 8.69% (F1 идёт через `yin-core.computeCmnd` + `stabilizeFrames`, медианы нет). Приоритет условный по пути, не абсолютный.

**NOT-VERIFIABLE:** runtime-величины/частота; достижимость `!input[0]` в Chrome; полный `pitch-core-v2.ts`. **Минимальное измерение:** read-only счётчик в DEV-уже-логируемых `S2LOG`/`blockIndex` (или unit-фикстуры MED-01..03 по GO); дочитать `pitch-core-v2.ts` целиком.

## TASK-05 · PHASE3A-REMAINDER-CLOSURE

**У1 (11 модулей, включая PitchVizBridge) — ПРИНЯТО.** `golden-04-offline-v2.json` `producer.treeId.modules` и `META.md:8-19` подтверждают 11 имён: useLivePitchFeed, upcoming-notes, yin-core, createPitchEngine, PitchEngineV2Adapter, pitch-core-v2, config, **PitchVizBridge.tsx**, pitch-engine, reference-line-feed, reference-line. Выписываю все 11 в реестр.

**У2 (сверить SHA по отчётам) — ПРИНЯТО и ИСПРАВЛЯЮ СЕБЯ.** `META.md:6,9-19` даёт tree-SHA (`useLivePitchFeed c8777aec`, `reference-line-feed 28dfbf2c`) и served-SHA (`b367e54f`, `5637a970`). Но по брифингу текущий `PitchVizBridge.tsx = c892a372…`, а golden = `5d242130…` ⇒ **расхождение уже есть и у PitchVizBridge**, не только у adapter (`7957719a→c997d79d`, OWNER CONFIRMED). Мой тезис «10/11 = golden» неверен: подтверждённо ≥2/11 отличаются; текущие SHA остальных 9 в брифинге не даны → NOT-VERIFIABLE, а не «не могу». Разделяю: «нет bash» (пересчёт 9 файлов) vs «нет данных» (окна/рантайм).

**У3 (§8 QG OPEN блокирует P4) — ПРИНЯТО.** `DRAFT:168-175` — 6 решений (генератор, пороги, held-out, корпус, STAB-01, Phase 3b). Добавляю строку «QG v0.2 §8 — OPEN, владелец OWNER/CEO, блокирует P4/генератор/HELD».

**УСИЛЕНИЕ («кто перезапрашивает») — ПРИНЯТО.** `SWODNY:14,73-75` подтверждает: `reactCommit/displayDelivery` = B3 `preCallSourceObserved`; `stats.det` полного стема — excerpt. Новый столбец «не закрывается этим отчётом / кто и что запрашивает» (006 → новое окно/браузер, не артефакт).

**Обновлённый вывод.** P0–P3 = ACCEPT только для исходного снимка; зафиксирован **второй дрейф** (`PitchVizBridge`), требующий OWNER CONFIRMED/записи в реестр до любых дальнейших правок. Ничего не переведено в PASS из косвенных данных.

**NOT-VERIFIABLE:** текущие SHA 9 из 11 файлов; реальные прогоны/окна. **Минимальное измерение:** один read-only `sha256sum` 11 путей от 007/006 → таблица «golden / текущий / OWNER-статус»; без правок кода.

## TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW

**У1 (зона A не безопасна) — ПРИНЯТО.** `META.md:9,18` + `golden-04`: `useLivePitchFeed.ts` и `reference-line-feed.ts` лежат в `components/pitchviz/` и входят в 11 golden-модулей. Заменяю глоб на явный список разрешённых не-golden файлов: `PitchCanvas.tsx`, `notes.ts`, `notes-render.ts`, `core.ts`, `session-viewport.ts`, `PitchFullscreen.tsx`, `RehearsalRail.tsx` (+ новый модуль); запрещено всё из 11 списка.

**У2 (F1 не использует med7nc) — ПРИНЯТО, исправляю зависимость №1.** `f1-source.ts:169` = `stabilizeFrames`, F1-путь: `analyzeVocalsFrames` (`upcoming-notes.ts`, golden) → `stabilizeFrames` → `buildContour`. `applyReferenceLine` вызывается в `useLivePitchFeed.ts:336,538` (live-ref, и по `_offlineFrames` из `analyzeVocalsFrames`, `:379` → med7nc), но не в F1-рендере (`paintF1Reference`, `:1474-1476`). Общая точка A↔F1 = golden-файлы `useLivePitchFeed.ts`/`upcoming-notes.ts`, а не `med7nc` в F1.

**У3 (risk R6 DIRTY/007Git) — ПРИНЯТО.** В golden `producer.treeId.dirty:455` (`note: dirty-файлы`), `META.md:6`: served≠tree SHA. Добавляю R6: любой `checkout/stash/reset/branch switch` 007Git ломает верифицируемость TREE-ID/golden SHA; вероятность средняя, урон высокий; до регистрации SHA — только read-only git; владелец 007Git, контроль 007.

**УСИЛЕНИЕ (порядок baseline) — ПРИНЯТО.** Меняю execution order: (0) OPTIMUS read-only baseline ДО фикса A → (1) решение по TASK-02 + малый фикс A в не-golden файлах → (2) QG v0.2 pre-registration → (3) закрыть Phase 3a остатки/errata → (4) после QG — detector/Phase 3b.

**Обновлённый вывод.** «Широкий фронт» сохраняется, но безопасная зона A сужена; добавлен R6 и второй дрейф `PitchVizBridge`; порядок исправлен так, чтобы baseline был «до».

**NOT-VERIFIABLE:** фактические цифры OPTIMUS; состояние 007Git/N-9 (только сводки брифинга); текущие SHA 11 модулей. **Минимальное измерение:** read-only `sha256sum` 11 модулей + существующие артефакты OPTIMUS/007Git; новых прогонов не требует.


===== FILE: team-m/reports/chain/2026-12-16/STAGE4-009.md  | sha256=2fa3973d13ecbc9b91719c8f0e3ad01009eb0e19cfdbffb6a332e55dfcdc969c | chars=15099 =====

I'll read the briefing and reports first.

**Канон-снапшот (tsc/vitest/PARITY) в диспатче не передан** → числа канона не привожу; всё ниже — только из прочитанных файлов. READ-ONLY, ничего не правил.

---

## TASK-01 · WHOLE-VOICE-RENDER-TRACE

**ВОПРОС:** найдена ли конкретная причина фрагментов Voice в whole/fullscreen (или названо минимальное измерение)?

**ЗА:** 3 слоя подтверждены кодом: null-кадры рвут сегменты (`core.ts:56-58`), кирпичи рисуются alpha 0.8 поверх 1.8 px (`notes-render.ts:47-48`, `PitchCanvas.tsx:1461-1462`), окно whole зависит только от `ref` (`PitchCanvas.tsx:380,425` → `session-viewport.ts:75`).

**ПРОТИВ:** главная причина в сессии OWNER не доказана: 3 кандидата не ранжированы, а «отдельного whole-поломанного рендера нет» так и осталось недоказанным отрицанием; pixel-картинка не проверена (`STAGE3:15` — NOT-VERIFIABLE).

**ДОКАЗАТЕЛЬСТВА:**
- `session-viewport.ts:74-76` — `mode==='whole' ? [-0.3, input.tMax+0.3]`; `PitchCanvas.tsx:380` — `tMax = p.data.ref.length>0 ? last ref : 0`; `:425` во `vp.tick` идёт только `tMax` (dur/voice не передаются) → при пустом/коротком `ref` окно `[-0.3, 0.3]` (подтверждает удар 002 №1).
- `PitchCanvas.tsx:811-812` (`inWin`), `:833-834` (`fromNow` режет только будущее), `:1358` (`splitSegments`), `:1359,1165` (`fpp`).
- `notes-render.ts:47` жёстко ставит `globalAlpha = track==='ref' ? 0.95 : 0.8` → `PitchCanvas.tsx:1461` `0.16` мёртв; `notes.ts:20-22` дефолт `confFloor 0.5` против `PitchVizBridge.tsx:310` (`octConfFloor`).
- `core.ts:58` рвёт сегмент на `f0Cents === null`; при 730 null из 1313 (данные брифинга, не пересчитывал) → сотни отрезков; `PitchVizBridge.tsx:309` `hopSamples:1000,sr:1000` → `stepSec=1 с`, порог разрыва `1.5 с` (`core.ts:70`) вакуумен.
- **НЕ ПРЕДЛОЖЕНО СТОРОНАМИ:** при транспорте на нуле `PitchCanvas.tsx:364-366` ставит `now = время первого voiced-кадра ref`, а `fromNow` (`:833-834`) режет Voice по `now + 0.05` → на whole-полотне (вся партия в ширину) оранжевая линия остаётся **только в самом начале** — это точно совпадает со словами OWNER «есть! в самом начале!» и объясняет баг без всяких кирпичей и null-кадров. Плюс `notes-render.ts:19,56-63`: в whole `coarse=true` (`span>12`) dots не рисуются, в compact — рисуются, т.е. compact не «менее сломан» по коду, а иначе масштабирован.

**ВЕРДИКТ: PASS** — условие фрагментации в коде воспроизводится (null-кадры + `fpp`-не-включение + `stepSec=1 с`) и минимальное измерение через существующие `__pviz.selfTest()`/`__pvizDraw` названо; но в план замера обязательно добавить `now` в момент наблюдения OWNER (ветка `:364-366`), иначе «начало» спишут на кирпичи.

---

## TASK-02 · VOICE-RENDER-REFERENCE-DESIGN

**ВОПРОС:** даёт ли контракт единый честный «данные → сегменты → экран» для Ref и Voice без интерполяции?

**ЗА:** после сверки: Voice-предикат по реально существующим полям (`f0Cents/conf/vetoReason`), разрыв по `Δt`/немонотонности вместо `generation`, `fpp` по медиане `Δt`, единый `X(t)`, отсутствие данных = «не записано», LOD min/max+count — не интерполяция.

**ПРОТИВ:** один painter на деле два (`paintF1Reference` живёт отдельно, `PitchCanvas.tsx:1171-1346`), а часть контракта (отличить «нет звука» от «отказ детектора») **нереализуема в разрешённой зоне**: поле `source` выбрасывается в golden-модулях.

**ДОКАЗАТЕЛЬСТВА:**
- `contract.ts:28-35` — `VoiceFrame` без `source/unconfirmed/residue`; `PitchCanvas.tsx:1441` `source: 'source' in f ? f.source : 'ref'`; `useLivePitchFeed.ts:277-282,290-293` режут `source` у live/blind.
- **НЕ ПРЕДЛОЖЕНО СТОРОНАМИ:** «анализировалось ли» уже есть выше по потоку — `PitchVizBridge.tsx:150` (`analyzed: m.analyzed ?? (type==='pitch'||'no_pitch'||undefined)`) и `contract.ts:22` (`Frame.analyzed`), но `toVoice`/`toPresentation` его теряют. Т.е. источник различения «тишина vs отказ» существует и лежит в **golden-файле** `useLivePitchFeed.ts` → контракт в не-golden зоне закрывает только половину семантики; вторую половину надо явно вынести в OWNER GO, а не молча терять. Также у сегмента нет поля «границы min/max для колонки, пересечённой двумя сегментами» — 001 не описал представление результата LOD (структуры колонок нет).
- `contract.ts` — `Contour.points/segments/notes` как образец 001 ссылается на `contract.ts:70-74`; в прочитанном `contract.ts:1-90` этого интерфейса нет (до 90 строк однозначно есть только `Meta/BridgeStatus/PitchVizData/DrawRules/Plaque`) → ссылка на `contract.ts:70-74` не подтверждена чтением; вероятно другой файл.

**ВЕРДИКТ: PASS** (дизайн не подменяет данные интерполяцией и единая `X(t)` заявлена) **с условием:** явно зафиксировать, что полная семантика Voice требует GO на golden-модуль, а `Contour`-образец указать точным путём.

---

## TASK-03 · QG-F1-V0.2-REVIEW

**ВОПРОС:** у каждой метрики однозначный знаменатель, у каждого теста вход/ожидание/трактовка недостаточных данных?

**ЗА:** 3 дыры, которые 001 нашёл сам, реальны и подтверждены: pYIN как единственная истина, CTRL-01..03 внутри baseline-метры, отсутствие численных margin'ов и multiple-testing.

**ПРОТИВ:** заявленные исправления **не предъявлены** — реконсиляция пишет «Добавляю таблицу M1–M10 → числитель → знаменатель → missing-политика» и «численные margins» (`STAGE3:37`) в будущем времени; в тексте отчёта таблицы и чисел нет → PASS-критерий («у каждой метрики однозначный знаменатель») на артефакте не выполнен.

**ДОКАЗАТЕЛЬСТВА:**
- `DRAFT:34` «спаренные voiced-кадры», `timeSec=(i+1)*1024/48000`; `DRAFT:41` «≥2 кадров (≥42.7 мс)»; golden `opts.frameSize:2048, hopSize:1024` (`golden-04-offline-v2.json`), `raw/meta.json` `firstTimeSec=0.021333` → шаг 2 кадра = 21.3 мс, покрытие двух 2048-окон = 85.3 мс — удар 002 №1 подтверждён.
- `DRAFT:95-97` (CTRL-01..03 = 212.20/223.66/230.30) = `DRAFT:138` «спектрально подтверждённые» и входят в baseline `DRAFT:125-136` → двойное использование подтверждено.
- `DRAFT:168-175` — 6 открытых решений OWNER (§8), блокируют P4; 001-этап-1 это не выделял (002 прав).
- **НЕ ПРЕДЛОЖЕНО СТОРОНАМИ:** (а) HELD-01 имеет **92 локальных кадра** (`META.md:7` `nLocal 92`) → на 4.9 %-rate это порядок 4 событий: мощности отличить улучшение нет, held-out в таком размере статистически бесполезен, нужен порог размера (~тысячи voiced); (б) voicing-agreement 82.8 % (`DRAFT:136`) значит ~17 % кадров исключены из всех frame-метрик, и ни одна метрика не связывает M3 с M6 — «улучшение» можно получить, просто поменяв voicing; (в) лаг-поиск по MAE ±100 мс (`DRAFT:34`) надо фиксировать на **R**, а не на перцентилях, иначе выбор лага станет частью оптимизации.

**ВЕРДИКТ: PARTIAL** — конструктивно все дыры признаны и M7-правило снято с кода (`reference-line-feed.ts:100-126`, `reference-line.ts:67-72` в брифинге, не перепроверял), но требуемая таблица знаменателей и margins в артефакте отсутствуют; вернуть на доработку в v0.2-файл.

---

## TASK-04 · YIN-N01-N02-N03-CAUSAL-REVIEW

**ВОПРОС:** какие из N-01/N-02/N-03 подтверждены кодом и отделимы ли тестами?

**ЗА:** все три статически подтверждены чтением: N-01 (`yin-processor.js:40-43,156,170`), N-02 (`:102-106,132-135` без сброса медианы), N-03 (`src/sandbox702/pitch/pcm-capture.processor.js:18-22` ранний `return` без сброса `_filled/_blockStartFrame`). Исправление 002 (период 2048, а не 1024) подтверждено `:19` `_size=2048`, `:82-85`, комментарий `:9` «~21.5 Hz».

**ПРОТИВ:** приоритет «N-03 → N-02 → N-01» зависит от сборки: `createPitchEngine.ts:18` `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()` → в проде V2-адаптера нет вообще; и ни один из N-01/02/03 не объясняет F1-профиль 8.69 % (F1 идёт через `yin-core`, не через этот ворклет).

**ДОКАЗАТЕЛЬСТВА:**
- `yin-processor.js:78` `if (!ch) return true;` — тот же класс, что N-03, но у YIN буфер-кольцо с `_pos`; при пропаже входа `_pos` не сбрасывается → следующий блок склеен из хвоста до разрыва и после (N-03-подобный дефект в **В1-пути**, которого не назвала ни одна сторона).
- `yin-processor.js:197-208` — `_median` явно отфильтровывает нули (`if (this._medBuf[i] > 0)`), значит «пустые» слоты не портят медиану, но старые значения живут до `_medN` замен; момент выхода из старого значения ≈ 3 новых voiced (002 прав с количественной оценкой).
- `:64-71` reset чистит `_medIdx/_medN/_prevFreq`, но `:102-106` silence и `:132-135` no_pitch — нет; `pcm-capture.processor.js:20-22` и `:26-29` мисштамп подтверждены дословно (путь в 001/002 указан без `sandbox702/pitch/` — мелочь, файл читается).
- `PitchVizBridge.tsx:380` `if (last && last.generation===frame.generation && frame.tContent<=last.tContent) return;` — отброшенный кадр действительно даёт дыру, а не только сдвиг (002 прав).
- **НЕ ПРЕДЛОЖЕНО СТОРОНАМИ:** помимо N-01 есть **всегда включённое** смещение таймстемпа `timestamp: currentTime` (`:170`) — в AudioWorklet `currentTime` = начало текущего рендер-кванта (128 сэмплов), а блок из 2048 сэмплов, чей конец только что обработан, центрирован на ~1024 сэмпла раньше → систематический сдвиг ≈21 мс даже без медианы; ни N-01, ни тесты это не отражают. Тест N-01 с 5 разными высотами проверяет «значение из прошлого», но не это смещение — значит тест не может отличить «сглаживание» от «метки конца блока» (критерий PASS «тест может опровергнуть» под угрозой, пока не задан oracle допустимой задержки).

**ВЕРДИКТ: PARTIAL** — гипотезы подтверждены и тесты в целом опровержимы (с правильной 2048-периодикой), но приоритет не привязан к пути OWNER (DEV vs прод) и не задан явный допустимый предел задержки (`ts - t(value) ≤ 4*2048/sr`) как oracle для N-01; добавить в тест проверку центрового смещения `timestamp`.

---

## TASK-05 · PHASE3A-REMAINDER-CLOSURE

**ВОПРОС:** не превращены ли NOT-VERIFIABLE/NOT-TESTED в PASS, и полон ли реестр остатка Phase 3a?

**ЗА:** реконсиляция приняла три удара и, главное, **сама нашла второй дрейф**: `PitchVizBridge.tsx` golden `5d242130…` (`META.md:16`, `golden-04-offline-v2.json` modules) vs текущий `c892a372…` (брифинг:14) → «10/11 = golden» опровергнуто, ≥2/11 отличаются. NOT-VERIFIABLE оставлен как NOT-VERIFIABLE.

**ПРОТИВ:** 9 из 11 текущих SHA не проверены → реестр неполон; и **база сертификации внутренне противоречива**: для одних и тех же двух файлов в `META.md` два разных SHA.

**ДОКАЗАТЕЛЬСТВА:**
- `META.md:6` served: `useLivePitchFeed.ts b367e54f…`, `reference-line-feed.ts 5637a970…`; `META.md:9,18` / `golden-04` modules: `c8777aec…` и `28dfbf2c…`. Один и тот же файл — два SHA, и parity R/C/L построен на tree-SHA, а запись брифинга:14 — это served (по `006-ORANGE-LINE`/SWODNY:36). Ни одна сторона не указала, **какой из наборов считать сертифицированным артефактом** — это надо решить OWNER, иначе «сверка SHA» бессмысленна.
- `META.md:4` golden TREE-ID HEAD `334538da…` DIRTY 455; брифинг:11 текущий HEAD `e0476d6` DIRTY 459 → golden снят на другом коммите; сверка «golden vs текущий» возможна только хешированием файлов, git-история не поможет.
- `PitchEngineV2Adapter.ts` `7957719a…` (`META.md:13`) → `c997d79d…` (брифинг:15) OWNER CONFIRMED — единственный законный дрейф; теперь их два → новый SHA бриджа не имеет OWNER-статуса.
- `golden-04` opts `frameSize 2048/hopSize 1024`; `raw/meta.json` `statsDet.mode='med7',source='med7nc'` — reversible для TASK-03.
- **НЕ ПРЕДЛОЖЕНО СТОРОНАМИ:** дрейф `PitchVizBridge.tsx` означает, что **все** прошлые утверждения о «parity 11/11» и о поведении live-бриджа (включая `stepSec=1 с` и `filterByGeneration`) сняты с другой версии файла, отличной и от golden, и от текущей. Следовательно, любые выводы TASK-01/02 о текущем бридже нельзя считать проверенными против сертифицированного снимка до `sha256sum` — это надо записать как блокер качества доказательной базы, а не как строку реестра.

**ВЕРДИКТ: PASS** (PASS-критерий про «не превращать NOT-VERIFIABLE в PASS» соблюдён, реестр стал честнее) **при условии:** до любых правок — read-only `sha256sum` 11 файлов (одно действие, не требует GO на изменения) и решение OWNER, какой набор SHA (tree или served) — эталон.

---

## TASK-06 · SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW

**ВОПРОС:** roadmap выдержал состязательную проверку; порядок исполнения и риски рассмотрены против кода?

**ЗА:** реконсиляция приняла все 3 удара 002: сузила зону A до явного списка не-golden файлов, исправила ложную зависимость F1↔med7nc, добавила R6 (DIRTY/007Git), переставила OPTIMUS baseline **до** фикса A. Это реальное опровержение плана с кодовыми основаниями.

**ПРОТИВ:** после сужения зоны остаётся вопрос, **закрывается ли A в этой зоне вообще**: часть первичной причины, по всей вероятности, живёт в двух golden-модулях (`PitchVizBridge.tsx:309` `hopSamples:1000` → `stepSec=1 с`; `useLivePitchFeed.ts:336,538` `applyReferenceLine`), и в реконсиляции нет гейта «что делать, если зонд покажет golden» — шаг (1)的执行 может встать.

**ДОКАЗАТЕЛЬСТВА:**
- `session-viewport.ts:11-16,75` — `tMax` в интерфейсе вьюпорта один; в `PitchCanvas.tsx:423-430` передаётся `tMax` от `ref` → фикс требует либо правки Canvas (не golden — ok), либо поля в вьюпорте (`session-viewport.ts` не входит в 11 золотых файлов — ok). А `stepSec=1 с` приходит из `meta.hopSamples` golden `PitchVizBridge.tsx:309`, а не из Canvas → разрыв `1.5 с` в `core.ts:70` в non-golden зоне **не исправить** (можно только добавить свой вычисленный `Δ` в Canvas, но не поменять `meta`).
- `useLivePitchFeed.ts:334-336` — `_offlineFrames` vs `st.ref` и `jumpCents` 600 (golden-файл); никакой пункт плана не объясняет, как A отличит «данные live-буфера» от «offline F1», оставаясь вне этих двух файлов.
- `golden-04` `treeId.head=334538da…` vs текущий HEAD `e0476d6` + второй дрейф `PitchVizBridge` → риск R7 (не «правки A ломают golden», а «неизвестно, что именно является golden сейчас») не внесён ни одной стороной; и у R6 всё ещё нет владельца на **решение** о SHA-базе (007Git лишь запрет операций).
- **НЕ ПРЕДЛОЖЕНО СТОРОНАМИ:** (а) параллелизм «A-fix» и «TASK-02 новый модуль» — **один файл** (`PitchCanvas.tsx:paint/paintVoiceLayer`), значит их нельзя вести параллельно двумя исполнителями без конфликта правок: в execution order нужна явная последовательность (сначала контракт/новый модуль, затем Canvas) и запрет двух одновременных правок `PitchCanvas.tsx`; (б) решения QG §8 (`DRAFT:168-175`) и sha256sum 11 файлов — независимы и не требуют кода, их можно поставить в шаг (0) параллельно с OPTIMUS baseline; (в) в потоке 4 (Mic Phase 2 / звук) `monitorGain`/звук-телеметрия не имеют владельца данных и могут тихо пересечься с `AudioEngineV2` (FROZEN) — нужен явный запрет.

**ВЕРДИКТ: PASS** (состязательность выполнена, каждое возражение — с `file:line`; порядок: baseline → контракт/фикс A → QG v0.2 → Phase3a остатки → детектор) **с условием:** добавить в план R7 «неизвестная SHA-база golden» (разрешается read-only `sha256sum` до шага 1) и явный гейт «если зонд покажет причину в `PitchVizBridge.tsx`/`useLivePitchFeed.ts` — стоп и OWNER GO», иначе A может уткнуться в golden-стену.

---

**Итог суда:** TASK-01 PASS · TASK-02 PASS(усл.) · TASK-03 PARTIAL · TASK-04 PARTIAL · TASK-05 PASS(усл.) · TASK-06 PASS(усл.). Ни один вердикт не выведен из косвенных данных; числа не пересчитывал (нет bash/runtime) — все оценки касаются кода и артефактов.


===== FILE: team-m/reports/chain/2026-12-16/CHAIN-FINAL-SUMMARY-2026-12-16.md  | sha256=d73c1c8db21c2f6f62cdfd5daec40471e68a9c75b83d5acbaa38e6dc1da12ec7 | chars=5615 =====

# CHAIN 001 → 002 → 001 → 009 · FINAL SUMMARY · 2026-12-16

**Режим:** READ-ONLY, вся цепочка на `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214).
**Брифинг:** `team-m/reports/chain/2026-12-16/CHAIN-BRIEF-NEXT-STEPS.md` (SHA `9dc8f2c3…`).
**Статусы/файлы (все прошли, exit 0):**
- `STAGE1-001.md` — 29 524 B, SHA `15e853d10f982588d41c31439fd16113b75a08891bec4e348eeedcd4aaaf9edb`
- `STAGE2-002.md` — 32 848 B, SHA `27ee860fcc112e9b63ed92db9f3a0ae3a0cccf3a033d33540c86f805fb66c72b`
- `STAGE3-001-RECONCILE.md` — 17 262 B, SHA `99eaa4f28b130335c5657dad428feadf8a56db901f3491d72d5c90d76b6e1f3a`
- `STAGE4-009.md` — 22 327 B, SHA `2fa3973d13ecbc9b91719c8f0e3ad01009eb0e19cfdbffb6a332e55dfcdc969c`

## Вердикты 009 (финал)
| TASK | Вердикт | Условие/суть |
|---|---|---|
| TASK-01 WHOLE-VOICE-RENDER-TRACE | **PASS** | условие фрагментации в коде воспроизводится (null-кадры + fpp-не-включение + stepSec=1 с); в замер добавить `now` в момент наблюдения OWNER (ветка `PitchCanvas.tsx:364-366`) |
| TASK-02 VOICE-RENDER-REFERENCE-DESIGN | **PASS (усл.)** | контракт не интерполирует; зафиксировать: полная семантика Voice требует GO на golden-модуль (`source/analyzed` теряются в `useLivePitchFeed`/`contract`); `Contour`-образец указать точным путём |
| TASK-03 QG-F1-V0.2-REVIEW | **PARTIAL** | дыры признаны, но таблицы знаменателей/margins в артефакте нет → доработка в v0.2; held-out 92 локальных кадра статистически слаб (~4 события при 4.9%), нужен порог размера; voicing-agreement 82.8% не связан с M3/M6; лаг-поиск фиксировать на R |
| TASK-04 YIN-N01-N02-N03-CAUSAL-REVIEW | **PARTIAL** | N-01/N-02/N-03 статически подтверждены, но в проде `createPitchEngine` возвращает V1 (V2 только DEV), а профиль F1 8.69% идёт через `yin-core`, не via ворклет; добавить oracle предела задержки и тест центрового смещения timestamp (~21 мс); приоритет зависит от DEV/PROD |
| TASK-05 PHASE3A-REMAINDER-CLOSURE | **PASS (усл.)** | найдено **второе** расхождение 11 модулей: `PitchVizBridge.tsx` golden `5d242130…` → текущий `c892a372…` (в паре с OWNER-confirmed adapter `7957719a…`→`c997d79d…`); «10/11 = golden» неверно (≥2/11 отличаются). Нужен read-only `sha256sum` всех 11 и решение OWNER, какой набор (source tree vs served в META) — эталон |
| TASK-06 SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW | **PASS (усл.)** | порядок изменён: (0) Optimus read-only baseline → (1) решение TASK-02 + малый фикс A в не-golden файлах → (2) QG v0.2 pre-reg → (3) Phase3a остатки/errata → (4) детектор/Phase 3b; R7: неизвестная SHA-база golden; если зонд покажет причину в golden `PitchVizBridge.tsx`/`useLivePitchFeed.ts` — STOP + OWNER GO; `PitchCanvas.tsx` нельзя править параллельно двумя исполнителями |

## Ключевые находки/возражения 009 (не предложены сторонами)
- **«Только в самом начале»:** при транспорте на нуле `PitchCanvas.tsx:364-366` ставит `now = время первого voiced-кадра ref`, а `fromNow` (`:833-834`) режет Voice по `now+0.05` → на whole-полотне оранжевая остаётся только в начале — совпадает со словами OWNER «есть! в самом начале!» и объясняет баг без кирпичей/null.
- `notes-render.ts:47` жёстко `globalAlpha = track==='ref'?0.95:0.8` → `PitchCanvas.tsx:1461` `0.16` мёртв; `notes.ts:20-22` дефолт `confFloor 0.5` vs бридж `octConfFloor`.
- `session-viewport.ts:74-76` whole окно `[-0.3, tMax+0.3]`, а `tMax` в `PitchCanvas.tsx:380/425` берётся только из `ref` (при пустом/коротком ref окно схлопывается).
- `PitchVizBridge.tsx:309` `hopSamples=1000, sr=1000` → `stepSec=1 с`, порог разрыва `1.5 с` (`core.ts:70`) вакуумен при каденции ~43 мс.
- `core.ts:58` рвёт сегмент на `f0Cents===null`; при 730 null из 1313 — сотни коротких run; `run.length>1` — одиночные не рисуются.
- `contract.ts:28-35` `VoiceFrame` без `source/unconfirmed/residue`; `PitchCanvas.tsx:1441` `source:'source' in f ? ... : 'ref'`; `useLivePitchFeed.ts:277-282,290-293` режут `source`; `analyzed` есть в `contract.ts:22`/`PitchVizBridge.tsx:150`, но теряется в `toVoice`/`toPresentation`.
- `createPitchEngine.ts:18`: `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()` → в проде V2-адаптера нет; N-01..03 относятся к V1/ворклету, а не к F1-профилю 8.69%.
- `yin-processor.js`: `timestamp: currentTime` — начало текущего рендер-кванта, а блок 2048 сэмплов центрирован ~1024 сэмпла раньше → систематический сдвиг ≈21 мс; `:78 if (!ch) return true` не сбрасывает `_pos`; `pcm-capture.processor.js:18-22` не сбрасывает `_filled/_blockStartFrame`.
- `META.md` содержит два набора SHA (source tree `c8777aec/28dfbf2c` и served `b367e54f/5637a970`); 009 считает это противоречием; 007 проверил: served — Vite-трансформированный артефакт (не source); `reference-line-feed` served совпал с META; `useLivePitchFeed` served сейчас `22678b75…` (dev-сервер) — эталоном надо считать source-tree SHA.

## Что это значит для OWNER/CEO
- Немедленно: **OWNER CONFIRMED нужен и по `PitchVizBridge.tsx`** (post-3a: `5d242130…` → `c892a372…`) — как по адаптеру; golden #1/rev 3.4 не тронуты, Phase 3a ACCEPT остаётся для исходного снимка.
- До любых правок кода: read-only `sha256sum` 11 модулей + решение OWNER, какой набор SHA — эталон (source tree).
- A (Voice whole): сначала минимальный замер/`TASK-02` контракт, правки — только в не-golden файлах; если причина в `PitchVizBridge.tsx`/`useLivePitchFeed.ts` — STOP + OWNER GO (это Phase3a/11-модульная зона; для `PitchVizBridge` уже есть post-3a дрейф).
- B (QG F1): v0.2 сначала закрывает таблицы знаменателей/margins/held-out size; N-01..03 — отдельные проверяемые тесты; правки детектора не разрешены.
- Перед оптимизацией — read-only baseline (Optimus).

— 007, 2026-12-16 ~00:35 MSK


===== FILE: team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.md  | sha256=1533e7fff97ee63926aeadf8893ff023a93a302ed681c0f0f6294ee9008cf8d9 | chars=7911 =====

# PROBE-006 · VOICE (whole / fullscreen) · минимальный замер · 2026-12-16

**Автор:** 006 · **Режим:** read-only runtime замер через существующие DEV-зонды (`?s702=1`); код/конфиги/Git не менялись.
**Основание:** `007-OWNER-DECISIONS-2026-12-16.md` §2 — OWNER GO: «минимальный замер Voice (whole/fullscreen) — ДА».
**Среда:** `http://localhost:3000/beLive/?s702=1`; ветка `pitch-solutions-2026-12-10`, HEAD `e0476d6`, DIRTY `459` (снимок исходников не менялся).
**Данные:** probe-буфер `__probeData` (сообщение бриджа `probe-reconstructed live buffer`): **voice 1313 кадров / 583 voiced (0.37…56.25 s)**, **ref 834 / 773 (0.27…56.26 s)** — совпадает с OWNER-снимком 20:14. `store.errors=[]`, `gen=1`, `meta.sr=1000`, `step=hop/sr=1 c`, `confFloor=0.12`, `draw.jumpCents=300`.
**Инструменты:** `__pvizDraw`, `__pviz.geometry()`, `__pviz.selfTest()`, `__pvizStore`, `__pvizFeed`, `__probeMeasure()`, `__probePixels()`, `__probeStats()`, `__probeSetNow(t)`; плюс пересчёт сегментов **реальными функциями** `/beLive/src/components/pitchviz/core.ts` (`splitSegments`, `voiceStyleOf`).
**Сырой JSON:** `PROBE-006-VOICE-2026-12-16.json` SHA `9f4e03d948f5ab15025d8e3e21ad39d4fbbb4223d555d4de2e5f16e9e6cee25d` (этот MD от него не зависит).

---

## 1. Снимки (один и тот же буфер; `now` зафиксирован в момент наблюдения)

| Параметр | compact @56.46 | **whole @56.46** | **whole @0 (idle)** |
|---|---|---|---|
| surface / canvas | compact 640×287 | fullscreen 1256×631 | fullscreen 1256×631 |
| transport.ct / `now` | 56.46 / 56.46 | 56.46 / **56.46** | 0 / **0.81** (ветка `:364-366`: `now`=первый voiced ref) |
| окно view | 53.26…61.26 (8 с) | **−0.3…56.56 (56.86 с)** | −0.3…56.56 (56.86 с) |
| `fpp` (step=1 c) | 0.0125 | **0.0453** | 0.0453 |
| voice winAll / **vis** / voiced | 71 / 71 / 31 | 1313 / **1313** / 583 | 1313 / **12** / 1 |
| excludedFuture (`> now+0.05`) | 0 | 0 | **1301** |
| segments (`splitSegments`, step 1 c) | 8 | **187** | 1 (len 1) |
| гистограмма длин | 1×3, 2×0, 3-5×6, 6-10×2 | **1×56, 2×41, 3-5×60, 6-10×30, 11+×0** | 1×1 |
| styleRuns / styleChanges | 8 / 2 | 187 / **12** | 1 / 0 |
| solid / uncertain | 30 / 1 | 575 / 8 | 1 / 0 |
| lineRuns (len>1 → рисуются) / singleStyleRuns (не рисуются) | 5 / 5 | **130 / 69** | 0 / 1 |
| drawnFrames / vis | 31/71 | **583/1313 (44.4 %)** | 1/12 |
| `__pvizDraw.byTrack` | ref n5/d0; voice n5/d0 | ref n98/d4; **voice n98/d23** | ref n98/d4; voice n0/d1 |
| notesDrawn / dotsDrawn | 10 / 0 | **196 / 27** | 98 / 5 |
| **orangePx (probePixels)** | **1424**, range 0…170 px (5 нот) | **15178**, range 30…1230 px (бины все >450) | **0** (все бины 0) |
| selfTest | 24/24 pass | 24/24 pass | 24/24 pass |

`meta.web` нет: `confFloor` в `__pvizDraw` = **0.5** (`QUANT_PORT.confFloor` для нот), тогда как линия голоса использует `meta.confFloor=0.12`.

---

## 2. Что показывает замер (гипотезы STAGE 001/002/009 — разделены)

1. **«Есть только в самом начале» / whole на нуле — CONFIRMED.** При `t<=0.001` `PitchCanvas.tsx:364-366` ставит `now` = первый voiced-кадр **ref** (0.81 с); `fromNow` (`<= now+0.05`, `:831-835`) отсекает **1301 из 1313** кадров Voice; в окне остаётся 12 кадров (1 voiced) → 1 сегмент длины 1, painter не рисует (`run.length>1`) → **fullscreen orangePx = 0**. Это ровно OWNER «есть! в самом начале!».
2. **Обрывы в whole при playing (now=56.46) — главный вклад: null-кадры + мелкие сегменты.** `730/1313 (55.6 %)` кадров — `f0Cents=null`; контур рвётся на **187 сегментов**: из них **56 длины 1** (0.95 px при whole; **не рисуются** — `paint` требует `run.length>1`), **41 длины 2** (~1.9 px), 60 длины 3–5; **69 single-style-runs** вообще не получают stroke; рисуются 130 lineRuns, покрывая **583/1313 (44.4 %)** кадров. На whole-масштабе 1256 px / 56.86 с ≈ 22 px/с → короткие сегменты выглядят «обрывами/точками».
3. **Смены стиля solid↔uncertain — НЕ основная причина.** Всего **12 styleChanges** на 187 сегментов; uncertain 8 из 583 voiced. Патч 001 «смена стиля дробит линию» не доминирует (в compact 2 смены).
4. **`fpp` envelope (колонки min/max) не включается, потому что `stepSec=1 c`.** `fpp = span/step/W = 56.86/1/1256 = 0.0453 < 1` → идёт по-кадровая линия; при **реальной** каденции 43 мс (`meta.hopSamples=1000/sr=1000` — артефакт live-публикации, `PitchVizBridge.tsx:309`) `fpp ≈ 56.86/0.043/1256 ≈ 1.05 > 1` → ветка `fpp>1` (min/max колонки по x) включилась бы. Тот же `step=1 c` делает `splitSegments`-gap (`> step*1.5 = 1.5 c`) и `accept7-no-glue` вакуумными: реальные разрывы кадров 43 мс он не видит (median Δt 43 мс, min/max 42–43 мс).
5. **Второй слой (ноты-кирпичи) в whole — CONFIRMED по данным рендера.** `byTrack voice: n=98, d=23`; `notesDrawn=196` (ref 98 + voice 98). Ноты строятся `buildNotes(toSeg(wide))` с `QUANT_PORT.confFloor=0.5` (`notes.ts:21,57`), тогда как линия голоса — `confFloor=0.12` → на whole видно много прямоугольных «ступеней» поверх линии. Статически (`notes-render.ts:47`): `ctx.globalAlpha = track==='ref'?0.95:0.8` перетирает внешний `globalAlpha=0.16` (`PitchCanvas.tsx:1460-1462`) — bricks не приглушены. В compact на 8 с их всего 5 нот → сливаются с линией.
6. **Пиксельная картина whole@56.46:** оранжевый есть по всей ширине (`orangePx=15178`, range 30…1230 px, 20 бинов все >450) — это не «пропал», а **фрагментирован/ступени**; в `whole@0` — **0** (подтверждает п.1). compact@56.46: `1424 px`, range 0…170 px — 5 нот, визуально «норм» (OWNER).
7. **`selfTest` 24/24 pass во всех состояниях** — существующая приёмка не ловит фрагментацию; `accept7-no-glue` с `st=1 c` вакуумен (`edges 60` в compact/whole).
8. **`store.errors=[]`, `gen=1`, каденция 42–43 мс**, `windowedRef/Ref` живые — reject-гипотеза (R2-03) тут не участвует; проблема — рендер/модель на whole.

---

## 3. Что из этого следует для решения (без правок кода; для 007/CEO)

Данные разделяют кандидатов и дают приоритет:
- **P0 «now» для whole/нулевого транспорта:** `t<=0.001` fallback брать не первый voiced ref, а `max(ref, voice, dur)`/разумный `now` — иначе whole на старте режет 1301/1313 Voice (полностью объясняет «есть в самом начале»).
- **P0 `stepSec` для live-бриджа:** использовать реальную медиану Δt кадров (43 мс), а не `hopSamples/sr=1000/1000=1 c`; это включает `fpp>1` envelope на whole, делает gap-порог и `accept7-no-glue` невакуумными; также `tMax`/whole-window считать по `max(ref, voice, dur)` (`session-viewport.ts:74-76`, `PitchCanvas.tsx:380/425`).
- **P0 сегментация/отрисовка:** либо не терять короткие сегменты (`run.length==1` → точка/1px), либо min/max envelope при `fpp>1`; 56 len-1 + 41 len-2 сейчас = 97 из 187 сегментов почти невидимы.
- **P1 ноты-кирпичи для Voice:** в whole не рисовать `buildNotes` для voice (или выровнять `confFloor` с линией и не перетирать `globalAlpha` в `notes-render.ts:47`).
- SelfTest: добавить проверку, что при whole окне число drawn voice frames ≥ X% и нет вакуумных `st=1 c` (иначе 24/24 pass обманчив).
- Где можно править: слой `components/pitchviz/*` (не golden-модули Phase 3a) — по решению CEO/007; `PitchVizBridge.tsx`/`useLivePitchFeed.ts` — golden-зона (post-3a дрейф уже подтверждён OWNER) → **STOP + OWNER GO** при касании. `PitchCanvas.tsx` не входит в 11 модулей golden #1 (SHA `d436405f…`).

---

## 4. Границы замера

- Probe-буфер реконструирован (`__probeData`, `probe-reconstructed live buffer`), не live-mic сессия; `transport.state=idle`, `currentTime` задавался проб-обёрткой `__probeSetNow(t)`; замер «сейчас» записан в `__pvizDraw.now` (56.46 / 0.81) — по условию 009.
- `orangePx` — простой счётчик цвета (порог/бины); он не заменяет визуальную оценку OWNER и не измеряет «ступени» отдельно от «обрывов».
- В замере не проверялись: live-микрофон, репетиция с треком/seek, реальный `resize`, производительность; только `?s702=1` dev-страница.
- Код/конфиг/Git не менялись: HEAD `e0476d6`, DIRTY `459` (3 monitor-файла + `PitchEngineV2Adapter.ts` post-3a); golden #1/rev 3.4 не тронуты.

— 006, 2026-12-16


===== FILE: team-m/reports/chain/2026-12-16/PROBE-006-VOICE-2026-12-16.json  | sha256=9f4e03d948f5ab15025d8e3e21ad39d4fbbb4223d555d4de2e5f16e9e6cee25d | chars=7128 =====

{
 "probe": "006 · Voice whole/fullscreen · minimal measurement (read-only DEV probes, OWNER GO 2026-12-16)",
 "capturedAt": "2026-12-15T22:00:29.219Z (UTC) / 2026-12-16 ~01:00 MSK",
 "environment": {
  "url": "http://localhost:3000/beLive/?s702=1",
  "head": "e0476d6",
  "dirty": 459,
  "probeGlobals": "__pviz.selfTest(), __pviz.geometry(), __pvizDraw, __pvizStore, __pvizFeed, __pvizBridgeRaw, __pvizSolo, __probeMeasure(), __probePixels(), __probeStats(), __probeSetNow(t)",
  "buffer": "probe-reconstructed live buffer (__probeData: voice 1313, ref 834; matches OWNER 20:14 snapshot 1313/583 voiced, 0.37..56.25)",
  "store": {
   "contract": "v1",
   "errors": [],
   "writer": "bridge",
   "generation": 1,
   "sr": 1000,
   "hopSamples": 1000,
   "frameSamples": 1000,
   "stepSec": 1,
   "confFloor": 0.12,
   "draw.jumpCents": 300,
   "voiceN": 1313,
   "voiceVoiced": 583,
   "voiceNull": 730,
   "voiceNullFrac": 0.556,
   "voiceRangeSec": [
    0.37,
    56.25
   ],
   "refN": 834,
   "refVoiced": 773,
   "refRangeSec": [
    0.27,
    56.26
   ],
   "cadence_medianDeltaMs": 43,
   "firstVoicedRefSec": 0.808,
   "firstVoicedVoiceSec": 0.37
  },
  "canvas": {
   "compact": {
    "w": 640,
    "h": 287
   },
   "fullscreen": {
    "w": 1256,
    "h": 631
   }
  },
  "geoNote": "transport.state=idle; transport.currentTime управляется проб-обёрткой __probeSetNow(t); 'now' в __pvizDraw захвачен в момент наблюдения"
 },
 "snapshots": [
  {
   "id": "compact@56.46",
   "surface": "compact",
   "ct": 56.46,
   "draw": {
    "w0": 53.26,
    "w1": 61.26,
    "now": 56.46,
    "tMax": 58.46,
    "refFrames": 120,
    "refVoiced": 110,
    "notesDrawn": 10,
    "dotsDrawn": 0,
    "byTrack": [
     {
      "t": "ref",
      "n": 5,
      "d": 0
     },
     {
      "t": "voice",
      "n": 5,
      "d": 0
     }
    ],
    "confFloor": 0.5
   },
   "window": {
    "span": 8,
    "fpp": 0.0125,
    "winAll": 71,
    "vis": 71,
    "visVoiced": 31,
    "excludedFuture": 0
   },
   "segments": {
    "count": 8,
    "dots": 0,
    "hist": {
     "1": 3,
     "2": 0,
     "3-5": 3,
     "6-10": 2,
     "11-30": 0,
     "31+": 0
    },
    "styleRuns": 8,
    "styleChanges": 2,
    "solid": 30,
    "uncertain": 1,
    "lineRuns": 5,
    "singleStyleRuns": 5,
    "drawnFrames": 31
   },
   "pixels": {
    "orangePx": 1424,
    "orangeRangePx": [
     0,
     170
    ],
    "orangeFracRange": [
     0,
     0.266
    ],
    "orangeBins": [
     451,
     223,
     98,
     154,
     374,
     124,
     0,
     0,
     0,
     0,
     0,
     0,
     0,
     0,
     0,
     0,
     0,
     0,
     0,
     0
    ]
   },
   "selfTest": {
    "pass": 24,
    "total": 24,
    "failed": []
   }
  },
  {
   "id": "whole@56.46",
   "surface": "fullscreen",
   "ct": 56.46,
   "draw": {
    "w0": -0.3,
    "w1": 56.56,
    "now": 56.46,
    "tMax": 58.46,
    "refFrames": 834,
    "refVoiced": 758,
    "notesDrawn": 196,
    "dotsDrawn": 27,
    "byTrack": [
     {
      "t": "ref",
      "n": 98,
      "d": 4
     },
     {
      "t": "voice",
      "n": 98,
      "d": 23
     }
    ],
    "confFloor": 0.5
   },
   "window": {
    "span": 56.86,
    "fpp": 0.0453,
    "winAll": 1313,
    "vis": 1313,
    "visVoiced": 583,
    "excludedFuture": 0
   },
   "segments": {
    "count": 187,
    "dots": 0,
    "hist": {
     "1": 56,
     "2": 41,
     "3-5": 60,
     "6-10": 30,
     "11-30": 0,
     "31+": 0
    },
    "styleRuns": 187,
    "styleChanges": 12,
    "solid": 575,
    "uncertain": 8,
    "lineRuns": 130,
    "singleStyleRuns": 69,
    "drawnFrames": 583,
    "drawnFramesVsVis": 0.444
   },
   "pixels": {
    "orangePx": 15178,
    "orangeRangePx": [
     30,
     1230
    ],
    "orangeFracRange": [
     0.024,
     0.979
    ],
    "orangeBins": [
     527,
     713,
     770,
     565,
     949,
     937,
     1043,
     972,
     578,
     1028,
     731,
     684,
     1001,
     549,
     627,
     836,
     450,
     704,
     931,
     583
    ],
    "whitePx": 6132
   },
   "selfTest": {
    "pass": 24,
    "total": 24,
    "failed": []
   }
  },
  {
   "id": "whole@0 (idle/до старта)",
   "surface": "fullscreen",
   "ct": 0,
   "draw": {
    "w0": -0.3,
    "w1": 56.56,
    "now": 0.81,
    "tMax": 58.26,
    "refFrames": 834,
    "refVoiced": 758,
    "notesDrawn": 98,
    "dotsDrawn": 5,
    "byTrack": [
     {
      "t": "ref",
      "n": 98,
      "d": 4
     },
     {
      "t": "voice",
      "n": 0,
      "d": 1
     }
    ],
    "confFloor": 0.5
   },
   "window": {
    "span": 56.86,
    "fpp": 0.0453,
    "winAll": 1313,
    "vis": 12,
    "visVoiced": 1,
    "excludedFuture": 1301
   },
   "segments": {
    "count": 1,
    "dots": 0,
    "hist": {
     "1": 1,
     "2": 0,
     "3-5": 0,
     "6-10": 0,
     "11-30": 0,
     "31+": 0
    },
    "styleRuns": 1,
    "styleChanges": 0,
    "solid": 1,
    "uncertain": 0,
    "lineRuns": 0,
    "singleStyleRuns": 1,
    "drawnFrames": 1
   },
   "pixels": {
    "fullscreen": {
     "orangePx": 0,
     "orangeBins": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
     ]
    }
   },
   "selfTest": {
    "pass": 24,
    "total": 24,
    "failed": []
   }
  }
 ],
 "conclusions": {
  "H_now_at_zero": "confirmed: при t<=0.001 PitchCanvas:364-366 ставит now=first voiced ref (0.81) -> fromNow <=0.86 отсекает 1301/1313 кадров Voice; fullscreen orangePx=0 (в начале ничего/максимум 1 кадр, не рисуется т.к. run.length>1)",
  "H_null_segments": "confirmed as main contributor at playing state: 730/1313 (55.6%) null-кадров рвут контур на 187 сегментов; 56 сегментов длины 1 (0.95 px на whole) painter НЕ рисует (run.length>1); 41 сегмент длины 2 (~1.9 px); 69 single-style-runs не рисуются; lineRuns=130; в линии drawnFrames 583 (44.4% vis)",
  "H_style_changes": "NOT primary: 12 styleChanges на 187 сегментов; uncertain 8 из 583 voiced",
  "H_fpp": "fpp=0.0453 (stepSec=hopSamples/sr=1 c!) -> envelope fpp>1 НЕ включается; при реальном dt 43ms fpp≈1.05 >1 (ветка min/max колонок включилась бы); step=1с делает gap-порог splitSegments 1.5с вакуумным (реальные разрывы 43ms-кадров) и accept7-no-glue 1.5с вакуумным",
  "H_notes_layer": "whole: voice notes 98 + dots 23 (confFloor QUANT_PORT=0.5 vs линия 0.12); статически: notes-render.ts:47 clobber globalAlpha=0.8 (внешний 0.16 мёртв) -> кирпичи/ступени в whole; compact 5 нот",
  "H_selfTest": "24/24 pass во всех состояниях; фрагментация не ловится; accept7-no-glue вакуумен (edges 60/…, st=1с)",
  "wholePxfacts": "whole@56.46: orangePx=15178, range 30..1230 px (бины все >450, не разрыв присутствия — фрагментация/ступени); compact@56.46: orangePx=1424 range 0..170px (5 нот); whole@0: orangePx=0"
 },
 "limits": [
  "проба на реконструированном буфере (__probeData), не live-mic сессия; transport.state=idle; currentTime управлялся __probeSetNow",
  "pixels: простой счётчик orange (не заменяет визуальную оценку OWNER)",
  "никаких правок кода/конфигов/Git не делалось; HEAD e0476d6, DIRTY 459"
 ]
}
