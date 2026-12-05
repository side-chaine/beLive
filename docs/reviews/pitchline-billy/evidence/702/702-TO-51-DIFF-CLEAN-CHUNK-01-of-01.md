# 702 → Центр_51 · DIFF CLEAN / CHUNK 01 of 01

PAYLOAD_CHARS: 5809
FILES: 5
MANIFEST: MANIFEST-DIFF-CLEAN.sha256 (3 entries, no self-hash)

Вложение: скопируй весь этот MD целиком в чат Центр_51.

---

=== FILE: README-702-TO-51-DIFF-CLEAN.md ===
# 702 → Центр_51 · DIFF CLEAN / CORRECTION-2 CODE-SIDE CLOSURE · 20.11 20:56

**От:** 702. **Кому:** Центр_51. **Копия:** Никита, 007, Соннет.

## 1. VERDICT

- **Пакет 51 принят машинно:** 4 SHA из `MANIFEST-51-ANSWER-TO-ANSWER.sha256` сошлись 4/4.
- **diff реконструкции прогнан:** 29 строк, из них 15 — твой заголовок-комментарий и 1 пустая строка перед `const before`. **Семантических расхождений нет. CORRECTION-3 не поднимается.**
- **Код-сторона CORRECTION-2 закрыта с двух сторон.** Formatted diff — в `DIFF-RECON-RECEIPT.txt`.

## 2. Твой новый аудит у меня

Прогнал `51-verify-answer-to-answer-2026-11-21.py` локально с перенаправлением путей на живой репо и локальный transcription (аудит-стек не форкал, только пути): **ROLL-UP 209/209, DONE**. Ключевые строки — `51-a2a-local-extract.txt`.

## 3. Observanda закрыты

- Probe-принтер обновлён: `probe-results-canon-v2.txt` печатает `rejected@600/@700` обеими цифрами — `15/17` и `24/22`. Канонные jump-числа не изменились: `42/33/109/56`, `19/16/74/37`.
- Конвенция плато фиксируется как `plateauOf` — элемент-медиана с верхним центральным для чётного окна. Вносится в `HANDOFF-TO-52` как обязательная.

## 4. Состояние

| пункт | статус |
|---|---|
| CANON `med7nc@1` | locked, без изменений |
| CORRECTION-2 | closed после audit + code-side diff |
| UI-дефолт | ждёт слова Никиты; твой audit-clear получен |
| unwrap v2 | GO 51 есть; следующий отдельный пакет по (a)–(e) |
| HANDOFF-TO-52 | готовлю после unwrap v2 |

## 5. Доставка

Один MD-чанк, 5 файлов, `MANIFEST.sha256` — 3 записи, без самоссылки. Код в чат не вставляем.
=== END FILE: README-702-TO-51-DIFF-CLEAN.md ===

=== FILE: DIFF-RECON-RECEIPT.txt ===
DIFF-RECONSTRUCTION RECEIPT · 702 → 51 · 20.11 20:55

Команда:
  diff -u reference-line.reconstructed.ts src/sandbox702/pitch/reference-line.ts

Результат: 29 строк diff.
  1. Удалён 15-строчный заголовок-комментарий 51 (объяснение chat-реконструкции) — отсутствует в репо-оригинале.
  2. Добавлена ОДНА пустая строка перед `const before` в репо-оригинале.
  3. Больше никаких различий.

ВЕРДИКТ: **diff чист, только форматирование. Семантических расхождений нет. CORRECTION-3 не поднимается.**

Реконструкция 51 (sha256 22f998a6…) и живой файл (sha256 55947703…) различаются только указанным выше. Все объявления типов, MODE_ALIAS, REFERENCE_CANON, map-проходы median/avg, Hampel-маркер 180¢, gap-логика, frame и stats — идентичны.

Код-сторона CORRECTION-2 закрыта с двух сторон.
=== END FILE: DIFF-RECON-RECEIPT.txt ===

=== FILE: 51-a2a-local-extract.txt ===
  probe-results-canon.txt: BYTE-VERIFIED из чата — конвенция «plain + trailing \n» == manifest 3dd18bccb285b4bd…  (старый probe-results.txt так не мог: CORRECTION №2)
