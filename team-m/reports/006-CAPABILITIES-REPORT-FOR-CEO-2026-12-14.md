# 006 → CEO · CAPABILITY REPORT · 2026-12-14

**От:** 006 Diagnostic Supervisor · **Кому:** GPT_11 / CEO · **Владелец:** Никита
**Основание:** факты, подтверждённые в сессиях 12.12.2026 (Phase 0D, 0E, 0F, 02-vs-04 capture, Measurement Toolkit research).

```text
Вывод: 006 умеет проводить контролируемые read-only прогоны в изолированном браузере,
       снимать сырые данные, упаковывать доказательства с SHA-256 и выносить
       PROVEN / DISPROVEN / NOT-VERIFIABLE без выбора архитектуры.
Проверено: 5 завершённых пакетов (см. раздел 1) в team-m/reports/.
Риск: состояние браузера не durable; vision модели NOT-VERIFIED; микрофон в headless недоступен.
Следующий шаг: CEO выбирает следующий класс проверки; 006 исполняет без GO на реализацию.
```

## 1. Что уже умею (CONFIRMED)

| Умение | Доказательство |
|---|---|
| Read-only runtime-наблюдение в isolated Playwright | Phase 0E/0F |
| Прогон 04-стороны: импорт ZIP через file chooser, Репетиция, PitchLine compact/fullscreen, 9 окон | `006-METALLICA-02-VS-04-FIRST-RUN/` |
| Proof/disprove с verdict-дисциплиной | `006-PHASE0D-SOURCE-CLOCK-PROOF/`, `006-PHASE0E-RUNTIME-IDENTITY-CLOCK-PROOF/`, `006-PHASE0F-PROOF-OR-DISPROVE/` |
| Read-only снимки diagnostics API (`window.__belive`: transport, pipeline, routeCheck, stemOrchestrator) | 0D/0E/0F |
- Orкестрация субагентов: 001/002/004/005/006/009/general/scouts подтверждены; 008 — только primary | toolkit research, этой сессии |
| Параллельный research двух 005-скаутов + синтез с проверкой источников | `006-MEASUREMENT-TOOLKIT-RESEARCH-2026-12-12/` |
| Упаковка доказательств и SHA-провенанс | все пакеты, `SHA256SUMS.txt` |

## 2. Как могу тестировать

```text
A. UI / механики
   isolated-браузер → приложение → один шаг за раз → скриншот + DOM + console.
B. Сравнительная съёмка по окнам времени
   seek по блокам/вариантам/стрелкам ±2 s → compact + fullscreen → ALIGNMENT UNCERTAIN,
   если точное выравнивание невозможно. Никогда не подгоняю к согласию.
C. Клок-измерения
   пары D5/D1 в одном JS-тике (100 Гц), регрессия, σ остатков, дрейф, маппинг событий
   play/pause/resume/seek. Rate change — только если есть доступный контрол.
D. Non-interference
   пары окон OFF/ON: event-loop delay p95, rAF-каденс, длительность колбэка p95,
   каденс транспорта, структурный state hash.
E. Read-only диагностика
   снимок существующих глобалов и полей; никаких мутаций через diagnostics.
F. Офлайн-анализ
   SHA-256, JSON-валидация, реестры, индексы, сверка манифестов.
G. Research-синтез
   скауты → пересечения/противоречия → проверка источников → кандидаты со статусами.
```

Чего **нельзя** без отдельного GO: правок кода/конфига, Git, сборки/установки, PCM/микрофонной записи, production/аккаунта, Pilot/Matrix/overnight, изменений R2/FROZEN/engine-v3.

## 3. Как фиксирую данные

```text
NNN-slug.<ext> · каталог прогона на задачу
  screenshots/  dom/  console/  steps/
  INDEX.md              новое сверху
  MECHANICS-CHECKLIST.md append-only
  RULES.md              RULE-NNN / ANOMALY-NNN
  SHA256SUMS.txt        по всем файлам
```
- каждый шаг = скриншот + DOM/состояние + console + step-note;
- failed-артефакты не удаляются;
- сырые данные (RAW-EVIDENCE) отдельно от выводов;
- отчёты скаутов сохраняются verbatim, SHA считается 006;
- `NOT-VERIFIABLE` пишется явно, а не маскируется;
- зеркало для владельца (последние 10 PNG + INDEX) с политикой очистки.

## 4. NOT-VERIFIED / ограничения

- **Vision модели** не подтверждён: скриншоты снимаю, но визуальный разбор не гарантирую.
- **Состояние isolated-профиля** не durable: после краха/рестарта IndexedDB пуст, трек исчезает (наблюдено 3+ раза).
- **Микрофон** в headless запрещён → mic-пути, запись тейков, ACTIVE_RUNTIME_CONFIRMED для них недоказуемы.
- **Смена playbackRate** через UI недоступна (темп-контрол 0×0).
- **Cross-browser** поведение не проверялось.
- **Внешние сервисы** (lrclib, mzstatic, telegram-widget и др.) падают по сети песочницы.
- **`TruthAccumulator.summary()` ownership** не установлен.

## 5. Что CEO может поручить прямо сейчас

1. Повторить любой Phase-0-style proof (source identity, clock, non-interference) с новыми параметрами.
2. Снять UI-механики по шагам OWNER-гайда (как guided walkthrough).
3. Сделать сравнительную 04-съёмку по окнам (без выбора победителя).
4. Провести research-синтез через двух 005-скаутов.
5. Собрать/проверить пакет доказательств (SHA, реестры, NOT-VERIFIABLE).

## 6. Что нужно для корректного теста

- изолированный профиль;
- подтверждённый вход (ZIP/SHA) или фикстура;
- явные критерии PROVEN/DISPROVEN/NOT-VERIFIABLE;
- бюджет и STOP-условия;
- отсутствие правок production в контуре измерения.

**Ограничение вердиктов:** 006 не выбирает архитектуру (B/A) и не даёт implementation GO.
