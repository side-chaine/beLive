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
