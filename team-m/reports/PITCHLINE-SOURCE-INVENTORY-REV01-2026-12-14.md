# PITCHLINE SOURCE INVENTORY · 2026-12-14

**Задача:** READ-ONLY SOURCE INVENTORY · PITCHLINE.
**Режим:** DOCUMENT ONLY. Агенты (006, 001/002/009), Chain A/B, GO1, Layer 0/T3.3, Astra не запускались. Код, конфиг, Git, frozen-зоны и engine-v3 не менялись. Ветки не создавались, коммитов и пушей нет.
**Канонический runtime (TREE-ID):**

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

**Правило доказательств:** код — источник факта, документы им не являются. Архитектурное утверждение без `file:line` помечается `HYPOTHESIS`. `VALID` по одному SHA не присваивается.

---

## 1. Инвентарь веток

Проверено `git cat-file` / `git ls-tree` 2026-12-14: все четыре объекта присутствуют локально.

| Ветка | SHA | PitchLine-файлов* | Ключевые файлы | Отношение к локальному HEAD |
|---|---|---:|---|---|
| `main` | `a1072dc02cb6fe7c4099103a42981b974a8305aa` | 9 | `PitchCanvas.tsx`/`RehearsalRail.tsx`/`PitchVizBridge.tsx`/`f1-source.ts`/`useLivePitchFeed.ts`/`pitchViz.store.ts` — **отсутствуют** | merge-base `ec48ea1a`; HEAD ahead 47 / behind 58 |
| `pitch-solutions-2026-12-10` (origin) | `d4b3adedc2eda7b45dfa298a3c82829bd17fc483` | 160 | все шесть присутствуют | merge-base `d4b3ade`; HEAD ahead 1 (doc-only `_h`-коммит) / behind 0 |
| `041-pitch-stability-fix` | `3c4e44ec267b7b51420a1e1b864a14fa1bdfc853` | 8 | те же шесть — **отсутствуют** | merge-base `3c4e44e`; HEAD ahead 1094 / behind 0 |
| `review/pitchline-billy-gpt11-gwen5` | `02bef8dd968284385cb7da8c61de8331ae0342c5` | 137 | все, кроме `f1-source.ts` | merge-base `ec48ea1a`; HEAD ahead 47 / behind 66 |

\* Подсчёт: файлы под `src/components/pitchviz/`, `src/sandbox702/pitch/`, `src/sandbox702/pitchline/`, `src/audio/pitch/`.

