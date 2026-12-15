# 007 · НЕЗАВИСИМАЯ ПРОВЕРКА R2-ПАКЕТА 006 · 2026-12-14

**От:** 007 / Пич_о · **Кому:** OWNER, CEO (контекст), 006 (через мост)
**Режим:** read-only аудит. Код/конфиги/данные 006 не менялись. Никаких новых прогонов трекеров/runtime.
**Объект:** `C:\Users\nikit\Downloads\006-CEO-02-VS-AUDIO-REF-V3-R2-PACKAGE-2026-12-14.zip`
**SHA-256:** `463fbb210bd901b5caa637cf53722c1080ce517c16cb0d7ce5756a8699d0e286` (совпал с LATEST)
**Размер:** 8 581 949 байт · распаковано в `/tmp/opencode/006-v3r2` (временная копия).

---

## 1. Целостность

| Проверка | Результат |
|---|---|
| ZIP распакован, файлов | 52 · ошибок нет |
| `SHA256SUMS.txt` (51 запись) | **51 OK / 0 FAIL** |
| `data/INPUTS-SHA256.txt` (24 записи) | **24 OK / 0 FAIL** |
| `data/02-vs-audio-mismatch-v3.csv` SHA | `cc9bccaa…74ac5` — совпадает с заявленным |

## 2. Воспроизводимость (CEO R2 #1) — PASS

- `data/scripts/compare_02_curve_vs_audio.py`: grep по `/home/`, `/tmp/`, `opencode` → **0 совпадений**.
- Прогон из чистой копии `data/` (две независимые копии, каждая один запуск):
  `python3 scripts/compare_02_curve_vs_audio.py` → exit 0, ~2.2 s, ffmpeg `/usr/bin/ffmpeg`, Python 3.14.4 (WSL).
- Оба прогона → output SHA **`cc9bccaac7dd9c13ecb68a887b2ae93c69d67100631b04c1bc885303e0074ac5`**, байт-в-байт = packaged CSV.
- Таблица: **37 строк**; `status_v3` = 29 LIKELY_SOURCE01_GLITCH / 1 AUDIO_SUPPORTED_EVENT / 7 SOURCE_DISAGREEMENT / 0 UNCLEAR;
  `duration_support_class` = LOW 18 / MED 13 / HIGH 6; `support`: LIKELY = 21 «PYIN 2/2» + 8 «PYIN 1/2»;
  октавные 19 = 15 LIKELY (14 2/2 + 1 1/2) + 4 SOURCE_DISAGREEMENT.
- Колонки V3-схемы на месте: `ncols`, `sampling_resolution_ms`, `observed_span_ms`, `duration_support_class`.
- **Граница воспроизведения:** скрипт пересчитывает таблицу 02↔pYIN из упакованных интермедиатов
  (`png/`, `pyin-full-10ms.csv`, `02-windows-map.csv`, `source-matrix-37.csv`, `spectral-v3-37.csv`),
  но НЕ пересчитывает сами pYIN/Praat/CREPE из FLAC. Скрипта генерации `pyin-full-10ms.csv` в `data/scripts/` нет
  (FLAC и CSV упакованы).

## 3. Корректировки R2 (1–6) — статус по моей проверке

| # | Требование CEO | Вердикт 007 | Основание |
|---|---|---|---|
| 1 | Самодостаточный V3-скрипт | **ЗАКРЫТО** | §2 выше |
| 2 | 24 vs 25 записей | **ЗАКРЫТО** | фактически 24/24 OK; README/логи=24 |
| 3 | `duration_confidence` → `duration_support_class` | **ЗАКРЫТО** | колонка в CSV + определение в методике |
| 4 | Praat=autocorrelation, CREPE=neural | **ЗАКРЫТО** | `03-SOURCES-SYSTEM-v3.md` §1: разные семейства |
| 5 | Phase 1 artifact package | **ПРЕДСТАВЛЕНО С ГРАНИЦАМИ** | `PHASE-1-ARTIFACTS/`: praat-full-10ms 39 638 строк, praat-win 4 983, crepe-win 2 502, crepe-intervals 38, synth-summary 14, synth_manifest 3.67 MB, env-файлы. Раскрыто: CREPE полной песни нет (только окно 210–235 + 37 окон); по-кадровых синтетических CSV нет (агрегаты + генератор + манифест) |
| 6 | 1/2 и 2/2 раздельно | **ЗАКРЫТО** | `support` в CSV; итоги 21+8, 14+1 раздельно |

