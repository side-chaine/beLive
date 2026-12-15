# 006-PITCHLINE-TEST-MATRIX-v0.1

**Дата:** 2026-12-14 · **Версия:** v0.1 · **Вход:** CR-01 report (`team-m/reports/controlled-run-2026-12-14/CONTROLLED-RUN-01-REPORT-2026-12-14.md`, SHA `744f3ad4…`)
**Правило:** маленький повторяемый набор, который ловит реальные регрессии. Никакого гигантского сьюита.

```text
CR-01 baseline: PASS 4 · PARTIAL 3 · FAIL 0 · NOT-REACHABLE 2
```

---

## 1. Сценарии v0.1

### T01 · launch

| Field | Value |
|---|---|
| Goal | приложение загружается в isolated-профиле и доходит до рабочей сцены |
| Precondition | dev-стенд `http://localhost:3000/beLive/`, трек не обязателен |
| Steps | navigate → дождаться загрузки → «Пропустить» при Welcome |
| Expected | title `beLive — вокальная студия…`, URL `:3000/beLive/`, нет unhandled errors |
| Criterion | `PASS` если сцена смонтирована; `FAIL` если краш/белый экран; `NOT-REACHABLE` если стенд мёртв |
| Evidence | screenshot, DOM state, console |
| CR-01 | PASS |

### T03 · transport play / pause / resume

| Field | Value |
|---|---|
| Goal | транспорт корректно играет, стоит на паузе и продолжает |
| Precondition | трек загружен, Репетиция |
| Steps | Play → замер 1.5 s → Pause → замер 1 s → Resume → замер |
| Expected | play: Δpos ≈ Δwall (±10 %); pause: Δpos = 0; resume: позиция растёт от паузной |
| Criterion | PASS если все три части числами; PARTIAL если часть не измерена |
| Evidence | `transport.currentTime` до/после, состояние, console |
| CR-01 | PASS (1.885→3.388 за 1.5 s; пауза 3.427→3.427; resume 4.616) |

### T03 · rate observation

| Field | Value |
|---|---|
| Goal | наблюдать, следует ли воспроизведение за темпом |
| Precondition | доступный контрол темпа |
| Expected | `Δtransport/Δwall ≈ rate` |
| Criterion | PASS если отношение измерено; PARTIAL если только подпись UI; NOT-REACHABLE если контрол недоступен (в Phase 0D `#bpm-*` был layout 0×0) |
| Evidence | подпись темпа, transport vs wall |
| CR-01 | PARTIAL (подпись 105 %, факт не измерен) |

### T07 · compact Reference visibility

| Field | Value |
|---|---|
| Goal | определить, видим ли Reference в компактном PitchLine и почему |
| Precondition | `?s702Test=1` sandbox; трек без vocals допустим |
| Structural | `presentationMode`, `hasF1`, source selection, visibility state |
| Visual | пиксели Reference на скриншоте |
| Criterion | PASS если structural и visual согласованы и Reference видим там, где clean-mode не скрывает; PARTIAL если один слой; INCONCLUSIVE если причина не локализована; NOT-REACHABLE если сцена не монтируется |
| Evidence | DOM/state JSON + screenshot |
| CR-01 | PARTIAL (`reference-only`, `hasF1=false`, синие пиксели не видны из-за clean-режима) |

### T07 · Fullscreen

| Field | Value |
|---|---|
| Goal | Fullscreen следует тому же presentationMode и корректно открывается/закрывается |
| Precondition | T07 compact выполнен |
| Expected | тот же `presentationMode`; `⛶` открывает, `✕` закрывает |
| Criterion | PASS если mode совпадает и закрытие работает; PARTIAL если только открытие |
| Evidence | screenshot до/после, state |
| CR-01 | PARTIAL (открылся/закрылся, mode тот же) |

### T08 · explicit-error terminal behavior

| Field | Value |
|---|---|
| Goal | битый explicit-источник (`?pvizSrc`) не оставляет старый Reference |
| Precondition | был валидный explicit payload, затем битый |
| Expected | `presentationMode='empty'`, `explicitPayload=null`, старых данных нет |
| Criterion | PASS если payload очищен и режим empty; FAIL если старый Reference остаётся |
| Evidence | state до/после, screenshot |
| CR-01 | PASS |

---

## 2. NOT-REACHABLE условия

| Сценарий | Почему не выполним сейчас | Что снимет блок |
|---|---|---|
| mic-зависимые (silence→attack, disconnect/reconnect, user contour) | `permission-denied` в headless | разрешённый микрофон / fake-audio device (OWNER GO) |
| vocals / F1 accuracy | нет vocals-стема в загруженном треке | трек с vocals stem (референсы есть в `Desktop\Референсы`) + GO |
| seek | в CR-01 у инструментального трека `blocks=0`, отдельного контрола нет; в других условиях блоки есть | трек с TrackMap-блоками + GO |
| split visual | voice не ready без микрофона; вторая полоса не создаётся | mic + `?pvizSplit` под GO |
| mini Billy | компонент не найден | наличие компонента + GO |
| rate fact | контрол темпа недоступен (0×0) в наблюдаемых условиях | доступный контрол + GO |

---

## 3. Запрещённые входы (во всех сценариях)

```text
микрофон (запись) · ?r3=1 · ?s702PitchV2=1 · ?pvizRaw · T3.3 · A/B · GO1 · Astra ·
правки кода/конфига/Git · production/R2/FROZEN/engine-v3 · внешняя передача диагностики
```

Разрешённые диагностические флаги — только реально существующие (инвентаризация в consolidated program §3.2), и только если явно названы в GO шага.
