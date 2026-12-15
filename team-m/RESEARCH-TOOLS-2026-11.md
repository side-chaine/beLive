# RESEARCH-TOOLS-2026-11 · Топ-10 инструментов под стек beLive

Дата проверки: **2026-11-08**. Задача: t2 (BOOST). Режим: read-only по коду, факты — из npm-реестра, context7 и веб-поиска.

Стек на момент проверки: React 19.2.4 · Vite 5.4.21 (объявлен `^5.0.0`) · TypeScript 5.9.3 · Vitest 4.1.6 · Playwright 1.60 · vite-plugin-pwa 0.20.5 · Zustand 5 · Web Audio · PWA · WSL2 (Node 24.19 локально, **CI — Node 20** во всех трёх workflow).

---

## 1. Таблица

| # | Инструмент | Что даёт beLive | Цена / лимит | Установка | Риск | Источник (дата) |
|---|---|---|---|---|---|---|
| 1 | **Vite 8.3.6** (Rolldown + Oxc) | Сборка на одном Rust-движке вместо esbuild+Rollup: холодный старт и build в разы быстрее; на репо с `dist/` и большим `public/` это часы в месяц | Free, MIT | `npm i -D vite@8 @vitejs/plugin-react@6` | Ломается `rollupOptions`-специфика; нет format-sniffing; параллельные хуки стали последовательными | npm 2026-11-05; context7 `/vitejs/vite` (migration.md) |
| 2 | **TypeScript 7.0.2** (native, Go) | `tsc --noEmit` в `typecheck` ускоряется кратно; появляется `--checkers` для параллельной проверки — важно, т.к. в репо 30+ verify-скриптов и большой `src/` | Free, Apache-2.0 | `npm i -D typescript@7` | `@typescript-eslint` 8 может не знать новый API; CI Node 20 формально ок (`>=16.20`), но поведение `tsgo`-ветки надо мерить на `verify:ci` | npm 2026-11-08; поиск: релиз 7.0 — 2026-07-08 |
| 3 | **React 19.3.1** — `Activity` + `useEffectEvent` | `<Activity mode="hidden">` держит поддерево смонтированным, но скрытым: идеально под наш mode-switch (practice ↔ performance) — состояние дека и zustand-стора не теряется при переключении. В 19.3 починен `useSyncExternalStore` в скрытом дереве | Free, MIT | `npm i react@19.3.1 react-dom@19.3.1` | `Activity` гасит layout-эффекты и порталы у скрытых веток — аудио-узлы, созданные в layout-эффекте, надо проверить отдельно | npm 2026-11-06; context7 `/react/react` (CHANGELOG 19.3.0) |
| 4 | **React Compiler 1.0.0** | Авто-мемоизация: в деке и таймлайне много ре-рендеров на каждый кадр позиции — компилятор снимает ручные `useMemo/useCallback` | Free, MIT | `npm i -D babel-plugin-react-compiler@1.0.0` + плагин в конфиг | Мутации ref'ов в аудио-цикле компилятор не понимает; включать пофайлово (`"use no memo"`), иначе риск тихой рассинхронизации | npm 2026-05-08 (1.0.0) |
| 5 | **Vitest 5.1.0 + `@vitest/browser-playwright`** | Browser Mode гоняет тесты в реальном Chromium: настоящий `AudioContext`, `OfflineAudioContext`, AudioWorklet — то, чего jsdom не умеет. Для Web Audio это единственный честный юнит-уровень | Free, MIT | `npm i -D vitest@5 @vitest/browser-playwright@5` | **Блокер: engines `^22.12 \|\| ^24 \|\| >=26`, а CI на Node 20.** Плюс `environment:'browser'` больше не валиден → `browser.enabled` | npm 2026-11-02; context7 `/vitest-dev/vitest` (migration) |
| 6 | **Playwright 1.65 + `@playwright/mcp` 0.0.84** | E2E по реальному декy + агент сам кликает и снимает скрин; у нас уже подключён MCP — осталось довести до спеков | Free, Apache-2.0; браузеры ~1 ГБ на диск | `npm i -D @playwright/test@1.65 && npx playwright install` | Тайминги аудио флакуют; в WSL браузеры тянутся в ext4, не в `/mnt/c` | npm 2026-11-08; bestmcp.dev 2026-11-08 |
| 7 | **chrome-devtools-mcp 1.12.0** | Performance trace из живой сессии: ловит дропы кадров и «залипания» при seek — то, что на слух описывается как «треск» | Free, Apache-2.0; нужен Chrome stable + Node LTS | уже подключён: `npx -y chrome-devtools-mcp@latest` | Chrome на Windows, MCP в WSL — нужен проброс порта; версия Chrome должна быть ≥ stable | npm 2026-10-22; `codebuddy mcp list` 2026-11-08 |
| 8 | **context7** (upstash) | Проверка API перед правкой: `resolve-library-id → query-docs` по React/Vite/Vitest. Уже используется в этой задаче | Free; анонимный эндпоинт работает, но с лимитом — ключ рекомендуется | уже подключён: `https://mcp.context7.com/mcp` | Документация нишевых пакетов (signalsmith, workbox-плагины) отстаёт — для них только исходники | bestmcp.dev 2026-11-08; обзор 2026-11-01 |
| 9 | **signalsmith-stretch 1.3.2** (web-форк `@afta8/…-aura.6`) | Time-stretch/pitch внутри AudioWorklet: замедление без смены тона и loop-режимы (`forward/reverse/pingpong`) решаются в аудио-потоке. Прямое попадание в practice + loop | Free, MIT; 232 КБ WASM, без зависимостей и install-скриптов | `npm i @afta8/signalsmith-stretch@1.3.2-aura.6` | Форк, не upstream; апстрим-нода re-seek'ает каждые 128 фреймов — не sample-identical; нужен собственный parity-тест | npm 2026-07-31; GitHub resonate#1898 2026-09-26 |
| 10 | **vite-plugin-pwa 2.0.0** | Оффлайн-режим и установка PWA: SW, манифест, precache аудио-ассетов. В 2.0 есть вход под Vite 8 | Free, MIT; peer `workbox-* ^7.4.1` | `npm i -D vite-plugin-pwa@2 workbox-window@^7.4.1` | SW может закешировать битый аудио-буфер и «залипнуть» на нём; нужен явный `registerType` и стратегия для медиа | npm 2026-10-03; peer-декларация `vite ^8` |

