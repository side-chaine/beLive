# GWEN4 · PROGRESS · 03 · ФИКСТУРЫ

**Что это:** тела двух фикстур фазы Ф2c дословно, как их записал приёмщик, плюс мои замеры и порядок пересчёта.
**Правило:** считать по телу. Всё, что ниже написано словами, — вход; ответ получаете сами.

---

## 1. Как я записывал тела

Гвен4 не имеет доступа к диску: она отдаёт тела текстом в чат (`transport: chat-body-only`, `writtenBy: приёмщик`). Приёмщик сохраняет тело побуквенно и снимает SHA-256 с того, что записано.

Следствие, важное для вас: **SHA относится к той сериализации, которую записал приёмщик.** Если у вас тот же JSON с другими отступами или другим порядком ключей — SHA не совпадёт, и это не расхождение по существу. Сравнивайте по байтам только при одинаковой сериализации; иначе сравнивайте поля.

---

## 2. Замеры приёмщика

| Файл | Ревизия | Байт | SHA-256 |
|---|---|---|---|
| `GWEN4-F2C-MIXED-FIXTURE.json` | r1 | 5 642 | `737a31f7cc564f7febd107ee8b5d3892239559ec7bfe4b3dc5c3d349731955a9` |
| `GWEN4-F2C-MIXED-FIXTURE-r2.json` | r2 | 8 780 | `d332c023197dc7a424063ff7a49de7f873916b9434872e82dc49196b8a14cae3` |
| `GWEN4-F2C-MIXED-FIXTURE-r3.json` | r3 | 9 624 | `555c577061135f9c557838c8bc141e7ad6327257471dca556411dd2fbd59dcde` |
| `GWEN4-F2C-LRCLIB-PROBE.json` | r2 | 5 466 | `754a0eb89eda6f99d3395b686202125c2bd2ad75d051711942840044caf5cab5` |
| `GWEN4-F2C-LRCLIB-PROBE-r1.json` | r1 | 4 232 | `c1612c9f9796966bbf6e00d1697b2b23679bffd838cd9fe0f1e193c0ef0e98a5` |

Ниже — тела r3 и пробы r2, то есть текущие. Предыдущие ревизии оставлены на диске отдельными файлами и в пакет не включены.

---

## 3. Как пересчитать режимы

```python
def band(c):
    if c is None or c < 0.55: return 'low'
    if c < 0.8: return 'medium'
    return 'high'

def sync(l):
    if len(l['words']) > 0 and band(l['confidence']) != 'low': return 'word'
    return 'line' if (l['start'] is not None and l['end'] is not None) else 'none'
```

Ожидаемые режимы mixed r3: `word, line, line, none`. Пробы: `line, none`.

**Что здесь легко ошибить:** строка с `confidence 0.40` и заполненным таймингом даёт **line**, а не none. Свидетель none — только нулевой тайминг строки. Это была ошибка приёмщика в первой редакции брифа, исправлена erratum.

---

## 4. Как пересчитать offset и пробы

```python
delta = markers[0]['time'] - lines[0]['words'][0]['start']   # 20.877 − 20.107 = 0.770
# принимается, если |delta| <= 3; иначе offset = 0
# строки без words дают offset 0 по определению

# word-проба: queryTime = середина слова + offset
#   слово 0: (20.107+21.19)/2 + 0.770 = 21.4185  → живое слово 0
#   слово 1: (21.27+22.353)/2 + 0.770 = 22.5815  → живое слово 1
#   без вычета offset: 21.4185 попадает в слово 1, 22.5815 не попадает ни в одно

# units-проба: транспортное время внутри спана, offset НЕ вычитается
#   22.463 → строка 0 | 25.5 → строка 1 | 26.8455 → строка 1 | 32.005 → строка 2
#   при ошибочном вычете 0.770: 25.5 − 0.770 = 24.73 → строка 0, расхождение ловится
```

---

## 5. Тело: GWEN4-F2C-MIXED-FIXTURE-r3.json

