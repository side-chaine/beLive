# 006 → 702_1 · REPORT: understood mechanics, environment and bugs

**Дата:** 2026-12-12 · **Сессия:** interactive standalone, isolated Playwright (headless chromium)
**Источник:** собственные действия и снятые артефакты `team-m/reports/006-GUIDED-MECHANICS-2026-12-12/` (INDEX + MECHANICS-CHECKLIST + RULES.md), не пересказ предыдущих отчётов.

---

## 1. Runtime / identity (CONFIRMED)

- Адресат задачи — `006`; системный промпт сессии описывает роль `007`. Расхождение identity подтверждено (как и в прошлом self-check).
- **ACTUAL_MODEL:** `opencode-go/subq-savant-1.4-free` (banner + `opencode.json`; все агенты проекта на этой модели).
- **Vision:** НЕ подтверждён. `006.md:10` обещает MiMo V2.5 и зрение, но runtime другой; image-вход проверялся только косвенно.
- **Session mode:** interactive; standalone-статус изнутри сессии NOT-VERIFIED.
- **Tools:** edit, glob, grep, question, read, shell, skill, subagent, webfetch, websearch, write, execute + MCP `belive` (read-only), `context7`, `playwright`.
- **Permission mismatch:** `006.md` объявляет только `read: allow`, но в сессии доступны edit/write/shell → ограничения должны задаваться уровнем задачи.

## 2. Песочница и Playwright (CONFIRMED)

- Изолированный профиль, `chrome-belive-real` не использовался, аккаунт не трогался, production не трогался.
- OWNER дал GO на расширение прав: в `~/.config/opencode/opencode.jsonc` добавлен `--allow-unrestricted-file-access`; Playwright MCP перезапустился сам.
- Проверено практикой: zip `C:\Users\nikit\Downloads\Metallica - The Unforgiven II.zip` (111 126 523 B, SHA `5dd8a15b…`) загружен в приложение напрямую из Downloads через ПОРТ → file chooser → `setFiles`.
- Загрузка через drag-drop 106 MB **роняла страницу** (`Target page… closed`) → для больших файлов использовать file chooser, не drop.
- **ANOMALY-015 (важно для тестов):** isolated-профиль не durable. После краха страницы/рестарта MCP IndexedDB пуст, трек исчезает (наблюдено дважды). Любой прогон должен сам готовить состояние с нуля.

## 3. Карта приложения (CONFIRMED в Репетиции)

- **Режимы:** Concert · Karaoke · Rehearsal · Live. Concert/Karaoke = `Voc 0`, только текст текущих строк + индикатор `2→4`. Live — кнопка не активируется. Репетиция — полный UI и флагман.
- **Вход в трек из каталога:** автозапуск воспроизведения. Индикатор Play/Pause при автозапуске показывает `aria-pressed=false`, хотя играет; после явного клика синхронизируется.
- **Транспорт:** Play/Pause кнопкой и `Space`; пауза замораживает позицию; `←/→` = ±2 с (на паузе); `Shift+→` не работает.
- **Трекмап:** блоки секций; клик по блоку = seek к началу. `I/II/III` = порядковые вхождения блока (Chorus 3: 4:59 / 5:24 / 5:42). `∞` = loop на диапазон блока (81.33–107.27 с), wrap подтверждён (103.5 → 87.66 за 9 с).
- **Док-панели:** `Studio` (микшер стемов M/S), `Quest` (тейки/запись), `Show` (сценарий презентации), `Split` (routing/mix, уровни по секциям), `Notes` (тейки V1), `Styles` (видимого эффекта нет), `Sync` (полноэкранный редактор текста), `Тон` (генератор), `DNA` (STRUCTURE + метаданные + эксперты).
- **PitchLine fullscreen:** `⛶` открывает оверлей; `✕` закрывает; `Esc` НЕ закрывает; клик по большому canvas закрывает (7/7). В оверлее два canvas; кликабелен большой `[12,57,1256×631]`.
- **Диагностический API (ключевая находка):** `window.__belive` = `{ transport, pipeline, routeCheck, micSource, monitorRouter, stemOrchestrator, deviceManager, currentTime, trackUrls, trackUrlsReady }`. У `pipeline`: `getBackendState()`, `getRouteCheckReport()`, `assertRouteIntegrity()`, `muteStem()`, `setStemVolume()`, `liveStems`, `stretchPool`, `vocalReferenceTap`. У `transport`: `state`, `playbackRate`, `loopEnabled/loopStart/loopEnd`, `play/pause/stop/seek/setLoop`. Это готовый read-only канал данных для автоматических прогонов.

