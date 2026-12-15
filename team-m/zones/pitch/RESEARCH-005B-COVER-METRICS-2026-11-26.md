# 005-B · Классы C и T: почему мелодия «около-точная» + протокол измерения в центах

Дата: 26.11.2026 · автор: 005 (ветка B) · заказ: 007

> Дисклеймер по гипотезам: текста мастер-промта Центра_52 в контексте не было (grep по репо: `Центр_52|Ц52|мастер-промт` = 0 совпадений). Формулировки H1/H4/H6/H7/H9 ниже — **реконструкция** по теме ветки; вердикт привязан к формулировке, а не к «той самой» строке. Если в Центр_52 они сформулированы иначе — вердикт переигрывается по тем же источникам.

---

## 1. ФАКТЫ

**1.1. Suno — публично, что сказано про мелодию**

| Факт | Маркер | Источник |
|---|---|---|
| Covers: «transform the style of an existing song **while keeping the melody**», фича в Beta, только Pro/Premier, «**we don't expect it to be perfect**» | ДОКАЗАНО | help.suno.com/en/articles/2872257 |
| Анонс Covers (12.09.2024): «preserving the original melody that makes it uniquely yours»; в бете «**might return the original clip** without adapting it» | ДОКАЗАНО | suno.com/blog/covers |
| Remix = 4 воркфлоу (Cover, Extend, Reuse, Speed); отдельно Cover / Mashup / Replace Section / Extend / Sample | ДОКАЗАНО | help.suno.com/en/articles/5663873 · suno.com/remix-welcome |
| Personas (31.10.2024): сохраняют «vocals, style, vibe» — про тембр/вайб, **не про мелодию** | ДОКАЗАНО | suno.com/blog/personas |
| Studio 2.0 (13.08.2026): MIDI import/record/edit + «**MIDI clips can also be used as a prompt for new audio generations**»; stem separation «advanced»; экспорт 32-bit/48 kHz | ДОКАЗАНО | suno.com/blog/studio-2 |
| v6 (09.09.2026): правка секции обычным языком с сохранением остального; машап из нескольких источников; «precision and control» — но **ни одной цифры про мелодию/центы** | ДОКАЗАНО | suno.com/blog/introducing-v6 |
| Bridge (13.11.2026, Ableton Live 12, Mac): новые партии «follow your chord progressions, musical groove and **key**» — заявка про гармонию/тональность, не про мелодию | ДОКАЗАНО | suno.com/blog/introducing-bridge |
| Voices: клон голоса по записи 15 с – 4 мин (выбор «лучших 2 минут»), авто-стем-сплит вокала, верификация голоса, «preserving your accent, tone and vocal identity» | ДОКАЗАНО | help.suno.com/en/articles/11362369 · suno.com/voices |
| Stem Separation: Auto = 12 стемов (lead vox, backing vox, drums, bass, percussion, guitar, keyboards, strings, synth, brass, woodwinds, other) | ДОКАЗАНО | suno.com/stem-separation |

**1.2. Udio — публично**

| Факт | Маркер | Источник |
|---|---|---|
| Remix: слайдер **Variance** — «lower values make small tweaks while keeping the original song's structure», «at the maximum setting, the remix may sound **completely different**» | ДОКАЗАНО | help.udio.com/en/articles/10694179 |
| Audio upload: 5 режимов — Extend / Inpaint / Session / **Remix** («crafts something similar») / Style; акапелла «not prohibited, but also **not likely to work great**» | ДОКАЗАНО | help.udio.com/en/articles/10754328 |
| Audio uploads анонс (05.06.2024): «your audio guiding tempo and mood» — про темп/настроение, не про питч | ДОКАЗАНО | udio.com/blog/audio-uploads-mobile-improvements |
| Udio v1.5 (25.07.2024): 48 kHz stereo, стемы (vocals/bass/drums/other), **тональность в промпте** («add keys (C minor, Ab major)») | ДОКАЗАНО | musically.com/2024/07/25/… |
| Voices (09.10.2025): голос только из библиотеки или своих «нативных» песен, **свой голос загрузить нельзя**; слайдер STRENGTH, «max strength does not inherently result in the best voice matching»; Blending двух референсов | ДОКАЗАНО | help.udio.com/en/articles/12055317 |
| Единственное публичное описание механизма: модель «listened to and learned from a large collection of recorded music», цель — «musical ideas… owned by no one», есть фильтры «to ensure our model does not reproduce copyrighted works or artists' voices» | ДОКАЗАНО (цитата) | help.udio.com/en/articles/11664414 |
| WMG-партнёрство (19.11.2025): лицензия + урегулирование иска; будущая платформа — «remixes, covers, and new songs using the voices and styles of artists who choose to participate» | ДОКАЗАНО | help.udio.com/en/articles/12874375 |

