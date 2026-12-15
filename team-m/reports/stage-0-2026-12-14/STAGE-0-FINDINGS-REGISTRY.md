# STAGE-0 · FINDINGS REGISTRY · 2026-12-14

**Правило:** только фиксация. Запись находки не даёт разрешения на исправление. Код, конфигурация, промпты и frozen-зоны не менялись.
**Легенда уверенности:** HIGH = первичный код прочитан и механизм однозначен; MEDIUM = код прочитан, последствие требует прогона; LOW = гипотеза/неполные данные.

---

## A. Находки архитектуры Pitch

| ID | Проблема | Доказательства | Влияние | Уверенность | Что проверить дальше |
|---|---|---|---|---|---|
| F-01 | Домен штампа live-эталона не единый: DEV vocal штампует `performance.now`, PROD legacy — `ctx.currentTime`, бридж всегда трактует timestamp как ctx-время и игнорирует `tAudible` | `PitchEngineV2Adapter.ts:277-279,299`; `pitch-engine.ts:235,347`; `PitchVizBridge.tsx:338`; `pitchviz.ts:116-118` | CRITICAL: эталон может быть сдвинут на epochDelta / без latency-компенсации | HIGH (механизм) · LOW (величина) | Живой замер сдвига ref/voice; единый контракт штампа |
| F-02 | Теневой производитель эталона: `useLivePitchFeed` подменяет ref бриджа offline-кадками, сохраняя чужой `stemSha` и меняя `sr`/`jumpCents` | `useLivePitchFeed.ts:334-348,366-393` | CRITICAL: provenance лжёт; пользователь видит не тот контур | HIGH | Кто владелец показываемого payload; арбитраж feed/bridge |
| F-03 | Внутри feed два писателя `setData`; tick не проверяет `bridgeOwns()` | `useLivePitchFeed.ts:309-359,473-580`; `bridgeOwns :167-172` | HIGH: last-write-wins, осцилляция контура | HIGH (код) · LOW (частота) | Runtime-лог частоты перезаписи |
| F-04 | Смерть писателя невидима: cleanup бриджа не публикует финальное состояние, `meta.writer='bridge'` остаётся, статус 'running' замерзает; 'off' не эмитится | `PitchVizBridge.tsx:479-494`; `App.tsx:342`; `pitchviz.ts:22` | HIGH: протухший payload выдаётся за живой | HIGH | Публикация 'off' в cleanup; UI-индикатор живости |
| F-05 | Seek угадывается порогом 0.35 с вместо существующего события `seek-position-changed`; курсор снапается по 0.25 с | `V3StatePublisher.ts:85-97`; `PitchVizBridge.tsx:462`; `PitchCanvas.tsx:347` | HIGH: малые seek теряются; курсор и контур расходятся | HIGH | Перевод reanchor на событие |
| F-06 | Пауза не замораживает штамп голоса: ctx растёт, кадры уходят правее курсора; на resume generation стирает спетое | `PitchVizBridge.tsx:472-476`; `toFrame :124`; `PitchCanvas.tsx:354` | HIGH | HIGH | Заморозка штампа на паузе |
| F-07 | Rate-асимметрия: курсор компенсирует playbackRate, маппер кадров — нет | `PitchCanvas.tsx:355-356`; `pitchviz.ts:116-118` | MEDIUM-HIGH: дрейф при rate≠1 | HIGH (код) · NOT-TESTED | Замер при rate 0.8/1.2 |
| F-08 | `publishRef`/`publishVoice` пишут мимо `validatePublish`/монотонности | `pitchViz.store.ts:167-188` | MEDIUM: латентная дыра (сейчас зовут только тесты) | HIGH | Унификация через `publish` |
| F-09 | `filterByGeneration` пропускает кадры без generation | `pitchViz.store.ts:58-60` | MEDIUM: немаркированный кадр проходит | HIGH | Явное правило для undefined |
| F-10 | INV-07 pin: фокус-пин при уже играющем Play не снимается (deps `[isPlaying]`) | `RehearsalRail.tsx:398,497-503`; wiring test `:132-142` | MEDIUM: UX-залипание | HIGH (механизм) · HYPOTHESIS (дефект) | Решить интент владельца |
| F-11 | F1 в split рисуется на полную высоту поверх голосовой полосы | `PitchCanvas.tsx:1165-1167,1466-1468` | MEDIUM: визуальное смешение осей | HIGH | Тест split+F1 |
| F-12 | F1 persistent: запись проверяется на самосогласованность, не истинность; provenance опциональна; версия алгоритма — ручной литерал без машинного гейта | `f1-persistent-cache.ts:53-90`; `f1-source.ts:13-14,36-37` | MEDIUM: необратимая контаминация кэша | HIGH (код) · LOW (инцидент) | Хэш контура; гейт версии |
| F-13 | Трим буфера не работает после backward-seek (режет по t1−head>600 с) | `PitchVizBridge.tsx:45-49` | MEDIUM: рост памяти при повторных seek | MEDIUM (логика VERIFIED, рантайм NOT-TESTED) | Замер размера буфера |
| F-14 | Три источника «now»: транспорт-глобал, стор, `__belive.currentTime` | `RehearsalRail.tsx:462`; `V3StatePublisher.ts:94,131,209` | MEDIUM: курсор и якорь кадров от разных источников | HIGH (код) · NOT-TESTED (величина) | Единый источник |
| F-15 | Тик стора ≤20 Гц, не 60 Гц, как заявлено комментарием | `V3StatePublisher.ts:10-11,160,220-222`; `RehearsalRail.tsx:409` | LOW-MEDIUM: точность now/порогов | HIGH | Обновить декларацию или тик |
| F-16 | `requireMeta` молча ставит sr=44100 | `contract.ts:112`; `pitchViz.store.ts:154-157` | MEDIUM: класс инцидента B1 | HIGH | Fail-loud вместо fallback |

