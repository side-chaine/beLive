# 005-СУЖЕННЫЙ ПРОЧЕС · Context7 + первоисточники · 2026-11-30

**Задача:** GO 2 от 702. basic-pitch и onnxcrepe — через Context7; SwiftF0 / RIN / PESTO / onnxruntime-web — webfetch на первоисточники. Баланс не кладём, 005 не поднимаем. Код не тронут, коммита нет, в мост не писал.

---

## 1. Статус Context7

| Что | Статус |
|---|---|
| `context7` MCP в моей сессии | **работает**, v4.9.1, без ключа и OAuth |
| `/spotify/basic-pitch` | **проиндексирован** (524 сниппета, benchmark 72.78) — отдаёт константы с путями файлов и строками |
| `/yqzhishen/onnxcrepe` | **проиндексирован** (50 сниппетов, benchmark 97) |
| `/marl/crepe` | **не найден** — только webfetch на `raw.githubusercontent.com` |
| swift-f0, rin, pesto, onnxruntime-web | **не проиндексированы** — только webfetch (github raw, PyPI JSON, npm registry) |
| Субагенты 005-A / 005-B | падали с `Insufficient Balance` — по решению 702 не поднимаем |

---

## 2. Таблица фактов

### 2.1 Basic Pitch · Apache-2.0 · Context7 `/spotify/basic-pitch`

| Факт | Значение | Источник | Статус |
|---|---|---|---|
| Лицензия | Apache-2.0, «Copyright 2022 Spotify AB» | `LICENSE:1-3` (raw github) | VERIFIED |
| `DEFAULT_MIN_NOTE_LEN` | `11` кадров | `note_creation.py:43-50` | VERIFIED |
| `ENERGY_TOLERANCE` | `11` — «frames of sub-threshold energy before a note ends» | там же | VERIFIED |
| `N_PITCH_BEND_TICKS` | `8192` (макс. тик = 2 полутона) | там же | VERIFIED |
| `PITCH_BEND_SCALE` | `4096` (тиков на полутон) | там же | VERIFIED |
| `MIDI_OFFSET` | `21` | там же | VERIFIED |
| `MAX_FREQ_IDX` | `87` | там же | VERIFIED |
| `MAGIC_ALIGNMENT_OFFSET` | `0.0018` | там же | VERIFIED |
| `FFT_HOP` | `256` | `constants.py` | VERIFIED |
| `AUDIO_SAMPLE_RATE` | `22050` | `constants.py` | VERIFIED |
| `CONTOURS_BINS_PER_SEMITONE` | `3` | `constants.py` | VERIFIED |
| `ANNOTATIONS_N_SEMITONES` | `88` | `constants.py` | VERIFIED |
| `N_FREQ_BINS_CONTOURS` | `264` | `constants.py` | VERIFIED |
| `ANNOTATIONS_BASE_FREQUENCY` | `27.5` Гц | `constants.py` | VERIFIED |
| `predict(minimum_note_length)` | `127.7` мс → `round(ms/1000*22050/256)` = 11 кадров | api-reference `predict` | VERIFIED |
| `onset_threshold` / `frame_threshold` | `0.5` / `0.3` | там же | VERIFIED |
| `melodia_trick` | `True` по умолчанию | там же | VERIFIED |
| Модель | `n_harmonics=8`, по 32 фильтра на ветвь | `models.model()` | VERIFIED |
| Бэкенды `Model` | TF SavedModel / CoreML `.mlpackage` / `.tflite` / **`.onnx`** | `Model.__init__` | VERIFIED |
| **Файл модели в репо** | **`nmp.onnx` = 230 444 байта** (рядом `nmp.tflite` 204 448) | `saved_models/icassp_2022` (github API) | VERIFIED |

Алгоритм `output_to_notes_polyphonic` (дословно по докам): ограничить частоты → вывести онсеты → `scipy.signal.argrelmax` → идти вперёд от онсета, пока **`energy_tol` подряд** кадров ниже `frame_thresh` → требовать длину `> min_note_len` → **обнулить потреблённую энергию и соседние частотные бины** → записать `(start, end, freq_idx+21, amp)`. `melodia`-проход повторяет выборку пиков по остаточной энергии.