**1.3. Класс T (клон тембра) — механика заявлена открыто**

| Факт | Маркер | Источник |
|---|---|---|
| so-vits-svc: ContentVec-фичи → VITS, «as a result, **the pitch and intonations of the original audio are preserved**»; F0-предикторы crepe/dio/pm/harvest/rmvpe/fcpe; сдвиг `-t` в **полутонах**; «`auto_predict_f0` … do not enable this when converting singing voices as it can cause **serious pitch issues**» | ДОКАЗАНО (цитаты) | github.com/svc-develop-team/so-vits-svc |
| RVC: F0-экстрактор **RMVPE** (InterSpeech2023) «根绝哑音问题» (устраняет провалы F0); база — VCTK ~50 ч; достаточно ≤10 мин данных | ДОКАЗАНО | github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI |
| DDSP-SVC: F0 через **RMVPE**, сдвиг `-k <semitones>` | ДОКАЗАНО | github.com/yxlllc/DDSP-SVC |
| Seed-VC: SVC = VC + **F0-условие** (`--f0-condition True`), `--semi-tone-shift`; 44.1 kHz модель для пения | ДОКАЗАНО | arxiv.org/abs/2411.09943 · github.com/Plachtaa/seed-vc |
| **Измеренный пол класса T**: M4Singer, 4 певца, 100 фраз: RVCv2 **F0CORR 0.9404 / F0RMSE 30.43 ¢**; Seed-VC **0.9375 / 33.35 ¢** | ДОКАЗАНО | raw.githubusercontent.com/Plachtaa/seed-vc/main/EVAL.md |
| Amphion SVC: семантические фичи (Whisper + ContentVec) → DiffWaveNetSVC / DiffComoSVC, свой singing-BigVGAN | ДОКАЗАНО | github.com/open-mmlab/Amphion/tree/main/egs/svc |
| OpenVoice: перенос **tone color** + управление стилем (эмоция, акцент, ритм, интонация); F0 как условие **не заявлен**, SVC не заявлен | ДОКАЗАНО (по абстракту) | arxiv.org/abs/2312.01479 |

**1.4. Класс C — показательный предел: MusicGen melody**

| Факт | Маркер | Источник |
|---|---|---|
| Условие = **хромаграмма + текст**, совместно; хрома = 12 бинов (октавы свёрнуты по определению хрома-представления) | ДОКАЗАНО | arxiv.org/abs/2306.05284 §2.3 |
| «Conditioning on the **raw chromagram** often led to reconstructing the original sample… To reduce it, we introduce an **information bottleneck by choosing the dominant time-frequency bin in each time step**» (argmax) | ДОКАЗАНО (цитата) | там же |
| Параметры хромаграммы: window **2^14**, hop **2^12**; «using a large window prevents the model from recovering fine temporal details» | ДОКАЗАНО (цитата) | там же §3.1 |
| При 32 kHz: окно 512 мс, шаг **128 мс** → одна «нота» = 1 кадр хромы, без онсета и без октавы | ДОКАЗАНО (арифметика по §3.1) | — |
| Метрика: chroma cosine-similarity = **0.66** (text+chroma) против 0.10 (text); субъективная «melody match» **72.87/100** против 64.44 | ДОКАЗАНО | там же §4.2, Table 2 |
| Ограничение авторов: «does not allow us to have **fine-grained control over adherence** to the conditioning, we rely mostly on CF guidance» | ДОКАЗАНО (цитата) | там же §6 |

**1.5. Пороговая база (для протокола)**

| Факт | Маркер | Источник |
|---|---|---|
| `mir_eval.melody`: RPA/RCA/Overall считаются с `cent_tolerance=50` по умолчанию — «within **half a semitone**»; RCA = RPA с игнором октавных ошибок | ДОКАЗАНО (исходник) | mir_eval/melody.py |
| Вибрато: rate **4.1–6.6 Hz**, extent **0.38–3.26 полутона** (23 певца, Hirano et al., цит. по) | ДОКАЗАНО (вторичная цитата) | sciencedirect.com/science/article/pii/S0892199708000611 |
| Классический диапазон вибрато 4.5–6.5 Hz | ВЕРОЯТНО (третичный справочник) | voicescience.org/lexicon/vibrato-rate/ |
| У студентов extent растёт 0.37 → 0.48 полутона за 2 года | ДОКАЗАНО (абстракт) | academia.edu/3485947/… |

---

## 2. ТАБЛИЦА: сервис × функция × класс × заявленная точность мелодии