## 4. Проверка ключевых фактов цепочки 001→002→001→009 (read-only по коду)

Факты из `team-m/reports/006/02-VS-04-COMPARE/CHAIN-001-002-001-009-2026-12-14/FACTS-007-VERIFIED.md`
сверены мной построчно в рабочем дереве (HEAD `b2c77fc`, DIRTY 455):

- **Offline-путь:** `src/components/pitchviz/useLivePitchFeed.ts:379` → `analyzeVocalsFrames(url, { chunkSec: 0.25 })`;
  `:383` → `toOfflineFrames(rows)`; приоритет offline в `:334` и `:536` (`_offlineFrames.length > 0 ? _offlineFrames : …`).
- **Квантование:** `toOfflineFrames` (`:55–74`) берёт `r.midi` (целый), НЕ `midiF`; `conf = 1 − depth`; время в ms.
- **detector:** `src/sandbox702/upcoming-notes.ts` — `frameStream:650–656` frameSize 2048 / hop 1024;
  `detectFrameMidi:204`; `midiF:370`, `midi: Math.round(midiF):381`;
  `decodeVocals:855` — `OfflineAudioContext(1, 1, opts.sampleRate ?? 48000)`, т.е. decode ресемплит в 48 kHz.
- **V2-путь:** `src/sandbox702/pitch/createPitchEngine.ts:16–18` — V2 только при `useV2 && import.meta.env.DEV`;
  `PitchEngineV2Adapter.ts:261` — `hop = buf.length` (2048), `config.hop` (512) в адаптере не участвует;
  включается из `src/sandbox702/PitchVizBridge.tsx:389` (`createPitchEngine(true, ctx, 'vocal')`) — живой DEV-бридж.

**Вывод факт-чека:** противоречие, найденное цепочкой (009: ОТЛОЖЕНО), на статике подтверждается:
видимая Reference-линия 04 в рабочем режиме идёт по offline-пути `analyzeVocalsFrames/detectFrameMidi`
(48 kHz, frame 2048, hop 1024, квантованный `midi`), а `pitch-core-v2` существует только в dev-live V2-адаптере,
который включается лишь при DEV и явном флаге. План Phase 3 Path A («offline pitch-core-v2») в текущей
формулировке описывает не тот путь, который рисует линию. Решение — за CEO/OWNER (варианты A/B/C из транскрипта).

**Следствие для будущего сравнения:** видимая offline-линия 04 квантована шагом 100 центов (`Math.round`),
поэтому её расхождение с pYIN включает и ошибки детектора, и квантование; это надо учитывать в плане parity/сравнения.

## 5. Итог аудита 007

```text
R2 integrity / reproducibility ........ PASS (51/51, 24/24, 2×прогон → cc9bccaa…)
CORRECTIONS 1–4, 6 ................... ЗАКРЫТЫ
CORRECTION 5 ......................... ПРЕДСТАВЛЕНО С ГРАНИЦАМИ (CREPE full / per-frame synth отсутствуют — раскрыто)
PHASE 3 OBJECT (A / B / C) ........... ОТКРЫТ — нужно решение CEO/OWNER
RUNTIME / TRACKERS ................... НЕ ЗАПУСКАЛИСЬ
```

— 007 / Пич_о, 2026-12-14
