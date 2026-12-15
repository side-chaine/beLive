# RE-CENTER CONFIRMATION PACKAGE · 007 · 2026-12-14

**От:** 007 / Пич_о · **Для:** GPT_11 (CEO) + OWNER · **По диспатчу:** `702_1-CEO-ACCEPT-RE-CENTER-DISPATCH-2026-12-14-1617.md` (SHA-256 `3897d06cea485b0f0cd3bf3111db3bcedbdf0d16fe5fa05f0a08df77875e6c64`, сверен 007).
**Режим:** DOCUMENT ONLY / READ-ONLY. Ни 006, ни 001/002/009, ни Chain A/B, ни GO1, ни Layer 0/T3.3, ни Astra не запускались. Код, конфиг, Git, frozen-зоны не менялись.
**Приоритеты:** P1 F1/Reference detection quality и P2 Performance stability — PRIMARY. P3 Color/geometry — DEFERRED, implementation GO нет.

---

## 1. Подтверждение канонического runtime

```text
/home/nikit/projects/beLive
HEAD  b2c77fcd0c4a9ee40034f5f38cf47921d8860401
DIRTY 453
Dev server http://localhost:3000/beLive/  (PID 219357, node vite --port 3000 --strictPort)
```

Проверено 2026-12-14: HTTP 200; cwd процесса = `/home/nikit/projects/beLive`; HEAD/DIRTY совпадают. Подробный baseline и список некaнонических копий: `team-m/reports/CANONICAL-RUNTIME-BASELINE-2026-12-14.md` (SHA `805045f150c0f7ff27bfc191fe6e5cea5d31edf2d82346e0c3153f0595ea106f`).

## 2. TREE-ID (обязателен в каждом будущем диспатче)

```text
TREE-ID:
  path: /home/nikit/projects/beLive
  HEAD: b2c77fcd0c4a9ee40034f5f38cf47921d8860401
  dirty: 453
  PitchCanvas.tsx  02c643f987188c4f54492db6b2e8bb1122680fd1c34479ae8c2959840fc1691e
  RehearsalRail.tsx 3a16af09c332e41359d8b98c59844dfbd29f1bc85632cf7faaa4002676a2cd05
  pitchviz.ts      60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf
  config.ts        2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162
  agent 001        f9c806b752aff3e3290c61a9936d406a5d492d0635f3c7becb4b2eef8978d716
  agent 002        491eb33a33d532ca3ecf918448a81893f199597b1490364794a95885bccec2e3
  agent 007        0684511ad1fa6e3a6fc5832d19af7a153a2b0a24abbf57c74e2e884c462462f4
  agent 009        6fb7eca47960c1c34005b5537b787ac0ad32debce70009be51e1e1e2c774ac7d
```

Mismatch перед запуском = STOP. SHA артефакта сам по себе не доказывает актуальность его содержания.

## 3. Классификация существующих артефактов Chain A/B

Легенда: **VALID** — доказательство действительно относится к текущему каноническому дереву; **STALE** — другой снимок/промпт/устаревшая посылка; **RUNTIME-REQUIRED** — статикой вопрос не закрыть.
Prompt set: PS-1 = `001/002 qwen4-max`, `007 subq-savant`, `009 gpt-6.3-astra (не вызывался)`. Для 005-A/B prompt set не установлен.