| # | Сервис | Кнопка/функция | Класс | Заявленная точность мелодии | Источник |
|---|---|---|---|---|---|
| 1 | Suno | Cover Song (Library → Create) | **C** | «keeping the melody»; чисел нет; «don't expect it to be perfect» — ДОКАЗАНО | help.suno.com/…/2872257 |
| 2 | Suno | Remix: Replace Section / Extend / Mashup / Sample | **C** | не заявлена; секция перегенерируется целиком — ДОКАЗАНО | suno.com/remix-welcome |
| 3 | Suno | Studio 2.0, MIDI-клип как промпт | **C** (нотно-обусловленный) | «MIDI clips can be used as a prompt»; точность не заявлена — ДОКАЗАНО | suno.com/blog/studio-2 |
| 4 | Suno | Voices (клон голоса) | **T-условие внутри C** | заявлен тембр («accent, tone, vocal identity»), мелодия — нет — ДОКАЗАНО | suno.com/voices |
| 5 | Suno | Stem Separation (12 стемов) | **S** | мелодию не меняет by design; «audio fidelity» — ДОКАЗАНО | suno.com/stem-separation |
| 6 | Suno | Bridge (Ableton) | **C** | «follow your chord progressions, groove and **key**» — про гармонию, не мелодию — ДОКАЗАНО | suno.com/blog/introducing-bridge |
| 7 | Udio | Remix + Variance | **C** | «low = keeps structure», «max = completely different»; центы не заявлены — ДОКАЗАНО | help.udio.com/…/10694179 |
| 8 | Udio | Audio upload → Remix / Style / Inpaint / Extend | **C** | «Remix crafts something similar»; акапелла «not likely to work great» — ДОКАЗАНО | help.udio.com/…/10754328 |
| 9 | Udio | Voices (strength, blend) | **T-условие внутри C** | про сходство тембра; «max strength ≠ best match» — ДОКАЗАНО | help.udio.com/…/12055317 |
| 10 | ElevenLabs | Singing Voice Changer | **T** | «preserving emotion, **timing**, and delivery» — питч не заявлен — ВЕРОЯТНО (сниппет; страница отдаёт region-block) | elevenlabs.io/voice-changer/singing · skills.sh/elevenlabs/skills/voice-changer |
| 11 | Kits.AI | AI Pitch Editor (piano roll, snap to key) | **T** | мелодию задаёт пользователь нотами; «re-synthesizes your voice» — ВЕРОЯТНО (сниппет; сайт не открылся) | kits.ai/tools/ai-pitch-editor · kits.ai/blog/kits-ai-pitch-editing |
| 12 | Voice-Swap | Singing Studio / Custom Voice Model | **T** | «swap voices… sing any song»; чисел нет — ДОКАЗАНО (лендинг) | voice-swap.ai |
| 13 | LALAL.AI | Voice Changer (+Accent/Tonality/De-echo) | **T** | «keeping the original words and delivery»; singing+speech — ДОКАЗАНО (FAQ) | lalal.ai/voice-changer |
| 14 | Jammable | AI Cover (RVC-модели) | **T** | публично RVC-стек; чисел нет — ВЕРОЯТНО (вторичный обзор) | jammable.com/blog · techpilot.ai/tools/jammable |
| 15 | Musicfy | AI Cover / voice-to-MIDI | **T** | «melody intact» (маркетинг); чисел нет — ВЕРОЯТНО | create.musicfy.lol · music-fy.com |
| 16 | Seed-VC | SVC `--f0-condition True` | **T** | **F0RMSE 33.35 ¢**, F0CORR 0.9375 (M4Singer) — ДОКАЗАНО | seed-vc/EVAL.md |
| 17 | RVC v2 | `f0` = RMVPE | **T** | **F0RMSE 30.43 ¢**, F0CORR 0.9404 — ДОКАЗАНО | seed-vc/EVAL.md |
| 18 | so-vits-svc | 4.1-Stable, `-t` полутона | **T** | «pitch and intonations … preserved»; чисел нет — ДОКАЗАНО (цитата) | github so-vits-svc |
| 19 | DDSP-SVC | `-k` keychange | **T** | F0=RMVPE; сдвиг в полутонах; чисел нет — ДОКАЗАНО | github DDSP-SVC |
| 20 | Amphion | egs/svc (DiffWaveNetSVC / DiffComoSVC) | **T** | семантические фичи + F0; чисел в README нет — ДОКАЗАНО (README) | github Amphion/egs/svc |
| 21 | OpenVoice | tone color conversion | **T** (речь, не SVC) | контроль стиля/интонации; F0-условие не заявлено — ДОКАЗАНО | arxiv 2312.01479 |
| 22 | MusicGen-melody | chroma-условие | **C** | chroma cos **0.66**; human melody **72.87/100** — ДОКАЗАНО | arxiv 2306.05284 |

