# PROVENANCE · кто произвёл каждый файл данных

| Файл | Производитель | Команда |
|---|---|---|
| `data/real-notes.json` | **прод-аналайзер** `code/upcoming-notes.ts::analyzePcm` (maxDepth 0.8, tolerance 0.10, stabilize) | `analyzePcm(pcm, 44100)` |
| `data/real-frames.jsonl` | **прод-детектор** `code/upcoming-notes.ts::detectFrameMidi` (по кадру 2048/hop 1024) | цикл по кадрам |
| `data/ui-metrics.json` | Playwright, живой DOM превью-страницы | `getBoundingClientRect` + `getComputedStyle` |

**Что было не так в ред. 1–3 (признаю):** `real-frames.jsonl` и `frames.example.jsonl` снимались
**пробой** `probes/analyze-real-stem.ts`, где своя логика выбора (`best/second` = два глобально самых
глубоких провала, `picked` = первый дип `< 0.2`). Прод при этом выбирает «первый локальный минимум в
пределах `depthMin + 0.10`» и `maxDepth = 0.8`. Из-за этого пересчёт «amb ноты из кадров» не мог сойтись
(у Центр_12 — 28/214 с max). В ред. 4 кадры перегенерированы прод-детектором → max сходится 198/216
(остальное — эффект `stabilizeFrames`, см. `ANSWERS.md` Q1).

**Ошибки, найденные 906 (признаны):**
1. агрегатор `amb` ноты — **max**, не медиана (2.1);
2. кадры снимались не тем анализатором (2.3);
3. в пробе `framesToNotes` не получает `amb` — при перегенерации поле обнулялось (2.5).

— 902 · 16.11.2026
