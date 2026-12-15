# 005-A · Класс S (singing voice conversion): мелодия, форманты, октавные ошибки

Дата: 26.11.2026 · автор: 005 (ветка A) · заказ: 007 · прочитано в коде: seed-vc (main), RVC (main), so-vits-svc (4.1-Stable), DDSP-SVC (master), Amphion (main) + статьи R2-SVC, HQ-SVC, RMVPE, FCPE, ContentVec

---

## 1. ФАКТЫ

### 1.1 Механика: как F0 попадает в генератор

**Есть три разных способа, и они дают разную точность.**

**(A) Непрерывная F0 в явный гармонический источник (NSF) — самый точный путь.**
- RVC: `get_f0()` считает F0 в 50–1100 Гц, кадр 10 мс (`self.window=160` при sr=16000, `time_step = 160/16000*1000`). В генератор идут **две** вещи: `f0_coarse` (256 бинов) и `f0bak` — непрерывная кривая. В `GeneratorNSF.forward` непрерывный F0 апсемплится (`f0_upsamp`) и подаётся в `SourceModuleHnNSF` → `SineGen` → синус-источник с гармониками. [ДОКАЗАНО: `infer/vc/pipeline.py`, `infer/module/models.py`]
- so-vits-svc 4.1: `f0, uv = f0_predictor.compute_f0_uv(wav)` → `f0 = f0 * 2 ** (tran/12)` → в `net_g_ms.infer(c, f0=f0, uv=uv, ...)`. NSF `SineGen` строит `uv = (f0 > voiced_threshold)`, неозвученные кадры — шум. [ДОКАЗАНО: `inference/infer_tool.py`, `vdecoder/nsf_hifigan/models.py`]
- DDSP-SVC: F0 идёт **непрерывным** лог-скаляром в `Unit2Control`: `self.f0_embed((1 + f0/700).log())`, `nn.Linear(1, 256)`. Никакой кванторизации в бины. [ДОКАЗАНО: `ddsp/unit2control.py`]
- so-vits-svc diffusion-ветка: `x = unit_embed(units) + f0_embed((1+f0/700).log()) + volume_embed(volume)` — тоже непрерывный лог-F0. [ДОКАЗАНО: `diffusion/unit2mel.py`]

**(B) F0 → 256 бинов → эмбеддинг, а волна — из мела (BigVGAN). Точность теряется здесь.**
- seed-vc: `f0_fn = rmvpe.infer_from_audio`, `thred=0.03`; затем `length_regulator(S_alt, ylens=..., f0=shifted_f0_alt)`, внутри — `f0_to_coarse(f0, f0_bin)` с `f0_min=50`, `f0_max=1100`, `f0_bin=256`. Конфиг: `f0_condition: true`, `n_f0_bins: 256`, вокодер `bigvgan_v2_44khz_128band_512x`. [ДОКАЗАНО: `app_svc.py`, `modules/v2/length_regulator.py`, `configs/presets/config_dit_mel_seed_uvit_whisper_base_f0_44k.yml`]
- У BigVGAN **нет входа F0** — вызов `vocoder_fn(vc_target.float())`, только мел. Значит F0 на выходе **перевыводится из мела**. [ДОКАЗАНО вызовом; следствие — ВЕРОЯТНО]
- Опциональный HiFT-вокодер в seed-vc имеет собственный `ConvRNNF0Predictor` — F0 **предсказывается из мела** сетью, а не берётся из контура. [ДОКАЗАНО: `modules/hifigan/f0_predictor.py`]

**(C) Мелодия как дискретные просодические токены — самый грубый путь.**
- Amphion Vevo2: «Prosody Tokenizer … coarse-grained prosody tokens (which can also be interpreted as *melody contour*) … frame rate 6.25 Hz (56.25 bps)»; content-style токены — 12.5 Гц. [ДОКАЗАНО: `models/svc/vevo2/README.md`]