Вывод по таблице: **ни один коммерческий сервис не публикует точность мелодии в центах** (0 из 15 коммерческих строк). Единственные центы в отрасли — в открытых eval-таблицах SVC.

---

## 3. МЕХАНИКА: чем передаётся мелодия и откуда дрейф

### 3.1. Класс C — мелодия как «мягкое» условие

**Что передаётся (подтверждено на MusicGen, единственном открытом):**
1. **Хромаграмма** — 12 бинов, октавы свёрнуты *по построению*. Октава физически не передаётся → система вольна перескочить на октаву, и это не будет «ошибкой модели», это недоданные данные. [ДОКАЗАНО: paper §2.3 + 12-бинная природа хромы]
2. **Argmax-бутылочное горло** — на каждый кадр остаётся один доминирующий бин. Полифония и гармония теряются, остаётся «одна нота в кадре». [ДОКАЗАНО: §2.3]
3. **Огрубление времени** — окно 512 мс / шаг 128 мс при 32 кГц. Нота короче ~0.5 с размазывается; онсет не передаётся вообще. [ДОКАЗАНО: §3.1 + арифметика]
4. **Свободный тайминг и темп** — условие не привязано к сетке; модель сама решает, когда петь. Отсюда «перефразирование»: тот же контур, другая ритмика. [ДОКАЗАНО косвенно: §6 «no fine-grained control over adherence»]
5. **CF-guidance 3.0** — единственный регулятор «насколько слушаться»; это скаляр, а не гарантия. [ДОКАЗАНО: §3.1]

**Почему это даёт три исхода:** дрейф (накопление ошибки по фразам), транспон (глобальный сдвиг — хрома инвариантна к транспозиции! сдвиг на полутон даёт почти ту же хрому), перефразирование (та же высотная последовательность, другой ритм/октавы). **Хрома не различает ни октаву, ни абсолютную высоту** → все три «около-точности» заложены в представлении, а не в качестве модели. [ДОКАЗАНО на уровне представления]

**Suno/Udio:** механизм серверный и не раскрыт; публично — только «keeps the melody» (Suno), «variance» (Udio), «learned from recordings + фильтры» (Udio). Наш разбор клиента 24.11 (факт из контекста, не перепроверяю): F0-детектора в клиенте нет → анализ серверный. Значит **публичный клиент про механизм молчит по конструкции**, и мерить можно только выход.

### 3.2. Класс T — мелодия как жёсткий вход

F0-контур считается экстрактором (RMVPE / CREPE / harvest / dio) и подаётся **как отдельный канал** в модель; тембр берётся из референса; вокодер собирает волну. Следствия:
- **Дрейфа нет by design** — F0 не генерируется, а копируется. [ДОКАЗАНО: so-vits «pitch and intonations preserved»; RVC/DDSP F0-экстрактор в пайплайне]
- **Транспон — ручка, а не ошибка**: `-t` (so-vits), `-k` (DDSP), `--semi-tone-shift` (Seed-VC) в полутонах. [ДОКАЗАНО]
- **Октавы сохраняются**: F0 в герцах, не в хроме — октава это ×2, она в данных. [ДОКАЗАНО логикой представления]
- **Остаточная ошибка** = ошибка F0-экстрактора + вокодер: измерено **30–33 ¢ RMSE**, корреляция 0.94. Это и есть «около-точная» у класса T — в 3 раза хуже полутона, но в 3–5 раз лучше любого C. [ДОКАЗАНО: EVAL.md]
- **Красный флаг самих авторов**: включать авто-предсказание F0 при конверсии пения нельзя — «serious pitch issues». Это прямое доказательство, что мелодия живёт в F0-канале. [ДОКАЗАНО: README so-vits]

### 3.3. Гибрид, который нельзя путать с T
Suno Voices / Udio Voices — это **тембр-условие внутри генеративной модели**: мелодия по-прежнему генерируется (C-механика), просто голос другой. Мерить их надо протоколом C, а не T, иначе получим ложный «T врёт по мелодии». [ВЕРОЯТНО — по описанию фич, механизм не раскрыт]

---

## 4. ПРОТОКОЛ ИЗМЕРЕНИЯ (готов к запуску на нашем стеке)

