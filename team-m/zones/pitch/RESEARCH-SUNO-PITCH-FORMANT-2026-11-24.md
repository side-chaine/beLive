# Suno: как устроены питч и форманта в их клиенте

Дата: 24.11.2026 · автор: 007 · метод: статический разбор публичных бандлов suno.com (без обхода защиты, без логина)
Доказательства: `team-m/zones/pitch/evidence-suno-2026-11-24/` (strings, sha256, список исходников их движка, скрипт повторной закачки)

## 0. Короткий ответ

В браузере у Suno **есть полноценный аудио-DSP**, и это не «просто плеер»:

- **тайм-стретч / питч-шифт — Bungee** (open-source, MPL-2.0) **и Bungee Pro** (коммерческий) в одном wasm;
- **коррекция высоты — их собственный `PitchCorrector`**, работающий поверх грейнов Bungee, с кривой `PitchMap` (breakpoints, как в Melodyne);
- **форманта — отдельная ступень `FormantStage`** после стретча, с параметром `formantCorrection` 0..1 на клип;
- **транспозиция клипа — ±24 полутона** (`transposition`), зажимается в JS.

Чего в клиенте **нет**: детектора f0 и распознавания нот. `js_MIDIExcerpt_fromArray` принимает ноты **массивом извне** — то есть анализ (f0/ноты) у них серверный. **Наш вопрос про октавные срывы их клиент не решает и не подсказывает.**

## 1. Артефакты (что именно скачано)

| Файл | Размер | sha256 (первые 16) |
|---|---|---|
| `dsp-engine.0a9sd0-_jzinb.wasm` | 11 046 251 | `8b73bf8c2481984f` |
| `dsp-engine.03lu_dist3gd5.wasm` | 10 903 635 | `01c449ed9d1fdd96` |
| `dsp-engine.194zpo9tzi6eq.wasm` | 11 046 250 | `062c288ed0f2e887` |
| `dsp-engine.aw.2jn9kjyag3h6q.js` (AudioWorklet) | 9 381 | `0a890da2affca76d` |
| `dsp-engine.ww.2ezvbl4u62g6u.js` (Worker) | 2 891 | `3068a7eee99366f9` |
| `dsp-engine.*.js` (glue, 3 шт.) | 246–269 КБ | см. SHA256SUMS |
| `core-worker.00_wie75edhtj.js` | 244 125 | `6908fbe9e2f484fc` |

Подключение: `/_next/static/immutable/media/dsp-engine.aw.*.js` → AudioWorklet, `.ww.*.js` → Worker, `.wasm` × 3 (варианты сборки/архитектуры).

Внутри wasm — **пути их собственного репозитория**:
`/home/runner/work/glockenspiel/glockenspiel/dsp-engine/…` — 53 файла, полный список в `evidence-suno-2026-11-24/dsp-engine-sources.txt`.

Ключевые из них:
```
dsp-engine/formant_stage.cc      ← форманта
dsp-engine/pitchcorrector_rt.cc  ← коррекция высоты
dsp-engine/pitchmap.cc/.h        ← кривая высоты (breakpoints)
dsp-engine/upols.cc              ← pitch-shift offline
dsp-engine/nupols.cc             ← pitch-shift realtime
dsp-engine/timestretch.cc        ← стретч (Bungee)
dsp-engine/complexflux.cc        ← детектор онсетов (spectral flux)
dsp-engine/timing/warp.h         ← warp-карта по транзиентам
dsp-engine/fft/pffft.c           ← FFT
```

## 2. Питч: три независимых механизма

### 2.1 Транспозиция клипа — ±24 полутона
JS-валидация (`js/1tnz61sb4hk9-.js`):
```js
i=e.transposition, e.transposition = isNum(i) ? Math.max(-24, Math.min(24, i)) : 0,
o=e.formantCorrection, e.formantCorrection = isNum(o) ? Math.max(0, Math.min(1, o)) : 0
```
В wasm: `AudioClip::getTransposition()` / `AudioClip::setFormantCorrection(float)`.

