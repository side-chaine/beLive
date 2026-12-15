# HANDOFF-MO-CATALOG · владелец темы «Общий каталог вне TG» — Агент-Каталог

_Статус: АКТИВЕН · открыт 2026-10-05 · 007-упаковка · цепь 001→002 снята приказом Босса — тему ведёт Каталог end-to-end_

## 0. Кто есть кто (приказ Босса 05.10)
- **Агент-Каталог — владелец темы**: все исследования и разработки по каталогу ведёт он.
- **007 (я) — только реестр и гейты**: кирпичи, сверки, канон, стоп-флаги. В решения темы не лезу.
- **Центр (001/002/009) — только по запросу Каталога**: архитектурные развилки, стресс, вердикт.
- **Operator — применяет код** по MICRO-PACK Каталога. Каталог готовит паки, сам в `src/` не пишет.

## 1. Миссия
Общий каталог ВНЕ TG на Cloudflare. Старт 5GB (D1 = метаданные, R2 = байты позже, расширять по мере роста).
Сценарий Босса: **LP по умолчанию в каталоге, аккуратно свёрнут** — артист → альбомы → треки (как свернутая группа «Linkin Park» в «МОЯ МУЗЫКА», скрин `chrome_bQEJmDfi5O.png` 05.10: справа свернутая группа со счётом, по центру плоская выдача «ВСЕ ТРЕКИ (2)»). Раскрыл — видишь альбомы.

## 2. Канон
`tsc=181 · vitest=824/68 · PARITY PASS` (замер 17.09). `tsc=181` Каталог перемерил live в сессии-1 — сошёлся, дрейфа нет. Vitest с 17.09 не перемерялся (18 дней) — перед первым паком оператору перемерить.

## 3. Факты (верифицированы: 3 скаута 05.10 + Каталог-сессия-1 + 007 grep-сверка 05.10)
| # | Факт | file:line |
|---|---|---|
| 1 | Байты сегодня в TG: `/download/<fileId>` = прокси `getFile→fileUrl→fetch` | `belive-feed-bot/src/index.ts:80-94`, TG-база `belive-feed-bot/src/tg.ts:3,31-33` |
| 2 | Фронт прибит хардкодом к воркеру, дерив базы через replace, скачанный ZIP — в тот же handleZip | `src/catalog/components/CatalogContent.tsx:14,45,75` |
| 3 | Мета — статика 52 LP (Hybrid Theory → One More Light), поле `r2Key` объявлено и пусто; поверх — KV-оверлей, merge по slug/title, дедуп-запись при /upload | `belive-feed-bot/src/data/tracks.ts:11,14-75`, `belive-feed-bot/src/index.ts:45-78,214-257` |
| 4 | R2 = 0 во всех 4 wrangler.toml; «D1 и R2 — убраны для MVP»; мёртвая R2-ветка | `belive-feed-bot/wrangler.toml:22-23`, `belive-feed-bot/src/commands.ts:362` |
| 5 | D1 FEED_DB уже есть в gateway (занят лентой); METRICS_DB с пустым id | `gateway/wrangler.toml:33-36,42` |
| 6 | EPHEMERAL_KV общий на gateway+feed-bot; list-limit ~200 — потолок роста | оба wrangler (`bd9b1fdb…`), `belive-feed-bot/src/index.ts:46,218` |
| 7 | Врезка: второй fetch рядом с fetchTgTracks, маунт, рефреш по событию + polling-фолбэк | `CatalogContent.tsx:113-135,207-221` |
| 8 | НЕ ТРОГАТЬ: плейбек, слова, порядок стемов, auth — чужие писцы | `track.loader.ts`, `wordSync.store`, `stemDisplayOrder` — только MVSEP (`upload.service.ts:1119,1135`), тикеты — gateway |
| 9 | Ребро W4 живёт рядом (upload ↔ word-sync) — врезку держать в стороне от него | `upload.service.ts:7,10` |

