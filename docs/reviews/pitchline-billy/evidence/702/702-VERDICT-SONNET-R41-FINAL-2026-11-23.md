# 702 · verdict по Sonnet-final R4.1 · 2026-11-23

## 1. Вход

```text
SONNET-TO-702-R41-FINAL-2026-11-23.zip
SHA256 f8b23c4b871490ad0e5dc4bc875bba9f00eaad5d88992a91db3b6bcd70cf5236
15,998 bytes · testzip None · MANIFEST.sha256 6/6
```

Внутри: `SONNET-R41-REVIEW.md`, `repro/t12-r41-on-payloads.mts`, `repro/t13-r41-segments-hash-solo.mts`, `repro/cp41.mts`, `repro/cr41.mts`, `README-REPRO-R41.md`, manifest.

## 2. Machine check 702

Прогнал `t12` и `t13` на реальных payload-ах из `SONNET-STAGE-2026-11-22/repo-public-Json/Json/` и `repo-src/.../core.ts`. **Все находки B1–B6 подтвердились [ЗАПУСК], без поправок.**

### B1 · residue default не равен прод-поведению

```text
BTH:      residue 350  → R4.1 DASHED 350  (core рвёт линию)
Crawling: residue 1048 → R4.1 DASHED 1048 (core рвёт линию)
residueRender 'line' == 'dashed' (все residue unconfirmed=true)
'band' → GREY_BAND 350 / 1048
```

`line` — no-op, заявлений G5 о «текущем поведении» не соответствует. Crawling: 1048/4379 = **23.9 % inLine**.

### B2 · drawnVisible снова ≠ stroked

```text
BTH:      inLine 4215 · singleton (не рисуется) 265 · stroked 3950 · core dots 76
Crawling: inLine 4379 · singleton 529            · stroked 3850 · core dots 227
```

### B3 · hopSec константа

```text
BTH decimate ×3: inLine 1398 · stroked 0 · NO_DATA bands 2814
Crawling ×3:     inLine 1460 · stroked 0 · NO_DATA bands 2999
```

### B4 · contentHash слеп

```text
contentHash equal for different unconfirmed/vetoReason/acoustic: true
render states equal: false
```

### B5 · soloVerdict — 5 дыр

```text
exp all-DASHED + observed solid-only  → PASS   (должен FAIL)
exp.band=0 + лишний grey 9999px       → PASS   (должен FAIL)
empty + NO_DATA band                  → FAIL   (должен PASS_EMPTY)
exp.gap=10 + gapPx=0                  → PASS   (exp.gap не используется)
coverage=0 + line expected            → WAIT   (как и заявлено)
```

`runXRanges` наследует F2 (берёт `pts[0].state`).

### B6 · coverage definition drift

```text
S0(prod) vs R4.1 coverageReason: BTH 399 · Crawling 1138
coverage-passed: BTH прод 4191 → R4.1 3792 · Crawling 4205 → 3067
пример: unconfirmed=true, conf=0.483 / 0.463, vetoReason=residue
```

### Прочее

```text
F2: BTH 152 mixed segs / 320 точек (7.6%) · Crawling 276 / 1022 (23.3%)
rms-only: quiet→silence BTH 194 · Crawling 405
реальные acoustic: BTH 1361/2233/576/4274 · Crawling 1270/2747/498/4484
реальные render: BTH SOLID 3792 DASHED 423 GREY 635 GAP 3594
                 Crawling SOLID 3067 DASHED 1312 GREY 603 GAP 4017
vitest Гвен 8/8 · tsc strict+noUnused 4 ошибки (= F1)
F4: partition.ts / render.ts совпадают с манифестом после rstrip+"\n";
    test.ts не совпадает ни в одном варианте — нужен оригинал
```

## 3. Verdict 702

**Ревью Sonnet-final принято полностью.** Архитектура R4.1 (partition + два реестра + три хэша) остаётся направлением, но **materialize в Area 2 блокируется** до правок 1–8.

Принято без оговорок:

```text
F1 — по версии Соннета: убрать неиспользуемые импорты/параметры, НЕ удалять
     acousticClassOf / expectationFrom / runXRanges (они нужны E8/E10/solo)
F2 — flush на смене renderState + стыковая точка
F3 — под ?s702 никакого fillText('нет данных'), только полоса/hover
F4 — артефакт вставки; просить оригинал test.ts или перевыпуск манифеста
B1 — default residue = паритет с продом; смена только по слову Никиты; G5 переименовать
B2 — singleton → dot как в core, либо честный drawnVisible
B3 — hopSec из данных (медиана dt / meta), не 1024/sr
B4 — contentHash по всем входам партиции
B5 — SoloExpectation{SOLID,DASHED,band,noData,gap}, двусторонние проверки,
     отдельный hue NO_DATA, runXRanges после F2
B6 — вернуть прод-правило S0 для coverage; unconfirmed оставить только в render
```

Отдельно зафиксировано:

- **Тест Гвен не про реальные данные**: её `GREY 975 / DASHED 83` — синтетика; реальный BTH `GREY 635 / DASHED 423`. Тест зелёный и при этом неверно моделирует residue.
- **Инвариант тавтологичен**: истинен по построению, ничего не ловит. Нужен паритет с `core.splitSegments` и пиксельный кросс-чек.
- `voiced-f0-null` = 0 кадров в обоих payload-ах; `sh1Folded`/`a8Ineligible` в payload отсутствуют — wiring адаптера [НЕ ПРОВЕРЯЛ].
- NO_DATA на полных payload-ах = 0 полос; поведение проверено только синтетикой.

## 4. Решения, которые остаются за Никитой

```text
1. residue: разрыв (паритет с продом) / DASHED / полоса — 24 % линии на Crawling
2. SH1-допуск остатка ~100¢ — новый lock
3. GO на Area 2 — после правок 1–8 и Center gate
4. F7 полный coverage (_offlineFrames, замок useLivePitchFeed)
```

Моя рекомендация по residue: **default = паритет с продом (разрыв)**, потому что default обязан воспроизводить текущее поведение; полосу/dashed включать явным флагом после прослушивания. Recommendation по B6: вернуть прод-правило S0, `unconfirmed` увести в render — иначе все прошлые числа coverage несравнимы.

## 5. Остаётся у 702/902 (не блокеры R4.1)

```text
L1 public/Json/text_track_Linkin Park - From the Inside.json   — убрать из public
per-source clock (getOutputTimestamp / micCtx skew ~-700 мс)
монотонность ref после seek назад и resume
```

## 6. Файл

Этот verdict: `C:\Users\nikit\Downloads\702-VERDICT-SONNET-R41-FINAL-2026-11-23.md`.

Живой репо, замки, канон med7nc@1, прод и Area 2 не тронуты. Никакого кода не materialized.