`get_pitch_bends(contours, note_events, n_bins_tolerance=25)`: ±25 контурных бинов, гауссово окно `std=5`, argmax по кадрам.

### 2.2 CREPE · `crepe/core.py` (webfetch raw)

| Факт | Значение | Источник | Статус |
|---|---|---|---|
| `to_local_average_cents` | окно `center−4 … center+5` = **9 бинов**, взвешенное среднее | `core.py` | VERIFIED |
| Карта центов | `np.linspace(0, 7180, 360) + 1997.3794084376191` → шаг **19.94 ¢** | `core.py` | VERIFIED |
| `to_viterbi_cents` | `transition = np.maximum(12 - abs(xx-yy), 0)` → ненулевые при `|Δ| ≤ 11` бинов | `core.py` | VERIFIED |
| 11 бинов в центах | 11 × 19.94 = **219.4 ¢** | арифметика по двум строкам выше | VERIFIED (расчёт) |
| «dither ±20 ¢» | в `core.py` **отсутствует** (0 вхождений `dither`) | grep по файлу | VERIFIED (отсутствие) |
| onnxcrepe | MIT; модели `full/large/medium/small/tiny`; `CrepeInferenceSession` | README + Context7 | VERIFIED |

### 2.3 SwiftF0 · PyPI `swift-f0` 0.3.0 · MIT (badge + LICENSE), поле `license` в PyPI = `null`

| Факт | Значение | Источник | Статус |
|---|---|---|---|
| Параметры (статья) | **95 842** | arXiv 2508.18440 HTML: «SwiftF0 requires only 95,842 parameters» | VERIFIED |
| Параметры (репозиторий/PyPI) | **14 386** | README: «A small neural network with 14 386 parameters»; PyPI description — та же строка | VERIFIED |
| CREPE для сравнения | 22 млн параметров, 42× медленнее | статья | VERIFIED |
| `SAMPLE_RATE` | 16 000 Гц | README API | VERIFIED |
| `FRAME_PERIOD` | 0.016 с | README API | VERIFIED |
| `FMIN` / `FMAX` | 46.875 / 2093.75 Гц | README API | VERIFIED |
| Lookahead стрима | **176 мс** (кадр финален, когда пришло 176 мс после него) | README API | VERIFIED |
| Скорость | 180× реального времени на 1 ядре; стрим 20 мс чанки ≈16×, 100 мс ≈60× | README | VERIFIED |
| Voicing | `confidence ≥ 0.5` | README | VERIFIED |
| `loudness_db` | RMS 32 мс вокруг кадра; используется `segment_notes` | README | VERIFIED |
| `segment_notes(pitch_hold_ms=80.0)` | новая высота становится нотой, если держится **дольше** hold; **повтор той же высоты делится по провалу громкости** | README API | VERIFIED |
| Браузер | демо «runs entirely client-side with **ONNX Runtime Web**» | README | VERIFIED |
| Ограничение полосы | `fmax ≥ 1.04125 · fmin` (полоса ≥4 %); вне полосы кадр = unvoiced | README | VERIFIED |
| Длинное аудио | окна по 30 с | README | VERIFIED |
| CHANGELOG 0.3.0 (2026-09-25) | «The weights are unchanged» — веса не менялись | CHANGELOG | VERIFIED |

### 2.4 RIN · `rin-pitch` · MIT