```json
{
  "file": "GWEN4-F2C-MIXED-FIXTURE-r3.json",
  "revision": "r3",
  "kind": "mixed-sync-fixture",
  "phase": "Ф2c",
  "version": "2026-12-04",
  "assembledBy": "Гвен4",
  "writtenBy": "приёмщик",
  "contract": { "name": "GWEN4-F3-FIXTURE-CONTRACT.json", "revision": "r10" },
  "source": "ai-aligner",
  "sourceSha256": "25f9b460a3ae897b808d84da77b6c0f738f38ea9e87771341c86d4a155d4424a",
  "sourcePath": "research/artifacts/packA-real-alignment-mms-real.json",
  "fixtureSha256": null,
  "fixtureSha256Justification": "self-хеш в теле только null; тело r3 изменено полями units, хеш r2 к нему не относится; значение проставляет приёмщик после записи",
  "previousBodies": [
    { "name": "GWEN4-F2C-MIXED-FIXTURE.json", "revision": "r1", "bytes": 5642, "sha256": "737a31f7cc564f7febd107ee8b5d3892239559ec7bfe4b3dc5c3d349731955a9", "measuredBy": "702" },
    { "name": "GWEN4-F2C-MIXED-FIXTURE-r2.json", "revision": "r2", "bytes": 8780, "sha256": "d332c023197dc7a424063ff7a49de7f873916b9434872e82dc49196b8a14cae3", "measuredBy": "702" }
  ],
  "changedInR3": [
    "K28 — units-спаны: start / end вместо startMs / endMs, единица объявлена как s",
    "K27 — units.probes единый список, его читает предикат C-G6",
    "K30 — units.conversion помечен допущением",
    "K29 — имя файла и ревизия разведены"
  ],
  "provider": "mms_fa",
  "providerVersion": "torchaudio-2.7.0+cpu-MMS_FA",
  "mode": "anchored",
  "trackId": "stand-mixed-01",
  "trackIdNote": "идентификатор стенда; боевой trackId в переданном деривате отсутствует, не выдумываю",
  "audioSource": "vocal-stem",
  "lyricsHash": "fnv1a:SANITIZED",
  "markers": [
    { "lineIndex": 0, "time": 20.877, "kind": "VOC" }
  ],
  "markersNote": "delta = 20.877 − 20.107 = 0.770, |delta| ≤ 3, принимается; offsetPerLine [0.770, 0, 0, 0]. Маркер сконструирован для проверяемости C-G6, значение воспроизводит известный VOC-сдвиг Papercut",
  "units": {
    "clock": "transport",
    "unit": "s",
    "unitNote": "K28 — значения в секундах; полей с ms в имени нет",
    "conversion": {
      "value": "identity",
      "status": "допущение",
      "why": "транспортный сдвиг не задан и не замерен; равенство аудио-базы и транспорта принято для стенда"
    },
    "converter": "src/sandbox702/pitch/pitchviz.ts@unitsToTransport",
    "derivative": true,
    "provenance": "спаны построены из тех же чисел фикстура, границы не интерполированы; боевое наполнение Units.words остаётся открытым",
    "offsetRule": "offset из транспортного времени НЕ вычитается; вычитается только из WordTiming",
    "words": [
      { "lineIndex": 0, "wordIndex": 0, "start": 20.107, "end": 21.19 },
      { "lineIndex": 0, "wordIndex": 1, "start": 21.27, "end": 22.353 }
    ],
    "phrases": [],
    "lines": [
      { "lineIndex": 0, "start": 20.107, "end": 24.819 },
      { "lineIndex": 1, "start": 25.32, "end": 28.371 },
      { "lineIndex": 2, "start": 29.716, "end": 34.294 }
    ],
    "blocks": [],
    "excluded": "строка 3 не даёт спан: start/end null",
    "probes": [
      { "t": 22.463, "expectLine": 0, "origin": "середина спана 0" },
      { "t": 25.5, "expectLine": 1, "origin": "дискриминация: при ошибочном вычете 0.770 даёт 24.73 → строка 0" },
      { "t": 26.8455, "expectLine": 1, "origin": "середина спана 1" },
      { "t": 32.005, "expectLine": 2, "origin": "середина спана 2" }
    ],
    "probesNote": "K27 — единственный список проб; предикат C-G6 читает его, свой список не строит"
  },
  "timeBase": "секунды аудио-базы; query-time для WordTiming нормализуется вычитом getLineTimeOffset, границы не сдвигаются; Units уже в транспорте",
  "provenance": {
    "lines0to2": "числа из санитизированного mixed-деривата реального артефакта, приведённого в брифе SyncWord",
    "line3": "сконструирована по K14: нулевой тайминг строки как единственный свидетель none",
    "markers": "сконструирован по K21",
    "units": "производные спаны из чисел фикстура по K22",
    "texts": "L0…L3 и w0_0/w0_1 — санитизированные метки, не текст песни",
    "notCorpusFact": "ни одна строка не выдаётся за факт распределения продукта"
  },
  "lines": [
    {
      "trackId": "stand-mixed-01",
      "rawLineIndex": 0,
      "contentLineIndex": 0,
      "text": "L0",
      "start": 20.107,
      "end": 24.819,
      "confidence": 0.92,
      "derivative": true,
      "provenance": "санитизированный mixed-дериват, строка 0",
      "expectedSync": "word",
      "expectedBand": "high",
      "expectedHasUsable": true,
      "expectedOffsetSec": 0.77,
      "words": [
        { "id": "w0-0", "text": "w0_0", "start": 20.107, "end": 21.19, "confidence": 1.0, "wordIndex": 0, "rawLineIndex": 0, "contentLineIndex": 0 },
        { "id": "w0-1", "text": "w0_1", "start": 21.27, "end": 22.353, "confidence": 1.0, "wordIndex": 1, "rawLineIndex": 0, "contentLineIndex": 0 }
      ]
    },
    {
      "trackId": "stand-mixed-01",
      "rawLineIndex": 1,
      "contentLineIndex": 1,
      "text": "L1",
      "start": 25.32,
      "end": 28.371,
      "confidence": 0.72,
      "derivative": true,
      "provenance": "санитизированный mixed-дериват, строка 1",
      "expectedSync": "line",
      "expectedBand": "medium",
      "expectedHasUsable": true,
      "expectedOffsetSec": 0,
      "words": []
    },
    {
      "trackId": "stand-mixed-01",
      "rawLineIndex": 2,
      "contentLineIndex": 2,
      "text": "L2",
      "start": 29.716,
      "end": 34.294,
      "confidence": 0.4,
      "derivative": true,
      "provenance": "санитизированный mixed-дериват, строка 2; по erratum 702 это line, а не none",
      "expectedSync": "line",
      "expectedBand": "low",
      "expectedHasUsable": false,
      "expectedOffsetSec": 0,
      "words": []
    },
    {
      "trackId": "stand-mixed-01",
      "rawLineIndex": 3,
      "contentLineIndex": 3,
      "text": "L3",
      "start": null,
      "end": null,
      "confidence": 0.92,
      "derivative": true,
      "provenance": "сконструирована по K14; нулевой тайминг при высоком confidence — второй контрпример к hasUsable как word-флагу",
      "expectedSync": "none",
      "expectedBand": "high",
      "expectedHasUsable": true,
      "expectedOffsetSec": 0,
      "words": []
    }
  ],
  "expectedGateInputs": {
    "syncOf": "words.length > 0 && band(confidence) !== 'low' ? 'word' : (start !== null && end !== null ? 'line' : 'none')",
    "modes": ["word", "line", "line", "none"],
    "noneWitness": 3,
    "trapWitnesses": [1, 3],
    "lowConfidenceWitness": 2,
    "wordBoundaries": { "starts": [20.107, 21.27], "ends": [21.19, 22.353] },
    "boundaryMatch": "двусторонняя биекция с допуском 1e-3",
    "offsetPerLine": [0.77, 0, 0, 0],
    "cG4": {
      "activeLine": 1,
      "inactiveLines": [2],
      "expectedActiveColor": "ink.primary канона текущей базы",
      "expectedInactiveColor": "ink.secondary канона текущей базы",
      "forbiddenColors": ["state.in", "state.near", "state.off"],
      "note": "имена CSS-переменных не используются; ожидаемые значения берутся из встроенного канона по ключам ink.primary / ink.secondary"
    },
    "cG6wordProbes": [
      { "lineIndex": 0, "wordIndex": 0, "queryTime": 21.4185, "expectedLiveWordIndex": 0, "withoutOffsetWouldGive": 1 },
      { "lineIndex": 0, "wordIndex": 1, "queryTime": 22.5815, "expectedLiveWordIndex": 1, "withoutOffsetWouldGive": null }
    ],
    "cG6unitsProbes": "см. units.probes — единственный список",
    "cG7note": "без текста патча not-verifiable",
    "cG8note": "provider mms_fa → not-verifiable на этом файле; C-G8 прогоняется на GWEN4-F2C-LRCLIB-PROBE.json"
  },
  "notVerified": [
    "SHA тела r3 не посчитан: песочница недоступна в этом проходе",
    "прогон в браузере не выполнялся",
    "реальный LRCLIB-артефакт не подключён — строки остаются MMS-дериватом",
    "маркер сконструирован, не считан из боевого markers.store",
    "Units — производные спаны, конверсия identity принята как допущение"
  ]
}
```

