# 702_1 · A-КОРПУС · ADJUDICATED-REAL · СХЕМА v1.1 (ADDENDUM) · 2026-12-17 (READ-ONLY)

**От:** 702_1 · **Кому:** 007, OWNER, CEO (через 007)
**Статус:** **ADDENDUM / schema v1.1** — закрывает замечание CEO REPLY-08 к оформлению JSON-кейсов. Подписанные артефакты **НЕ переписываются** (SHA зафиксированы и подтверждены CEO). Код/Git/runtime/пороги/golden #1/rev 3.4 не тронуты; в Downloads/буфер/CEO-пакет не клал.
**Основание:** CEO REPLY-08 `team-m/reports/ceo-outputs/2026-12-17_CEO-REPLY-08.md` (`9bc4772a6b773cd07fe269c14369c1b21adeef279a34c3cafe0caaeb4eceb4f8`): A-корпус **ACCEPT · CONFIRMED WITH 1 FINDING**; порог A **MET**; ADJ-45 `NEEDS_REVIEW` корректно; **Level 2 PASS — NOT ACCEPTED**; замечание: в JSON-кейсах отсутствуют `expected_note`/`observed_note` (или MIDI), `time_end_s = null` → несоответствие QG F1 v0.2.3 §7.2; «либо заполнить, либо отдельной версией схемы зафиксировать… не переписывая подписанные артефакты».
**QG-канон:** `team-m/reports/quality-gate/702_1-QUALITY-GATE-F1-v0.2.3-2026-12-16.md` (`a147ba972565746fcc394db4ebf28c0dddea087a662f04b0dee36b025b1bac63`), §7.2 (стр. 271–278).
**Verify/оформление:** `team-m/reports/quality-gate/702_1-A-CORPUS-VERIFY-2026-12-17.md` (`44cb17c4554a258f73e22cbe0065c7f53a6f3c9213a77ab4622b2e1f309090f3`).

**TREE-ID START:** `pitch-solutions-2026-12-10` · HEAD `b89ef0643881cdc2c533b31564258698a77e278c` · dirty 465 · src porcelain 82.
**TREE-ID END:** `pitch-solutions-2026-12-10` · HEAD `b89ef0643881cdc2c533b31564258698a77e278c` · dirty 465 · src porcelain 82.

---

## 1. Замечание CEO и решение

CEO проверил ADJ-07, ADJ-30, ADJ-45: в JSON отсутствуют `expected_note`/`observed_note`, `time_end_s = null`. Факт по всему корпусу (перепроверено 702_1 по 96 файлам):
- `expected_note` / `observed_note` отсутствуют в **96/96** (legacy 6/6 + новые 90/90);
- `time_end_s = null` в **90/90** новых; в legacy 6/6 — числовой интервал из QG §5.1.

**Решение:** подписанные артефакты не переписываются; выпускается **схема adjudicated-real v1.1** (этот аддендум), которая формально закрепляет тип кейса **octave-case (screenshot-adjudicated, OWNER)** и фиксирует: `expected_note`/`observed_note`/per-case MIDI — **N/A** (не применимо), `time_end_s = null` — принято для point-in-time скриншота. Счётчики, вердикты и SHA артефактов не меняются.

## 2. Схема adjudicated-real v1.1 — тип «octave-case (screenshot-adjudicated, OWNER)»

**Достаточный набор полей для данного типа:**

| Поле | Тип | Обяз. | Смысл / правило |
|---|---|---|---|
| `id` | string `ADJ-xx` | да | `ADJ-01..96` |
| `track_code` | `FTI`/`ITE`/`BTH`/`MET` | да | код трека; `track_title`/`track_file`/`track_sha256` — там же |
| `seq` | int / null | да (new) | номер окна в треке (1..N); `null` для legacy |
| `time_start_s` | number | да | время начала/момента по тайм-коду плеера, с |
| `time_end_s` | number / null | да | `null` = point-in-time / не измерялось (см. §3); число — если интервал измерен |
| `direction` | `up` / `down` / `na` | да | `na` ≡ `none` из §7.2 (в JSON — `na`); `direction_raw` — как в `_WINDOWS.md` |
| `window_class` | `octave` / `two_voice` / `split` / `observation` | да | тип окна; `is_octave_window` = true только для `octave` (up/down) |
| `cluster` | string | да | FTI-C1..C8 (006) / ITE-K1..K12, BTH-K1..K10 (derived 702_1, gap≤5с) / LEGACY-REG-xx; `cluster_source` |
| `label_status` | `OWNER_CONFIRMED` / `NEEDS_REVIEW` | да | статус OWNER-подтверждения |
| `technical_status` | `CONFIRMED` / `HYPOTHESIS` / `UNKNOWN` | да | слой DIAGNOSIS |
| `role` | `ADJUDICATED_REAL` / `OBSERVATION` / `REGRESSION_CONTROL` | да | октавные / не-октавные наблюдения / legacy REG |
| `reference_source` | `OWNER_EAR` / `SCREENSHOT` (QG enum: `OWNER_EAR` / `HARMONIC_SPECTRAL` / `SECOND_TRACKER` / `MORNINGDAW_MIDI`) | да | источник истины кейса |
| `screenshot_path` | string / null | да | абс. путь в папке трека OWNER (`C:\Users\nikit\Desktop\Референсы\<папка>\<файл>.png`); `null` только legacy |
| `screenshot_sha256` | hex64 / null | да | SHA-256 файла (сверен 90/90); `null` только legacy |
| `screenshot_evidence` | string | да | что подтверждает скриншот (тайм-код, кадр, строка `_WINDOWS.md`) |
| `notes` | string | да | подпись/цитата OWNER + контекст |
| `excluded_from_training` | `true` | да | запрет обучения |