---

## 2. Разрыв «что стоит / что есть»

| Пакет | В репо | Актуально | Вывод |
|---|---|---|---|
| vite | 5.4.21 | 8.3.6 | крупный апгрейд, отдельной волной |
| typescript | 5.9.3 | 7.0.2 | отдельной волной, после `verify:ci` |
| react / react-dom | 19.2.4 | 19.3.1 | patch-апгрейд, низкий риск |
| vitest | 4.1.6 | 5.1.0 | **ждать смены Node в CI** |
| @playwright/test | 1.60.0 | 1.65.0 | безопасно |
| vite-plugin-pwa | 0.20.5 | 2.0.0 | только вместе с Vite 8 |
| signalsmith-stretch | d.ts-декларация в `src/` | 1.3.2 + форк | спайк уже есть в `signalsmith-spike/` |

Порядок безопасен такой: 4 → 3 → 1 → 10 → 2 → 5. Каждый шаг — отдельный PR с `npm run verify:ci` и `npm test`.

---

## 3. Три инструмента, которые НЕ надо ставить

1. **`@vitejs/plugin-legacy`** — в Vite 8 трансформация в ES5 и ниже через Rolldown **не поддерживается** (`rolldown-vite#452`). Для PWA, который и так требует современный Chrome, это чистый вес и гарантированная поломка сборки.
   Источник: context7 `/vitejs/vite`, `docs/guide/migration.md`, 2026-11-08.

2. **`rolldown-vite`** — это был preview-пакет на время Vite 7. С выходом `vite@8.0.0` он не нужен: миграция предписывает снять override и поставить `vite@^8`. Поставить его сейчас = добровольно зафиксироваться на предрелизной ветке.
   Источник: context7 `/vitejs/vite`, migration.md (сниппет «Migrate from rolldown-vite to Vite 8»), 2026-11-08.

3. **`@typescript/native-preview` / `tsgo`** — имя официально упразднено (2026-07-27), нативная тулчейн-ветка вернулась в основной репозиторий TypeScript. Ставить надо `typescript@7`, а не пакет-предшественник: иначе два компилятора в дереве и расхождение диагностик.
   Источник: npm `typescript@7.0.2` (2026-11-08); новость о слиянии нативной ветки (2026-07-27).

**Отложено, но не отклонено:** Biome 2.6.6 / oxlint 1.92.0 дают 0.3–0.8 с против 12.5 с у ESLint. Но текущий `eslint.config.mjs` покрывает только `js` и уже проходит — миграция даст скорость, а не исправление, поэтому это не «сейчас», а «когда линт станет болью».

---

## 4. Как перепроверить самому (без доверия к этому файлу)

```bash
npm view <pkg> version time.modified      # версия и дата публикации
codebuddy mcp list                        # какие MCP реально живы
grep -rn "node-version" .github/workflows # контракт Node в CI
npm ls vite typescript react              # что стоит фактически
```

Ключевой вывод, который стоит держать в голове: **самый ценный апгрейд (Vitest 5 + Browser Mode) упирается не в код, а в `node-version: '20'` в трёх workflow.** Пока CI на 20, реальные Web Audio тесты в Chromium недоступны — это ограничение среды, а не выбор инструмента.