---

## 6. Тело: GWEN4-F2C-LRCLIB-PROBE.json (r2)

```json
{
  "file": "GWEN4-F2C-LRCLIB-PROBE.json",
  "revision": "r2",
  "kind": "provider-probe",
  "phase": "Ф2c",
  "version": "2026-12-04",
  "assembledBy": "Гвен4",
  "writtenBy": "приёмщик",
  "contract": { "name": "GWEN4-F3-FIXTURE-CONTRACT.json", "revision": "r11" },
  "purpose": "закрыть C-G8 механически: провайдер lrclib-word-timed с confidence 1 не должен давать word-режим при пустых words",
  "guards": "формулу, а не LRCLIB",
  "guardsNote": "syncOf провайдера не читает, поэтому гейт пройдёт на любой метке. Настоящее доказательство даст только реальный LRCLIB-артефакт — U29 открыт",
  "derivative": true,
  "providerLabelConstructed": true,
  "provenance": "метка сконструирована, реального LRCLIB нет",
  "provenanceDetail": {
    "numbers": "тайминги взяты из того же санитизированного MMS-деривата, что и mixed-фикстур",
    "source": "ai-aligner — числа пришли из MMS-выравнивателя, а не от lrclib.net",
    "providerLabel": "provider, providerVersion и mode подставлены как у LRCLIB; это метка, а не происхождение данных",
    "emptyWords": "боевой парсер LRCLIB отбрасывает строки без слов, поэтому таких строк в реальном артефакте не бывает — это и делает пробу сконструированной, а не замером",
    "notCorpusFact": "проба не выдаётся за факт корпуса и не заменяет реальный артефакт",
    "u29": "остаётся открытым"
  },
  "changedInR2": [
    "K35 — source исправлен с lrclib на ai-aligner: sourceSha256 принадлежит MMS-артефакту",
    "K35 — добавлен providerLabelConstructed: true",
    "K36 — в тело вписано, что гейт сторожит формулу, а не провайдера"
  ],
  "previousBody": { "revision": "r1", "bytes": 4232, "sha256": "c1612c9f9796966b", "shaForm": "префикс из приёмки r10", "measuredBy": "702" },
  "source": "ai-aligner",
  "sourceSha256": "25f9b460a3ae897b808d84da77b6c0f738f38ea9e87771341c86d4a155d4424a",
  "sourcePath": "research/artifacts/packA-real-alignment-mms-real.json",
  "sourceSha256Note": "SHA исходного MMS-артефакта, из которого взяты числа; lrclib-ответа не было",
  "fixtureSha256": null,
  "fixtureSha256Justification": "self-хеш в теле только null; значение проставляет приёмщик после записи",
  "provider": "lrclib-word-timed",
  "providerVersion": "lrclib-id:CONSTRUCTED",
  "mode": "word-timed",
  "trackId": "stand-mixed-01",
  "audioSource": "vocal-stem",
  "lyricsHash": "fnv1a:SANITIZED",
  "confidenceMeaning": "1 — trust flag провайдеру, не оценка качества; shouldEnableWordHighlight(1) всегда проходит",
  "markers": [],
  "units": null,
  "lines": [
    {
      "trackId": "stand-mixed-01",
      "rawLineIndex": 0,
      "contentLineIndex": 0,
      "text": "L0",
      "start": 20.107,
      "end": 24.819,
      "confidence": 1.0,
      "derivative": true,
      "providerLabelConstructed": true,
      "provenance": "метка сконструирована, реального LRCLIB нет; words очищены намеренно",
      "expectedSync": "line",
      "expectedBand": "high",
      "expectedHasUsable": true,
      "words": []
    },
    {
      "trackId": "stand-mixed-01",
      "rawLineIndex": 1,
      "contentLineIndex": 1,
      "text": "L1",
      "start": null,
      "end": null,
      "confidence": 1.0,
      "derivative": true,
      "providerLabelConstructed": true,
      "provenance": "метка сконструирована, реального LRCLIB нет; нулевой тайминг строки",
      "expectedSync": "none",
      "expectedBand": "high",
      "expectedHasUsable": true,
      "words": []
    }
  ],
  "expectedGateInputs": {
    "gate": "C-G8",
    "providerRead": "fx.provider === 'lrclib-word-timed'",
    "emptyWordLines": [0, 1],
    "expectedSyncPerLine": ["line", "none"],
    "expectedResult": "pass",
    "reasoning": "syncOf читает words.length, confidence и тайминг строки; провайдера не читает. При пустых words ни одна строка не может стать word, даже при confidence 1",
    "vacuityGuard": "если провайдер не lrclib-word-timed или пустых строк нет — not-verifiable, не pass",
    "limitation": "прохождение гейта не доказывает поведение LRCLIB; оно доказывает только формулу"
  },
  "notVerified": [
    "SHA тела r2 не посчитан: песочница не сохранила файл",
    "прогон в браузере не выполнялся",
    "реального запроса к lrclib.net не было",
    "U29 открыт: реальный LRCLIB-артефакт как фикстура не получен"
  ]
}
```

