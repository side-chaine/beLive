# 702 · 04.12 · C-G7 + вердикт + тактовость R3

Репо: WSL `/home/nikit/projects/beLive`, ветка `pitch-a8-sandbox`, head `ea858cd`. Прод и FROZEN не тронуты, пуша нет.

## Что сделано

1. **C-G7 закрыт в коде.** `src/stores/wordSync.store.ts:89`:
   `return line.words.length > 0 && shouldEnableWordHighlight(line.confidence);`
   Тест `src/stores/__tests__/wordSync.store.usable.test.ts` — L0/L1/L3/L4.
   Мутации `&&→||` → FAIL 3/4, удаление `words.length` → FAIL 2/4; текущий SHA `7ca41ddc0390182249a7a55c31ea7d06f3e21279b7b1c5bae8404a855b5e8c99`.

2. **Первый живой потребитель вердикта.** `src/sandbox702/pitch/verdict-adapter.ts`: `verdictOf → in|off|unjudged`, `near` выключен, `reason==='ok'` единственный знаменатель. Подключён к `R3LivePanel.tsx` как `data-verdict` под `?s702=1` + `?r3=1`. SHA адаптера `8b48500f596970673781595f47c74e700d9def69f44415b580c5c191d43c65a5`.

3. **Тактовость R3 исправлена отдельной полосой.** `src/sandbox702/pitch/r3-live-cadence.ts`: hop = frame = 2048, lag = 3, sr из `liveMeta`. Явная цена: 42.667 мс/кадр, 1 кадр gap = 42.667 мс, 7 кадров = 298.667 мс. Старые числа R3LivePanel недействительны. SHA `a2344eb88ebf63c38da9201e7cec6a757086957d4c5d6271cc52045d33cd3b47`.

## Гейты

- `npx tsc --noEmit -p tsconfig.json` — exit 0.
- `npx vitest run` по четырём targeted-файлам — 4 файла / 19 тестов PASS.
- Слепой `operator-702` STOP-ился дважды по честным расхождениям MICRO-PACK; оба раза пак переписан, того же оператора продолжил.
- Шум `vite-tsconfig-paths` про `seo/tsconfig.json` — базовый, не дефект.

## Готовая выдержка для Гвен4

`C:/Users/nikit/Downloads/702-C-G7-PATCH-EXCERPT-2026-12-04.md` — 19 строк, SHA `45cdba90571d24bd7ebd5e78642cf1d5629e4651f3c2d6c5947e8b4bdb8d260d`.

Текст в чат:

> Гвен, держи патч-контракт C-G7: `Downloads/702-C-G7-PATCH-EXCERPT-2026-12-04.md`, 19 строк, SHA `45cdba90571d24bd7ebd5e78642cf1d5629e4651f3c2d6c5947e8b4bdb8d260d`. Якорь `wordSync.store.ts:86`, меняется только строка 89. behavioral gate: L0/L1/L3/L4 + две мутации (`&&→||`, удаление `words.length`) обязаны дать fail; regex и `new Function` не использовать. Пять потребителей получают один предикат, `RehearsalLyrics.tsx` не якорь.
