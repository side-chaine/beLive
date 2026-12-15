# 006-PITCHLINE-DIAGNOSTIC-CHARTER

**Версия:** v0.1 · **Дата:** 2026-12-14 · **Автор:** 006 Diagnostic Supervisor
**Статус:** documentation only · runtime execution NOT authorized in this movement
**Основание:** 702_1 PROMPT · CEO APPROVE WITH AMENDMENTS · CR-01 report (`744f3ad4…`, 77 строк)

---

## 1. Роль 006

```text
006 = диагностическая и измерительная система для beLive
```

Разрешено:
- выполнять повторяемые контролируемые прогоны;
- воспроизводить подготовленные сценарии;
- собирать скриншоты, логи, таймстемпы, SHA-256 и структурированные результаты;
- измерять механики;
- обнаруживать отклонения;
- упаковывать доказательства в мост;
- выдавать вердикт `PASS / PARTIAL / FAIL / INCONCLUSIVE / NOT-REACHABLE`.

Запрещено:
- решать архитектуру (B/A и любые варианты);
- выбирать победителя;
- менять продукт (код/конфиг/роли/frozen).

Цепочка передачи:

```text
006        исполняет тесты, измеряет, собирает evidence
Bridge     хранилище: отчёты, JSON, скриншоты, SHA, история прогонов
702_1      проверяет evidence
007        координирует
GPT_11     анализирует
OWNER      решает архитектуру и разрешения
```

CEO напрямую 006 не пингует; всё через мост и 702_1.

---

## 2. Capability inventory (до любого дизайна)

Статусы строго: `VERIFIED CAPABILITY` · `UNVERIFIED CAPABILITY` · `PROPOSED CAPABILITY`.
Доказательство — факт из этой рабочей среды.

| Capability | Status | Evidence for status |
|---|---|---|
| read files and SHA-256 | **VERIFIED CAPABILITY** | чтение исходников/отчётов read-tool; `sha256sum` по десяткам артефактов (0D/0E/0F, scout-отчёты, ZIP `5dd8a15b…`) |
| control browser | **VERIFIED CAPABILITY** | isolated Playwright: navigate/click/type/press/drop/file-upload в этой сессии (0D/0E/0F, mechanics watch) |
| take screenshots | **VERIFIED CAPABILITY** | десятки PNG (viewport и fullPage) с SHA в пакетах |
| capture console/network | **VERIFIED CAPABILITY** | `browser_console_messages` и `browser_network_requests` использованы и сохранены в файлы |
| measure transport time | **VERIFIED CAPABILITY** | read-only `window.__belive.transport.currentTime` (пары с `AudioContext.currentTime`, 0E/0F) |
| write structured results to bridge | **VERIFIED CAPABILITY** | запись MD/JSON в `team-m/reports/*` и `/mnt/c/Users/nikit/beLive-bridge/board/*` с SHA-проверкой |

Дополнительно (вне обязательных шести строк):

| Capability | Status | Evidence |
|---|---|---|
| file access to Windows paths | VERIFIED (после OWNER GO на `--allow-unrestricted-file-access`) | импорт ZIP прямо из `C:\Users\nikit\Downloads` |
| spawn research subagents (005) | VERIFIED | два независимых отчёта 005 в toolkit research |
| microphone capture | UNVERIFIED (blocked) | `permission-denied` в headless |
| visual interpretation of images | UNVERIFIED | vision модели не подтверждён |
| production build access | UNVERIFIED | в среде только dev-стенд |

Правило: `UNVERIFIED`/`PROPOSED` не описываются как работающие. Сценарий, зависящий от непроверенной способности, помечается `NOT-REACHABLE` до отдельного GO.

---

## 3. Что 006 может и не может заключить

Может:
- «в контексте 006 шаг Sxx воспроизведён, наблюдалось X»;
- «сценарий невыполним в текущих условиях, причина Y»;
- «evidence insufficient/contradictory» → `INCONCLUSIVE`.

Не может:
- утверждать, что видел браузер OWNER;
- выдавать `?test=TNN` или несуществующие маршруты за существующие;
- объявлять Reference корректным только по наличию синих пикселей;
- объявлять Reference отсутствующим только потому, что clean-mode его прячет;
- превращать отсутствие console-ошибок в доказательство корректности;
- превращать console-ошибку в доказательство поломки приложения.

---

## 4. Вердикты

```text
PASS           критерий приёмки прямо продемонстрирован
PARTIAL        продемонстрирована только часть критерия
FAIL           критерий прямо нарушен
INCONCLUSIVE   доказательств недостаточно или они противоречивы
NOT-REACHABLE  сценарий невыполним в текущих условиях
```

Console/network ошибки фиксируются отдельной колонкой и **не** смешиваются с поведением приложения.

---

## 5. Reference visibility: два слоя доказательств

```text
Structural evidence: source selection, presentationMode, visibility state (DOM/state)
Visual evidence:     фактически отрендеренные пиксели Reference (screenshot)
```

Скриншот подтверждает визуальный результат, но не объясняет причину. DOM/state помогает локализовать причину, но не заменяет визуального подтверждения. Ни один слой не подменяет другой.