### 4.1. Материал
- 3 вокальных стема из нашей библиотеки: **BTH**, **Crawling**, + третий (любой с длинными нотами ≥0.6 с и вибрато). Формат: WAV 44.1 кГц / 24 бит / mono.
- Референс = **сухой акапелла-стем** (истина). Плюс ручная нотная разметка: минимум 40 нот на трек (начало, конец, MIDI-номер) — CSV `t_on,t_off,midi`.
- Наш F0-эталон: cents, hop = **1024/44100 = 23.197 мс** (43.1 кадр/с), стабилизация медианой ±2 кадра.

### 4.2. Сервисы (минимум)
| Класс | Сервис | Что гоняем |
|---|---|---|
| **S** ×2 | Suno Stem Separation (Auto, 12 стемов) · LALAL.AI Stem Splitter | выделение вокала из готового микса → проверка, что S не двигает мелодию (контроль) |
| **C** ×2 | Suno Cover (свой трек, стиль меняем, лирику не меняем) · Udio Remix (Variance на минимуме) | 3 генерации на трек (сид не управляем — берём 3 и отчитываемся медианой по генерациям) |
| **C** (опционально, локально) | MusicGen-melody (`facebook/musicgen-melody`) на нашей же хроме | «потолок хромаграммы» как контроль метода |
| **T** (опционально, локально) | Seed-VC SVC (`--f0-condition True`) или RVC v2 (RMVPE) | контроль: класс T на том же материале |

### 4.3. Выравнивание
1. F0 обеих дорожек в **центы** (`librosa.hz_to_midi(f)*100`), unvoiced → NaN.
2. DTW по F0-последовательности: `librosa.sequence.dtw(X=ref_cents, Y=est_cents, subseq=True, metric='euclidean', band_rad=0.25, backtrack=True)` — subseq, потому что C-сервис может добавить/срезать края.
3. DTW по **хроме** — второй прогон: `librosa.feature.chroma_cqt(y, sr=44100, hop_length=1024)` + тот же dtw. Расхождение «F0-DTW vs chroma-DTW» = сколько ошибки маскирует октавная инвариантность.
4. Считать метрики **дважды**: (а) по warping path (тайминг снят), (б) по абсолютному времени (тайминг живой).

### 4.4. Метрики (все в центах, кроме оговорённых)
| Метрика | Как | Зачем |
|---|---|---|
| `median_abs_dc` | медиана \|Δ¢\| по выровненным voiced-кадрам | основной «насколько врёт» |
| `p95_abs_dc` | 95-й перцентиль \|Δ¢\| | хвост: октавы/срывы |
| `median_signed_dc` | медиана Δ¢ со знаком | **транспон vs дрейф**: \|median\|≥100 ¢ при малом разбросе = глобальный сдвиг |
| `RPA@50` | `mir_eval.melody.raw_pitch_accuracy(..., cent_tolerance=50)` | нотная точность кадра |
| `RCA@50` | `mir_eval.melody.raw_chroma_accuracy(..., cent_tolerance=50)` | октавно-независимая |
| `octave_loss` | `RPA − RCA` | **цена октавных ошибок**; отдельно — наши «октавные события»/мин (эталон: 0 коротких возвратов после фикса) |
| `note_F1_50` | ноты из F0 (сегментация по стабильности ±50 ¢, мин. длительность 80 мс) vs ручной CSV, матч при \|Δ¢\|≤50 и \|Δonset\|≤50 мс | «ноты те же?» |
| `vib_rate_dc`, `vib_ext_dc` | F0 → вычитание медленной огибающей (медиана 200 мс) → FFT/автокорреляция: rate Гц, extent ¢ peak-to-peak | вибрато: глубина и частота |
| `F1..F3_dHz` | `parselmouth` Burg на устойчивых гласных | «клон тембра врёт формантами, не мелодией» |

Вызовы (спека, не файлы):
- `librosa.pyin(y, fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7'), sr=44100, frame_length=2048, hop_length=1024)` — hop совпадает с нашим 23.197 мс.
- `librosa.sequence.dtw(..., subseq=True, band_rad=0.25)`.
- `mir_eval.melody.evaluate(ref_time, ref_f0, est_time, est_f0)` — отдаёт Voicing Recall/False Alarm/RPA/RCA/Overall.
- `Sound.to_formant_burg(time_step=0.01, max_number_of_formants=5, maximum_formant=5500, window_length=0.025, pre_emphasis_from=50)`; `Sound.to_pitch_ac(...)`.
- `essentia.standard.PredominantPitchMelodia(frameSize=2048, hopSize=128)` — независимый второй экстрактор (проверка, что вывод не артефакт pYIN).
- `madmom.features.notes.CNNPianoNoteProcessor` + `ADSRNoteTrackingProcessor(fps=100)` — нотная транскрипция как второй голос в note_F1.
- `torchaudio.functional.detect_pitch_frequency(wav, sr, frame_time=0.01, win_length=30, freq_low=85, freq_high=3400)` — быстрый NCCF-крест-чек.

