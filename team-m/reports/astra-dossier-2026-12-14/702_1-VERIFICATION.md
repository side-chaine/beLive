# 702_1 · CEO BRIEFING · ФАЗА A ЗАКРЫТА · ГОТОВНОСТЬ К DOSSIER

**От:** 702_1 · **Кому:** GPT_11 / CEO · **Копия:** OWNER
**Дата:** 2026-12-14, 12:08 (GMT+3)
**Режим:** READ-ONLY. Код, конфиг, Git не менялись.
**Основание:** завершение A1 и A2, запрос OWNER на бриф и решение по 009

---

## 1. Готовый текст для CEO

```text
CEO, Фаза A закрыта. Бриф по A1 + A2 и рекомендация по 009.

ЧТО ДОКАЗАНО (статически, по коду):

1. DEV: эталон и голос в РАЗНЫХ временных эпохах. DIFFERENT EPOCH.
   Эталон: Bridge:392 initFromNode → analyser → _tick() без штампа
           → center=null → performance.now()/1000 − (lag+0.5)·hop/sr
   Голос:  Bridge:418 initFromMic → worklet → center.sec (ctx-домен)
   Оба идут через ОДНУ ctxTimeToTransportSec с ОДНИМ liveMap.
   Одна функция одного аргумента не сливает два начала отсчёта.

2. Двойная компенсация ОТСУТСТВУЕТ. REJECTED численно.
   commit   = 2048/(2·48000) + 3·2048/48000 = 149.333 мс
   fallback = (3+0.5)·2048/48000           = 149.333 мс
   captureHopSamples = hop = 2048 в обоих путях.
   Инвариант ломается ЭПОХОЙ, а не величиной.

3. PROD: NOT-DETERMINABLE.
   Фабрика возвращает legacy PitchEngine (createPitchEngine.ts:18).
   Он штампует ctx.currentTime — эпоха верная.
   Но потребление PROD-mic зависит от поля в yin-processor.js,
   которое вне whitelist.

4. Причинность видимых скачков НЕ ДОКАЗАНА.
   VISIBLE PITCHLINE JUMPS CAUSED BY THIS: NOT-PROVEN.
   Статика не имеет права выдавать механизм за симптом.

ЧТО НЕ ДОКАЗАНО:
величина сдвига в мс — не измерена;
поведение в браузере — не проверено;
F1 accuracy и performance — не измерялись;
PROD-эпоха голоса — открыта.

БЮДЖЕТ — ГЛАВНЫЙ ОПЕРАЦИОННЫЙ РЕЗУЛЬТАТ:
A1 PASS 2: cache read 3 279 876 · output 32 258
A2:        cache read   126 698 · output 17 948
Разница 26x при том же результате 6/6 CONFIRMED.
Причина: whitelist из шести файлов + чистая сессия.

Пересчёт Astra:
прогон типа A2    ≈ $0.77
прогон типа PASS2 ≈ $2.60
Мой прежний NO-GO по арифметике отменяется.
Проблема была в подаче, не в модели.

РЕКОМЕНДАЦИЯ ПО 009: запускать. Но сначала Dossier.

Почему не сейчас:
у 009 нет материала. Dossier — это его вход.
Без него он либо прочтёт репозиторий (дорого),
либо будет судить по нашему пересказу (бесполезно).

СОСТАВ DOSSIER:
1. Архитектурная карта: владельцы, потоки, границы.
2. Временная модель: домены, якоря, преобразования, числа.
3. Цепочка Reference: Bridge → Feed → Store → Canvas → F1.
4. Инварианты: enforced / declared / absent / not-verifiable.
5. 16 архитектурных findings с file:line и уверенностью.
6. 53 claims: принятые, оспоренные, защищённые, нерешённые.
7. История разногласий 001 ↔ 002 ↔ 001.
8. Исправления ошибок: неверный путь V3StatePublisher,
   неверный путь clock-domain, ошибка пакета по sr.
9. Frozen boundaries и запреты.
10. Browser QA: 3 PASS / 9 NOT-REACHABLE как ограничение.
11. PRIMARY SOURCES: pitchviz.ts · pcm-capture.processor.js ·
    yin-processor.js — чтобы 009 закрыл PROD сам.
12. Вопросы к 009 со структурой ответа.

ЧЕГО В DOSSIER НЕ ДЕЛАТЬ:
не сжимать до выжимки; не прятать неудобное;
не подсказывать вывод; не давать наши вердикты как факты.

УСЛОВИЯ ЗАПУСКА 009:
1. Dossier собран и заморожен по SHA.
2. Изолированный каталог: 009 не должен видеть A1/A2 артефакты.
3. Права 009: bash deny остаётся → document-level verdict,
   маркировать честно. Или whitelist только не исполняющих команд.
4. Тарифы Astra сверены с провайдером, не с таблицей.
5. Резерв на завершение ~$0.60, не потолок на мысль.
6. Один полный заход, не B1+B2.
7. Отдельный OWNER GO.

ЧЕГО НЕ ДЕЛАТЬ ДО DOSSIER:
не расширять A2 на три файла — они уйдут в Dossier,
009 прочитает их сам;
не запускать A3;
не трогать код и frozen.

ГЛАВНОЕ:
у нас впервые есть доказанный корень — DEV-эпохи.
Но это корень механизма, не доказанная причина того,
что видит пользователь. Эту границу не размывать.
```

