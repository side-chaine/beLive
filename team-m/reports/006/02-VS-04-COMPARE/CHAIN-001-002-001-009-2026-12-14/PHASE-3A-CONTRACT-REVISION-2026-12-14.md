# PHASE-3A-CONTRACT-REVISION (v1)

**Дата:** 2026-12-14 · **Автор:** 006 (по диспетчеру 007) · **Кому:** CEO / OWNER
**Статус:** draft для утверждения · **Режим:** document-only, новых запусков нет
**Основание:** CEO-решение — ACCEPT C (разделение Phase 3a / 3b), PENDING: golden-контракт, 48 kHz PCM parity,
аудит R2; GO на Phase 3a/3b — NOT GRANTED.

---

## 1. Новый объект проверки и границы Phase 3a

### 1.1 Канон Phase 3a (фактический offline-путь видимой Reference Line 04)

```
useLivePitchFeed.ts:379  analyzeVocalsFrames(url, { chunkSec: 0.25 })
  → upcoming-notes.ts:882  analyzeVocalsFrames
    → upcoming-notes.ts:855-857 decodeVocals: OfflineAudioContext(1,1, opts.sampleRate ?? 48000)
                                decodeAudioData → mono Float32 PCM @ 48000 Гц
    → upcoming-notes.ts:650 frameStream: frameSize=2048, hopSize=1024,
                              timeSec = (off + frameSize/2) / sampleRate   (центр кадра)
      → upcoming-notes.ts:204 detectFrameMidi (computeCmnd из yin-core)
    → upcoming-notes.ts:897 analyzeVocalsFrames: evidencePass (no-op при opts без evidence)
  → useLivePitchFeed.ts:55-74 toOfflineFrames(rows) — потребитель
  → useLivePitchFeed.ts:334,536 base = _offlineFrames если length>0 (offline приоритетнее live)
  → reference-line-feed.ts applyReferenceLine(base, 1000) — пост-фильтр med7nc (видимая линия)
```

Три уровня (разделять, не смешивать — требование CEO "midiF vs midi"):

| Уровень | Что | Поля |
|---|---|---|
| **R (raw producer)** | `detectFrameMidi` до квантования | `timeSec`, `midiF` (float), `midi` (int round), `rms`, `depth`, `amb`, `octFlag`, `octProven?` |
| **C (consumer frames)** | `toOfflineFrames` → Frame | `tContent`(ms), `f0Cents = midi*100`, `source`, `unconfirmed`, `conf=clamp(1−depth, .05, 1)`, `depth`, `rms=0`, `octUp=false`, `kStar=null`, `vetoReason`, `creak=false`, `residue=false`, `voiced` |
| **L (display feed)** | `applyReferenceLine(base, 1000)` | med7nc-фильтр поверх C (jumpCents 600, gapMs из REFERENCE_CANON) |

**Phase 3a = доказать детерминированное воспроизведение всех трёх уровней** (R, C, L) на одном входном PCM
с эталонной golden-трассой producer'а.

### 1.2 Границы (что НЕ входит в Phase 3a)

- `pitch-core-v2` / `PitchEngineV2Adapter` / `PitchVizBridge` (dev-live V2) — **Phase 3b**, отдельно;
- live V1-fallback (`useLivePitchFeed.ts:215`, `createPitchEngine(false)`) — non-canonical (сверка не для parity);
- секвенция нот (`segmentByHysteresis`) / UI-отрисовка / метрики качества — не в Phase 3a;
- 03/05a/05b (03 pYIN, 05a Praat, 05b CREPE) — НЕ в Phase 3a; это отдельная оценка качества, не parity;
- любые правки кода/конфигов/Git; любые запуски без OWNER GO.

### 1.3 Обязательные условия входа в Phase 3a (без них BLOCKED)

1. OWNER подтверждает канон C (эталон =本条 §1.1 offline-path) и даёт GO.
2. Golden снят **отдельным producer ≠ runner** (браузерным путём; для этого нужен отдельный OWNER GO на браузер).
3. TREE-ID (HEAD + SHA затронутых модулей) зафиксирован до и после; любое изменение модулей → STOP/перезапуск.
4. Входной PCM идентичен (см. §2): используется **тот же PCM-буфер**, что у producer'а, а не независимый ре-декод.
5. 48 kHz (не 16k!): `decodeVocals` создаёт `OfflineAudioContext(..., opts.sampleRate ?? 48000)`.

---

## 2. Контракт golden JSON

### 2.1 Producer