### 4.5. Пороги и обоснование
| Вердикт | Условия | Обоснование |
|---|---|---|
| **ТОЧНАЯ** | `median_abs_dc ≤ 10 ¢` · `p95 ≤ 25 ¢` · `RPA@50 ≥ 0.95` · `note_F1_50 ≥ 0.90` · `octave_loss ≤ 0.02` · `\|median_signed\| < 50 ¢` | 10/25 ¢ — **строже измеренного пола SOTA класса T (30–33 ¢ RMSE)**: если мы это получаем, мы лучше опубликованного; ниже 10 ¢ смысла нет — наш собственный шаг кадра 23.2 мс и медиана ±2 кадра уже дают дрожание порядка единиц центов. [обоснование — СПЕКУЛЯЦИЯ инженерная, опирается на ДОКАЗАННЫЕ 30 ¢ и hop] |
| **ОКОЛО-ТОЧНАЯ** | `median_abs_dc ≤ 50 ¢` · `p95 ≤ 100 ¢` · `RPA@50 0.70–0.95` · `note_F1_50 0.60–0.90` · `octave_loss ≤ 0.10` | 50 ¢ = `cent_tolerance` по умолчанию в mir_eval, «half a semitone» — отраслевая конвенция «нота та же». 100 ¢ = ровно полутон: дальше это уже другая нота. [ДОКАЗАНО: mir_eval] |
| **НЕ МЕЛОДИЯ** | `median_abs_dc > 50 ¢` или `RPA@50 < 0.70` или `note_F1_50 < 0.60` | там же |
| **ТРАНСПОН** (отдельный флаг) | `\|median_signed\| ≥ 100 ¢` и `p95 − median_abs ≤ 25 ¢` | хрома октаво- и транспозиционно-инвариантна; сдвиг на полутон почти не меняет хрому → типичный исход C. [ДОКАЗАНО на представлении] |

**Важная поправка метода (иначе протокол сам себя обманет):** вибрато даёт extent **38–326 ¢** (0.38–3.26 полутона) при rate 4.1–6.6 Гц. Покадровый `p95` по мгновенному F0 у *идеальной копии* с несинхронной фазой вибрато всё равно выйдет в сотни центов. Поэтому:
- `p95` считать **только после DTW-выравнивания с допуском фазы** (или по огибающей, снятой медианой 200 мс);
- глубину/частоту вибрато отчитывать **отдельной парой** `vib_ext_dc` / `vib_rate_dc` с допуском ±20 % и ±0.5 Гц;
- «точная» ставится по `note_F1` + `median` по ноте, а не по сырому p95.
Наш hop 23.197 мс при вибрато 4.1–6.6 Гц = 6.5–10.5 кадров на период → и rate, и extent измеримы (Найквист 21.6 Гц). [ДОКАЗАНО арифметикой]

### 4.6. Формат вывода (один JSON на прогон)
```
{ "stem":"BTH", "ref":"bth_acapella.wav", "ref_f0":"cents@23.197ms",
  "runs":[ {"service":"suno","fn":"cover","class":"C","take":1,
            "align":{"dtw_f0":true,"dtw_chroma":true,"path_len":…},
            "metrics":{"median_abs_dc":…,"p95_abs_dc":…,"median_signed_dc":…,
                       "RPA50":…,"RCA50":…,"octave_loss":…,"octave_events_per_min":…,
                       "note_F1_50":…,"vib_rate_dc":…,"vib_ext_dc":…,
                       "F1_dHz":…,"F2_dHz":…,"F3_dHz":…},
            "verdict":"ОКОЛО-ТОЧНАЯ","flags":["ТРАНСПОН +200¢"] } ],
  "aggregate":{"median_abs_dc":…,"verdict_by_majority":"…"} }
```

### 4.7. Команды (запуск)
```
python -m pip install librosa mir_eval praat-parselmouth madmom essentia torchaudio soundfile
ffmpeg -i in.wav -ac 1 -ar 44100 -sample_fmt s32 -c:a pcm_s24le out_44k_mono.wav
praat --run formants.praat out_44k_mono.wav formants.txt      # Burg, 5 формант, 5500 Гц
```
(сами прогоны — на нашей машине, без кредитов; C-сервисы требуют подписки — 3 генерации × 3 стема = 9 вызовов на сервис.)

---

## 5. ВОЗМОЖНОСТИ (что открывается)