**Где именно теряется точность (числа):**
- 256 бинов на 50–1100 Гц по мел-шкале `1127·ln(1+f/700)` = 254 интервала → **≈47 центов/бин на 100 Гц, ≈27 на 200 Гц, ≈15 на 440 Гц, ≈10 на 1000 Гц**. [ДОКАЗАНО арифметикой по константам из кода RVC/seed-vc] Т.е. на мужских низах кванторизация — почти полтона, и это **не** «точная мелодия».
- У RVC это компенсируется тем, что рядом идёт непрерывный `f0bak` в NSF → итоговая высота задаётся синус-источником, а не бинами. [ДОКАЗАНО структурой `GeneratorNSF.forward`]
- У seed-vc непрерывного F0 на вокодер нет вообще → итоговая точность ограничена мел-сеткой: 128 мел-бинов, 0–8000 Гц, hop 512 при 44.1 кГц (11.61 мс) → **≈34 цента/бин в районе 200 Гц** (оценка по числу фильтров). [ВЕРОЯТНО — арифметика по конфигу, не замер]
- Кадр: у всех SVC 10 мс (RMVPE/CREPE нативно 10 мс, RVC hop 160/16000), у seed-vc F0 интерполируется на мел-кадр 11.61 мс. У нас hop 23.197 мс — **в 2.3 раза реже**. [ДОКАЗАНО для репо; наш hop — из канона]

### 1.2 Форманты: чьи на выходе

- **Источника форманты давятся энкодером контента.** ContentVec прямо заявлен как «disentangle … speaker variations from the content». [ДОКАЗАНО: arXiv 2204.09224 abstract]
- Остаточная утечка тембра признаётся и лечится ретривалом: RVC — «使用top1检索替换输入源特征为训练集特征来杜绝音色泄漏». [ДОКАЗАНО: README RVC]
- **Выходные форманты — целевые**, они задаются эмбеддингом спикера/стиля: RVC `gin_channels` (спикер-эмбеддинг в генераторе); so-vits `sid`; DDSP-SVC `spk_embed`; seed-vc `style2 = campplus_model(fbank(ref))` + мел-промпт референса. [ДОКАЗАНО: код всех четырёх]
- **Гласные** держатся контент-энкодером (HuBERT/ContentVec/XLSR/Whisper), а не спектром источника; кадры контента растягиваются под длину F0: `repeat_expand_2d(c, f0.shape[1])` в so-vits, `F.interpolate(..., scale_factor=2)` в RVC (50→100 fps). [ДОКАЗАНО]
- **Муж↔жен**: во всех четырёх SVC есть только сдвиг F0 (RVC `--pitch` в полутонах; so-vits `tran`; seed-vc `pitch_shift` + авто-выравнивание по медиане). **Масштабирования тракта (formant shift) в пайплайнах нет** — в CLI RVC параметров, кроме `--pitch/--f0-method/--protect/--index-rate/--rms-mix-rate`, не существует. [ДОКАЗАНО: `infer/cli.py`]
- Формант-независимый сдвиг высоты в открытых инструментах делается либо PSOLA-пересинтезом Praat (`Extract pitch tier → Multiply frequencies → Replace pitch tier → Get resynthesis (overlap-add)`), либо правкой только F0 при сохранении спектральной огибающей в WORLD (`synthesize(f0, sp, ap, fs)` — `sp` отдельно от `f0`). [ДОКАЗАНО API: parselmouth docs, pyworld README; свойство «PSOLA не двигает форманты» — ВЕРОЯТНО, в доке это не написано прямым текстом]

### 1.3 Вибрато и портаменто: копия или регенерация

- **Копируется** там, где непрерывный F0 идёт в источник: RVC/so-vits/DDSP. Но дискретизация 10 мс даёт 14–20 отсчётов на цикл вибрато 5–7 Гц (период 143–200 мс) — форма воспроизводится, фаза «дышит». У нас при 23.197 мс это 6.2–8.6 отсчёта/цикл. [ДОКАЗАНО структурой + арифметика]
- **Регенерируется** у seed-vc (в вокодер идёт только мел) и у Vevo2 (просодический токен 160 мс/кадр → меньше 1.3 токена на цикл вибрато; вибрато физически не влезает в токен). [ДОКАЗАНО: вызов вокодера, README Vevo2]
- **Сглаживающие архитектуры**: pYIN — HMM/Viterbi с `max_transition_rate` («maximum pitch transition rate in octaves per second», дефолт 35.92) и `switch_prob=0.01`; CREPE — Viterbi; RMVPE — Viterbi опционально; torchaudio `detect_pitch_frequency` — медианное сглаживание `win_length=30` **кадров** (при 10 мс это 300 мс — убивает вибрато). [ДОКАЗАНО: librosa `core/pitch.py` docstring, torchcrepe docs, torchaudio docs]