| Факт | Значение | Источник | Статус |
|---|---|---|---|
| Лицензия | `license = "MIT"` в `pyproject.toml` | raw pyproject | VERIFIED |
| API | `smooth_pitch(x, f0, strength, sr, hop_length, hops=(1,5))` | README | VERIFIED |
| Домен | **центы**, `NaN` = unvoiced; пакет **никогда не конвертирует единицы** | README | VERIFIED |
| `vqt_diff_calculator` | `max_diff_cents=600`, `bins_per_octave=36`, `n_bins=252`, Pearson (mean-subtracted) xcorr, вес `arcsin x` peak2mean | README | VERIFIED |
| `lp_smoother` | двойная min-cost циркуляция, **HiGHS** | README | VERIFIED |
| **Расширяемость** | `solver=` — любой callable по контракту `rin.interfaces.Solver` | README «Plugins» | VERIFIED |
| Статус | submitted to ICASSP 2027 | README | VERIFIED |
| JS/TS порт | **нет данных** (в README/репо не упомянут) | — | НЕТ ДАННЫХ |

### 2.5 PESTO · `pesto-pitch` · **LGPL-3.0**

| Факт | Значение | Источник | Статус |
|---|---|---|---|
| Лицензия | «GNU Lesser General Public License Version 3» | `LICENSE.md:1-3` | VERIFIED |
| Модели | `mir-1k_g7`, `step_size`, `sampling_rate` | README | VERIFIED |
| Стриминг | `load_model(..., streaming=True, max_batch_size=N)`, внутренний circular buffer | README | VERIFIED |
| ONNX-экспорт | `python -m realtime.export_onnx`; «more than twice as fast as TorchScript», **~0.7 ± 0.03 мс**, stateless → кэш руками | README | VERIFIED |
| v2 | arXiv 2508.01488 | README Citation | VERIFIED |
| Абляция `L_inv` | в README **не описана** | — | НЕТ ДАННЫХ |

### 2.6 onnxruntime-web · npm `latest`

| Факт | Значение | Источник | Статус |
|---|---|---|---|
| Версия | **1.31.1** | `registry.npmjs.org/onnxruntime-web/latest` | VERIFIED |
| Лицензия | MIT | там же | VERIFIED |
| Сборки | `ort.wasm.min.js`, `ort.webgpu.min.js`, `ort.jspi.min.js`, `ort.all.min.js` | там же (`exports`) | VERIFIED |
| SIMD + потоки | бинарь `ort-wasm-simd-threaded.wasm` (+ `.jsep`, `.jspi`, `.asyncify`) | там же | VERIFIED |
| Размер пакета | 511 файлов, unpacked **150 622 959 байт** | там же | VERIFIED |

---

## 3. Топ-5 actionable под наши дыры (без смены детектора)

1. **Basic Pitch как второй оракул в браузере — уже готовый файл.** `nmp.onnx` = **225 КБ**, Apache-2.0, лежит в репо Spotify, а `Model` официально поддерживает ONNX-бэкенд. onnxruntime-web 1.31.1 (MIT, wasm SIMD+threads) его тянет. Это закрывает «нет внешнего ground truth» в той части, где нужен **независимый взгляд на те же окна**, без сервера и без аккаунтов. Стоимость — один `<script>` и 225 КБ.
2. **`ENERGY_TOLERANCE = 11` — их ответ на наш «провал 6 кадров».** Они не разрывают ноту, пока под порогом не наберётся 11 кадров подряд. При нашем hop 23.22 мс эквивалент — **5.5 кадра**. Наш провал 6 кадров у них бы **не разорвал** ноту. Это правило сегментации, не F0.
3. **`segment_notes(pitch_hold_ms=80)` + `loudness_db` — деление нот по громкости, а не по питчу.** Повтор той же высоты у них делится провалом громкости; новая высота становится нотой только после 80 мс удержания. Прямой рецепт для наших 2-кадровых провалов: питч-провал → кандидат, громкость → решение.
4. **RIN без HiGHS возможен — через `solver=`.** `lp_smoother` подменяется любым callable по контракту. То есть многоходовые относительные разности (`hops=(1,5)`) можно взять, а LP заменить на взвешенный least-squares/медиану. Масштабы в наших кадрах: hop 1 = 23 мс, hop 5 = 116 мс — ровно наш «провал 6 кадров».
5. **PESTO: механизм стриминга с circular buffer + stateless ONNX ~0.7 мс.** Как **идею** (кэш состояния между чанками, фиксированные sr/step в компилированной модели) — брать; как **код** — нет (LGPL-3.0).