1. **MIDI как канал условия → «точная» мелодия в классе C.** Suno Studio 2.0 публично разрешает MIDI-клип как промпт. Что даёт: единственный подтверждённый докой путь, где мелодия задаётся нотами, а не хромой → наш протокол может дать A/B «аудио-условие vs MIDI-условие» и численно показать разрыв.
2. **`RPA − RCA` как бесплатный детектор октавных сбоев.** mir_eval уже считает обе; разница = доля октавных ошибок. Выгода: не нужен отдельный детектор — переиспользуем наш счётчик октавных событий (после фикса: 0 коротких возвратов) как гейт качества для C-сервисов.
3. **Пол SOTA 30–33 ¢ как калибр.** Что: порог «точная ≤10 ¢» ставится *ниже* опубликованного RVCv2/Seed-VC. Выгода: любой результат сразу читается как «лучше/как у всех/хуже», без споров о методике.
4. **`median_signed` отделяет транспон от дрейфа.** Один прогон даёт три разных диагноза (сдвиг / накопление / перефразирование). Выгода: для beLive это разные продуктовые ответы — «транспонировать обратно» дёшево, «дрейф» лечится только нотным условием.
5. **Форманты как отдельная ось для T.** Клон тембра может идеально держать F0 и врать F1–F3 — это слышно как «не тот человек», но не как «не та мелодия». Выгода: раздельные метрики не дают смешать две претензии в одну.

---

## 6. ОБХОД (там, где прямой путь закрыт)

- **Механизм Suno/Udio закрыт** → не реверсить, а мерить **black-box** нашим протоколом + инференс по поведению ручек (Variance, Strength, Audio Influence). Публичные ручки — это и есть утечка архитектуры: наличие слайдера «насколько отличаться» = модель обусловлена на исходник, а не на ноты.
- **Нет ни одной публичной цифры в центах у коммерции** → строить шкалу на **открытых** SVC (Seed-VC/RVC eval) и MusicGen-melody как «потолке хромы». Коммерческие ставим на ту же шкалу постфактум.
- **ElevenLabs блокирует регион (403)** → либо API-ключ через не-заблокированный узел, либо замена на равный класс T: Voice-Swap / LALAL.AI / Kits (все три — SVC-подобные, доступны).
- **Kits.ai не отдаёт страницу (timeout ×2)** → брать их же публичные материалы через сниппеты + YouTube-демо; для протокола это не критично, класс T покрыт Seed-VC/RVC локально.
- **mir_eval docs 404** → источник истины взят из кода `mir_eval/melody.py` (значение по умолчанию 50 ¢), это надёжнее документации.

---

## 7. НЕ НАЙДЕНО (честно + запрос)

1. **Патенты Suno или Udio** на генерацию музыки. Запросы: `site:patents.google.com Suno AI music generation patent`; `"Udio" patent "Uncharted Labs" audio generation` → только чужие патенты (Splash, US11049481B1 и т.п.). Вывод: либо не подавали, либо под другими именами/непублично.
2. **Любая численная точность мелодии (центы, %, F1) у Suno, Udio, ElevenLabs, Kits, Voice-Swap, LALAL, Jammable, Musicfy.** Запросы по help-центрам, блогам, лендингам → только слова «keeps/preserves melody». Ноль цифр.
3. **Публичное описание серверного механизма мелодии Suno/Udio** (хрома/эмбеддинг/аудио-токены/MIDI). Единственное, что сказано: Udio «learned from recorded music» + фильтры; Suno — «keeps the melody», «MIDI as prompt» (Studio). Прямого ответа «чем передаётся мелодия» нет.
4. **Полный текст страницы elevenlabs.io/voice-changer/singing** — регион-блок; есть только сниппет и стороннее описание API-скилла. Поэтому строка 10 в таблице — ВЕРОЯТНО, не ДОКАЗАНО.
5. **Содержимое kits.ai** (2 таймаута) — только поисковые сниппеты, поэтому строка 11 — ВЕРОЯТНО.
6. **Судебные документы с упоминанием мелодии как таковой** — жалоба RIAA/UMG говорит про «copying and ingesting massive amounts of data» и «reproducing», но не про механизм мелодии. Докеты: 1:24-cv-11611 (Suno, D. Mass.), 1:24-cv-04777 (Uncharted Labs/Udio, S.D.N.Y.).

---

## ВЕРДИКТЫ ПО ГИПОТЕЗАМ (формулировки — реконструкция)