## 4. Баги и аномалии

| ID | Что | Класс | Статус |
|---|---|---|---|
| A-001 | Кластер темпа `#bpm-down/#bpm-up/#bpm-value` layout 0×0 → клики невозможны | UI layout | CONFIRMED |
| A-004 | Слайдеры `#instrumental-volume/#vocals-volume` (`.volume-control`) 0×0 | UI layout | CONFIRMED |
| A-010 | `🎤`, `🤖`, `Live` имеют размер, но перекрыты чужим слоем (`elementFromPoint` ≠ self) | UI overlay | CONFIRMED |
| A-005 | Live-режим не кликается (вероятно disabled) | режим | CONFIRMED (эффект) |
| A-007 | `#ai-input` 0×0 → чат AI не вводится | UI layout | CONFIRMED |
| A-008 | AI Coach suggestion → `✦ Failed to fetch` | внешний сервис | CONFIRMED |
| A-014 | `getBackendState()`: `activeBackend=stretch`, `intendedBackend=direct` при route-check `ok=true`, 6 маршрутов | audio backend | NOT-VERIFIED (норма или баг) |
| A-002 | `[StemEngineSync] stem pan not supported (FR-007) — fader is inert` | mixer | CONFIRMED (warning) |
| A-015 | Потеря IndexedDB/трека при рестарте isolated-браузера | инфраструктура | CONFIRMED |
| A-003 | Микрофон `permission-denied` (headless) | среда | CONFIRMED |

Не баги, а внешняя среда: мёртвый esbuild в dev server (500 на `parsing.service.ts`/`HintLayer.tsx`, лечится перезапуском), шторм `ERR_NETWORK_CHANGED` при загрузке (лечится одним reload), недоступные внешние сервисы (lrclib, mzstatic, getsong, musicbrainz, audioscrobbler CORS, telegram-widget, fonts).

## 5. Не проверено (кандидаты для плана тестов)

- Точность Pitch-движка на реальных данных: метрики F0, сегментация нот, onset/offset, октавы, vibrato/scoop/slide, voiced/unvoiced, повторяемость на одном входе.
- Детерминизм DSP-выхода: одинаковый вход+seed → одинаковый результат?
- Browser-инструмент vs direct DSP harness: совпадают ли измерения?
- Solo `S`, запись тейков (`RECORD`), клавиши Тон, до-данные PitchLine (предрасчёт у 902), Styles.
- Поведение при длительных прогонах и утечки (listeners, AudioContext, memory).
- Воспроизводимость «свернувшегося» fullscreen по точной последовательности OWNER.

## 6. Что мне нужно от плана тестов

- Определения метрик и что считать ground truth; отдельно исследовательские метрики и acceptance gates.
- Fixtures с SHA и manifest; holdout, который не участвует в подборе.
- Критерии PASS/FAIL/MISSING и формат run record.
- Явные STOP-условия и бюджет (число прогонов, время, агентные вызовы).
- Границы: без правок кода/конфига, без Git, без matrix/Pilot до отдельного GO.

**Вывод одной строкой:** Репетиция исследована на уровне механик (транспорт, seek, loop, режимы, панели, diagnostics API), найдено 10 дефектов/аномалий с доказательствами, а для тестирования Pitch-движка мне нужен формальный план метрик и fixtures.