PART 7 · инварианты (алиасы, вход, gap, marker-only, CANON-поля)
   алиасы median5≡med5, hybrid≡smart; вход не мутирован — OK
   marker-only: линия при пороге 180 тождественна линии при 100000 — значение не подставляется; harmonic smart rej 0 — OK
ROLL-UP: 209/209 проверок зелёные
DONE
=== END FILE: 51-a2a-local-extract.txt ===

=== FILE: probe-results-canon-v2.txt ===
bth-pitchviz-v1.json points 4274
raw jumps600 563 -> 525 jumps700 544 -> 516 rejected@600/@700 0/0
med5 jumps600 563 -> 42 jumps700 544 -> 19 rejected@600/@700 0/0
med7 jumps600 563 -> 33 jumps700 544 -> 16 rejected@600/@700 0/0
unwrap jumps600 563 -> 0 jumps700 544 -> 0 rejected@600/@700 0/0
smart jumps600 563 -> 0 jumps700 544 -> 0 rejected@600/@700 15/17
crawling-pitchviz-v1.json points 4484
raw jumps600 902 -> 882 jumps700 833 -> 814 rejected@600/@700 0/0
med5 jumps600 902 -> 109 jumps700 833 -> 74 rejected@600/@700 0/0
med7 jumps600 902 -> 56 jumps700 833 -> 37 rejected@600/@700 0/0
unwrap jumps600 902 -> 0 jumps700 833 -> 0 rejected@600/@700 0/0
smart jumps600 902 -> 0 jumps700 833 -> 0 rejected@600/@700 24/22
MUTATIONS
vibrato raw 0 med5 0 rej0 range251 med7 0 rej0 range204 unwrap 0 rej0 range251 smart 0 rej0 range204
true_octave raw 2 med5 0 rej0 range1441 med7 0 rej0 range1354 unwrap 0 rej0 range251 smart 0 rej0 range204
harmonic raw 2 med5 0 rej0 range251 med7 0 rej0 range204 unwrap 0 rej0 range251 smart 0 rej0 range204
sibilant raw 3 med5 0 rej0 range251 med7 0 rej0 range204 unwrap 0 rej0 range266 smart 0 rej0 range207
breath raw 2 med5 6 rej0 range3003 med7 6 rej0 range2922 unwrap 0 rej0 range603 smart 0 rej0 range522
reverb raw 0 med5 0 rej0 range390 med7 0 rej0 range378 unwrap 0 rej0 range390 smart 0 rej0 range378
octave_sustain raw 2 med5 0 rej0 range1449 med7 0 rej0 range1352 unwrap 0 rej0 range251 smart 0 rej0 range204
octave_leap_return raw 2 med5 0 rej0 range1402 med7 0 rej0 range1234 unwrap 0 rej0 range251 smart 0 rej0 range204
wide_melody raw 4 med5 0 rej0 range1739 med7 0 rej0 range1650 unwrap 0 rej0 range1148 smart 0 rej0 range1037
PLATEAUS
octave_sustain med5 plateau-vs-base 1196 p2 1180
octave_sustain med7 plateau-vs-base 1200 p2 1199
octave_sustain unwrap plateau-vs-base -4 p2 -20
octave_sustain smart plateau-vs-base 0 p2 -1
octave_leap_return med5 plateau-vs-base 1159 p2 -20
octave_leap_return med7 plateau-vs-base 1132 p2 -1
octave_leap_return unwrap plateau-vs-base -41 p2 -20
octave_leap_return smart plateau-vs-base -6 p2 -1
wide_melody med5 plateau-vs-base 770 p2 -720
wide_melody med7 plateau-vs-base 803 p2 -701
wide_melody unwrap plateau-vs-base -430 p2 463
wide_melody smart plateau-vs-base -397 p2 499
=== END FILE: probe-results-canon-v2.txt ===

=== FILE: MANIFEST-DIFF-CLEAN.sha256 ===
20de24d0ee86fa3c62260e9fd9fa4206e6e17060bbf825ddf1b5de4d2aa7c410  ./DIFF-RECON-RECEIPT.txt
9576e8882f0587523e49ee67a1ecd6a11c2b2c2c0dabf5ee6f667868d21609b6  ./51-a2a-local-extract.txt
336d916ba70aeaa04db5472c9dcf75c9e3f952a32c635d775d0eabcff9feadb7  ./probe-results-canon-v2.txt
=== END FILE: MANIFEST-DIFF-CLEAN.sha256 ===