### 1.4 Октавные ошибки F0: что реально делают

- **Ни один из четырёх SVC не ищет октавные скачки по длине ноты.** В коде нет ни одной функции «octave correction»: RVC/so-vits/DDSP после экстрактора только (а) интерполируют неозвученные кадры `np.interp`, (б) квантуют в 256 бинов. [ДОКАЗАНО: `pipeline.py`, `infer_tool.py`, `preprocess.py` — grep по репо не даёт ни одного совпадения «octave»]
- **Что есть вместо этого:**
  1. **Viterbi по поверхности правдоподобия, а не по точкам.** torchcrepe: матрица переходов `max(12 - |i-j|, 0)`, «transitions farther than 12 bins apart are penalized to zero; this removes double/half-frequency errors». Бин CREPE ≈20 центов → скачок больше 240 центов за кадр **невозможен**. [ДОКАЗАНО: context7 torchcrepe, decode.md]
  2. **Тот же приём в RMVPE**, опция: `decode(hidden, thred, use_viterbi)` → `to_viterbi_f0` с `transition = np.maximum(30 - abs(xx-yy), 0)`, `N_CLASS=360` → максимум 600 центов/кадр. Дефолт в DDSP-SVC — **выключено** (`use_viterbi=False`). [ДОКАЗАНО: `encoder/rmvpe/inference.py`, `encoder/rmvpe/utils.py`, `constants.py`]
  3. **Confidence/periodicity gate**: CREPE `periodicity` → `MedianPool1d(pd,4)` → `torchcrepe.threshold.At(0.05)` → `MaskedAvgPool1d(f0,4)` (DDSP-SVC) / median(3)+`Silence(-60 dB)`+`At(0.05)`+mean(3) (so-vits). RMVPE: `maxx <= thred(0.03) → 0`. FCPE: `threshold=0.006`, `decoder_mode="local_argmax"`. [ДОКАЗАНО: `ddsp/vocoder.py`, `modules/F0Predictor/crepe.py`, `infer/rmvpe.py`, `infer/fcpe.py`]
  4. **Локальное усреднение вокруг пика**: RVC `to_local_average_cents` — взвешенное среднее по 9 бинам вокруг argmax (±80 центов) → сглаживает биновый дребезг, но не октаву. [ДОКАЗАНО: `infer/rmvpe.py`]
  5. **Глобальный якорь по медиане** (не покадрово): seed-vc `shifted_log_f0_alt[F0_alt>1] = log_f0_alt - median_log_f0_alt + median_log_f0_ori` при `auto_f0_adjust`; Amphion берёт `target_pitch_median` из `statistics.json`. [ДОКАЗАНО: `app_svc.py`, `models/svc/base/svc_dataset.py`]
  6. **Тренировочная устойчивость**: R2-SVC — «simulation-based robustness enhancement through random fundamental frequency (F0) perturbations» + NSF для гармоник/шума. [ДОКАЗАНО: arXiv 2510.20677 abstract]
  7. **Ручной сдвиг**: RVC `--pitch` (полутоны). Внешней подмены F0-кривой в текущем CLI **нет** (проверено по `infer/cli.py`). [ДОКАЗАНО]

**Вывод по классу S:** «точная мелодия» — это не «они решили октавы», а «у них есть непрерывный F0 + синус-источник, а ошибки гасятся вероятностным декодированием на 2-D поверхности и confidence-гейтом». Октавные блипы 1–3 кадра у них тоже живут — просто 10 мс и NSF делают их короче и менее слышимыми. [ВЕРОЯТНО — прямо в коде не утверждается, следует из отсутствия коррекции]

---

## 2. ТАБЛИЦА: репо × F0-экстрактор × как подан F0 × вибрато × чьи форманты

