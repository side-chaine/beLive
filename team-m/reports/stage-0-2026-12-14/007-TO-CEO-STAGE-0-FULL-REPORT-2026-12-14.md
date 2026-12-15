# 007 → CEO · STAGE 0 FULL REPORT · QWEN CHAIN VALIDATION · 2026-12-14

**От:** 007 / Пич_о · **Для:** GPT_11 (CEO), копия OWNER
**Режим:** Stage 0 only. Astra/009 = **STRICT NO-CALL**. Конфигурация, промпты, permissions, код и frozen-зоны не менялись. Commit/push/deploy не выполнялись.
**Репозиторий:** `/home/nikit/projects/beLive` · ветка `pitch-solutions-2026-12-10` · HEAD `b2c77fc` · DIRTY 453 на старте прогона.
**Модели прогона:** 001/002 = `opencode-go/qwen4-max` (подтверждено в `opencode models` и frontmatter). 007 = `opencode-go/subq-savant-1.4-free`.

---

## 1. Executive summary

Stage 0 выполнен полностью: Evidence Packet зафиксирован, три прохода 001 → 002 → 001 проведены с blind-изоляцией, все ответы и usage сохранены, 53 утверждения зарегистрированы, 24 находки зафиксированы.

```text
CHAIN MECHANICS:      PASS
EVIDENCE QUALITY:     PARTIAL
BLIND INDEPENDENCE:   PASS (процедурно)
CLAIM TRACEABILITY:   PARTIAL
TOKEN ACCOUNTING:     PARTIAL
ASTRA READINESS:      GO (conditional)
```

**Главное:** цепочка механически работает и находит реальные архитектурные проблемы по коду. Но это статическая экспертиза: ни одно утверждение не подтверждено runtime-прогоном, 009 не вызывался, F1 accuracy и performance не измерялись. Astra целесообразна только после четырёх условий (§10).

---

## 2. Фактическая конфигурация (проверено в WSL, не по пересказу)

| факт | значение | источник | уверенность |
|---|---|---|---|
| OpenCode | `2.5.1` | `opencode --version` | VERIFIED |
| 001 | `opencode-go/qwen4-max` | `.opencode/agent/001.md:4` | VERIFIED |
| 002 | `opencode-go/qwen4-max` | `.opencode/agent/002.md:4` | VERIFIED |
| 009 | `openai/gpt-6.3-astra` | `.opencode/agent/009.md:4`, есть в `opencode models` | VERIFIED |
| 007 | `opencode-go/subq-savant-1.4-free` | `.opencode/agent/007.md:4` | VERIFIED |
| Permissions 001/002/009 | `read allow · edit deny · bash deny · task deny` | frontmatter | DECLARED (поведение не тестировалось) |
| 007 permissions | блок не задан → полные права + task | `007.md` | VERIFIED по конфигу |
| Синтаксис permissions | V1 `permission:`; V2-канон — `permissions:` списком | OpenCode V2 docs | FACT · поведение V1-поля NOT-VERIFIED |
| Agents dir | `.opencode/agent/` (V1-путь; V2 docs — `agents/`) | репо | VERIFIED |
| Сессии | `~/.local/share/opencode/opencode.db` (21 GB) + storage; CLI list/export/import/delete | WSL | VERIFIED |

**Важно:** данные 702_1 о моделях устарели (там все четыре агента были `subq-savant`). Агентские файлы обновлены сегодня 10:56 и сейчас dirty относительно HEAD.

---

## 3. Подтверждённые и неподтверждённые возможности

**Подтверждено реально:**
- Модели 001/002/009 существуют в каталоге.
- Session continuity: follow-up в дочернюю сессию вернул nonce `PROBE-ZQ7K3` (проверено на бесплатной модели, Astra не тратилась).
- 007 может запускать субагентов; 001/002/009 не могут (`task: deny`).
- Token accounting добывается из `opencode session export` (info.tokens/cost), не оценкой.
- Frozen-канон машинный: `tools/dsh/frozen-paths.mjs`.

**Не подтверждено:**
- Поведение V1-синтаксиса permissions в V2.
- Возможность вложенных субагентов при разрешённом permission (отдельной depth-настройки не найдено).
- Тарифы Astra и фактический остаток $3.
- Сохранение частичного ответа, recovery при rate limit/балансе.
- Контекстные окна Qwen4 Max и Astra в текущем провайдере.

---