- Golden снимает **producer**, не runner и не тот же код-скрипт, который потом проверяется:
  «браузерный offline producer» = реальный путь продукта (`useLivePitchFeed` → `analyzeVocalsFrames`) в
  зафиксированной сборке/браузере, **read-only**, с записью слоёв R/C/L. Нужен отдельный OWNER GO на браузер.
- В шапке обязательно фиксируется provenance (ниже). Golden, снятый runner'ом или из другого пути (V1/V2 live) —
  **недействителен** (BLOCKED).

### 2.2 Обязательная схема (`golden-04-offline-v1.json`)

```json
{
  "schema": "beLive/parity-04-offline/v1",
  "goldenId": "g-YYYYMMDD-<hash8>",
  "createdAt": "<ISO>",
  "producer": {
    "kind": "browser-offline",
    "path": "useLivePitchFeed.offline -> analyzeVocalsFrames -> frameStream -> detectFrameMidi -> toOfflineFrames -> applyReferenceLine",
    "entry": "src/components/pitchviz/useLivePitchFeed.ts:379",
    "treeId": { "head": "<sha>", "dirty": 0, "modules": {
      "useLivePitchFeed.ts": "<sha>", "upcoming-notes.ts": "<sha>",
      "yin-core.ts": "<sha>", "reference-line-feed.ts": "<sha>" } },
    "dev": true, "pitchOwner": "bridge|tab|undefined", "env": "DEV|PROD",
    "browser": "<name/version>", "runtime": "OfflineAudioContext.decodeAudioData",
    "opts": { "chunkSec": 0.25, "frameSize": 2048, "hopSize": 1024,
              "sampleRate": 48000, "evidence": null, "extra": null }
  },
  "input": {
    "source": "vocals stem (url-id)", "vocalsSha256": "<mp3 sha>",
    "decode": { "method": "OfflineAudioContext.decodeAudioData", "sampleRate": 48000,
                "channels": 1, "format": "float32le" },
    "pcm": { "sha256": "<sha of raw float32le bytes>", "numSamples": 0,
             "durationSec": 396.46,
             "stored": "golden-04-offline-pcm.f32.gz (или .flac lossless; decode->sha252 сверяется)" },
    "excerpt": { "startSec": 210.0, "endSec": 235.0 }
  },
  "layers": {
    "R_raw": [ { "i":0, "timeSec":0.042667, "midiF":63.12, "midi":63, "rms":0.12,
                 "depth":0.28, "amb":0.0, "octFlag":0, "octProven":false } ],
    "C_frames": [ { "i":0, "tContent":43, "f0Cents":6300, "source":"ref", "unconfirmed":false,
                    "conf":0.72, "depth":0.28, "rms":0, "octUp":false, "kStar":null,
                    "vetoReason":null, "creak":false, "residue":false, "voiced":true } ],
    "L_line": { "note": "output of applyReferenceLine(base,1000); frames as в C после med7nc",
                "frames": [ ... ] }
  },
  "layerSha256": { "R_raw": "<sha>", "C_frames": "<sha>", "L_line": "<sha>" },
  "notes": []
}
```

Требования к содержимому:
- **R_raw**: `midiF` (float, до квантования) + `midi` (int) — оба обязательны (CEO требование),
  плюс `timeSec` (центр кадра), `rms`, `depth`, `amb`, `octFlag`, `octProven`.
- **C_frames**: фактический выход потребителя `toOfflineFrames` — `f0Cents = midi*100` (квантовано!),
  `conf = clamp(1−depth, .05, 1)`, `tContent = round(timeSec*1000)`, остальные флаги как в коде.
- **L_line**: результат `applyReferenceLine` (med7nc) — для проверки видимой линии.
- **PCM**: сохраняется в golden-пакете (или согласованный excerpt); SHA-256 по raw float32le; runner обязан
  использовать **этот** PCM (не декорировать mp3 самостоятельно). Если полный PCM велик — допускается
  согласованный excerpt (минимум [210.0,235.0] s); в шапке обязательны startSec/endSec и SHA.
- **Версии**: `treeId`, `browser`, `dev`, `pitchOwner`, `opts` — все обязательны. Без них golden недействителен.

### 2.3 Чего в golden быть не должно

- `midiF`/`midi` перепутаны или квантованный выдан за raw; нет SHA PCM; producer = runner;
  отсутствие `treeId`/`env`; `applyReferenceLine` пропущен, но заявлен как L.

---

## 3. Контракт parity

### 3.1 Runner (что он должен делать)