| Репо | F0-экстрактор (дефолт) | Как F0 подан в модель | Вибрато | Чьи форманты на выходе |
|---|---|---|---|---|
| **seed-vc** (v2) | RMVPE, `thred=0.03` [ДОКАЗАНО] | 256 мел-бинов (50–1100 Гц) → эмбеддинг в `length_regulator`; вокодер BigVGAN **без F0** [ДОКАЗАНО] | регенерируется из мела [ВЕРОЯТНО] | целевого: CAMPPlus-стиль + мел-промпт референса [ДОКАЗАНО] |
| **RVC** | `rmvpe` \| `pm` \| `fcpe` (CLI: pm/rmvpe) [ДОКАЗАНО] | coarse 256 бинов **+** непрерывный `f0bak` в NSF `SineGen` [ДОКАЗАНО] | копируется из контура (10 мс) [ДОКАЗАНО структ.] | целевого: спикер-эмбеддинг + тренировочные данные; `protect` 0–0.5 возвращает исходные фичи на неозвученных [ДОКАЗАНО] |
| **so-vits-svc 4.1** | `pm` \| `crepe` \| `harvest` \| `dio` \| `rmvpe` \| `fcpe` [ДОКАЗАНО] | `f0` + явная `uv`-маска в NSF; лог-F0 эмбеддинг в diffusion [ДОКАЗАНО] | копируется (10 мс) [ДОКАЗАНО структ.] | целевого: `sid` + ContentVec/HuBERT [ДОКАЗАНО] |
| **DDSP-SVC** (5/6) | `parselmouth` \| `dio` \| `harvest` \| `crepe` \| `rmvpe` \| `fcpe` [ДОКАЗАНО] | непрерывный `log(1+f0/700)` → `Linear(1,256)` [ДОКАЗАНО] | копируется (10 мс) [ДОКАЗАНО структ.] | целевого: `spk_embed` + harmonic oscillator [ДОКАЗАНО] |
| **Amphion Vevo2** | нет покадрового F0 в пайплайне: просодия = токены [ДОКАЗАНО] | токены мелодии 6.25 Гц [ДОКАЗАНО] | не представимо в токене → регенерация [ДОКАЗАНО по частоте] | целевого: style-preserved / style-converted режимы [ДОКАЗАНО README] |
| **R2-SVC** | не раскрыт в абстракте | NSF + F0-пертурбации при обучении [ДОКАЗАНО abstract] | н/д | целевого (speaker representation) [ДОКАЗАНО abstract] |
| **HQ-SVC** | не раскрыт («pitch and volume modeling») [ДОКАЗАНО abstract] | не раскрыт | н/д | целевого (decoupled codec) [ДОКАЗАНО abstract] |
| *референс:* Praat / pyworld | `to_pitch_ac` (voicing_threshold 0.6) / `dio`+`stonemask`, `harvest` | правка PitchTier / отдельные `f0` и `sp` | копируется точно (PSOLA) [ВЕРОЯТНО] | **исходного** — это единственный путь «сохранить свои форманты» [ДОКАЗАНО API] |

---

## 3. ТАБЛИЦА: приём против октавных срывов × репо × что делает × переносимость на наш кадровый контур

