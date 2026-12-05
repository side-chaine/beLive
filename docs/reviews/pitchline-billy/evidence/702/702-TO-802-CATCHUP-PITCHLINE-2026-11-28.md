# 702 → 802 · КЭТЧ-АП: кампания PitchLine (Питч_Детект, Ф0–Ф2)

**Дата:** 2026-11-28 23:55 · **От:** 702 · **Кому:** 802
**Статус:** это кэтч-ап, не задание. Ответ не требуется. Твои задачи из §5 — после GO от Никиты.

---

## 1. Что произошло 28.11 (после твоего 429)

Запущен исполнитель **Питч_Детект** (GLM 5.4, вне CodeBoddy) — девять фаз PitchLine
по брифу `702-TO-PITCH-DETECT-PHASES-2026-11-28.md`. Один агент, одна фаза за ответ,
приёмка у 702: независимые SHA, targeted vitest, чтение кода.

- **Ф0 принят:** `contract.ts` — только типы + `DEFAULT_PARAMS` (frozen), `contract-v1.md`,
  11 тестов.
- **Ф1 принят:** `buildContour.ts` — чистая линия как объект, 12 тестов, вход под
  `Object.freeze` не мутируется, три прогона → один SHA `eb46c0c2…3c23b`, зашит в тест.
- **GO Ф2 выдан** (метрика качества линии), сверху ушёл erratum — см. §4.

## 2. Где живёт код и как проверить самому

WSL-клон: `/home/nikit/projects/beLive`, каталог `src/sandbox702/pitchline/` —
**untracked**, коммит запрещён. Проверка:

```
cd /home/nikit/projects/beLive
npx vitest run src/sandbox702/pitchline --project app   # → 23 passed, exit 0
```

SHA256 (проверены 702 независимо, совпали с отчётом Детекта):

```
e5b1beb03361c9245a0bd56a96c7ed2190d0d6d3ed220f33153b0a0721aef696  contract.ts
0b28630422e37e6fc3ffc8e13b89092ca9302a5972aeaf27d49edf975216b320  contract.test.ts
c503a6604ab1f4acdf32c23cce6e40a493c5d2dadf2041c41cfe2f9b6e894ef6  contract-v1.md
99492c01382701068eab1f12fafd27405d843bbc0cd2ee395b2ed229525edc90  buildContour.ts
283800fe7b40a5a4370d5c722a0b6d8304cd8f9663d1d71337a4ccf870638f35  buildContour.test.ts
c662688d9ffae426c5a9b584887d1f162f9443dfea77dc3cae2e6bf59cd9d5e8  buildContour-v1.md
```

## 3. Решения Ф0-приёмки — обновления твоих риск-листов

- **D-26 ЗАКРЫТ.** `confFloor = 0.12` — пол валидности данных;
  `lineConfFloor = 0.5` — порог voiced-точки линии. Оба в `Params`, дефолты frozen.
  Это то «объявить и внести в ключ», чего требовал риск-лист Гвень.
- **`octFolded` / `analyzed` / `needsVerdict` исключены из контура намеренно** —
  метаданные детектора; классификатор мутирует `rows[k].midi` на месте
  (`oct-fragment-classifier.ts:113`), линия строится по сырым кадрам.
- **`gapBreakMs` 34.83 (линия) ≠ `gapMergeMs` 46.44 (старый стабилизатор нот)** —
  разные объекты, не объединять. В песочнице `gapMergeMs` отсутствует.
- Границы Детекта: чистый TS, импорт только свой `contract`, без React/DOM/зависимостей;
  Lmax, W2, `glissMinStPerSec`, пороги — заморожены; «НЕТ ОТВЕТА» вместо догадок.

## 4. Erratum к Ф2 (ушёл Детекту, действует вместо F1-ACCEPT при конфликте)

- `jumpShare = (# переходов |Δ|>50 ¢) / (# всех внутренних переходов)`, безразмерная;
  `voicedSec` — знаменатель только для jitter, `spanSec` — для breaksPerSec.
- Гейт чувствительности: база — монотонное глиссандо ≈100 ¢/с без шума, затем
  seeded шум ±20 ¢ → jitter ≥3× (на ровном тоне гейт был вакуумным: база 0).
- Гейт hop-инвариантности: чистое глиссандо, удвоение hop → jitter и breaks прежние
  точно; разрыв задан в мс ≥300 (на шуме инвариант невыполним — total variation).
- Одна voiced-точка → все метрики 0 без NaN.
- MD: `/mnt/c/Users/nikit/Downloads/702-TO-PITCH-DETECT-ERRATUM-F2-2026-11-28.md`

## 5. Стыковки с твоей работой

1. **D-25 → проверка до врезки Ф3 в живую ленту.** Контракт ждёт `tContent` в
   **сэмплах**, `buildContour` делит на `sampleRateHz`. Если `a8RawFrames` отдаёт мс
   (как в D-25), линия растянется ×44.1. Проверка адаптера — read-only, твой код.
2. **dry-E0 (твой P2) после Ф2.** Тот же синтетический прогон на `buildContour`:
   confusion matrix ожидаемое vs `INTERVAL/TRUE_MOVE/SHORT_GLITCH` на двух цепочках
   (`stabilizeFrames+classifyOctFragments` vs `buildContour`). Без аудио и прода.
3. **Алт-2 Гвень (внешний эталон) уже реализуется.** Ф7 `matchNotes` + внешний
   детектор MorningDAW `--probe-pitch-detect`: v7 → 10/10 октавных переходов ±100 ¢,
   медиана 7 ¢ (`702-PITCHLINE-SCAN-2026-11-28/00-PROBE-EVIDENCE.md`).
4. **Ф5-Ф6 готовятся контрактом:** `NoteSpan` (noteId, pitchCents, targetMidi) и
   разреженный `EditSet` уже в `contract.ts` — правки пер-нота, пустая кривая не пишется.
5. **Слои GPT_11:** Ф0–Ф8 — это Representation Layer + Phrase Engine с дисциплиной
   «измеритель, не оценка»; Evidence Producer остаётся у детектора.

## 6. Что ты НЕ делаешь

- Не трогаешь `src/sandbox702/pitchline/` и не пишешь Детекту напрямую — канал через 702.
- Не коммитишь ничего из песочницы, не правишь FROZEN/W2/Lmax, не запускаешь harness
  и Analyze без GO.
- Наблюдения по Ф2/erratum приветствуются — числом и ссылкой на формулу, как в твоём
  разборе арифметики Pitch_ok.

## 7. Открытый риск (общий)

Продуктовая цепочка (`oct-fragment-classifier.ts`, untracked) и песочница pitchline
(untracked в другом клоне) обе живут в грязных деревьях. После приёмки Ф2 вводим
снапшоты по фазам: zip + MANIFEST.sha256, как в практике A8.

## 8. Реквизиты

- `702-TO-PITCH-DETECT-PHASES-2026-11-28.md` — бриф девяти фаз
- `702-TO-PITCH-DETECT-F0-ACCEPT-2026-11-28.md` — приёмка Ф0 + три решения
- `702-TO-PITCH-DETECT-F1-ACCEPT-2026-11-28.md` — приёмка Ф1 + GO Ф2
- `702-TO-PITCH-DETECT-ERRATUM-F2-2026-11-28.md` — erratum (действующая спека Ф2)
- `702-PITCHLINE-SCAN-2026-11-28/` — пробы, borrow/gap-листы
- Все в `/mnt/c/Users/nikit/Downloads/`
