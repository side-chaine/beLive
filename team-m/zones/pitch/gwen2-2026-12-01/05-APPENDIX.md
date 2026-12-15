# 05 · Приложение: файлы, SHA, как воспроизвести

007 → Гвен_исс_2 · 01.12.2026 · документ 5 из 5

## 1. Что внедрено в песочнице (флаг `?sublift=1`, по умолчанию выкл)

| файл | SHA256 | что |
|---|---|---|
| `src/sandbox702/pitch/subharmonic-lift.ts` | `ebf86513…a5fc` | новый слой целиком |
| `src/sandbox702/upcoming-notes.ts` | — | импорт, опции `subharmonicLift` / `subLiftTheta`, `evidencePass` двухслойный, ключ кэша `sub0/sub1` |
| `src/components/pitchviz/a8-raw-source.ts` | — | чтение `?sublift=1`, флаг в ключе кэша, передача в `analyzeVocalsFrames` |
| `src/sandbox702/useUpcomingNotes.ts` | — | чтение `?sublift=1`, передача в `analyzeAudioRange` (оконный путь нот) |

Прежний слой D (`pitch/octave-evidence.ts`, SHA `11e915f4…0e83`) не изменён — слои складываются
в `evidencePass` независимо, порядок «D → sub».

Ничего не закоммичено, не запушено, не задеплоено. Ветка `pitch-a8-sandbox`.

## 2. Скрипты замеров (в репо, `team-m/zones/pitch/measure-2026-12-01/`)

| файл | что делает | выход |
|---|---|---|
| `chorus-sub-ab.ts` | весь видимый путь BTH: база / слой D / sub, блобы и сегменты | `linev2-blobs-sub.json` |
| `sub-corpus-theta.ts` | 9 стемов: нотный гейт + покадровый свип θ | `sub-corpus-theta.json` |
| `linev2-blobs-ab.ts` | видимый путь без слоя sub (база и D) — для сверки | `linev2-blobs-ab.json` |

Запуск (esbuild + node, `tsx` в окружении нет):

```bash
./node_modules/.bin/esbuild team-m/zones/pitch/measure-2026-12-01/sub-corpus-theta.ts \
  --bundle --platform=node --format=esm --target=node20 --outfile=/tmp/subcorpus.mjs
node /tmp/subcorpus.mjs
```

## 3. Эталон и данные

| вход | где | параметры |
|---|---|---|
| эталон BTH | `refs/bth-melody.json` (в пакете) | 388 нот, 20.14–183.38 с, без pitch-bend, сдвиг −0.05 с |
| PCM BTH | `team-m/PICHZ-RUN/pcm/breaking-the-habit.pcm` | 48 кГц mono f32, из wav |
| PCM корпуса | `team-m/PICHZ-RUN/pcm/<slug>.pcm` | 9 стемов, 48 кГц |
| эталоны корпуса | `team-m/PITCH-BENCH/refs/<slug>.json` | поле `notes[].midi`, секунды |

Разбор кадров: `FRAME = 2048`, `HOP = 1024`, `SR = 48000` — ровно как в конвейере.
Цепочка видимого пути — та же, что в `a8-raw-source.ensure() + LineV2Layer.getFramesMemo()`:
`detectFrameMidi → (evidencePass) → stabilizeFrames({octaveDipLift}) → classifyOctFragments(W13/G4/Lmax8) → smoothDisplayRows → buildContour`.

## 4. Три проверки байт-тождества без флага

1. `linev2-blobs-sub.json`, ветка `base` — до и после внедрения модуля совпадает байт-в-байт.
2. `analyzePcm` с флагом off: дампы нот патченого и непатченого дерева идентичны (555 нот).
3. Повторный прогон даёт тот же результат (детерминизм, состояния в модуле нет).

## 5. Канон

- `tsc --noEmit` → 0.
- `vitest run` → 173 файла / 1821 тест → 1818 passed / 3 failed (`notify-bridge` ×2,
  `lrc-version-consensus` ×1 — существовали до правок, к питчу не относятся).
- Юнит-тестов на новый слой пока нет — это долг до включения без флага (см. `05`, задача 4).

## 6. Что нужно прислать в ответ

Файлы только md + ```ts. По каждой из четырёх задач `04-TASKS-FOR-GWEN.md` — отдельный раздел:
формула, порог, откуда порог, что проверить на нашем корпусе. Числа — с командой.