| Приём | Где | Что делает (числа) | Переносимость на наш hop 23.197 мс |
|---|---|---|---|
| **Viterbi по 360 бинам (RMVPE)** | DDSP-SVC (опция, дефолт off) | `transition = max(30-\|i-j\|,0)`, бин 20 центов → **≤600 центов/кадр**, затем локальное усреднение [ДОКАЗАНО] | **Высокая по идее, низкая по коду**: нам нужна 2-D салиентность, а не точки. При 23.197 мс потолок 600 центов/кадр всё ещё режет 1200-центовый блип в 1 кадре [ДОКАЗАНО арифметикой] |
| **Viterbi по 360 бинам (CREPE)** | torchcrepe дефолт; so-vits `crepe` | `max(12-\|i-j\|,0)` → **≤240 центов/кадр**; прямо заявлено «removes double/half-frequency errors» [ДОКАЗАНО] | Жёстче всего; на 43 fps 240 центов/кадр ≈ 10300 центов/с — портаменто не страдает, октава невозможна [ВЕРОЯТНО] |
| **pYIN HMM** | librosa (эталон) | Viterbi + `max_transition_rate=35.92` октав/с, `switch_prob=0.01` [ДОКАЗАНО docstring] | 35.92 окт/с при 43 fps = **≈830 центов/кадр** — октава за 1 кадр запрещена, за 2 разрешена. Ближе всего к нашей физике |
| **Confidence/periodicity gate** | CREPE `At(0.05)`, RMVPE `thred=0.03`, FCPE `0.006` | кадры ниже порога → 0/unvoiced [ДОКАЗАНО] | **Высокая, 2–4 ч**: у нас уже есть покадровая энергия/салиентность — порог по ней дешевле, чем медиана |
| **Локальное усреднение ±4 бина** | RVC, FCPE `local_argmax` | взвешенное среднее по 9 бинам вокруг пика (±80 центов) [ДОКАЗАНО] | Средняя: убирает биновый дребезг, октаву не трогает |
| **Медиана/среднее по кадрам** | so-vits CREPE (median 3 / mean 3), DDSP-SVC (MedianPool 4 / MaskedAvgPool 4), torchaudio `win_length=30` | окна 30–300 мс [ДОКАЗАНО] | **Низкая как лекарство от октав**: наша медиана ±2 кадра = окно 5 кадров (116 мс) — блип в 3 кадра проходит (3 из 5). Числом это объясняет, почему наш фильтр не спасает [ДОКАЗАНО арифметикой] |
| **Интерполяция неозвученных** | RVC, DDSP-SVC (`uv_interp`), seed-vc | `f0[uv] = np.interp(...)` [ДОКАЗАНО] | **Анти-приём**: маскирует uv и размазывает октавный блип по соседям — нам нельзя копировать |
| **Глобальный медианный якорь** | seed-vc `auto_f0_adjust`, Amphion `target_pitch_median` | сдвиг всего контура на `median(log f0_ori) − median(log f0_alt)` [ДОКАЗАНО] | Ровно наш KNOWN-FAIL anchor, только медиана вместо среднего: лечит смену регистра, не лечит блипы |
| **F0-пертурбации в обучении** | R2-SVC | случайные искажения F0 при синтезе тренировочных пар [ДОКАЗАНО abstract] | Не переносится (у нас нет обучения); полезно как принцип: не «чинить» контур, а делать систему терпимой |
| **Ручной сдвиг полутонами** | RVC `--pitch`, so-vits `tran`, seed-vc `pitch_shift` | `f0 * 2**(n/12)` [ДОКАЗАНО] | Тривиально; это наш A8-слой по сути |

---

## 4. ВОЗМОЖНОСТИ (3–5 усилений)

1. **Перейти от DP по точкам к DP по 2-D салиентности** — то, что реально делают CREPE/RMVPE/pYIN. Наш вывод «Viterbi отвергнут» верен для 1-D оценок и не переносится на posterior: там штраф за 1200 центов делает блип структурно невозможным. **8–12 ч / риск средний** (нужна дешёвая гармоническая салиентность по кадрам, которые у нас уже есть). Выгода: 10.9 % / 14.0 % переходов ≥1100 центов падают не сглаживанием, а запретом перехода.
2. **Confidence-gate вместо медианы ±2 кадра** — порог по салиентности/периодичности (аналог `At(0.05)`), неозвученное помечать uv, а не интерполировать. **2–4 ч / риск низкий.** Выгода: перестаём размазывать блип по соседям, как это делает RVC.
3. **Разделить контур на «скелет нот» + «мелкий остаток»** (как у seed-vc: 256 бинов в модель + непрерывный F0 в источник). Скелет — сегментами ≥5 кадров (≥116 мс), остаток — вибрато/портаменто. **6–8 ч / риск низкий-средний.** Выгода: октавная ошибка перестаёт быть «точкой», становится «плохим сегментом» — а длина прогона у нас уже признана разделяющим признаком.
4. **Внешний арбитр-проход (RMVPE или CREPE) только на спорных кадрах** — не замена детектора, а рефери там, где наш confidence низкий. **6–10 ч / риск средний** (нужен python/ONNX-сайдкар; в браузерном WASM — тяжело, считать отдельно).
5. **Вернуть uv-маску как первоклассную сущность** (у so-vits она есть: `f0, uv = compute_f0_uv`). **2–3 ч / риск низкий.** Выгода: октавный блип на границе voiced/unvoiced перестаёт считаться нотой.