**Расширения v1.1 (есть во всех 96, допустимы):** `legacy`, `legacy_id`, `time_label`, `timecode`, `direction_raw`, `cluster_source`, `screenshot_file`, `source` (29 ключей, одинаковый набор у legacy и новых — проверено 96/96).

**`expected_note` / `observed_note` / MIDI:**
- Для типа **octave-case (screenshot-adjudicated, OWNER)** — **N/A (не применимо, не заполнялось)**. Причина: разметка визуальная, по скриншоту в момент `time_start_s`; попиковой/нотной транскрипции (какая именно нота звучит и что показал 04) в этом проходе не проводилось.
- MIDI-эталон есть **на уровне трека**: FTI/ITE/BTH — файлы `.mid` в `Референсы`, SHA-256 в шапках `_WINDOWS.md`; legacy Metallica — `.mid` в папке, SHA в реестре не фиксировался. Per-case note-level поля не создавались.
- **Не считать это пропуском данных / не путать с `null`:** поля отсутствуют намеренно (N/A), а не «забыты». Если в будущем понадобится note-level (например, M8/notes на A) — это отдельный тип кейса / расширение **v1.2**, с отдельным проходом; текущие counts и подписанные JSON не меняются.

## 3. `time_end_s = null` — почему принято

- Скриншот OWNER фиксирует **один момент** (тайм-код плеера внизу справа); видно отклонение на кадре, но момент его окончания не измерялся.
- `time_end_s = null` в v1.1 означает **«point-in-time / не измерялось»**, а не отсутствие обязательного поля. `time_start_s` — время с тайм-кода.
- Legacy ADJ-01..06 имеют числовой `time_end_s` (интервалы из QG §5.1: 372.67–373.10 и т.д.) — v1.1 допускает оба варианта.
- **Следствие для метрик:** A-корпус поддерживает presence / direction / time-of-deviation / порог §7.2; метрики длительности и конца окна (D_cov по окну и т.п.) на A **не заявляются** — для них нужен измеренный `time_end_s` (отдельное расширение/проход).

## 4. §7.2 QG F1 v0.2.3 — дословный cite

Файл `702_1-QUALITY-GATE-F1-v0.2.3-2026-12-16.md`, SHA `a147ba972565746fcc394db4ebf28c0dddea087a662f04b0dee36b025b1bac63`, стр. 271–278:

> ### 7.2 Adjudicated real (A) — формат и порог
> - **Хранение:** `team-m/reports/quality-gate/adjudicated-real/` (gitignored): `ADJ-REGISTRY.md`, `cases/ADJ-xx.json`, скриншоты `ADJ-xx.png`; оригиналы OWNER (`C:\Users\nikit\Desktop\Референсы`) не перемещаются; копии — с SHA.
> - **JSON-схема кейса:** `id`, `track_title`, `track_file`, `track_sha256`, `time_start_s`, `time_end_s`, `direction` (`up`/`down`/`none`), `expected_note`/`observed_note` (или midi), `reference_source` (`OWNER_EAR` / `HARMONIC_SPECTRAL` / `SECOND_TRACKER` / `MORNINGDAW_MIDI`), `label_status` (`OWNER_CONFIRMED` / `NEEDS_REVIEW`), `technical_status` (`CONFIRMED` / `HYPOTHESIS` / `UNKNOWN`), `role` (`REGRESSION_CONTROL` / `ADJUDICATED_REAL`), `screenshot_path`, `screenshot_sha256`, `screenshot_evidence`, `notes`, `excluded_from_training: true`.
> - **Три слоя на кейс:** `ETALON` (что реально звучит: слух OWNER + гармоники/спектр), `OBSERVATION` (что показывает 04), `DIAGNOSIS` (почему: CONFIRMED / HYPOTHESIS / UNKNOWN). Не смешивать.
> - **Порог для Level 2:** ≥ **20** adjudicated окон из ≥ **3** разных треков, из них ≥ **8** up и ≥ **5** down, каждое с `OWNER_CONFIRMED` или adjudicated truth. Ниже порога — A = `PARTIAL`.

