# ПичЛайн · Ф7: сравнение нот как таблица

**Дата:** 2026-11-29 · **Репо:** WSL `/home/nikit/projects/beLive` · **Каталог:** `src/sandbox702/pitchline/`
**Граница:** чистая функция. Никаких probe-файлов, реальных треков, выводов о продукте и вердикта. Canvas, DOM, React, `LineV2Layer.tsx`, FROZEN не тронуты. Коммит не делал.

## 1. Файлы

| Файл | Роль | SHA-256 |
| --- | --- | --- |
| `matchNotes.ts` | `matchNotes(ours, theirs) → MatchTable` | `0514d1aefc7c673ac8a5b53f0f1d04cf0abb43307d69a3eff99c9e6200778d52` |
| `matchNotes.test.ts` | 6 гейтов | `b3b883f26955b9131f70a434f721d00aa3edd59d5a2482bab3764a130f65407a` |
| `matchNotes-v1.md` | этот документ | — |

Импорт: только `type { NoteSpan } from './contract'`. `any`, глобалы, мутации входа, `Math.random()` — нет.

## 2. Алгоритм

- `ours` сортируется по `tStartSec`, затем `noteId`, затем исходному индексу.
- `theirs` сортируется по `t0`, затем синтетическому id `t000000…` (порядок входа), затем индексу.
- Greedy one-to-one: если головы пересекаются по времени (`ours.tStart < theirs.t1 && theirs.t0 < ours.tEnd`), пара фиксируется; иначе выбрасывается голова с меньшим `t`, при равенстве — `ours`.
- `startDeltaMs = ours.tStartSec - theirs.t0`, `endDeltaMs = ours.tEndSec - theirs.t1`, `centsError = ours.pitchCents - (midi*100 + cents)`.
- Медиана: среднее двух центральных значений для чётного числа пар.
- **p95 nearest-rank:** отсортированные абсолютные значения, индекс `ceil(0.95*n) - 1`, clamp в `[0,n-1]`. Для n=10 это 10-й элемент.
- `noteCountRatio = ours.length / theirs.length`. Вырожденные случаи: пусто/пусто → `1`; только ours → `0`; только theirs → `0`.
- `matchRate = matched / theirs.length`. При `theirs.length = 0` сохранено старое соглашение: `1`. Поле `lengthRatio` удалено как дубль `noteCountRatio`.

## 3. Гейты

| № | Гейт | Результат |
| --- | --- | --- |
| 1 | 10 нот, сдвиги start `+7 мс`, end `−5 мс`, pitch `+12 ¢` | matched/oursOnly/theirsOnly = **10/0/0**; медианы **+7 / −5 / +12**; p95 abs **7 / 5 / 12**; `noteCountRatio=1.0`, `matchRate=1.0` |
| 2 | одна пропущенная и одна лишняя нота | **9/1/1**, `noteCountRatio=1.0`, `matchRate=0.9` |
| 3 | одинаковые start | tie-break по noteId: `n000002` перед `n000010` |
| 4 | one-to-one в обе стороны | одна длинная ours против двух коротких theirs → **1/0/1**; две короткие ours против одной длинной theirs → **1/1/0** |
| 5 | freeze/детерминизм | вход байт-в-байт, два вызова совпадают, в таблице нет поля `verdict` |
| 6 | пустые/вырожденные входы | пусто → `0/0/0`, оба ratio `1`, все шесть статистик finite; только ours → `0/1/0`, `noteCountRatio=0`, `matchRate=1`; только theirs → `0/0/1`, `noteCountRatio=0`, `matchRate=0` |

## 4. Верификация

| Проверка | Результат |
| --- | --- |
| `tsc --noEmit -p tsconfig.json` | exit 0, 0 ошибок |
| `vitest run` 8 файлов sandbox702 | **66/66 passed**, exit 0 |
| `vitest run` полный | 1789 тестов: **1786 passed / 3 failed** |
| три базовых файла отдельно | те же **3 failed** (`notify-bridge` ×2, `lrc-version-consensus` ×1) |

---

**Стоп. Ф8 не начал — жду `GO Ф8`.**