---

## 5. ОБХОД (для неподтверждённого)

- **«Октавные ошибки в SVC не решают»** — верно только для *пост-обработки*. Решают на уровне **декодера**: Viterbi-матрица переходов физически запрещает скачок >240 (CREPE) или >600 (RMVPE) центов за кадр. Обход для нас: не «искать октаву», а **сделать её недостижимой в один переход**.
- **«Форманты сохранить нельзя»** — можно, если высота не трогает огибающую: pyworld даёт `sp` отдельно от `f0` (`synthesize(f0, sp, ap, fs)`), Praat — PSOLA по PitchTier. Обход: наш A8-полиш может работать по F0, не касаясь спектра — это архитектурно тот же принцип, что NSF: источник отдельно, фильтр отдельно.
- **«У seed-vc нет F0 на вокодере → мелодия врёт»** — не врёт, но точность ограничена: 256 бинов ≈27 центов на 200 Гц + мел-сетка ≈34 цента/бин. Обход: если строим свой SVC-подобный тракт — брать схему RVC (coarse для обусловливания + непрерывный F0 в источник), а не схему BigVGAN-only.

---

## 6. НЕ НАЙДЕНО (честно)

1. **Ни одного открытого SVC с покадровой коррекцией октав по длине ноты.** Искал: grep `octave` по RVC/so-vits/DDSP/seed-vc — 0 совпадений в рантайм-коде; в статьях — только метрика RCA («ignoring the octave errors»). Запрос: `octave` в `pipeline.py`, `infer_tool.py`, `preprocess.py`, `app_svc.py`.
2. **HQ-SVC: репозитория нет.** Есть только arXiv 2511.08496 (абстракт: decoupled codec, pitch/volume modeling, differentiable DSP + diffusion). README и модули f0/NSF/HiFiGAN прочитать не удалось. Запросы: arXiv API `all:"HQ-SVC"` (1 результат, без кода), GitHub-поиск по имени.
3. **`Change gender` / formant_shift_ratio в parselmouth** — в выдаче context7 не подтвердилось (вернулись только `To Manipulation`, `Multiply frequencies`, `Get resynthesis (overlap-add)`, `to_formant_burg`). Запрос: «Change gender formant shift ratio parameter, and to_pitch_ac voicing_threshold».
4. **Точка подачи F0 в DiT у seed-vc v2** — в `modules/v2/dit_model.py`, `cfm.py`, `ar.py` строки `f0` нет; F0 доказуемо входит через `length_regulator`. Утверждать, что DiT получает F0 отдельным входом, не могу — [ВЕРОЯТНО только через эмбеддинг регулятора].
5. **Замер «сколько октавных блипов у SVC на выходе»** — ни в одном README/абстракте чисел нет; только RPA/RCA на MIR-1K (FCPE 96.79 % RPA). Своих замеров не делал (запрет на запуск).

---

## ИСТОЧНИКИ

