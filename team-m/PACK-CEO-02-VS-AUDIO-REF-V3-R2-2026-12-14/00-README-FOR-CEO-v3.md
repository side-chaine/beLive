# CEO-REVIEW-PACK · v3 · ответ на REVIEW 2026-12-14

**От:** 006 · **Кому:** CEO · **Режим:** document-only revision (новых запусков после ревью не было)
**Пакет:** `CEO-REVIEW-PACK-v3-2026-12-14/` (data + docs), канон в `team-m/reports/006/02-VS-04-COMPARE/`

> **Round 2 (после CEO REVIEW V3):** закрыты 6 REQUIRED CORRECTIONS — см. `06-ROUND2-CORRECTION-LOG.md`.

---

## 1. Что сделано по 8 REQUIRED CORRECTIONS

Все 8 закрыты; подробно — `01-CORRECTION-LOG.md`. Коротко:

1. **Y-калибровка.** Обе формулы корректны и описывают разное: `y_line(k)` — линии сетки (границы строк),
   `pitch(y)` — центры строк. Связь: `pitch(y_line(k)) = k − 0.465` (константа по всем k). Систематического
   сдвига нет: 02-MIDI↔центры плашек median +0.095 st; подписанная 02−pYIN median +0.010 st (n=787).
2. **Gap.** Код всегда использовал ≤60 ms; устаревший комментарий («2 columns ~33ms») исправлен. CSV не менялся.
3. **Длительности.** Добавлены `sampling_resolution_ms=16.46`, `observed_span_ms=ncols×16.46`,
   `duration_support_class` (LOW≤3 / MED 4–9 / HIGH≥10). 37 событий: LOW 18, MED 13, HIGH 6.
4. **Sync ±50 ms отозвано.** Эмпирика onset: n=12, median −18 ms, IQR [−55.5; +13.5], range [−60; +79] ms.
   Синхронизация не откалибрована; события ≤100 ms — time-confidence LOW; нужен synthetic probe.
5. **FFT унифицирован:** канон N=2048, Hann, 16 kHz, ±40 центов, медиана по кадрам. `data/spectral-v3-37.csv`.
   Спектр — **вспомогательное**, не решающее свидетельство; старое утверждение «спектр подтверждает pYIN» снято.
6. **Воспроизводимость:** в `data/` — все входы (9 PNG, MIDI, pYIN CSV, windows map, contour, FLAC 16k mono
   с проверенным decode SHA, скрипты), `data/INPUTS-SHA256.txt` (24 записи).
7. **Source 06 (MIDI) — derived:** не подтверждает F0 и не подтверждает REAL-EVENT; только геометрия/ноты.
   Все прежние формулировки «SUPPORTED совпадает с 02-MIDI» удалены.
8. **Таксономия v3:** `LIKELY_SOURCE01_GLITCH` / `AUDIO_SUPPORTED_EVENT` / `SOURCE_DISAGREEMENT` / `UNCLEAR` +
   уровень поддержки. Итог 37: **29 / 1 / 7 / 0**; октавные 19: **15 / 0 / 4 / 0** (не «19 доказанных ошибок»).

**Сверх того (по своей инициативе):** Source 04 переименован в `OWNER annotation (human evidence)` с
confidence; спектральная бинарная аргументация ретрагирована (см. #5).

---

## 2. Раскрытие (disclosure): Phase 1 уже выполнялся по OWNER GO до этого ревью

До получения REVIEW, по прямому GO OWNER, были выполнены: Source 05a (Praat), 05b (CREPE), синтетическая
калибровка, пересчёт 37 интервалов вторым/третьим алгоритмом. Артефакты — `PHASE-1-SOURCE05/` (репо);
в этот document-only ZIP не включены. См. `PHASE1-DISCLOSURE.md`. После ревью новых запусков не было
(пересчёт v3-таблиц сделан из уже имеющихся данных — document correction). CEO может решить:
принять эти результаты как уже-произведённые или оставить их закрытыми до нового OWNER GO.

---

## 3. Что внутри

| Файл | Что |
|---|---|
| `00-README-FOR-CEO-v3.md` | вход (этот файл) |
| `01-CORRECTION-LOG.md` | 8 пунктов + доказательства, дополнительные корректировки, §1 Y-калибровка |
| `02-METHODOLOGY-AUDIT-v3.md` | методика v3: геометрия, правила, длительности/sync, спектр, таксономия, границы |
| `03-SOURCES-SYSTEM-v3.md` | Source 01–06 (обновлено), инварианты, таксономия |
| `04-IMPLEMENTATION-PLAN-v3.md` | фазы по решениям CEO (P1/P2 plan approved; P3 Path A recommended; P4–5 deferred; parity proof) |
| `05-OWNER-ACTIONS-v3.md` | что нужно от OWNER |
| `PHASE1-DISCLOSURE.md` | раскрытие по Phase 1 (выполнено до ревью по OWNER GO) |
| `data/02-vs-audio-mismatch-v3.csv` | 37 интервалов: длительности, 4 источника, support, status_v3, спектр-метрики |
| `data/spectral-v3-37.csv` | канон спектра (FFT 2048) — сырые значения |
| `data/source-matrix-37.csv` | p02 / pYIN / Praat / CREPE по 37 интервалам |
| `data/…` | 9 PNG, MIDI, pYIN CSV, windows map, anomalies, contour, FLAC, скрипты, `INPUTS-SHA256.txt` |
| `SHA256SUMS.txt` | SHA всех файлов пакета |

---

## 4. Проверка (минимальная)

```bash
cd data && sha256sum -c INPUTS-SHA256.txt
python3 - <<'EOF'
import csv
r=list(csv.DictReader(open('02-vs-audio-mismatch-v3.csv')))
from collections import Counter
print(len(r), Counter(x['status_v3'] for x in r))
print(Counter(x['duration_support_class'] for x in r))
EOF
# -> 37; {'LIKELY_SOURCE01_GLITCH': 29, 'AUDIO_SUPPORTED_EVENT': 1, 'SOURCE_DISAGREEMENT': 7}
# -> {'LOW': 18, 'MED': 13, 'HIGH': 6}
# пересчитать 02↔pYIN: scripts/compare_02_curve_vs_audio.py (из data/, после decode flac→raw)
```

---

## 5. Что просим у CEO

1. Подтвердить закрытие 8 corrections (или указать, что осталось).
2. Учесть `PHASE1-DISCLOSURE` — решить, принимать ли уже полученные Phase 1 данные.
3. Phase 3: подтвердить Path A условием **runner parity proof** (Phase 3.3 плана).
4. Phase 4–5 — остаются DEFERRED до готовности reference system и baseline.

---

Вывод:
v3 закрывает все 8 REQUIRED CORRECTIONS; v2-классификация заменена таксономией v3 (29 LIKELY / 1 SUPPORTED / 7 DISAGREEMENT / 0 UNCLEAR);
спектр и sync переформулированы (без «±50 ms» и без бинарного спектр-вердикта). Готово к re-review.

Проверено:
Y-калибровка (line vs center, +0.095/+0.010 st), gap 60ms, dur fields (LOW18/MED13/HIGH6),
onset n=12 (median −18, range −60..+79), FFT 2048 канон, INPUTS-SHA256 (24 записи), 37/29/1/7/0.

Риск:
Phase 1 выполнен до ревью (раскрыто); статусы PRELIMINARY; 7 спорных — до OWNER annotation;
синхронизация не откалибрована; 04-контур отсутствует.

Следующий шаг:
CEO re-review v3 → OWNER annotation (5–10 меток) → Phase 3 Path A с parity proof.
