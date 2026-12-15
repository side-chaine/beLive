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