## 4. Метод Stage 0

1. **Evidence Packet** (A–F): карта владения, реестр инвариантов, временная архитектура, Browser QA, frozen-границы, снимок. SHA-256 `a03078e8e442f52ad953771415deef7d49b6e51d2aa5f4f3915eff21cd8c9a93`; пересчитан перед PASS 2 — совпал, после этого не менялся.
2. **PASS 1 · 001** — независимая карта и три опасных места.
3. **PASS 2 · 002** — тот же пакет, без единого слова о выводах 001. Артефакт 001 не записывался в рабочее дерево до завершения PASS 2, чтобы blind нельзя было обойти чтением файла.
4. **PASS 3 · 001** — продолжение сессии PASS 1 с полным ответом 002.
5. Каждый ответ сохранён в `team-m/reports/stage-0-2026-12-14/`; usage снят экспортом сессий.

**Ограничение blind:** 001 и 002 — одна модель, коррелированные слепые зоны. Процедурная слепота выдержана, модельного разнообразия нет. Агенты не могли проверить SHA пакета (bash deny) — принимали зафиксированное значение от 007.

---

## 5. Результаты трёх проходов

- **PASS 1 (001):** карта из 6 утверждений о владении и 9 о рисках; три опасных места: sr-фолбэк/частичные публикации, живой якорь без rate-компенсации, F1-provenance.
- **PASS 2 (002):** 25 CLAIM'ов по четырём ударам. Самое тяжёлое: домен штампа времени (DEV `performance.now` vs ctx-якорь; PROD без latency-компенсации), теневой offline-производитель ref в `useLivePitchFeed` с ложным provenance, невидимая смерть писателя, seek по порогу вместо события, завышенные статусы ENFORCED.
- **PASS 3 (001):** подтвердил все четыре удара; 5 признаний (P1–P5); 3 защиты (Z1–Z3); 5 нерешённых/квалифицированных пунктов (U1–U5); карта v2 (K1–K3). Ранг третьего места остался разногласием: 001 ставит F1-provenance выше seek-ошибок, 002 — наоборот.

**Сводка Claim Register:** 53 записи. Принято/подтверждено 34, оспорено 3, защищено 8, не решено 8 (включая CLM-11, CLM-18, CLM-19 и runtime-хвосты).

---

## 6. Findings Registry (сводка)

**Архитектура (16):**

| ID | Находка | Влияние | Уверенность |
|---|---|---|---|
| F-01 | Домен штампа live-эталона не единый; бридж игнорирует `tAudible` | CRITICAL | HIGH (механизм) · LOW (величина) |
| F-02 | Теневой производитель эталона в feed; provenance лжёт | CRITICAL | HIGH |
| F-03 | Два писателя `setData` в feed; tick без `bridgeOwns` | HIGH | HIGH (код) · LOW (частота) |
| F-04 | Смерть писателя невидима; 'off' не эмитится | HIGH | HIGH |
| F-05 | Seek по порогу 0.35 вместо события; два порога | HIGH | HIGH |
| F-06 | Дрейф голоса на паузе | HIGH | HIGH |
| F-07 | Rate-асимметрия курсор/кадры | MEDIUM-HIGH | HIGH (код) · NOT-TESTED |
| F-08 | `publishRef`/`publishVoice` мимо валидации | MEDIUM | HIGH |
| F-09 | `filterByGeneration` пропускает undefined | MEDIUM | HIGH |
| F-10 | Pin при уже играющем Play не снимается | MEDIUM | HIGH (мех.) · HYPOTHESIS |
| F-11 | F1 в split рисуется на полную высоту | MEDIUM | HIGH |
| F-12 | F1 IDB: согласованность ≠ истинность; provenance опциональна | MEDIUM | HIGH · LOW (инцидент) |
| F-13 | Трим буфера не работает после backward-seek | MEDIUM | MEDIUM |
| F-14 | Три источника «now» | MEDIUM | HIGH · NOT-TESTED |
| F-15 | Тик стора ≤20 Гц, не 60 | LOW-MEDIUM | HIGH |
| F-16 | `requireMeta` молча ставит sr=44100 | MEDIUM | HIGH |