**Код (первоисточники)**
1. https://github.com/Plachtaa/seed-vc — README (модели, SVC zero-shot)
2. https://github.com/Plachtaa/seed-vc/blob/main/app_svc.py — RMVPE `thred=0.03`, медианный сдвиг, `length_regulator(f0=)`, `vocoder_fn(mel)`
3. https://github.com/Plachtaa/seed-vc/blob/main/modules/v2/length_regulator.py — `f0_to_coarse`, 50–1100 Гц
4. https://github.com/Plachtaa/seed-vc/blob/main/configs/presets/config_dit_mel_seed_uvit_whisper_base_f0_44k.yml — `f0_condition: true`, `n_f0_bins: 256`, hop 512, 128 mels, bigvgan
5. https://github.com/Plachtaa/seed-vc/blob/main/modules/rmvpe.py — `decode`/`to_local_average_cents`, `thred=0.03`
6. https://github.com/Plachtaa/seed-vc/blob/main/modules/hifigan/f0_predictor.py — `ConvRNNF0Predictor`
7. https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI — README (top1-ретривал против утечки тембра, RMVPE)
8. https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI/blob/main/infer/vc/pipeline.py — `get_f0`, 50–1100, 256 бинов, `np.interp` uv, `protect`
9. https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI/blob/main/infer/module/models.py — `SineGen`, `GeneratorNSF`, `f0_upsamp`
10. https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI/blob/main/infer/rmvpe.py — `to_local_average_cents` (±4 бина), `thred`
11. https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI/blob/main/infer/fcpe.py — `local_argmax`, `threshold=0.006`
12. https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI/blob/main/infer/cli.py — `--pitch`, `--f0-method pm|rmvpe`, `--protect`
13. https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI/blob/main/train/dataset/extract_f0.py — train-time F0, 256 бинов
14. https://github.com/svc-develop-team/so-vits-svc/blob/4.1-Stable/inference/infer_tool.py — `get_unit_f0`, `f0*2**(tran/12)`, `uv`
15. https://github.com/svc-develop-team/so-vits-svc/blob/4.1-Stable/preprocess_hubert_f0.py — сохранение `(f0, uv)`, `threshold=0.05`
16. https://github.com/svc-develop-team/so-vits-svc/blob/4.1-Stable/vdecoder/nsf_hifigan/models.py — `SineGen`, uv из F0
17. https://github.com/svc-develop-team/so-vits-svc/blob/4.1-Stable/modules/F0Predictor/crepe.py — torchcrepe + periodicity median + `Silence(-60)` + `At(0.05)`
18. https://github.com/svc-develop-team/so-vits-svc/blob/4.1-Stable/diffusion/unit2mel.py — `f0_embed((1+f0/700).log())`
19. https://github.com/svc-develop-team/so-vits-svc/blob/4.1-Stable/utils.py — `get_f0_predictor` (pm/crepe/harvest/dio/rmvpe/fcpe)
20. https://github.com/yxlllc/DDSP-SVC/blob/master/ddsp/vocoder.py — `F0_Extractor` (6 методов), uv-интерполяция
21. https://github.com/yxlllc/DDSP-SVC/blob/master/ddsp/unit2control.py — непрерывный лог-F0 → `Linear(1,256)`
22. https://github.com/yxlllc/DDSP-SVC/blob/master/encoder/rmvpe/inference.py — `use_viterbi` (дефолт False)
23. https://github.com/yxlllc/DDSP-SVC/blob/master/encoder/rmvpe/utils.py — `to_viterbi_f0`, `max(30-|i-j|,0)`
24. https://github.com/yxlllc/DDSP-SVC/blob/master/encoder/rmvpe/constants.py — `N_CLASS=360`
25. https://github.com/open-mmlab/Amphion/blob/main/models/svc/vevo2/README.md — просодия 6.25 Гц, content-style 12.5 Гц
26. https://github.com/open-mmlab/Amphion/blob/main/models/svc/base/svc_dataset.py — `target_pitch_median`

**Статьи**
27. R2-SVC — https://arxiv.org/abs/2510.20677 (F0-пертурбации, NSF)
28. HQ-SVC — https://arxiv.org/abs/2511.08496 (pitch/volume modeling, DSP+diffusion)
29. RMVPE — https://arxiv.org/abs/2306.15412 (RPA/RCA, устойчивость)
30. FCPE — https://arxiv.org/abs/2509.15140 (RPA 96.79 % на MIR-1K, RTF 0.0062)
31. ContentVec — https://arxiv.org/abs/2204.09224 (дизентangling спикера)

**Документация (context7)**
32. librosa — `/librosa/librosa`, `core/pitch.py`: pYIN = Viterbi, `max_transition_rate` (октав/с), `switch_prob`
33. torchcrepe — `/maxrmorrison/torchcrepe`: `decoder=viterbi` по умолчанию, `transition = max(12-|i-j|,0)`, `return_periodicity`
34. parselmouth — `/yannickjadoul/parselmouth`: `To Manipulation` → `Multiply frequencies` → `Get resynthesis (overlap-add)`, `to_formant_burg`
35. torchaudio — `/pytorch/audio`: `detect_pitch_frequency` = NCCF + медиана `win_length=30` кадров, 85–3400 Гц
36. pyworld — `/jeremycchsu/python-wrapper-for-world-vocoder`: `harvest/dio/stonemask/cheaptrick/d4c/synthesize`
37. librosa effects — `/librosa/librosa`: `pitch_shift` → `phase_vocoder`, «simplified implementation … audible artifacts»