## 4. Ответы Босса (05.10, дословно по смыслу)
- **Q1**: LP — глобальный дефолт, свёрнут (артист → альбомы → треки). НЕ витрины владельцев (пока).
- **Q2**: весь LP дёргаем из TG скриптом + что-то перередактируем. Путь — скрипт, лимиты Bot API принять.
- **Q3** (новый D1 vs таблицы в FEED_DB): Босс не понял → решил 001 (см. §5).

## 5. Решение Центра 001 (база для работы, спорное — Каталог вправе вернуть на пересуд)
**Гибрид C + новый D1 `belive-catalog` в feed-bot.** Мета → D1, байты ПОКА TG. **0 новых эндпоинтов.**
- `GET /tracks` → D1-first (`SELECT … ORDER BY artist, year, album`), при 0 строк — нынешний merge (KV+TRACKS) как фолбэк.
- `POST /upload` → после TG-аплоада `INSERT … ON CONFLICT(slug) DO UPDATE` в D1; KV-запись живёт до вычистки (её читает `cmdCatalog`).
- `GET /download/<fileId>` — без правок.
- Схема: `migrations/0001_catalog.sql` → `tracks(slug PK, artist, title, album, year, file_ids JSON 1-в-1 с KV, file_size, content_hash, updated_at)` + `idx artist/title`. `file_ids` JSON — чтобы `downloadTgTrack` и рендер (`CatalogContent:308`) работали без правок.
- Миграция: вынести merge (`index.ts:53-74`) в `src/data/merge.ts` → `scripts/catalog-migrate.ts` (читает KV + TRACKS, merge, INSERT пачками по 50, сверка total с /tracks) → вычистка статики отдельным шагом.
- UI: группа артиста из `tgTracks` над выдачей, на существующих `toggleArtist/expandedArtists` (`catalog.store.ts:335`), **свёрнута по умолчанию** (`expandedArtists: []` уже пуст), счёт 52; раскрытие → заголовки альбомов → трек. Состояние альбомов НЕ вводить.
- Файлы: `belive-feed-bot/wrangler.toml` (+migrations_dir, +`[[d1_databases]] CATALOG_DB`), `migrations/0001_catalog.sql`, `src/data/merge.ts`, `src/index.ts`, `scripts/catalog-migrate.ts`, `CatalogContent.tsx` (рендер группы ~:236-241).

## 6. Спорное (решает Каталог, зовёт Босса/Центр при нужде)
- **R2-байты запаркованы** (001 поднял стоп-флаг сам): бакета `belive-feed-media` в CF нет, гейт `r2_buckets=0` держится. Ответ Босса Q2 (TG→R2 скриптом) ждёт создания бакета в Dashboard (сессия Никиты). Открыть отдельным кирпичом.
- `CatalogContent.tsx:14` остаётся хардкодом URL — вне скоупа круга.
- SPOF `workers.dev`-субдомена и пустой METRICS_DB — отмечены, не скоуп каталога.

## 7. Кирпичи (SSOT: `team-m/ROADMAP-001.json` v9, 2026-10-05 — двигает Каталог через 007)
`CAT-1` D1-биндинг+схема (триггер: GO Босса) → `CAT-2` /tracks D1-first + dual-write → `CAT-3` миграция скриптом (total совпал) → `CAT-4` UI-группа (параллельно с CAT-3) → `CAT-G` гейт приёмки (владелец 007) → `CAT-PARK` R2-байты (триггер: GO Босса на R2).

## 8. FROZEN-СТОП (железо)
`src/audio/core/AudioEngineV2.ts`, `src/audio/compat/patchV1.ts`, `src/bridges/*`, `src/services/track.orchestrator.ts`, приватные поля `_` — НЕ ТРОГАТЬ, НЕ УПОМИНАТЬ. Любое упоминание любым агентом = автостоп всей цепи у 007.

## 9. Следующий шаг Каталога
План работ CAT-1→CAT-4 → первый MICRO-PACK оператору (CAT-1) → стресс через 007 (002) когда пак готов → доклад Боссу.