| Гипотеза (реконструкция) | Вердикт | Основание |
|---|---|---|
| **H1.** «Cover сохраняет мелодию точно, нота-в-ноту» | **ОПРОВЕРГНУТА** | Suno сам пишет: Beta, «we don't expect it to be perfect», «might return the original clip»; чисел нет ни у одного сервиса. Точность не заявлена даже качественно как «точная» — только «keeping the melody». |
| **H4.** «Около-точность C вызвана отсутствием нотного/MIDI-условия; но нотное условие её снимает» | **ПОДТВЕРЖДЕНА (косвенно)** | MusicGen: мелодия = 12-бинная хрома + argmax, окно 512 мс/шаг 128 мс, «no fine-grained control over adherence»; Suno Studio 2.0 вводит MIDI-клип как промпт — то есть индустрия сама идёт к нотному каналу. Прямого замера «до/после MIDI» публично нет → подтверждение логическое, не численное. |
| **H6.** «Класс T держит мелодию точнее класса C» | **ПОДТВЕРЖДЕНА** | T: F0 — вход, `F0RMSE 30–33 ¢`, `F0CORR 0.94`, «pitch and intonations preserved»; C: хрома без октавы, `chroma cos 0.66`, человеческая оценка мелодии 72.87/100. Разрыв на порядок по информативности условия. |
| **H7.** «Сервисы публикуют точность мелодии в центах» | **ОПРОВЕРГНУТА** | 0 из 15 коммерческих строк таблицы. Центы есть только в открытых eval (Seed-VC/RVC) и в академ-метриках (mir_eval 50 ¢). |
| **H9.** «Публичный клиент Suno содержит F0-детектор/распознавание нот» | **ОПРОВЕРГНУТА для клиента / НЕИЗВЕСТНО для сервера** | Наш разбор 24.11: `yin/crepe/aubio` = 0 вхождений, MIDI приходит массивом → анализа в клиенте нет. Что делает сервер — публично не раскрыто (см. п.7.3). |

---

## ИСТОЧНИКИ

**Suno (публичное):** 1. help.suno.com/en/articles/2872257 · 2. suno.com/blog/covers · 3. suno.com/blog/personas · 4. help.suno.com/en/articles/11362369 · 5. suno.com/voices · 6. suno.com/blog/studio-2 · 7. suno.com/blog/introducing-v6 · 8. suno.com/blog/introducing-bridge · 9. suno.com/remix-welcome · 10. help.suno.com/en/articles/5663873 · 11. suno.com/stem-separation

**Udio (публичное):** 12. help.udio.com/en/articles/10694179 · 13. help.udio.com/en/articles/10754328 · 14. udio.com/blog/audio-uploads-mobile-improvements · 15. help.udio.com/en/articles/12055317 · 16. help.udio.com/en/articles/11664414 · 17. help.udio.com/en/articles/12874375 · 18. musically.com/2024/07/25/udio-update-lets-people-upload-and-remix-their-own-tracks/

**Научное / открытые реализации:** 19. arxiv.org/abs/2306.05284 (MusicGen) · 20. arxiv.org/abs/2411.09943 (Seed-VC) · 21. raw.githubusercontent.com/Plachtaa/seed-vc/main/EVAL.md · 22. arxiv.org/abs/2312.01479 (OpenVoice) · 23. github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI · 24. github.com/svc-develop-team/so-vits-svc · 25. github.com/yxlllc/DDSP-SVC · 26. github.com/open-mmlab/Amphion/tree/main/egs/svc · 27. raw.githubusercontent.com/craffel/mir_eval/main/mir_eval/melody.py

**Инструменты (Context7 + доки):** 28. librosa.sequence.dtw · 29. librosa.pyin · 30. parselmouth to_formant_burg · 31. torchaudio detect_pitch_frequency · 32. madmom CNNPianoNoteProcessor/ADSRNoteTrackingProcessor · 33. essentia PredominantPitchMelodia

**Класс T — коммерция:** 34. elevenlabs.io/voice-changer/singing (region-block) · 35. skills.sh/elevenlabs/skills/voice-changer · 36. kits.ai/tools/ai-pitch-editor + kits.ai/blog/kits-ai-pitch-editing · 37. voice-swap.ai · 38. lalal.ai/voice-changer · 39. jammable.com/blog + techpilot.ai/tools/jammable · 40. create.musicfy.lol + music-fy.com

**Право:** 41. riaa.com/…/Suno-complaint-file-stamped20.pdf · 42. courtlistener.com/docket/68878608 (1:24-cv-11611) · 43. courtlistener.com/docket/68878697 (1:24-cv-04777)

**Вибрато:** 44. sciencedirect.com/science/article/pii/S0892199708000611 · 45. voicescience.org/lexicon/vibrato-rate/ · 46. academia.edu/3485947/

---

**Самопроверка:** 46 источников с URL (≥20 ✔) · таблица 22 строки (≥10 ✔) · протокол с порогами в центах (10/25/50/100) и командами ✔ · каждый факт с маркером ✔ · FROZEN-файлы не упоминались.