| Артефакт | SHA-256 | Дата | Tree | Prompt set | Класс | Основание | Ограничения |
|---|---|---|---|---|---|---|---|
| STAGE-0-EVIDENCE-PACKET.md | `a03078e8…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** | построен из текущего дерева; src с тех пор не менялся (dirty 453 постоянен) | TREE-ID при сборке не записан; SHA фиксирован позже |
| STAGE-0 001/002/001 отчёты | `285655d3…`, `d2cf7cd0…`, `3902c519…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** (документально) | тот же tree; модельная независимость не заявлялась | runtime нет; 001/002 одна модель |
| STAGE-0 CLAIM-REGISTER / FINDINGS / FINAL-VERDICT | `cdb5b6c1…`, `e5bd0c89…`, `5c6b5da3…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** | сводка по тем же отчётам | часть claims NOT-DETERMINABLE |
| A2-EVIDENCE-AUDIT / A2-002-CHALLENGE | `41f13f7b…`, `578b241a…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** | whitelist U1–U6, execution datum | L2/L3 и runtime не закрыты |
| RUN-A Wave 1 PASS1/PASS2/PASS3 | `332f109d…`, `f14252ce…`, `eb778422…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** | execution datum `60143857…`/`2723a912…` | лимит 40 строк у 001; blind процедурный |
| 009 Phase B response | `7291cf7a…` | 14.12 | пакет Dossier | PS-2 (Astra) | **VALID** (document-level) | независимый ответ по Dossier; сам заявил, что A1/A2/002 не открывал | не code-verification; runtime нет |
| PITCH-BROWSER-QA-2026-12-14.md | `dda63e88…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** (наблюдение) | 3 PASS/0 FAIL/9 NOT-REACHABLE на том же дереве | другой экземпляр dev-сервера (:5173), headless; 9 NOT-REACHABLE |
| STAND-READINESS-2026-12-14.md | `b23bd8b0…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** | проверка стенда | mic/F1/продуктовая сцена недоступны |
| CANONICAL-RUNTIME-BASELINE-2026-12-14.md | `805045f1…` | 14.12 | b2c77fc+453 | PS-1 | **VALID** | сверка копий и TREE-ID | документ, не runtime |
| 702_1-VERIFICATION.md | `0bc9b780…` | 14.12 | внешний документ | 702_1 | **VALID** (документ) | включён OWNER'ом без правок | не runtime evidence |
| 702_1 addendum / re-center | `56adf2a0…`, `3897d06c…` | 14.12 | внешние документы | 702_1 | **VALID** (документы) | решения CEO/OWNER | не доказательства кода |
| 005-A / 005-B / Measurement Toolkit | 005-A `0b2d751c…` · 005-B `0d68c185…` · Toolkit `bd745958…` · Candidates `0537279b…` | 12.12 | иной снимок | **PROVENANCE-NOT-ESTABLISHED** | **STALE** (для переноса) | решение CEO: это исследование F0-качества, а не доказательство превосходства альтернативы над YIN | нельзя переносить на b2c77fc+453; SwiftF0/RMVPE только diagnostic candidates |
| GO-1 REV03 сниппет | нет (текст) | 14.12 | b2c77fc+453 | PS-1 | **RUNTIME-REQUIRED** | диагностика не выполнялась | требует отдельного OWNER GO |
| Layer 0 / T3.3 план | `fe4653a6…` | 14.12 | b2c77fc+453 | PS-1 | **RUNTIME-REQUIRED** | пассивный слой и инструментация не запускались | стенд NOT READY |
| HANDOFF-CURRENT.md (`_h`, b2c77fc) | `c3d99c32…` | 13.12 | b2c77fc | PS-1 | **STALE** (числа) | записан при DIRTY 446; сейчас 453 | VALID как история, не как текущее состояние |
| HEAD `b2c77fc` как «runtime» | `b2c77fcd…` | 14.12 | — | — | **STALE** (как представление runtime) | не содержит 453 незакоммиченных изменения (split, color, agent models) | использовать только вместе с TREE-ID |

## 4. Инвентарь находок по семи бакетам

Последние два бакета **не смешивать**.

### B1 · F1 detector / octave
- **F1-DET-01** (009, N-01): медианный фильтр YIN публикует timestamp текущего блока, а высота может принадлежать прошлому наблюдению (окно 5 по умолчанию). Статически подтверждено `YIN:39-43,155-171,197-209`; величина задержки — runtime.
- **F1-DET-02** (Stage 0, F-12): F1 IDB проверяет самосогласованность, а не истинность; `contentHash` контура отсутствует.
- Октавные ошибки как метрика — не измерялись; 005-A/B/Toolkit для этого STALE.

### B2 · Reference vs user source
- **REF-01** (F-02): `useLivePitchFeed` подменяет ref offline-кадрами, сохраняя `stemSha` бриджа.
- **REF-02** (F-04): смерть писателя не публикуется; stale payload живёт как live.
- **REF-03** (F-14): три источника «now».
- **REF-04** (009): «на экране не обязательно тот reference» — подтверждает класс.

### B3 · Contour / segmentation
- **CON-01** (F-11): F1 в split рисуется на полную высоту.
- **CON-02** (F-09): `filterByGeneration` пропускает кадры без generation.
- **CON-03** (009, N-06): заключительный одиночный шов теряется.
- **CON-04** (009, N-07): `tContent/sr` не эквивалентно контрактной offline-формуле при ненулевых `tContent0/offsetSec`.

### B4 · Fullscreen performance
- **PERF-FS-01**: нет измерений Fullscreen (FPS, long tasks, paint cost) на текущем дереве. 006 Phase 0F T3 измерял non-interference диагностики, не производительность PitchLine.
- **PERF-FS-02** (F-15): тик стора ≤20 Гц, не 60, как заявлено комментарием.

### B5 · mini-PitchLine performance
- **PERF-MINI-01**: мини-полотно в чате Билли в Browser QA не обнаружено в DOM; измерений нет.
- **PERF-MINI-02**: отдельного RAF-класса/владельца для mini в каноне не зафиксировано.

### B6 · storeIsPlaying / now stepping
- **NOW-01** (F-06): на паузе штамп голоса продолжает расти относительно замороженного курсора.
- **NOW-02** (F-07): rate-асимметрия курсор/кадры.
- **NOW-03** (CLM-14, оспорено): ложный seek при rate≥1.5 в скрытой вкладке; 001 уточнил: след усекается, а не обнуляется; порог rate>1.4.
- **NOW-04**: GO-1 REV03 (storeIsPlaying vs transport) не выполнялся.

### B7 · voicePanelModel / per-frame scan / 200-cent rounding
- **VPM-01**: в split `voicePanelModel` пересчитывается каждый кадр, сканирует все voice-кадры и квантует `lo/hi` до 200 ¢; `w1` следует за последним кадром (`PitchCanvas.tsx:744`, `voicePanelModel :99-119`). Гипотеза дискретного прыжка оси — **HYPOTHESIS, не measurement**.
- **VPM-02**: ось нижней полосы может прыгать вместе с `Xv/Yv`, но причинность видимого дрожания не доказана.

## 5. Будущий протокол 006

Цепочка и наблюдаемость **сейчас**:

```text
PCM / Input                     → T3.3 (per-frame) либо worklet-отладка; пассивно НЕТ
F0 Detector raw/conf/no-pitch/ts → частично: __pvizBridgeRaw tally; полный timestamp/domain → T3.3
Stabilization / Octave          → unit-тесты на чистых функциях; F1-контур через __f1diag
Contour / F1 Authority          → __f1diag, F1-статусные плашки, __pvizFeed.probe().shownRef
Publish / Store / Source select → пассивно: __pvizFeed.probe(), __pvizBridgeRaw, meta
Fullscreen frame timing/render  → пассивно: DevTools Performance, canvas hash
Billy mini frame timing/render  → пассивно: DevTools (если mini существует)
```

Правило: не инструментировать всю цепь сразу. Сначала определить, какие звенья уже наблюдаемы, какие измеримы без правок кода, где нужен отдельный instrumentation GO.

## 6. Предлагаемые тесты

| ID | Hypothesis | Evidence | Method | PASS | FAIL | Limitations | OWNER участие | Instrumentation |
|---|---|---|---|---|---|---|---|---|
| PT-01 | F0-скачок рождается в детекторе, а не в стабилизации | raw F0 + stabilized contour на одних кадрах | unit/harness с synthetic fixture; при живых данных — __f1diag | скачок есть и в raw, и в stabilized | скачок только после stabilization | synthetic ≠ живой вход | нет | нет (unit) |
| PT-02 | Reference и user — разные источники, и показываемый контур берётся из одного из них | owner/shownRef/storeRef/offline + meta.stemSha | пассивный сбор на стенде | показанный источник однозначно идентифицирован | два источника конкурируют без арбитра | без продуктовой сцены только sandbox | да (запуск) | нет |
| PT-03 | Timestamp медианы соответствует высоте | F0, окно медианы, timestamp до/после | unit на реальных функциях + synthetic fixture | совпадение в пределах окна | доказано смещение | не доказывает живой mic path | нет | нет (unit) |
| PT-04 | Fullscreen держит каденс | FPS, dropped frames, long tasks, paint time | DevTools Performance | нет фризов выше порога | фризы | headless/машина OWNER | да | нет |
| PT-05 | mini-PitchLine держит каденс | то же для mini | DevTools | нет фризов | фризы | mini может отсутствовать в DOM | да | нет |
| PT-06 | now ступенчатый из-за store, а не из-за Canvas | store time vs transport time vs rendered cursor | GO-1 REV03 (после GO) | store и transport согласованы | расхождение > порога | диагностика вне T01–T07 | да | нет |
| PT-07 | voicePanelModel вызывает дискретный прыжок оси | per-frame scan, 200 ¢ квант, w1 по последнему кадру | код-разбор + после GO замер оси | ось стабильна | ось прыгает синхронно с пересчётом | hypothesis, не measurement | да (стенд) | нет |
| PT-08 | Домен штампа ref = perf, voice = ctx в DEV V2 | timestamp/domain пары ref/voice | T3.3 ring-buffer 6 полей | домены совпадают | доказано расхождение | требует T3.3 GO | да | **да (T3.3)** |

## 7. Требования к доказательствам

| Требование | Для каких тестов | Статус сейчас |
|---|---|---|
| **Микрофон** | PT-02 (live voice), PT-04/05 с голосом, PT-08 | NOT-REACHABLE: `getUserMedia` → `NotAllowedError` в headless |
| **PCM / OTP** | PT-08, любые per-frame DSP-проверки | требует T3.3; сейчас недоступно |
| **Vocals stem** | PT-01 (реальный F0), PT-08 (F1 authority) | у локального трека нет vocals |
| **Synthetic fixture** | PT-01, PT-03, PT-07 (unit) | доступно как тест-код; без стенда |

## 8. Границы и STOP

- 005-A/005-B/Toolkit не переносились на текущее дерево; SwiftF0/RMVPE не назначались.
- P3 (цвет/геометрия) отложен: цветовой контракт остаётся `OPEN-OWNER` (см. baseline §6).
- GO-1 REV03, Layer 0, T3.3, Chain A/B, 006, 001/002/009, Astra: **не запускались**.
- Код, конфиг, Git, frozen-зоны: **не менялись**.
- Commit/push/deploy: не выполнялись.

```text
RE-CENTER CONFIRMATION PACKAGE: COMPLETE · DOCUMENT ONLY
NEXT: CEO + OWNER review · STOP
```

— 007 / Пич_о, 2026-12-14