**Связь с DIRTY 453:** ни одна ветка не содержит 453 незакоммиченных изменений. Маркеры последних волн (`splitMode`, `voicePanelModel`, `f1CacheParams`, `bridgePublication`, `unionRanges`) присутствуют **только в рабочем дереве**; в `d4b3ade` и `review/…` их нет (проверено grep по blob'у `PitchCanvas.tsx`). Следовательно, ветки описывают прошлые снимки, а не текущий runtime.

---

## 2. Фактический PitchLine dependency closure

Полный список 103 production-файлов с SHA-256 и числом строк — **Приложение A**. Здесь — архитектурные утверждения по подсистемам (каждое с `file:line`).

| Подсистема | Файлы (пример) | Архитектурное утверждение | file:line |
|---|---|---|---|
| F1 detector | `pitchline/f1-source.ts`, `f1-precompute.service.ts`, `f1-persistent-cache.ts`, `upcoming-notes.ts`, `pitchline/contract.ts` | F1-контур строится `ensureF1Source` из decode/analyze/stabilize; ключ кэша = trackId+sha+версия+params | `f1-source.ts:50-55,78-94,131-186,169`; `f1-precompute.service.ts:53` (`f1CacheParams`); `f1-persistent-cache.ts:79-101,152-162`; `buildContour.ts:82`; `matchNotes.ts:64`; `smoothing.ts:26` |
| F0 stabilization / octave | `sandbox702/pitch/pitch-core-v2.ts`, `octave-consistency.ts`, `oct-fragment-classifier.ts`, `subharmonic-lift.ts`, `upcoming-notes.ts` (`stabilizeFrames`) | Ф0-контур стабилизируется отдельно от классификатора; октавные решения имеют собственные свидетельства | `f1-source.ts:169`; `pitch-core-v2.ts:64` (`PitchEngineV2`); `octave-consistency.ts:72` (`OCTAVE_DEFAULTS`); `oct-fragment-classifier.ts:6,70`; `subharmonic-lift.ts:85,141` |
| Reference source | `PitchVizBridge.tsx`, `useLivePitchFeed.ts`, `RehearsalRail.tsx`, F1-файлы | Показываемый Reference имеет несколько конкурирующих источников: bridge, feed-offline, F1, explicit | `useLivePitchFeed.ts:334-348`; `RehearsalRail.tsx:40-47,271-276`; `PitchCanvas.tsx:1466-1468` |
| user/mic source | `PitchEngineV2Adapter.ts`, `audio/pitch/pitch-engine.ts`, `pcm-capture.processor.js`, `yin-processor.js` | DEV V2: эталон = analyser без штампа, mic = worklet; PROD = legacy | `PitchEngineV2Adapter.ts:241-299,502-603`; `pitch-engine.ts:235,345-353`; `pcm-capture.processor.js:18-40`; `yin-processor.js:155-171` |
| publish/store/source selection | `pitchViz.store.ts`, `sandbox702/pitch/pitchviz.ts`, `useLivePitchFeed.ts`, `PitchVizBridge.tsx` | Единственная точка записи — `pitchVizPublish`; конвертер ctx→transport — аффинный, без проверки домена | `pitchViz.store.ts:120-160`; `pitchviz.ts:102-123`; `PitchVizBridge.tsx:338` |
| Canvas | `pitchviz/PitchCanvas.tsx` | Рисование в px: `X=(t−w0)/(w1−w0)·W`; split-геометрия через `voicePanelModel` | `PitchCanvas.tsx:742-745` |
| Fullscreen | `pitchviz/PitchFullscreen.tsx`, `RehearsalRail.tsx` | Полноэкранный режим получает тот же `presentationMode`; режим окна задаёт владелец сессии | `PitchFullscreen.tsx:31-64`; `RehearsalRail.tsx:380-385,494-521` |
| mini Billy | **не найден** | Отдельного mini-PitchLine компонента/канваса в `src/billy`, `src/features/ai-coach`, `src/components/BillyDock` не обнаружено | `NOT-VERIFIABLE` (grep 2026-12-14) |
| RehearsalRail viewport | `pitchviz/session-viewport.ts`, `RehearsalRail.tsx` | Один SessionViewport вне React; режим задаёт RehearsalRail, tick делает Canvas | `session-viewport.ts:33-112`; `RehearsalRail.tsx:370-385`; `PitchCanvas.tsx:404-410` |
| config/stores | `sandbox702/pitch/config.ts`, `stores/audio.store.ts`, `track.store.ts`, `pitch.store.ts`, `pitchViz.store.ts`, `lyrics.store.ts`, `markers.store.ts` | Пороговые литералы в одном объекте; транспорт/трек/лирика/маркеры — отдельные сторы | `config.ts:21-27`; `audio.store.ts:5,34,46`; `track.store.ts:19-20`; `markers.store.ts:55` |

Ключевые SHA подсистем: `PitchCanvas.tsx` `02c643f9…` · `RehearsalRail.tsx` `3a16af09…` · `pitchviz.ts` `60143857…` · `config.ts` `2723a912…`. Остальные 99 — в Приложении A.

## 2a. Классификация closure: RUNTIME-REQUIRED / DIAGNOSTIC-TEST ONLY / UNCERTAIN (E4)

**Метод:** импорт-граф от реальных точек монтирования (`App.tsx`, `main.tsx`, `Sandbox702Layer.tsx` + 14 pitch-входов) по 103 файлам, плюс роль по монтированию/имени. Это классификация по коду и роли, **не по одному SHA**. Где база не даёт однозначности — `UNCERTAIN`, а не догадка.

| Класс | Кол-во | Состав |
|---|---:|---|
| **RUNTIME-REQUIRED** | **61** | 59 достижимых production-модулей (список — в Приложении A, граф достижимости 2026-12-14) + 2 worklet, загружаемых по URL: `yin-processor.js` (`pitch-engine.ts:140`), `pcm-capture.processor.js` (`PitchEngineV2Adapter.ts:585`) |
| **DIAGNOSTIC / TEST ONLY** | **27** | 13 достижимых диагностик: `fixtures.ts`, `p0-coverage-probe.ts`, `p0-jitter-probe.ts`, `r43-diagnostics.ts`, `a8-interpolate.ts`, `a8-raw-source.ts`, `a8-smoothing.ts`, `dev-diagnostics.ts`, `f1-diag.ts`, `perf-probe.ts`, `r1-live-dump.ts`, `metrics.ts`, `truth-metrics.ts`; + `LineV2Layer.tsx` (монтируется только при `?linev2`, `Sandbox702Layer.tsx`); + 13 недостижимых test-only: `boundary-following.ts`, `decision-gate.ts`, `graph-components.ts`, `miss-decomposition.ts`, `pass-digest.ts`, `ref-boundary-evidence.ts`, `ref-period-probe.ts`, `spectral-curvature.ts`, `bth-probe-fixture.ts`, `editSet.ts`, `hopCost.ts`, `matchNotes.ts`, `operators.ts` |
| **UNCERTAIN** | **15** | `LatencyModel.ts`, `card-params.ts`, `card-source.ts`, `granularity.ts`, `hit-signal.ts`, `live-clock.ts`, `loopback-calibration.ts`, `note-score.ts`, `note-tracker.ts`, `r3-live-cadence.ts`, `run-populations.ts`, `verdict-adapter.ts`, `metrics.ts`, `noteOps.ts`, `r2.ts` — ссылки идут из R3-панели/тестов/соседних модулей, но не из смонтированного продукта однозначно; basename-коллизии делают grep-сигнал ненадёжным |

**Итого 103 = 61 + 27 + 15.**

**Минимальный bootable/runtime set отдельно от audit set:** audit set = все 103 (для чтения и анализа). Bootable set = 61 runtime + точки монтирования `App.tsx`/`main.tsx`/`Sandbox702Layer.tsx` + их внешние зависимости; из 103 файлов он **не сертифицируется**, пока diff `App.tsx`/`main.tsx` не атрибутирован (`App.tsx:342` монтирует Bridge) и пока нет гейта `tsc` + boot-smoke.

---

## 3. Триаж DIRTY 453

Классификация `git status --porcelain` 2026-12-14:

| Класс | Кол-во | Что входит | Отношение к PitchLine |
|---|---:|---|---|
| PitchLine-related | **32** | `src/components/pitchviz/*`, `src/sandbox702/pitch/*`, `src/sandbox702/pitchline/*`, `src/stores/pitchViz.store.ts`, `PitchVizBridge.tsx`, `RehearsalRail.tsx` и их тесты | прямое |
| Agent-prompt-docs | **27** | `.opencode/agent/*.md` (модели и промпты агентов) | не код приложения |
| Unrelated-src | **39** | `src/App.tsx`, `src/billy/*`, `src/boot/*`, `src/components/Header.tsx`, `RehearsalLyrics.tsx`, `StylesDeck.tsx` и др. | не PitchLine (но `App.tsx` монтирует bridge) |
| Docs-unrelated | **181** | в основном `D docs/*.md` (удаления документации) | нет |
| Unknown | **174** | 171 untracked (`public/`, `scripts/`, `tools/`, корневые `.tmp-*`, `.codebuddy/`, `.dsh/`, `Metallica*`) + 3 modified (`package.json`, `.gitignore`, `index.html`) | смешанное; `package.json` — посторонний diff, не включать в коммиты |

**Итого 453.** Полный список воспроизводится `git status --porcelain`.

---

## 4. Stage mapping

| Стадия | Модули | Наблюдаемость сейчас | Доказательный статус |
|---|---|---|---|
| PCM / Input | `pcm-capture.processor.js`, `yin-processor.js`, `PitchEngineV2Adapter` (mic) | только код; runtime per-frame нет | STATIC |
| F0 detector | `pitch-core-v2.ts`, `yin-core.ts`, `pitch-engine.ts` | код; raw F0 наружу не отдаётся | STATIC |
| Stabilization / octave | `stabilizeFrames`, `octave-consistency.ts`, `oct-fragment-classifier.ts` | unit-уровень; F1-контур через `__f1diag` | STATIC + RUNTIME-PARTIAL |
| F1 authority | `f1-source.ts`, `f1-precompute.service.ts`, `f1-persistent-cache.ts`, `buildContour.ts`, `matchNotes.ts`, `smoothing.ts` | `__f1diag`, статусные плашки | STATIC + RUNTIME-PARTIAL |
| Publish / store / source selection | `pitchViz.store.ts`, `pitchviz.ts`, `PitchVizBridge.tsx`, `useLivePitchFeed.ts` | `__pvizFeed.probe()`, `__pvizBridgeRaw` | STATIC + RUNTIME-PARTIAL |
| Fullscreen | `PitchFullscreen.tsx`, `RehearsalRail.tsx`, `PitchCanvas.tsx` | DevTools Performance | RUNTIME-REQUIRED |
| mini Billy | не найден | — | NOT-VERIFIABLE |

---

## 5. Safe-to-isolate proposal для будущего `pitchline-baseline-2026-12-14`

**Предложение, не действие:** ветка/дерево не создаются.

**Ядро (audit set):** 103 файла из Приложения A (production-модули четырёх директорий + 5 cross-dir файлов), скопированные из текущего рабочего дерева с фиксацией SHA.

**Bootable set (добавить только при подтверждённой принадлежности):** `src/App.tsx`, `src/main.tsx` — нужны для монтирования Bridge и рейла, но их diff пока не атрибутирован к PitchLine (см. F-03: `App.tsx:342`). Включать только после diff-разбора; иначе baseline не загрузится, но и не будет «чистым».

**Исключить и почему:**
- `src/audio/engine-v3/**` — frozen, читать можно, копировать/менять нельзя без OVERRIDE;
- R2/thresholds/`F1_ALGORITHM_VERSION` — не делать ОТДЕЛЬНЫХ правок и новых решений о них. Это НЕ означает вырезать константы из копируемых исходников: вырезание изменило бы runtime-поведение;
- `package.json` и корневые артефакты — посторонний diff;
- `.opencode/agent/**` — промпты агентов, не код приложения;
- `docs/**` удаления и untracked `.tmp-*`, `.codebuddy/`, `.dsh/`, `public/` артефакты;
- прочие 39 unrelated `src` файлов.

**Frozen boundaries:** `src/audio/engine-v3/`, `src/Rehearsal/bridge/`, `src/bridges/`, `vendor/`, исторические пути канона, R2, F1-версия, пороги.

**Верификационный гейт baseline:** `tsc --noEmit`, `vitest` по pitchline-набору, boot-smoke. Без гейта baseline не называется рабочим.

---

## 6. Известные проблемы и гипотезы (раздельно)

**Detector**
- `F1-DET-01`: медиана YIN даёт высоту прошлого наблюдения с текущим timestamp [009] · `yin-processor.js:39-43,155-171,197-209` · STATIC CONFIRMED; величина — RUNTIME.
- Октавные ошибки как метрика: не измерялись · RUNTIME-REQUIRED · 005-A/B STALE.

**Contour**
- `CON-01`: F1 в split рисуется на полную высоту (F-11) · `PitchCanvas.tsx:1165-1167,1466-1468` · STATIC.
- `CON-02`: `filterByGeneration` пропускает undefined (F-09) · `pitchViz.store.ts:58-60` · STATIC.
- `CON-03`: заключительный одиночный шов теряется [009 N-06] · `pitchviz.ts:260-275` · STATIC.
- `CON-04`: `tContent/sr` ≠ контрактная offline-формула при ненулевых `tContent0/offsetSec` [009 N-07] · `pitchviz.ts:143-163` · STATIC.

**Source selection**
- `REF-01`: feed-offline подменяет Reference (F-02) · `useLivePitchFeed.ts:334-348` · STATIC.
- `REF-02`: смерть писателя не видна (F-04) · `PitchVizBridge.tsx:479-494` · STATIC.
- `REF-03`: три источника now (F-14) · `RehearsalRail.tsx:462`; `V3StatePublisher.ts` · STATIC.

**Render jitter**
- `VPM-01`: `voicePanelModel` пересчитывается каждый кадр, сканирует все voice-кадры, квант 200 ¢, `w1` по последнему кадру · `PitchCanvas.tsx:744`, `voicePanelModel :99-119` · **HYPOTHESIS**, не measurement.
- `F-15`: тик стора ≤20 Гц, не 60 · `V3StatePublisher.ts:10-11,160,220-222` · STATIC.

**Отдельно · `storeIsPlaying` / `now` stepping** (не смешивать с VPM):
- `F-06`: дрейф голоса на паузе · `PitchVizBridge.tsx:472-476` · STATIC.
- `F-07`: rate-асимметрия · `PitchCanvas.tsx:355-356` vs `pitchviz.ts:116-118` · STATIC.
- `CLM-14`: ложный seek при rate≥1.5 — **оспорено**: усечение, порог rate>1.4 [001-U1] · PARTIAL.

---

## 7. Открытые вопросы (read-only источники не отвечают)

1. Реальная величина perf↔ctx сдвига на устройстве — RUNTIME.
2. Реальная инверсия `no_pitch → timestamp fallback → отказ` — RUNTIME; триггер зависит от фактического `H`.
3. `captureHopSamples` и `sampleRate` устройства в runtime — вне статического пакета (worklet/устройство).
4. Семантика `RefTrack.lookup` / `deltaSec` и кратность commit в lookup — нужен `context.ts`.
5. Историческая атрибуция `162.540 мс` — нужен дамп и его meta.
6. Существует ли mini-PitchLine в Billy фактически — в коде не найден; возможно, это компактный режим другого компонента (HYPOTHESIS).
7. PROD worklet-поле timestamp (`yin-processor.js`): код доступен, но маршрутизация через legacy `_onMsg` не прочитана до конца.
8. Причинность видимых скачков — RUNTIME.
9. Цветовой контракт: **OWNER-COLOR RESOLVED** — blue=Reference, orange=user/mic/rehearsal. **OWNER-GEOM RESOLVED** — one-area default, split only explicit. P3 deferred for implementation only; implementation GO not granted. Код сейчас этому не соответствует (палитра `ref=#FFB020`, `voice=#60A5FA`; split по умолчанию) → это регрессия внутри канонического дерева, не `OPEN-OWNER`.

---

## 8. Заявление об отсутствии изменений

За время подготовки инвентаря не менялись: код, конфигурация, Git state, frozen-зоны, engine-v3, `package.json`. Не запускались: 006, 001/002/009, Chain A/B, GO1, Layer 0/T3.3, Astra, Browser QA. Ветки не создавались, коммитов и пушей нет. DIRTY остаётся 453.

---

## Annex A · RE-CENTER PACKAGE REV01

**BASE package (provenance, НЕ REV01):** `team-m/reports/RE-CENTER-CONFIRMATION-PACKAGE-2026-12-14.md` · SHA-256 `43299de0760468ab132090c0b2e36a74a1848ffe7694bca0e2206a911d547802`.
**REV01: настоящий документ.** На момент review 702_1 файла REV01 не существовало (`REV01: NOT-DELIVERED` было верно); этот файл и есть REV01, его SHA-256 и число строк зафиксированы в итоговом отчёте 007. Базовый пакет не описывается как REV01.

---

## Appendix A · Dependency closure (103 production files, SHA-256)

| # | path | lines | SHA-256 |
|---|---|---:|---|
| 1 | `src/audio/pitch/note-quantizer.ts` | 80 | `9c3e3ee7cff58fd6e2f12d9128e7f49898696d1dc062391ba45b79e019f417b7` |
| 2 | `src/audio/pitch/note-tracker.ts` | 176 | `1a017053d5d42194d7ef08545894098c8ce2c71da062b94718885a22f7f85d4f` |
| 3 | `src/audio/pitch/octave-shift.ts` | 111 | `48a2c26ebc525a07d1dcba4293595ffdc7c6471f533f789fb7cca989314aa27d` |
| 4 | `src/audio/pitch/pitch-engine.ts` | 358 | `758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67` |
| 5 | `src/audio/pitch/pitch-visual-bridge.ts` | 32 | `fabd62e7bc952839ebd1f2cd100e4aa3835e602631a5554a55442d3ad24b4e8f` |
| 6 | `src/audio/pitch/reference-service.ts` | 159 | `505c58d64f0a68a11316529a6188cab193ff5afd47cde1e3f0631eefb5896f96` |
| 7 | `src/audio/pitch/ring-buffer.ts` | 54 | `3691319b32e785175f0ab624f8795027e074622851b41efa05ff8f68e5298e6f` |
| 8 | `src/audio/pitch/truth-frame.ts` | 185 | `a81f7a8e1b262271aa5d22e06be47f6a06230c9dc5c50e95a285ceaea163f059` |
| 9 | `src/audio/pitch/truth-metrics.ts` | 206 | `c463b4664454bfbbebd299d7d6e012dc9a4538365b8ff4d4c9d4b9532378ff27` |
| 10 | `src/audio/pitch/types.ts` | 93 | `3ae35d8acc2ccf3151b27558557908621d46ba83a4679447ce48531148f533f2` |
| 11 | `src/audio/pitch/yin-detect.ts` | 200 | `fc8c7884388a350f137453cbcf30a6c9f884aa17eba41eab4d4dddaba044d2fa` |
| 12 | `src/audio/pitch/yin-processor.js` | 222 | `1dbafde1d2306886dbac0f282b67d28e51b2317001c9b2024db297702208f0be` |
| 13 | `src/components/RehearsalRail.tsx` | 537 | `3a16af09c332e41359d8b98c59844dfbd29f1bc85632cf7faaa4002676a2cd05` |
| 14 | `src/components/pitchviz/PitchCanvas.tsx` | 1734 | `02c643f987188c4f54492db6b2e8bb1122680fd1c34479ae8c2959840fc1691e` |
| 15 | `src/components/pitchviz/PitchFullscreen.tsx` | 99 | `e9bf3e15902de250293d0937d82e455bc7dd57176ae0af87429111e0c4842b0b` |
| 16 | `src/components/pitchviz/VizBoundary.tsx` | 40 | `b9cde0d9f53be433dd7833ae5d1dc395a2bc775c9add925a9005da3c153c0c8a` |
| 17 | `src/components/pitchviz/a8-interpolate.ts` | 93 | `a66f1dd72423652360e33c51c705e52caf3c9161b5671a4abc65d4d1e9bb1b73` |
| 18 | `src/components/pitchviz/a8-raw-source.ts` | 224 | `d10dd99bd2743e197478530dc5da9f80739a3a01a093fd6048d8e23171e6aa69` |
| 19 | `src/components/pitchviz/a8-smoothing.ts` | 238 | `882b0b283a5ec6cd8cc890105251dbcededcd86b2d7f8ffbdc1ad4057addbbe2` |
| 20 | `src/components/pitchviz/blend-contours.ts` | 72 | `aabd42958e8141555e5bb0a8ebbcfb92c2639729a79fd3aff85d73a8601b6e0d` |
| 21 | `src/components/pitchviz/contract.ts` | 265 | `927492c8220a040e93b13bea1c2edf0ebb81eb651e1111d0a9f2a501b5587ea8` |
| 22 | `src/components/pitchviz/core.ts` | 187 | `b37c8de173517040e948410230d7fbf22b1211e9da2d62b53997197c5891734f` |
| 23 | `src/components/pitchviz/fixtures.ts` | 36 | `219b4468d388fd40d84cd29253ff83e80886d3f233978c111c90975c1d7ef500` |
| 24 | `src/components/pitchviz/note-checks.ts` | 98 | `c6326f385839be63f66018be3f0e7a43dacc23280d083f2fd3f753926098300d` |
| 25 | `src/components/pitchviz/notes-render.ts` | 74 | `53246cbc418e2912d0d7edf3242c13f7d7d5a286b9dd81eee3dea4922fe9b376` |
| 26 | `src/components/pitchviz/notes.ts` | 123 | `6c27e3d68d6fb5017daa200343a57b5ad8498818dd69ec647cbdaf276c3656fe` |
| 27 | `src/components/pitchviz/oct-event-ledger.ts` | 300 | `e2d8d694720ac7a826944d8fcbf93df8672444ee7d4d99a586f0f527ae5151d9` |
| 28 | `src/components/pitchviz/oct-fragment-classifier.ts` | 133 | `9ed91d21e7fc7e8e43b3266bf8f40579f6fd0ebb4b5373007bf1ce9d7927d72a` |
| 29 | `src/components/pitchviz/octave-consistency.ts` | 205 | `2853b8caf1ce78f4dee840470e7a563c516d189b02dc07477ffc12f584ada555` |
| 30 | `src/components/pitchviz/p0-coverage-probe.ts` | 146 | `75942cd0e2008f228e05032a1e3b0b37b245080e1e5ceb8eb3e4f3351054dfc5` |
| 31 | `src/components/pitchviz/p0-jitter-probe.ts` | 263 | `8dc0a1be989b9130b0f99fd601a822e6e070cade9bfb5cc7284463e97553553c` |
| 32 | `src/components/pitchviz/r43-diagnostics.ts` | 250 | `8275a0871b08ebd4839f61f0671072f1a9e91b8d4f637af60e0a4339932e7375` |
| 33 | `src/components/pitchviz/reference-line-feed.ts` | 177 | `28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820` |
| 34 | `src/components/pitchviz/session-viewport.ts` | 126 | `a6013bc5ea710429eec8b9691ecfdba8b756fe95e4fb12ce80053545d1659af8` |
| 35 | `src/components/pitchviz/uncertainty-lod.ts` | 264 | `9590754603f4ff754bdacf4720f49d817cef34fc8df990490c052ab6eaac8e0f` |
| 36 | `src/components/pitchviz/useLivePitchFeed.ts` | 583 | `c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14` |
| 37 | `src/components/pitchviz/value-witness.ts` | 185 | `8bbac0fa83a7d2fda24d96000d48a798cb96e84ba71934e3e786271080d3667d` |
| 38 | `src/sandbox702/PitchVizBridge.tsx` | 498 | `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b` |
| 39 | `src/sandbox702/pitch/LatencyModel.ts` | 88 | `c690f1a4ecb574d71033853b6b3b42cc609872edb1040a26d09d1a271d708477` |
| 40 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | 677 | `7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5` |
| 41 | `src/sandbox702/pitch/RefTrack.ts` | 97 | `df4a4992323656713218bea53d30359aa1b9d0d2adb25e2762ddd174dbfd9260` |
| 42 | `src/sandbox702/pitch/analyze-log.ts` | 164 | `2bd3f4a63197208d8d81b05954dd7538189be942de228c539c6726874613cfd5` |
| 43 | `src/sandbox702/pitch/boundary-following.ts` | 188 | `8881c914e2e02288d332b8a36013f435b05eb13b7edceab37328167252124fdb` |
| 44 | `src/sandbox702/pitch/card-params.ts` | 264 | `1dad2f11f7722db6d1149fb1f63b7ee15df3c5ef162adfd1fbb03ab221d84f1b` |
| 45 | `src/sandbox702/pitch/card-source.ts` | 61 | `aa5fa40beb7c92756d12fe5dc5fac5c2068e51489d2115206fedcd716c1b755c` |
| 46 | `src/sandbox702/pitch/clock-domain.ts` | 201 | `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347` |
| 47 | `src/sandbox702/pitch/config.ts` | 39 | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` |
| 48 | `src/sandbox702/pitch/context.ts` | 39 | `b0fd5f9e0c206abf4e59e6a39c2d4e8d3947d6e3add15ac727ffe34dfe5ef0db` |
| 49 | `src/sandbox702/pitch/createPitchEngine.ts` | 20 | `5942f0f2c838fb7bba1bc89cf004226d198d48ae911ee7f79fcafdc07e6679f7` |
| 50 | `src/sandbox702/pitch/decision-gate.ts` | 128 | `6ca021205e75ea8e360e062d3bf9912bc88637fedcc07781c7b3606de255db9c` |
| 51 | `src/sandbox702/pitch/dip-select.ts` | 146 | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` |
| 52 | `src/sandbox702/pitch/granularity.ts` | 199 | `fd502187e88e9c666e574830599c3d4b2d08f74c276fd59e2dd3e5a7e5533e30` |
| 53 | `src/sandbox702/pitch/graph-components.ts` | 89 | `84e77bf4fdff3a07e3e1919a27da468572d7257f1409b045a6606115da4cd767` |
| 54 | `src/sandbox702/pitch/hit-signal.ts` | 306 | `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918` |
| 55 | `src/sandbox702/pitch/live-clock.ts` | 227 | `fa00afe0063fbfcab783fb34a84497e1c55076c93ed2a1ac40fbb08f41f87d20` |
| 56 | `src/sandbox702/pitch/loopback-calibration.ts` | 170 | `8ededb9bb3a9df75b54a36647335ca6ecedea0e00dc826dce20a58cc0a809b8d` |
| 57 | `src/sandbox702/pitch/metrics.ts` | 94 | `5ecdeb314126ecaa034cbfd650e42e18d134db3940ca010374a905bca5bddb16` |
| 58 | `src/sandbox702/pitch/miss-decomposition.ts` | 191 | `de9b19358b4a08654080a344eac28ca4d844db7e481c7a2ddf4707c8b50e5354` |
| 59 | `src/sandbox702/pitch/note-score.ts` | 191 | `157aaa85396de53dddcada3c1a7b2adfb820e54754ebd17329063b7e643df7c3` |
| 60 | `src/sandbox702/pitch/octave-evidence.ts` | 202 | `11e915f4567efecb578c9661d6b48e0d27ae4046ea5bdc79890cf398645e0e83` |
| 61 | `src/sandbox702/pitch/odd-comb.ts` | 253 | `01cd0c0fe436ba44d1263505bcc4091f0a1fc1ead99436669068bcb284b557b7` |
| 62 | `src/sandbox702/pitch/pass-digest.ts` | 55 | `97e87e94ab6563a2db3882b26d0e0c43d3467a31cc430770951e89cc09fd616d` |
| 63 | `src/sandbox702/pitch/pcm-capture.processor.js` | 47 | `7d5a0117c20ab9422a101258d8d54cef9bb16fbc9528a9acebc6287c01dff8ef` |
| 64 | `src/sandbox702/pitch/period-gain.ts` | 106 | `016017b9d178c83e497f659a9258c2ef8f41f3c12dcdac5074b10ecd1e6dae4c` |
| 65 | `src/sandbox702/pitch/pitch-core-v2.ts` | 292 | `21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb` |
| 66 | `src/sandbox702/pitch/pitchviz.ts` | 372 | `60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf` |
| 67 | `src/sandbox702/pitch/r1-live-dump.ts` | 140 | `d8a9d9e110599254441d542d0b4f0373acb2fbab4d3a6159c54cf6322416f7cf` |
| 68 | `src/sandbox702/pitch/r3-live-cadence.ts` | 11 | `a2344eb88ebf63c38da9201e7cec6a757086957d4c5d6271cc52045d33cd3b47` |
| 69 | `src/sandbox702/pitch/ref-boundary-evidence.ts` | 192 | `e80ac765409fa56cc2adf86be58b8a976f9efd7215130455b61f8c9a9ba2012c` |
| 70 | `src/sandbox702/pitch/ref-period-probe.ts` | 153 | `46a9810a283ec58210e87085297bd81ab2bd810b5a7bbda18c3d6014d2cf6042` |
| 71 | `src/sandbox702/pitch/reference-line.ts` | 191 | `55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4` |
| 72 | `src/sandbox702/pitch/run-populations.ts` | 176 | `d0115b436f6f0255d7ebec310511323ea93b6ba33542b4dbe755b0763d30ab91` |
| 73 | `src/sandbox702/pitch/source-gate.ts` | 81 | `ecc574fc37f6d64ddd14d4d52e191181c5637e3584946e2f204045bb8ee47da6` |
| 74 | `src/sandbox702/pitch/spectral-curvature.ts` | 117 | `827e47597f1f1022b376b474a88880739cbae2378c6ea52afd5caa48da63166f` |
| 75 | `src/sandbox702/pitch/subharmonic-lift.ts` | 264 | `ebf865131ef65cddf44256dda510904ba383dce11e83963ab10e0beb5635a5fc` |
| 76 | `src/sandbox702/pitch/types.ts` | 119 | `d9466987d9801338687dcd8e6b23693210f72f6bf69d2a1914661e6a870a1536` |
| 77 | `src/sandbox702/pitch/verdict-adapter.ts` | 12 | `8b48500f596970673781595f47c74e700d9def69f44415b580c5c191d43c65a5` |
| 78 | `src/sandbox702/pitch/window-v2.ts` | 112 | `2c8667d6c56fe1f6c1f79e77455c1a9ced9b8eef107f9fa3d10664ce845c3cf4` |
| 79 | `src/sandbox702/pitch/yin-core.ts` | 67 | `1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc` |
| 80 | `src/sandbox702/pitchline/LineV2Layer.tsx` | 1133 | `0a77a23f9f53b949327776b2886f6c47add5b773b09ac441d1668663d3cb7795` |
| 81 | `src/sandbox702/pitchline/ab-variant.ts` | 22 | `a82ef5d42f4604d1cf9813723e1eeb863980c68724fd65dd2a02986d13781f24` |
| 82 | `src/sandbox702/pitchline/bth-probe-fixture.ts` | 378 | `34d903fdeb3c230dc28b1872139e3276fbce976dbf9ed8867895a1c34e7f7026` |
| 83 | `src/sandbox702/pitchline/buildContour.ts` | 168 | `6aad1aac756d01227d6acb11c9b005061f0327560131b549128bcccff249ee46` |
| 84 | `src/sandbox702/pitchline/contract.ts` | 145 | `e5b1beb03361c9245a0bd56a96c7ed2190d0d6d3ed220f33153b0a0721aef696` |
| 85 | `src/sandbox702/pitchline/curve-paths.ts` | 43 | `d8871552df194656e07efcdee6fc551019446d8dbc6778921e7706b202ca563d` |
| 86 | `src/sandbox702/pitchline/dev-diagnostics.ts` | 61 | `c10df69cd7093f7a930ceee6e3b62793eadef91dcf85e0b0ffdbbcbe2aeec937` |
| 87 | `src/sandbox702/pitchline/editSet.ts` | 98 | `aaa135aba209ae6a576b4403945e7a3ffb4125a043ef2f548da2460e51a4ddb7` |
| 88 | `src/sandbox702/pitchline/envelope.ts` | 74 | `126a98b2e6de66bc50fdce96dc1e1df0a4334a79ac97bcc237608bf7acb668bf` |
| 89 | `src/sandbox702/pitchline/f1-diag.ts` | 174 | `fad9be42838bb7d09291ed75f6ef447c50096193e5065958e90be3d411638677` |
| 90 | `src/sandbox702/pitchline/f1-persistent-cache.ts` | 180 | `5eb4228111ddc384f00eeb6989facc34eb88106a55466ae49c8fe92d01c92b9b` |
| 91 | `src/sandbox702/pitchline/f1-precompute.service.ts` | 272 | `b01a2a2c31bbe9c3f033bed2a9055f2027e2f5a4e8136897973ce6680938a446` |
| 92 | `src/sandbox702/pitchline/f1-source.ts` | 193 | `76a67a6bc29437d726f84bc0a7e2fb53578e7c78ee49305209c6d67b9349890a` |
| 93 | `src/sandbox702/pitchline/hopCost.ts` | 127 | `946794a4a8daa37b4089959a4b3f56cf1b55d98ad1e28e9a936cdf53bd0fdf3d` |
| 94 | `src/sandbox702/pitchline/matchNotes.ts` | 128 | `0514d1aefc7c673ac8a5b53f0f1d04cf0abb43307d69a3eff99c9e6200778d52` |
| 95 | `src/sandbox702/pitchline/metrics.ts` | 175 | `3b7b73074b5889d6bf7a1eb66476110ba28e3354d30813788ef43a2376fffdca` |
| 96 | `src/sandbox702/pitchline/noteOps.ts` | 96 | `441edbf6be5bd34aa0f4185081b506ccf6e13b47669b2c971484fc74d03935b5` |
| 97 | `src/sandbox702/pitchline/operators.ts` | 145 | `e9d4652e757736739f2f95f9c94b96148155fc2dc9f5dfffd6adfadb124e7317` |
| 98 | `src/sandbox702/pitchline/perf-probe.ts` | 260 | `c5697321e4fd9f2ec21282044ed1b7e71c309bf3d32a14e8d9b7e154a402dcc7` |
| 99 | `src/sandbox702/pitchline/r2.ts` | 157 | `b0e757cbe76ed80280cae90d0c24d5071eaf931ddd9db883baf60d10130f4004` |
| 100 | `src/sandbox702/pitchline/smoothing.ts` | 46 | `19078f72faad56ff597a332a17a5c7d0438aa3446d971451dd7f215261751fcd` |
| 101 | `src/sandbox702/upcoming-notes.ts` | 966 | `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` |
| 102 | `src/stores/pitch.store.ts` | 159 | `5cef26b6139fb7e4f519eb7ef4878f7380b93880d7612daf60c2c30ddf916805` |
| 103 | `src/stores/pitchViz.store.ts` | 198 | `c9c779769be2f8341152c4f23bd210998532ead1b381ae6b4f8b41bcc3b807e1` |

---

## ERRATA (REV01) · применение E1–E5

**Provenance:** базовый документ `PITCHLINE-SOURCE-INVENTORY-2026-12-14.md` SHA-256 `e3ca11f5f03c8125f4df80e58ff2bf1fa08926c078c5bd804350d17b46cee705` остаётся неизменным и считается базовой версией, которую ревьюил 702_1. Этот файл — REV01.

| ID | Замечание 702_1 | Статус в REV01 | Что изменено |
|---|---|---|---|
| E1 | Annex A ложно заявил, что REV01 возвращён; `43299de0…` — базовый пакет, не REV01 | **FIXED** | Annex A: базовый SHA помечен как BASE/provenance; REV01 = настоящий документ; `REV01: NOT-DELIVERED` было верно на момент ревью |
| E2 | Цветовой контракт снова `OPEN-OWNER` | **FIXED** | §7 п.9: `OWNER-COLOR RESOLVED` (blue=Reference, orange=user/mic/rehearsal); `OWNER-GEOM RESOLVED` (one-area default, split only explicit); P3 deferred for implementation only; implementation GO not granted. Код сейчас обратный — это регрессия, не открытый вопрос |
| E3 | Голые имена файлов без точных `file:line` | **FIXED** | §2: добавлены `pitch-core-v2.ts:64`, `octave-consistency.ts:72`, `f1-precompute.service.ts:53`, `buildContour.ts:82`, `matchNotes.ts:64`, `smoothing.ts:26`, `oct-fragment-classifier.ts:6,70`, `subharmonic-lift.ts:85,141` |
| E4 | Closure смешивает runtime core с диагностикой/фикстурами | **FIXED** | §2a: `61 RUNTIME-REQUIRED · 27 DIAGNOSTIC/TEST ONLY · 15 UNCERTAIN`; audit set (103) и bootable set разведены; bootable set не сертифицируется без атрибуции `App.tsx`/`main.tsx` и гейта |
| E5 | «Исключить R2/thresholds/F1 version» нельзя понимать как вырезание констант | **FIXED** | §5: уточнено — без ОТДЕЛЬНЫХ правок и новых решений; константы из копируемых исходников НЕ вырезать |

**Что не изменилось:** Приложение A (103 файла, SHA), триаж 453, карта веток, разделение detector/contour/source-selection/jitter, а также `storeIsPlaying`/now и `voicePanelModel` отдельно друг от друга.

**Границы:** документ только. Агенты, 006, Chain A/B, GO1, Layer 0/T3.3, Astra не запускались; код, конфиг, Git и frozen-зоны не менялись; ветка не создавалась, коммитов и пушей нет.