**Что v1.1 уточняет относительно буквы §7.2 (без изменения смысла и counts):**
1. `direction`: в §7.2 — `up`/`down`/`none`; в JSON — `up`/`down`/`na`; v1.1: **`na` ≡ `none`**.
2. `expected_note`/`observed_note` (или midi): для octave-case — **N/A** (§2); MIDI — на уровне трека.
3. `time_end_s`: допускается `null` (point-in-time) наряду с числом (§3).
4. `role`: §7.2 перечисляет `REGRESSION_CONTROL`/`ADJUDICATED_REAL`; v1.1 добавляет **`OBSERVATION`** для не-октавных окон (51 новый кейс: двуголосье 2, расщепление 1, наблюдения 48); они не входят в счёт ↑/↓.
5. Скриншоты: §7.2 упоминает копии `ADJ-xx.png`; фактически (и это принято CEO/verify) скриншоты остаются в папках OWNER под каноническими именами `<КОД>-<seq>-<t_start>-<up|down|na>-<YYYYMMDD-HHMMSS>.png`; `screenshot_path` + `screenshot_sha256` — якорь целостности; копии в `cases/ADJ-xx.png` не дублировались.

## 5. Совместимость: legacy ADJ-01..06 vs новые ADJ-07..96

| Поле | Legacy ADJ-01..06 (6) | Новые ADJ-07..96 (90) | v1.1 |
|---|---|---|---|
| `id`, `track_*`, `time_start_s`, `notes`, `excluded_from_training`, `source` | есть | есть | обяз. |
| `legacy` / `legacy_id` | `true` / `REG-xx` | `false` / `null` | расширение |
| `track_code` | `MET` | `FTI`/`ITE`/`BTH` | обяз. |
| `seq` | `null` | `1..N` | new — обяз. |
| `time_end_s` | число (6/6) | `null` (90/90) | число или `null` |
| `time_label` | есть | есть | расширение |
| `timecode` | `null` | строка (90/90) | new — есть |
| `direction` | `up` 5 / `down` 1 | `up` 28 / `down` 13 / `na` 49 | обяз. |
| `direction_raw` | `↑`/`↓` | `↑`/`↓`/`—`/`↑ (двуголосье)`/`— (расщепление)` | расширение |
| `window_class` | `octave` 6 | `octave` 39 / `two_voice` 2 / `split` 1 / `observation` 48 | обяз. |
| `is_octave_window` | `true` 6 | `true` 39 / `false` 51 | обяз. |
| `cluster` | `LEGACY-REG-xx` | `FTI-Cx` / `ITE-Kx` / `BTH-Kx` | обяз. |
| `cluster_source` | `legacy_QG_v0.2.3_§5.1` | `006_journal` 23 / `derived_702_1_time_proximity_gap_le_5s` 67 | расширение |
| `label_status` | `OWNER_CONFIRMED` 6 | `OWNER_CONFIRMED` 89 / `NEEDS_REVIEW` 1 (ADJ-45) | обяз. |
| `technical_status` | `CONFIRMED` 6 | `CONFIRMED` 42 / `UNKNOWN` 48 | обяз. |
| `role` | `REGRESSION_CONTROL` 6 | `ADJUDICATED_REAL` 39 / `OBSERVATION` 51 | обяз. |
| `reference_source` | `OWNER_EAR` 6 | `OWNER_EAR` 89 / `SCREENSHOT` 1 (ADJ-45) | обяз. |
| `screenshot_path` / `_file` / `_sha256` | `null` 6/6 (zoom-пакет в папке Metallica; маппинг не записан) | строка 90/90 (SHA сверен 90/90) | legacy-исключение |
| `screenshot_evidence` | строка (legacy) | строка (OWNER screenshot + timecode + `_WINDOWS.md`) | обяз. |
| `expected_note` / `observed_note` | отсутствуют (N/A) | отсутствуют (N/A) | **N/A** |
| per-case MIDI | отсутствует (N/A) | отсутствует (N/A); MIDI на уровне трека (FTI/ITE/BTH — SHA в `_WINDOWS.md`) | **N/A** |

**Проверка соответствия v1.1:** все 96 JSON имеют одинаковый набор из 29 ключей; обязательные поля v1.1 заполнены; допустимые `null` — только `time_end_s` (90 новых), `timecode`/`seq`/`screenshot_*` (legacy 6), `legacy_id` (90 новых); `expected_note`/`observed_note` отсутствуют намеренно (N/A). **Несоответствий v1.1 — 0.** (Подписанные файлы не менялись: `SHA256SUMS` 96/96 OK.)