---

## 4. Коррекции наших убеждений

1. **«Предел CREPE 11 бинов = 220 ¢» — верно по числу, неверно по механизму.** Ограничение живёт в `to_viterbi_cents` (transition prior), а не в локальном декодере: `to_local_average_cents` — окно **9 бинов** (center±4). Практический вывод не меняется (220 ¢), но если брать CREPE арбитром — ограничение накладывает именно Viterbi-путь.
2. **«CREPE dither ±20 ¢» — в `core.py` отсутствует.** 0 вхождений `dither`. Это свойство обучающих меток из статьи, а не декодера. Нельзя ссылаться на него как на защиту от октавных ошибок в рантайме.
3. **SwiftF0: 14 386 против 95 842 — оба числа из первоисточников, расхождение НЕ решено.** Статья: 95 842. README и PyPI-описание: 14 386. CHANGELOG 0.3.0 говорит «weights are unchanged», значит обновлением весов это не объясняется. HYPOTHESIS: в статье описана другая конфигурация (или считается вместе с фронтендом). Нужен ответ автора — не выдавать одно за другое.
4. **`k=±2` вне нашей полосы — подтверждается косвенно и по-чужому.** У Basic Pitch pitch bend официально ±2 полутона (`N_PITCH_BEND_TICKS=8192` при `PITCH_BEND_SCALE=4096`), а контурная сетка ±25 бинов × 1/3 полутона = **±8.33 полутона**. То есть их архитектура допускает сдвиг втрое больше нашего классификатора — наш `[11.5, 12.5]` структурно узкий, это не баг константы, а выбор полосы.
5. **Наша арифметика кадров (уже поправлено 802):** `minLenSec=0.10` = **4.3 нашего кадра** (hop 23.22 мс), а не 8.6. Число 8.6 верно только в кадрах Basic Pitch (hop 11.61 мс).

---

## 5. ЧЕГО НЕ ДЕЛАТЬ

- **PESTO (LGPL-3.0) в бандл beLive не тащить.** LGPL в wasm-модуле — это требование возможности замены библиотеки пользователем; для web-бандла это отдельный юридический разбор. По умолчанию — NO-GO.
- **Не брать CREPE Viterbi как арбитр истины на октавах.** Его transition prior сам структурно запрещает прыжок больше 11 бинов → он «подтвердит» нашу узкую полосу по построению, а не по факту.
- **Не переносить `min_note_len=11` напрямую.** 11 × 11.61 мс = 127.7 мс; у нас 11 кадров = 255 мс. Только через `ms = n · hop`.
- **RIN без LP — это уже не RIN.** Брать идею `hops=(1,5)` и относительные интервалы, но не выдавать замену solver'а за их метод.
- **SwiftF0 46.875–2093.75 Гц** покрывает наш C2–C6 (65–1046 Гц) с запасом — но их модель не различает инструмент/голос и ловит фоновую музыку в паузах (сами предупреждают).

---

## 6. OPEN — нужен GO Никиты

1. **SwiftF0 14k/95k** — открыть issue у lars76 или прочитать PDF §3; до этого цифру не использовать в решениях.
2. **Внешний ground truth:** синтезированный ТОН (идея Никиты) + браузерный SwiftF0-демо/`nmp.onnx` как второй оракул. Любой прогон — отдельным GO.
3. **Пробный прогон `nmp.onnx` через onnxruntime-web** на наших 24 WAV стимула D — сравнить с Morning и с нами. Это единственный шаг, который реально проверяет пункт 3.1.
4. **PESTO `L_inv` абляция** — в README отсутствует, только в статье 2309.02265 / 2508.01488.
5. Любая правка кода — только по GO.

---

## 7. Файл

`team-m/zones/pitch/RESEARCH-005-NARROW-2026-11-30.md`

— 007 · Пич_оп · 30.11.2026