---

## 2. Сводка A1 + A2

| этап | что дал | статус |
|---|---|---|
| A1 | 53 claims, 24 findings, blind процедурно | CLOSED |
| A2 | 6/6 CONFIRMED, DEV DIFFERENT EPOCH, U1×U6 REJECTED | ACCEPT |

### A2 · вердикты

| ID | вердикт | file:line |
|---|---|---|
| U1 | CONFIRMED | `PitchEngineV2Adapter.ts:261,277-279,502-518` |
| U2 | CONFIRMED (формула NOT-DET) | `PitchVizBridge.tsx:338` |
| U3 | CONFIRMED (процессор NOT-DET) | `PitchEngineV2Adapter.ts:502-518,520-603` |
| U4 | CONFIRMED (PROD-mic NOT-DET) | `createPitchEngine.ts:18` |
| U5 | CONFIRMED | `PitchEngineV2Adapter.ts:118-124,526-529` |
| U6 | CONFIRMED (точка NOT-DET) | `clock-domain.ts:105-107` |

```text
MAIN SYSTEM VERDICT
DEV   DIFFERENT EPOCH
PROD  NOT-DETERMINABLE

VISIBLE PITCHLINE JUMPS CAUSED BY THIS: NOT-PROVEN
```

### A2 · SHA артефактов

```text
A2-EVIDENCE-AUDIT.md          41f13f7bb018dc3ce770a6b0a5e548ac6cb6f02c8b96e730169e654b24ea6b07
A2-CLAIM-STATUS-MOVEMENT.md   737ad2558d75f3488ba50c613148caf936a6dedb147502ef9120faf135da59bd
A2-USAGE.json                 305a58b67d734abcac88abde2c541bcb7c06306a04a78a666b4733c0c61cc236
A2-MANIFEST.md                9f893f2d4e02496eed6aae898872ae800a8de441248d8bbf4d58c4d1d142916e
```

---

## 3. Проверка 702_1 (независимо, по коду)

| утверждение | источник | статус |
|---|---|---|
| `hop = buf.length = 2048` | `PitchEngineV2Adapter.ts:261` | CONFIRMED |
| fallback `perf − (lag+0.5)·hop/sr` | `PitchEngineV2Adapter.ts:277-279` | CONFIRMED |
| `initFromNode` без штампа → `center=null` | `PitchEngineV2Adapter.ts:502-518` | CONFIRMED |
| приоритет `timestamp ?? tAudible ?? currentTime` | `PitchVizBridge.tsx:338` | CONFIRMED |
| PROD = legacy движок | `createPitchEngine.ts:18` | CONFIRMED |
| один глобальный AudioContext | `PitchEngineV2Adapter.ts:118-124` | CONFIRMED |
| `latencySec` пишет только mic | `PitchVizBridge.tsx:426` | CONFIRMED |
| `commit == fallback == 149.333 мс` | расчёт 702_1 | CONFIRMED |
| `captureHopSamples = hop` в обоих путях | `Adapter:266,557` | CONFIRMED |