## 6. Правила счёта и использования в QG (v1.1)

1. **Окно = 1 seq** (1 ADJ-id); legacy: 1 REG = 1 ADJ (ADJ-01..06).
2. **Октавное окно** = `is_octave_window: true` (`window_class: octave`, `direction: up/down`). Только они входят в счёт ↑/↓ порога §7.2.
3. **`up`/`down` только октавные:** `two_voice` (2: ADJ-10, ADJ-14) имеют `direction: up` (сырая пометка OWNER «↑ (двуголосье)»), но `window_class: two_voice`, `is_octave_window: false` → в счёт ↑/↓ **не входят**, учитываются отдельно как не-октавные. `split` (1: ADJ-16) и `observation` (48) — `direction: na`, не окна.
4. **`none`/`na` — не окно:** в счёт ↑/↓ не входят; наблюдения/двуголосье/расщепление публикуются отдельно.
5. **Кластеры — не независимая выборка:** FTI-C1..C8 (006), ITE-K1..K12 и BTH-K1..K10 (derived 702_1, gap ≤5 с), legacy — по одному; **никаких заявлений о статистической независимости**; в отчётах указывать кластеризацию и чувствительность (gap≤5с: 30 кластеров, 12 up / 11 down; gap≤8с: 18 кластеров).
6. **`NEEDS_REVIEW` исключается из подтверждённой выборки:** ADJ-45 (ITE seq 16, 1:14) — `na`, на ↑/↓ не влияет; подтверждённая выборка — 95 окон (в т.ч. 45 октавных: 31↑/14↓; новые 39 октавных: 26↑/13↓).
7. **Счётчики v1.1 не меняются:** 96 окон (6 legacy + 90 новых), 4 трека (1 legacy + 3 новых), октава 45 (31↑/14↓), не-октавных 51, `OWNER_CONFIRMED` 95, `NEEDS_REVIEW` 1, кластеров новых 30 (12 up / 11 down).
8. **P (pYIN) и S (SYN) с A не смешиваются**; A — OWNER-ear/screenshot adjudication; **Level 2 PASS не объявляется** (CEO REPLY-08: NOT ACCEPTED; S 3 FAIL, P comparator, held-out впереди).

## 7. Достаточно ли аддендума для измерительного использования A-корпуса (позиция 702_1)

**Да — достаточно** в заявленном scope: v1.1 формально закрывает замечание CEO (схема соответствует типу octave-case: time_start + direction + screenshot + SHA + status; `expected_note`/`observed_note` — N/A; `time_end_s=null` — point-in-time) и **не меняет** подписанные артефакты, counts и вердикты. A-корпус пригоден для измерительного использования: presence/direction/time-of-deviation, порог §7.2 (MET), кластерная отчётность, исключение NEEDS_REVIEW. Ограничение: duration/end-time и note-level метрики на A не заявляются.

**Что осталось (не блокирует A):**
- ADJ-45 — подтверждение OWNER (или оставить `NEEDS_REVIEW`; на порог не влияет);
- Level 2 PASS — не присваивается (CEO: S/P/held-out); held-out commitment — отдельный этап;
- если понадобятся note-level или duration-метрики — отдельное расширение **v1.2** (новые поля/тип, без изменения текущих 96 JSON и counts);
- legacy screenshot SHA `null` — историческое (при необходимости дозаполняется отдельно);
- кластеризация ITE/BTH — производная 702_1 (не OWNER-разметка); независимость не заявляется.

## 8. Неизменность подписанных артефактов

| Артефакт | SHA-256 (до и после аддендума) |
|---|---|
| `cases/ADJ-01..96.json` (bundle, sorted `file:sha`) | `5c348149559a623de6ed3c4b5a514b75304c5bc994666c63718f6f3b6b24be9b` |
| `cases/SHA256SUMS.txt` | `a1dcca737c74c82b1cf443c2bf1fbc152905cce26c214a02089beccf5fda37ef` (96/96 OK) |
| `ADJ-REGISTRY.md` | `d5e6dab16b6de81f666e0069271405fe548409b236e2a3b241f5a3e8fa2df22d` |
| `702_1-A-CORPUS-VERIFY-2026-12-17.md` | `44cb17c4554a258f73e22cbe0065c7f53a6f3c9213a77ab4622b2e1f309090f3` |
| `ADJ-SCHEMA-v1.1-ADDENDUM-2026-12-17.md` (этот файл) | новый файл; SHA — в докладе 007/мосту |

— 702_1, 2026-12-17 (READ-ONLY; подписанные артефакты не переписывались; код/Git/runtime/пороги не менялись)
