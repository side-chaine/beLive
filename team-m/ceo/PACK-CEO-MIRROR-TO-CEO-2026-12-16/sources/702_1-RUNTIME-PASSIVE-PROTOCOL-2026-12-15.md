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
