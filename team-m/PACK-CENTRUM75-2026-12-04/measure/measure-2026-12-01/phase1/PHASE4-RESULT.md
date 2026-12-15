# Phase 3 + 4 · реализация и полный гейт · 01.12.2026

**Исполнитель:** 702. **GO:** Никита, 19:10. **Режим:** коммита нет, пуша нет, деплоя нет, FROZEN/KEY/штамп не тронуты.

---

## 1. Что реализовано

`?octroot=1` = **root predicate `residue='both'` + sublift `θ=0.02`**, ровно лучшая ветка Фазы 1. Descent **не включён** — живой замер его опроверг.

| файл | SHA256 | роль |
|---|---|---|
| `src/sandbox702/pitch/odd-comb.ts` | `488f5635…536462` | новый чистый предикат (Hann + локальный пол, `κ=9.97`) |
| `src/sandbox702/upcoming-notes.ts` | `7578135c…39b9a96` | `AnalyzeOptions.residueMode`, ветка в `lengthen`, ключ кэша `res2/res0` |
| `src/components/pitchviz/a8-raw-source.ts` | `e9febcd9…ae66acf` | флаги `?octroot=1`, `?residue=both`, `octProven` якорь для smooth |
| `src/sandbox702/useUpcomingNotes.ts` | `767ed2b4…5efbd` | паритет флагов на оконном пути нот |
| `src/sandbox702/__tests__/odd-comb.test.ts` | `e394c55a…e12218` | 4 теста |

Флаги:
- `?octroot=1` — рабочая связка, то что слушаем;
- `?residue=both` — только корневой предикат, для A/B;
- `?sublift=1` — прежний слой Центра;
- без флагов — прежний путь.

## 2. Байт-идентичность без флага

`analyzePcm` на BTH: default против explicit `residueMode:'legacy'` → оба `SHA 76a45bab…6569b2`, 555 нот, `byteIdentical: true`.

## 3. Интеграция с Фазой 1

`phase3-verify.ts` прогоняет те же пять веток через **реальный `src/`**, а не через read-only копию. Сравнение с `phase1-integrated.json`: `rows`, `branches`, `scream`, `bridge`, `pi`, `synthetic`, `thetaGate` — **MATCH по всем разделам**. Два прогона `phase3-verify.json` побайтово одинаковы (`a2098aef…a37c9`).

Лучшая ветка по Melodyne-эталону (388 нот): `both+sub` — точно **198**, ниже **2**, выше **9**, сегменты 455.

## 4. Spec A с root fix

| гейт | было | стало |
|---|---|---|
| exact | 7/7 PASS | **7/7 PASS** |
| p95 | 44.52 ¢ | **43.55 ¢** |
| сдвиги ≥2 | 0 | **0** |
| canary E | **FAIL** (G2 ×5) | **PASS** (1 нота G3) |

Все четыре гейта Spec A теперь зелёные.

## 5. Корпус: 9 стемов, нотный матчинг

| конфигурация | matched | oct1 | oct2 | fixed | broken |
|---|---:|---:|---:|---:|---:|
| legacy base | 1664 | 534 | 9 | — | — |
| legacy + sub θ=0.02 | 1982 | 184 | 16 | 613 | 295 |
| **both base** | **2016** | 196 | 22 | — | — |
| both + sub θ=0.02 | 1952 | 171 | 27 | 117 | 181 |

Все восемь певческих треков при `both+sub` выше legacy base (BTH 219→291, crawling 175→220, FTI 176→193, ITE 202→216, OSC 98→115, PoA 155→209, Unforgiven 350→384, with-you 147→182). Papercut 142→142 — отдельная колонка, не цель.

**Конфликт, который надо решить тебе:** по Melodyne-секциям лучше `both+sub`; по каноническому нотному матчингу PITCH-BENCH лучше `both` один (2016 против 1952), а sublift после root fix *снижает* matched на 7 из 8 певческих треков. Это разные эталоны и разные сдвиги; выбрать должен слух, не таблица.

## 6. Тесты

- `tsc --noEmit` → 0.
- Целевые тесты 24/24.
- Полный suite: **1691 passed / 3 failed** — те же три базовых падения (`notify-bridge` ×2, `lrc-version-consensus` ×1), к питчу отношения не имеют.

## 7. URL

- база: `http://localhost:3000/beLive/?s702=1&linev2=1&linev2solo=1`
- рабочая связка: `http://localhost:3000/beLive/?s702=1&linev2=1&linev2solo=1&octroot=1`
- только корень: `http://localhost:3000/beLive/?s702=1&linev2=1&linev2solo=1&residue=both`

Все отвечают 200. Ctrl+F5 при смене флагов.

---

**Стоим перед Фазой 5 — твоё слепое прослушивание.** Код готов, гейты пройдены, выбор между `octroot` и `residue=both` оставляю за тобой.

— **702**