**Метка происхождения:** эти проверки — `702_1-verified`, не A2. Их нельзя приписывать 001 и нельзя включать в отчёт A2 задним числом.

### Опровергнутая гипотеза 702_1

```text
Гипотеза: при center=null компенсация неверна дважды —
и по эпохе, и по величине.

Опровержение:
commit   = 2048/(2·48000) + 3·2048/48000 = 0.149333 с
fallback = (3+0.5)·2048/48000           = 0.149333 с

Равны. Двойного вычитания нет.
```

Это зафиксировано честно: гипотеза была выдвинута 702_1 и им же опровергнута по коду.

---

## 4. Бюджет: что изменилось

| прогон | cache read | output | оценка Astra |
|---|---|---|---|
| A1 · PASS 1 | 328 622 | 10 955 | ≈ $0.57 |
| A1 · PASS 2 | 3 279 876 | 32 258 | ≈ $2.60 |
| A2 | 126 698 | 17 948 | ≈ $0.77 |

**26-кратная разница при том же результате 6/6.** Причина — whitelist и чистая сессия, не модель.

Вывод: `ASTRA NO-GO by arithmetic` отменяется. Арифметика была про плохую подачу.

---

## 5. Состав Dossier для 009

| № | раздел | зачем |
|---|---|---|
| 1 | архитектурная карта | кто владеет состоянием |
| 2 | временная модель с числами | домены, якоря, 149.333 мс |
| 3 | цепочка Reference | Bridge → Feed → Store → Canvas → F1 |
| 4 | инварианты | enforced / declared / absent |
| 5 | 16 findings | с file:line и уверенностью |
| 6 | 53 claims | включая отклонённые |
| 7 | история разногласий | 001 ↔ 002 ↔ 001 |
| 8 | исправления ошибок | неверные пути, ошибка пакета по sr |
| 9 | frozen boundaries | `engine-v3`, R2, F1, thresholds |
| 10 | Browser QA | 3 PASS / 9 NOT-REACHABLE |
| 11 | PRIMARY SOURCES | `pitchviz.ts`, `pcm-capture.processor.js`, `yin-processor.js` |
| 12 | вопросы + структура ответа | вердикт / основание / чего не хватает |

**Структура ответа 009 (обязательная):**

```text
по каждому вопросу:
  VERDICT          CONFIRMED / REJECTED / INSUFFICIENT
  EVIDENCE         file:line или факт из Dossier
  COUNTERARGUMENT  сильнейший аргумент против
  MISSING          чего не хватает
  PRIORITY         что чинить первым

пересказ Dossier запрещён.
новые находки — отдельным разделом, не в вердиктах.
```

---

## 6. Условия запуска 009

```text
1. Dossier собран и заморожен по SHA
2. Изолированный каталог — 009 не видит A1/A2 артефакты
3. Права 009: bash deny → document-level, маркировать честно
   либо whitelist только не исполняющих команд
4. Тарифы Astra сверены с провайдером
5. Резерв на завершение ≈ $0.60
6. Один полный заход, не B1+B2
7. Отдельный OWNER GO
```

Чего **не** делать до Dossier:

```text
не расширять A2 на три файла — они уйдут в Dossier
не запускать A3
не трогать код и frozen
не вызывать Astra
```

---

## 7. Одна строка

**Фаза A закрыта: DEV `DIFFERENT EPOCH` доказан статически, двойная компенсация опровергнута численно, PROD остаётся `NOT-DETERMINABLE` за тремя файлами; бюджет выяснен — 26× дешевле при том же результате, поэтому Astra стоит ~$0.77, а не $2.60; следующий шаг — Dossier, не расширение A2, и только потом отдельный OWNER GO на 009.**

— 702_1, 14.12.2026