1. Зафиксировать TREE-ID и сверить его с golden.producer.treeId — иначе FAIL.
2. Загрузить golden PCM (по SHA), НЕ декодировать исходный mp3 заново.
3. Прогнать **тот же путь**: `detectFrameMidi` (импорт из `upcoming-notes.ts`) + цикл `frameStream`
   (frameSize=2048, hop=1024, центр кадра) → `toOfflineFrames` mapping → `applyReferenceLine` (med7nc).
   Если `frameStream`/`toOfflineFrames` не экспортированы — runner обязан воспроизвести их ровно по
   строкам исходника (последующая сверка ловит любое расхождение; это часть acceptance).
4. Выдать `runner-04-offline-v1.json` с теми же тремя слоями и их SHA.
5. Два прогона runner → идентичный SHA (детерминизм).

### 3.2 Сравнение (поля и допуски)

| Поле | Слой | Допуск |
|---|---|---|
| число кадров | R/C/L | точное совпадение |
| `timeSec` / `tContent` | R / C | равенство (|Δ| ≤ 1e-9 s; tContent — точное целое ms) |
| `voiced` | C | точное совпадение по всем кадрам |
| `midi` (int) | R | точное совпадение |
| `midiF` | R | |Δ| ≤ 1e-6 полутона (≈0.0001 цента) |
| `rms`, `depth`, `amb` | R | |Δ| ≤ 1e-6 (абс.) |
| `octFlag` | R | точное совпадение |
| `f0Cents` | C/L | |Δ| ≤ 1e-6 цента (или равенство — он кратен 100) |
| `conf` | C | |Δ| ≤ 1e-6 |
| `source`, `unconfirmed`, `vetoReason`, `creak`, `residue` | C | точное совпадение |
| `L_line` frames | L | по полям C-схемы, ε те же |

**Правило FAIL:** первое несовпадение по любому полю/кадру → **FAIL** с указанием `i`, поля, `golden-value`,
`runner-value`. `PASS` возможен только при 0 несовпадений по всем трём слоям (уровни R, C, L — отдельно,
не смешивать; отчёт — три строки PASS/FAIL).

### 3.3 Детерминизм

- Golden: producer снимает минимум 1 полный набор; **желательно** 2 независимых снятия → SHA должны совпасть;
  если producer не браузерный — golden недействителен (см. §2.1).
- Runner: **2 полных прогона** → идентичный SHA всех слоёв.
- Один и тот же runtime для обоих прогонов (версия node/tsx/python не меняется); фиксируется в `runner.env`.

### 3.4 Мутанты (негативный контроль)

Дано: ≥5 мутантов, каждый обязан дать FAIL; PASS только при «убито Y из Y».
Объявленные 4:
1. `hop=512` вместо 1024 (тайминг/кадры);
2. `frameSize=1024` вместо 2048;
3. `midiF` заменён квантованным `midi` уже на уровне R (проверка уровней);
4. `sampleRate=48000` передан при PCM 16000 (или наоборот) — несоответствие sr.
**Held-out:** ≥1 дополнительный мутант, который не назван до прогона; аудитор называет его после прогона
(из пула: сдвиг центра кадра на +1024 сэмпла, tolerance 0.10→0.20, выключение mean-centering,
octFlag инверсия, и т.п.). Если held-out не убит → proof FAIL (переделка).

### 3.5 Acceptance Phase 3a

- `golden.producer ≠ runner`, golden валиден (шапка, SHA PCM, treeId, opts).
- Раздел 3.2: R PASS · C PASS · L PASS.
- Runner детерминизм: 2/2 одинаковый SHA.
- Мутанты: все объявленные + held-out убиты (Y/Y).
- TREE-ID до/после одинаков.
- **Только тогда** результат получает право называться «контур 04 (offline Reference)».

---

## 4. Phase 3b — спецификация для `pitch-core-v2` (без запуска)

- **Объект:** `pitch-core-v2` через `PitchEngineV2Adapter` / dev-live V2 (`PitchVizBridge.tsx:389`,
  `createPitchEngine(true)`; в production build выключен DEV-гейтом `createPitchEngine.ts:16`).
  **Не канон**; статус: candidate-on-hold.
- **Вопросы гипотезы 3b:**
  - H3b-1: даёт ли `pitch-core-v2` лучшее согласие с аудио-референсами (03/05a/05b) и меньше spurious октавных
    на 37 интервалах, чем канон Phase 3a?
  - H3b-2: как он ведёт себя на синтетике (weak-fund/submix/bursts) — те же 5 классов.
