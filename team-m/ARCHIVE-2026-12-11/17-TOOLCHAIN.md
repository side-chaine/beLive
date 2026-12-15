# 🗄 ТУЛЧЕЙН И CI

**Срез 11.12:** `package.json` · `vite.config.ts` · `tsconfig.json` · `eslint.config.mjs` · `vitest.config.ts` · `.github/workflows/` (6 файлов).

---

## 1. Паспорт стека

| Слой | Инструмент | Версия |
|---|---|---|
| UI | React + React DOM | 19.2 |
| Язык | TypeScript | 5.9 |
| Бандл | Vite | 5.x |
| PWA | vite-plugin-pwa + workbox | 0.20 / 7.4 |
| Состояние | Zustand | 5.0 |
| Валидация | Zod | 4.3 |
| Архивы | JSZip | 3.10 |
| MP3 | @breezystack/lamejs | 1.2 |
| DSP-библиотека | @libraz/libsonare | 1.0 |
| Тесты | Vitest 4 + jsdom 28 + Playwright 1.60 |
| Линт | ESLint 10 + @typescript-eslint 8 |
| Node (контракт CI) | node 20 | `pr-gate.yml:34` |

**Вывод: стек уже современный.** Проблема не в версиях библиотек, а в старых рантайм-паттернах (глобалы, js-оболочки, двойные власти) — см. `04-MIGRATION-HOLES.md`.

---

## 2. Долги тулчейна

| # | Факт | file:line | Тяжесть |
|---|---|---|---|
| T1 | **8 прямых зависимостей никогда не импортируются**: `debug`, `ignore`, `ms`, `color-convert`, `color-name`, `escape-string-regexp`, `acorn`, `workbox-window` | `package.json:48-73` (полный репо-греп: 0 импортов) | 🟠 нарушение ADR-0012 «в package.json только то, что импортируется» |
| T2 | **`build` копирует js-оболочки в dist**: `vite build && cp -r js dist/js` | `package.json:16` | 🔴 легаси-слой входит в артефакт по определению |
| T3 | Нет форматтера (Prettier/Biome) и нет единой команды `check` (typecheck+lint+test) | `package.json:14-35` | 🟡
| T4 | `tsconfig`: `strict: true`, `noUnused*`, `noFallthrough` — но **нет** `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature` | `tsconfig.json:17-21` | 🟡 при 568 `as any` эти флаги вскрыли бы часть долга
| T5 | `allowImportingTsExtensions: true` при `moduleResolution: bundler` | `tsconfig.json:11` | 🟡 нестандартный допуск
| T6 | ESLint без type-aware правил; `no-console: off`; большинство правил на `warn` | `eslint.config.mjs:30-43` | 🟡
| T7 | Vitest: два проекта (`app` jsdom, `workers` node) — правильно; но `belive-*` и `gateway` тесты вне `src` идут только во втором проекте | `vitest.config.ts:60-105` | 🟢
| T8 | `feedMockPlugin()` включён в конфиг всегда; работает только на dev-сервере, но комментарий «Remove for production» не исполнен | `vite.config.ts:156` | 🟡
| T9 | `base: '/beLive/'` локально, `'/'` на CF Pages | `vite.config.ts:130` | 🟢
| T10 | `optimizeDeps.exclude: ['signalsmith-stretch']` — пакета нет в зависимостях (вендорный `.mjs`) | `vite.config.ts:246` | 🟡

---

## 3. CI-гейты

### `pr-gate.yml` (на каждый PR)
```
node 20 · npm ci --ignore-scripts
→ check-secrets.mjs
→ check-manifest.mjs
→ verify:typecheck
→ verify:lint-baseline
→ verify:asany
→ npm test -- --run
→ verify:ci  (= events + parity + reach + inert + docvis + junction + eslint-directives)
→ npm run build
```
Это сильный гейт: типы, линт-базлайн, `any`-храповик, все тесты, живость ссылок, сборка.

### `frozen-guard.yml`
PROTECTED-регексп: `engine-v3/`, `Rehearsal/bridge/`, `patchV1.ts`, `bridges/`, `track.orchestrator.ts`, `vendor/`, `.github/`, `scripts/check-*.mjs`, `verify-*.mjs`, baseline-json, `inert-allowlist.json`, `bridge-manifest.json`, `eslint.config`, `vitest.config`, `tsconfig*`, `package.json`.

⚠️ Противоречие: `engine-v3/` здесь защищён, а `transport-v3.md:83` и `frozen-zones-v2.md:46` называют его «не frozen». См. `04-MIGRATION-HOLES.md` §3.

### Прочие
`deploy.yml` · `deploy-rehearsal.yml` · `deploy-seo.yml` · `roadmap.yml`.

---

## 4. Что реально означает «перевести на современный стек»

| Класс работы | Есть | Нужно |
|---|---|---|
| Библиотеки | современные | ничего не менять ради «современности»; Vite 5 → 6/7 отдельным решением |
| Типы | strict | поднять 2-4 флага и погасить хвост
| Линт | ESLint 10 | type-aware набор + форматтер (или Biome)
| Архитектура рантайма | V2/V3-дуальность, 6 глобал-хостов, js-оболочки | снять по плану `04` §5
| Сборка | js/ копируется в dist | перевести 5 оболочек в TS и убрать `cp -r js`
| Мёртвый код | 46 сирот + лаборатория | вынести/удалить
| Зависимости | 8 неиспользуемых | вычистить манифест