---

## 7. Что в этих телах проверять

1. **Четыре режима и один `trackId`** — C-G1.
2. **Свидетель `none`** — строка 3: `words []`, `start/end null`, `confidence 0.92`. Высокий confidence выбран намеренно: он доказывает, что none даёт отсутствие тайминга, а не низкий confidence.
3. **Два контрпримера к `hasUsableWordSyncForLine`** — строки 1 и 3: селектор проходит, режим не word.
4. **Маркер** — один, `lineIndex 0`, `time 20.877`. Без него C-G6 не может пройти: все offset нулевые.
5. **Проба провайдера** — `provider: lrclib-word-timed` при `source: ai-aligner` и `providerLabelConstructed: true`. Это метка, а не происхождение данных.
6. **Отсутствие интерполяции** — границы слов в теле ровно те, что в исходном артефакте: `20.107 / 21.19 / 21.27 / 22.353`.

---

## 8. Чего в телах нет и почему

- **Реального LRCLIB-артефакта.** Проба сконструирована: боевой парсер LRCLIB отбрасывает строки без слов, поэтому строк с `words: []` в реальном артефакте не бывает. Это признано в самом теле (`provenanceDetail.emptyWords`), U29 остаётся открытым.
- **Боевого `Units`.** Спаны производные, из тех же чисел; `conversion: identity` помечен как допущение, а не замер.
- **Боевого `markers.store`.** Маркер сконструирован для проверяемости C-G6.
- **Дампа 200 кадров.** Другая фаза, другой файл, не передан.