### 2.2 Кривая высоты — `PitchMap` (breakpoints)
```cpp
js_PitchMap_fromArray(PitchBreakpointArray const&)
PitchMap::semitonesAt(double) const
AudioClip::setPitchMap(std::__2::shared_ptr<PitchMap>)
```
То есть высота в их редакторе — **не поток кадров**, а кусочно-линейная кривая в полутонах, которую рисует/правит пользователь. Рендер спрашивает `semitonesAt(t)`.

### 2.3 Корректор — поверх грейнов стретча
```cpp
PitchCorrectorKernel::specifyNextGrain()
PitchCorrectorKernel::pumpGrains()
PitchCorrectorKernel::emitGrainOutput(Bungee::OutputChunk const&)
PitchCorrectorKernel::PitchCorrectorKernel(int, PitchCorrectionProfile)
PitchCorrectorState::onResumeFromBypass()
GraphPlugin::publishPitchCorrection(bool)
```
Корректор **не отдельный DSP-тракт**: он вклинивается в грейновый цикл Bungee и подменяет питч каждого грейна. Плюс есть `PitchCorrectionProfile` (профиль агрессивности) и байпас с плавным возвратом (`onResumeFromBypass`).

## 3. Форманта: отдельная ступень, не часть стретча

```cpp
FormantStage::FormantStage(int, int, FormantWindow)
FormantStage::FormantStage(int, int, FormantConfiguration const&)
FormantStage::processFrame()
FormantStage::feed(Buffer<float> const&, int, int, double)
FormantStage::readOutput(Buffer<float>&, int, int)
FormantStage::skipOutput(int)
FormantStage::reset(float, double)
AudioClip::setFormantCorrection(float)   // 0..1
```
Место в тракте (по именам ступеней): стретч (Bungee) → **FormantStage** → громкость/фейды (`AudioClip::applyFadesAndGain`). Порядок выведен из набора классов, прямым чтением кода не подтверждён. Параметр один, непрерывный 0..1 (0 = форманты едут за питчем, 1 = удержание), задаётся **на клип**, не на кадр.

Метод внутри `FormantStage` по строкам не определяется (нет `lpc`/`cepstrum`/`true envelope` — эти строки в wasm от FFmpeg-кодеков, не от него). Косвенно: движок уже тянет `pffft`, так что спектральная огибающая через FFT — наиболее вероятная реализация. **Это гипотеза, не факт.**

## 4. Стретч: Bungee + Bungee Pro в одном wasm

```cpp
BungeeStretcherVirtualWrap<Bungee::Pro,   3, 3>::specifyGrain / analyseGrain / synthesiseGrain
BungeeStretcherVirtualWrap<Bungee::Basic, 3, 2>::specifyGrain / analyseGrain / synthesiseGrain
getFunctionsBungeePro / getFunctionsBungeeBasic
```
Два движка живут рядом, выбор — на клип (Pro, если доступен). Bungee: MPL-2.0, грейны ~100/с, phase-vocoder, есть WebAssembly/AudioWorklet сборка. Bungee Pro — коммерческий, заявлено «preserve vocal timbre» + SIMD128 wasm.

Второй, «нестретчевый» путь питча — `UPOLS` (offline, по `Buffer<float>`) и `NUPOLS` (realtime, по `RandomAccessAudioReadable` + `DeadlineWorkQ`, с `processSegmentConcurrent`). Это их собственные реализации; в upstream Bungee таких файлов нет.

## 5. Чего в клиенте НЕТ (важно для нас)

Проверено по всем 161 JS-бандлам (12 МБ) и по строкам wasm:

| Искали | Результат |
|---|---|
| `formant` | 5 файлов — только поле `formantCorrection` в модели клипа |
| `pitch` | 9 файлов — только MIDI-ноты, `pitchDelta`, `transposition` |
| `yin` / `crepe` / `aubio` / `autocorr` / `f0`-детектор | **нет** |
| `pitchShift` / `rubberband` / `soundtouch` / `elastique` / `zplane` | **нет** |
| `phaseVocoder` / `STFT` / `stft` | **нет** в JS (всё в wasm) |
| note/onset-детекция в JS | **нет**; `js_MIDIExcerpt_fromArray` — ноты приходят массивом |

Вывод: **f0 и ноты у Suno считаются не в браузере.** Их клиент занимается *рендером* уже известной высоты, а не её *оценкой*. Наша проблема (октавные срывы в контуре) лежит на другой стороне их стека — и там пусто.

## 6. Что из этого реально применимо к beLive

| # | Наблюдение Suno | Применимость у нас | Оценка |
|---|---|---|---|
| 1 | **Высота хранится кривой (breakpoints), а не потоком кадров** | Совпадает с тем, что мы уже решили: рисунок непрерывный, ноты — фон. Их `PitchMap` — подтверждение архитектуры, не код | подтверждение, работы 0 |
| 2 | **Корректор сидит в грейновом цикле, а не отдельным трактом** | Для будущего редактора: правка питча = поле на грейне, без второго прохода по аудио | идея на будущее, не сейчас |
| 3 | **Форманта — отдельная ступень с одним параметром 0..1 на клип** | Если когда-нибудь делаем сдвиг тона в beLive — форма `formantCorrection` (один ползунок на клип) правильная, а не «форманта на кадр» | архитектурная подсказка |
| 4 | **`ComplexFlux` (spectral flux) для онсетов** | **Единственное, что бьёт в нашу задачу.** Октавные срывы живут 1–3 кадра внутри нот длиной десятки кадров. Онсет-детектор режет контур на сегменты → медиана **по сегменту**, а не по окну 41 кадр. Это ровно тот признак «длина прогона», который мы нашли эмпирически | **проверяемо на наших JSON за час, без детектора** |
| 5 | **Bungee (MPL-2.0) как референс стретча** | Если в beLive появится тайм-стретч/питч-шифт — можно брать Bungee, лицензия позволяет (MPL: изменения в файлах библиотеки — открытыми, остальное — как хочешь) | на будущее, не сейчас |
| 6 | **Bungee Pro в проде** | Показывает планку: их качество = коммерческий движок, не «мы плохо написали» | знание, не действие |

## 7. Прямой ответ на исходный вопрос

«Как Suno работает с питчем и формантой» — **на выходе** они делают: стретч Bungee, транспозицию ±24 полутона, коррекцию по кривой с профилем, форманту отдельной ступенью с удержанием 0..1. **На входе** (анализ) — ничего в клиенте: f0 и ноты приходят с сервера.

Для нашей октавной задачи это значит: **копировать у них нечего, но один механизм переносится** — сегментация контура по онсетам (п. 4). Всё остальное — про рендер, а не про оценку высоты.

## 8. Что предлагаю дальше (ждёт GO)

1. **Ш2 на онсет-сегментации** (мой кандидат вместо tier-2): режем контур по спектральному флаксу/энергии, медиана и октавное решение — на сегмент. Проверяется офлайн на `bth`/`crawling` теми же метриками (off-median %, short returns/min, kept long runs). Файл `octave-consistency.ts` не трогаем — новый модуль, opt-in.
2. **Стем-тест** (из прошлого плана): 3–5 вокальных стемов → прогнать наш пайплайн, померить **ложные срабатывания** октавного фильтра на чистом вокале. Это единственный способ проверить, что фильтр не складывает настоящие ноты.
3. **REA не нужен** для этого вопроса: клиент разобран вручную, `rea-agents` дал бы то же самое медленнее.

## 9. Границы

- Разбор только публичных бандлов, без логина, без обхода защиты, без извлечения чужих весов.
- Ничего из их кода в beLive не копируется. Bungee — отдельная библиотека под MPL-2.0, если понадобится.
- `formant_stage`-метод — гипотеза (FFT-огибающая), не установленный факт.