## B. Находки конфигурации и процесса

| ID | Проблема | Доказательства | Влияние | Уверенность | Что проверить дальше |
|---|---|---|---|---|---|
| F-17 | Данные 702_1 о моделях устарели (были subq-savant; сейчас 001/002 = qwen4-max, 009 = gpt-6.3-astra) | `.opencode/agent/*.md:4`; `opencode models` | MEDIUM: подготовка велась бы по неверной картине | HIGH | Дрейф-чек конфигурации перед каждым прогоном |
| F-18 | Permissions цепочки объявлены в V1-синтаксисе (`permission:`), V2-канон — `permissions:` списком | `.opencode/agent/001.md:8-12` и др.; OpenCode V2 docs | MEDIUM: поведение по совместимости, не по канону | HIGH (факт) · NOT-VERIFIED (поведение) | Поведенческий негативный тест прав |
| F-19 | 001 ограничен 40 строками промптом; у 002/009 лимита строк нет — таблица CEO «002 ≤50 · 009 ≤40» файлами не подтверждена | `.opencode/agent/001.md:27`; `002.md`; `009.md` | MEDIUM: формат аудита урезан асимметрично | HIGH | Token budgets вместо строк |
| F-20 | 009 не может сам проверить SHA/HEAD/diff/tsc/tests (bash deny) | `.opencode/agent/009.md:8-12` | HIGH: независимость документальная | HIGH | Решение D-1 (вариант A) |
| F-21 | Blind-изоляция Stage 0 держалась конструкцией промпта (001-артефакт не писался до конца PASS 2); для Astra нужен изолированный каталог пакета, иначе 009 может прочитать прошлые выводы | этот прогон; `STAGE-0-002-ADVERSARIAL.md` | HIGH для метода | HIGH | Отдельная папка с одним пакетом |
| F-22 | Устаревшая строка о frozen в `.opencode/agent/007.md:47` противоречит `tools/dsh/frozen-paths.mjs` | `007.md:47`; `frozen-paths.mjs` | MEDIUM: неверный канон в диспатче | HIGH | Snapshot с датой/HEAD/SHA |
| F-23 | Frozen-guard CI-машина существует, но исполнение на remote локально не проверяемо | `.github/workflows/frozen-guard.yml:126-129`; `scripts/check-frozen-guard.sh:4` | LOW | HIGH (файлы) · NOT-VERIFIABLE (исполнение) | Проверка в main/CI |
| F-24 | Тарифы Astra ($8/$0.40/$40) не сверены с провайдером; per-pass token split для 001 невозможен (одна сессия) | `STAGE-0-USAGE-*.json`; `opencode session export` | MEDIUM для бюджета | MEDIUM | Сверка тарифов; checkpoint usage |

## C. Сводка

- **Архитектурных находок:** 16 (F-01…F-16). Из них CRITICAL: 2 (F-01, F-02), HIGH: 5, MEDIUM: 8, LOW: 1.
- **Конфигурационных/методических:** 8 (F-17…F-24).
- **Ни одна не исправлялась.** Ни одна не является вердиктом 009.
- Runtime-подтверждений нет: все находки опираются на код/файлы, кроме отмеченных NOT-TESTED.
