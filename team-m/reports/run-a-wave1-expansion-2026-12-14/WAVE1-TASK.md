# WAVE 1 · TASK · WHITELIST EXPANSION (delta) · 2026-12-14

**Режим:** PREPARATION ONLY. Пакет подготовлен; **001/002 не запускались**. Запуск требует отдельного OWNER GO.
**Основание:** CEO RUN A · WAVE 1; OWNER GO на подготовку.
**Модели будущего прогона:** 001 и 002 = `opencode-go/qwen4-max`. Модельная независимость не заявляется.
**Разрешённая область:** ровно два файла `src/sandbox702/pitch/pitchviz.ts` и `src/sandbox702/pitch/config.ts`. Никаких транзитивных импортов, соседних модулей, тестов, runtime-логов.

---

## 1. Общая рамка

Цель — закрыть конкретные NOT-DETERMINABLE из Run A (RC-13 кратность latency, RC-14 f0↔timestamp, RC-16 validatePublish, RC-02 триггер, Q-A9 атрибуция), не переоткрывая закрытые claims.

Каждый агент:
- читает только два whitelisted файла и, как контекст, ранее собранные Run A PASS 1/2/3 отчёты (они не заменяют доказательства);
- по каждому вопросу даёт claim с точными строками, исполняемым доказательством, counterargument и missing evidence;
- не открывает иные файлы; при необходимости пишет строку `REQUEST: <путь> · <зачем>` и останавливается на этом вопросе;
- не меняет код; не запускает ничего.

## 2. PASS 1 · 001

```text
Whitelist: W1 pitchviz.ts + W2 config.ts.
Контекст: RUN-A-001-INITIAL.md, RUN-A-002-ADVERSARIAL.md, RUN-A-001-RECONCILIATION.md
(читать как историю выводов, не как замену доказательствам).
Ответь на W1-Q1…Q4 и W2-Q1…Q3 (WAVE1-QUESTIONS.md).
Формат: WAVE1-QUESTIONS §3 (CLAIM) и §4 (PARAMETER).
Первая строка: TRUNCATED: no (или yes/unknown с причиной).
```

## 3. PASS 2 · 002 (adversarial, blind процедурно)

```text
Те же два файла и те же вопросы. Выводы PASS 1 не передаются.
Ищи контрпримеры, альтернативные трактовки и условия, опровергающие выводы 001.
Не обязан соглашаться. Не получает подсказку об ожидаемом результате.
Не открывать другие файлы. Формат тот же.
```

**Blind-протокол:** артефакт PASS 1 не записывается в рабочее дерево до завершения PASS 2. Техническая изоляция не гарантирована (`read: allow`), это процедурная мера.

## 4. PASS 3 · 001 (reconciliation)

```text
Продолжение сессии PASS 1. Получаешь полный ответ PASS 2.
По каждому существенному возражению: ACCEPT / PARTIAL / REJECT / NOT-DETERMINABLE.
Не добиваться искусственного консенсуса. Все новые выводы — с точными ссылками на W1/W2.
```

## 5. Формат CLAIM (каждый вывод)

```text
ID:
CLAIM:
STATUS: CONFIRMED / REJECTED / NOT-DETERMINABLE
TYPE: FACT / INFERENCE / HYPOTHESIS
SELF-VERIFIABLE:
EVIDENCE:
COUNTERARGUMENT:
MISSING:
IMPACT ON PREVIOUS CLAIMS:
```

## 6. Формат PARAMETER (конфигурационные значения)

```text
PARAMETER:
VALUE:
SOURCE TYPE:
DEFINITION LOCATION:
OVERRIDE LOCATION:
RUNTIME HANDOFF LOCATION:
DEV/PROD CONDITION:
CONFIDENCE:
LIMITATIONS:
```

## 7. В конце каждого ответа

```text
ЗАКРЫТЫЕ NOT-DETERMINABLE:
ОСТАВШИЕСЯ NOT-DETERMINABLE:
CLAIMS СО СМЕНОЙ СТАТУСА:
COUNTEREXAMPLES:
НОВЫЕ ВОПРОСЫ:
СЛЕДУЮЩАЯ МИНИМАЛЬНАЯ ВОЛНА:
```

## 8. Запреты

- не менять код/конфиг/тесты/документацию;
- не запускать runtime, browser, Astra, T3.3, Run B;
- не открывать третий файл;
- не делать commit/push/checkout/reset/clean/stash;
- не изменять артефакты Run A PASS 1/2/3;
- не предлагать патч как результат;
- не расширять whitelist самостоятельно;
- не трактовать подготовительный GO как разрешение на исполнение.
