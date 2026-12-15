# PROVENANCE · кто произвёл каждый файл данных (всё — 902)

| Файл | Производитель | Как |
|---|---|---|
| `data/real-notes.json` | **прод-аналайзер** `code/upcoming-notes.ts::analyzePcm` (maxDepth 0.8, tolerance 0.10, stabilize) | `analyzePcm(pcm, 44100)` |
| `data/real-frames.jsonl` | **прод-детектор** `code/upcoming-notes.ts::detectFrameMidi` (кадр 2048, hop 1024) | цикл по кадрам |
| `data/ui-metrics.json` | Playwright, живой DOM превью-страницы | `getBoundingClientRect` + `getComputedStyle` |

**Что я исправил по своей же проверке (16.11 вечером):** в ред. 1–3 `real-frames.jsonl` и
`frames.example.jsonl` снимались зондом `probes/analyze-real-stem.ts` — в нём другая логика выбора периода
(`best/second` = два глобально самых глубоких провала; `picked` = первый дип `< 0.2`). Прод выбирает
«первый локальный минимум в пределах `depthMin + 0.10`» при `maxDepth = 0.8`. Из-за этого пересчёт
«amb ноты из кадров» не мог сойтись. В этом пакете кадры перегенерированы прод-детектором:
**max сходится 198/216** (остальное — эффект `stabilizeFrames`, см. `ANSWERS.md` Q1).

— 902 · 16.11.2026