- **Входы (когда OWNER даст GO):** тот же vocals stem; 48 kHz PCM; свои параметры из `config.ts:10-31`
  (frameSize 2048, hop=buf.length (2048) в адаптере — `PitchEngineV2Adapter.ts:261`; `config.hop=512`
  не участвует в адаптере — зафиксировать); кадры 2048.
- **Ограничения:** результат 3b НЕ является «контуром PitchLine 04»; не смешивать с 3a-таблицами; не менять
  продукт; сравнение — только как отдельный кандидат (та же таксономия, те же n=30/7 disagreement правила).
- **Gate:** Phase 3b допустима только после Phase 3a PASS (или отдельного решения OWNER); требует своего GO;
  браузерный запуск — отдельное OWNER GO.
- **Deliverables (когда GO):** `candidate-pitchcorev2-contour.csv` + сравнение vs 03/05a/05b + 37 интервалов +
  вердикт «кандидат лучше/хуже/неопределённо» (без переноса на продукт).

---

## Приложение A — модель звена 009 (ответ на замечание CEO)

- CEO: ранее 009 = `openai/gpt-6.3-astra` (по докам от 10:56). В этом прогоне — **НЕ подтверждается**:
  - `.opencode/agent/009.md:4` = `model: opencode-go/deepseek-v4.1-flash` (файл изменён Dec 14 22:26).
  - `opencode.db` → `session_v2` id `ses_d89bfb2afffebS31EBIPjBidXA`, `agent=009`,
    `model={"id":"deepseek-v4.1-flash","providerID":"opencode-go"}` — **фактический** метаданный записи сессии.
  - 001 (`ses_d89c37d6…`) и 002 (`ses_d89c1bbc…`) — также `deepseek-v4.1-flash` / `opencode-go`.
- **Вывод:** в цепочке этого прогона все 4 звена работали на одной модели; «независимость 009» — только ролевая
  (read-only, другой промпт, запрет править), **не кросс-модельная**. Использовать 009 как «независимого эксперта
  другой модели» нельзя. Для реальной независимости — вернуть 009 конфиг `openai/gpt-6.3-astra` (отдельный
  OWNER GO + рестарт) и переспросить; сейчас — не заявляем.
- (Старые доки `HANDOFF-CURRENT.md:55`, `CANONICAL-RUNTIME-BASELINE` описывают конфиг до 22:26 и не отражают
  текущее состояние.)

## Приложение B — самопроверка R2 ZIP (007, до независимого аудита CEO)

- `C:\Users\nikit\Downloads\006-CEO-02-VS-AUDIO-REF-V3-R2-PACKAGE-2026-12-14.zip`: 8 581 949 байт, 52 записи,
  SHA-256 `463fbb210bd901b5caa637cf53722c1080ce517c16cb0d7ce5756a8699d0e286`, `testzip` OK.
- `data/scripts/compare_02_curve_vs_audio.py`: запуск из `data/` → 37 событий; output SHA
  `cc9bccaac7dd9c13ecb68a887b2ae93c69d67100631b04c1bc885303e0074ac5` совпадает с упакованной v3-таблицей;
  значения 1:1 (кроме переименованной `duration_support_class`).
- `data/INPUTS-SHA256.txt` — 24 записи, все проверяются.
- Это **самопроверка 006**, не аудит CEO — независимая проверка архива остаётся за CEO.

---

Вывод:
Контракт Phase 3a v1 готов: канон = offline `analyzeVocalsFrames→frameStream→detectFrameMidi→toOfflineFrames→applyReferenceLine`;
golden JSON — от отдельного producer (не runner) с PCM SHA, R/C/L; parity — один runtime, ε, мутанты + held-out;
Phase 3b (pitch-core-v2) — отдельная спецификация без запуска. Модель 009 в этом прогоне = deepseek-v4.1-flash,
не astra (по метаданным).

Проверено:
файлы/строки канона (`useLivePitchFeed.ts:334,379,536,55-74`; `upcoming-notes.ts:855-857,650,204`);
`opencode.db` session_v2 модель 009; R2 zip sha/testzip/скрипт output SHA; INPUTS 24.

Риск:
golden ещё не снят; producer = браузерный (нужен OWNER GO); 009 не независимая модель; 1/2 vs 2/2 и n=30 —
правила из v3; без OWNER GO Phase 3a/3b не стартуют.

Следующий шаг:
CEO/OWNER утверждают контракт → OWNER GO на браузерный golden producer → Phase 3a parity;
Phase 3b — отдельным решением позже.