---

## 9. Проверка, которую стоит сделать обязательно

Подставьте тела в предикаты из `02 §2` мысленно или скриптом и получите состояния:

| Гейт | Ожидаемо на этих телах |
|---|---|
| C-G1 | pass · `word/line/line/none` · один `trackId` |
| C-G2 | требует живого DOM — not-verifiable без браузера |
| C-G3 | требует живого DOM |
| C-G4 | требует живого DOM; на стенде с инъекцией `verdict` обязан дать fail |
| C-G5 | требует живого DOM |
| C-G6 | требует живого DOM; логика проб проверяема арифметикой без браузера |
| C-G7 | not-verifiable · патча нет |
| C-G8 | **pass** на пробе · not-verifiable на mixed (`provider mms_fa`) |

Если у вас C-G8 на mixed даёт pass — гейт читает провайдера не там, где надо.

---

## 10. Erratum: указатель контракта в mixed r3 устарел

Ревью Центр_72 (erratum ③): тело mixed r3 объявляет `"contract": {"revision": "r10"}`, тогда как пакет и проба указывают r11.

```
GWEN4-F2C-MIXED-FIXTURE-r3.json  → contract.revision = "r10"
GWEN4-F2C-LRCLIB-PROBE.json      → contract.revision = "r11"
```

Это не ошибка на момент отдачи: r3 вышла вместе с контрактом r10. Но при переходе на r11 указатель не обновили, и теперь два «текущих» тела ссылаются на разные ревизии контракта.

**Тело не правится приёмщиком.** SHA `555c5770…dcde` снят с тела и заявлен в паспорте; правка метаданных сломает заявленный хеш ради косметики. Правильный ход — Гвен4 в r12 выпускает r4 фикстура с `revision: "r11"` и обновлённым `file`, либо явно объявляет, что r3 остаётся с указателем r10 по историческим причинам.

До этого момента: считать указатель устаревшим, но не влияющим на гейты — `contract` не читается ни одним предикатом.