**Конфигурация/метод (8):** F-17 устаревшие данные о моделях · F-18 V1-синтаксис permissions · F-19 асимметричные лимиты строк · F-20 009 не может сам проверить SHA/HEAD/diff/tsc/tests · F-21 blind-изоляция держится конструкцией промпта · F-22 устаревшая frozen-строка в `007.md:47` · F-23 frozen-guard CI существует, исполнение не проверяемо локально · F-24 тарифы Astra не сверены, per-pass usage 001 не разделяется.

**Ни одна находка не исправлялась.** Это только фиксация.

---

## 7. Browser QA (вход, не часть Stage 0)

Последний прогон 2026-12-14: **PASS 3 · FAIL 0 · NOT-REACHABLE 9**. Прошли pin, WholeSong close, терминальность explicit error. Недостижимы: mic (permission denied), F1 (нет vocals-стема), split, seek, track change, loading, плавность. Это ограничение доказательной базы: runtime-подтверждений находок Stage 0 нет.

---

## 8. Token accounting (из реальных экспортов)

| проход | cost | input | output | cache read | cache write |
|---|---|---|---|---|---|
| PASS 1 · 001 | 0 | 69 | 10 955 | 328 622 | 58 021 |
| PASS 2 · 002 | 0 | 216 | 32 258 | 3 279 876 | 159 864 |
| PASS 1+3 · 001 (кумулятив) | 0 | 159 | 25 023 | 1 375 020 | 157 648 |

Cost 0 означает подписку OpenCode Go, а не «бесплатно». Per-message разбивка не отдаётся → разделение PASS 3 внутри сессии 001 **NOT-VERIFIABLE**; арифметическая дельта — INFERENCE. Недельная квота Qwen4 Max общая у 001 и 002.

---

## 9. Astra budget

Тарифы CEO ($8 input / $0.40 cached / $40 output за 1M) **не сверены с провайдером**.

| input/output | стоимость | остаток от $3 |
|---|---|---|
| 50k / 5k | $0.60 | $2.40 |
| 100k / 10k | $1.20 | $1.80 |
| 150k / 15k | $1.80 | $1.20 |
| 200k / 20k | $2.40 | $0.60 |
| 250k / 20k | $2.80 | $0.20 |
| 300k / 30k | $3.60 | −$0.60 |

При лимите 100k input / 8k output один вызов ≤ $1.12, два (Stage A+B) ≤ $2.24 без кэша; кэш префикса снижает второй вызов. Reserve $0.50, hard stop после каждого вызова, checkpoint usage в JSON. 300k/30k одним запросом не позволять.

---

## 10. Решения, ожидающие CEO / OWNER

| решение | варианты | рекомендация 007 | OWNER GO |
|---|---|---|---|
| Независимость 009 | A whitelist / B document / A-lite | **A** только для не исполняющих команд (git/sha256/grep); tsc/vitest — артефакты | да |
| Stage A/B Astra | 2 вызова / 1 / Qwen+Astra | 2 вызова при лимитах 100k/8k | да |
| Глубина вложенности | 1 / >1 | **не увеличивать** | да |
| Лимиты ответов | строки / токены | токены: 001 6k · 002 5k · 009 8k | да |
| Изоляция пакета для Astra | да / нет | **да**: каталог с одним пакетом, иначе 009 прочтёт прошлые выводы | да |
| Запуск Astra | сейчас / после условий | после условий §11 | да |

---

## 11. Рекомендуемая последовательность

1. OWNER GO на методологические правки (лимиты, изоляция, D-1) или явное решение оставить как есть.
2. Изолировать Evidence Packet + Findings Registry в отдельный каталог для 009.
3. Решить D-1 и бюджетные лимиты.
4. Только затем — Astra Stage A (blind) с cap 100k/8k и hard stop; Stage B по остатку.
5. Отдельно: повторный Browser QA на исправленном стенде и F1/performance research с корпусом и профилированием.

---

## 12. Что этот прогон НЕ доказал

- Ни одного runtime-подтверждения архитектурных находок.
- F1 accuracy, octave errors, плавность Fullscreen/mini PitchLine не измерялись.
- 009 не вызывался: независимого вердикта Astra нет.
- Тарифы Astra и остаток бюджета не проверены.

## Одна строка

**Stage 0: цепочка прошла механически (PASS), доказательства частичны (PARTIAL), blind выдержан процедурно (PASS), трассируемость и учёт токенов частичны (PARTIAL); Astra готова условно (GO conditional) после изоляции пакета, решения D-1, лимитов и отдельного OWNER GO.**

— 007 / Пич_о, 2026-12-14
