# IMMERSION-REPORT · MO-usage «Тариф-Хранитель» · 2026-09-18

> Погружение-проект №1 по HANDOFF-MO-usage.md (12.09). Предыдущий файл в этой папке (`IMMERSION-REPORT-2026-09-17.md`) = рекогносцировка 004, не погружение владельца — в нём явно: «погружение агентом ещё не проводилось». Этот отчёт = первое настоящее погружение: honest zero + карта себестоимостей с file:line + скелет-кандидаты.
> Режим: DRAFT (`zones/mo-usage/drafts/`). Боевой MAP заморожен. src/ не тронут.

---

## §A. HONEST ZERO — ядро Usage/подписки не существует

**Проверка 18.09 (живое дерево, HEAD d14c897):**

| проверка | результат |
|---|---|
| `find src -iname '*usage*' -o -iname '*subscri*' -o -iname '*billing*' -o -iname '*tariff*'` | **пусто** |
| `grep -rin "subscription" src --include=*.ts --include=*.tsx` | **0** |
| `MECHANISM-MAP-draft.yaml` (167 ядер, `grep -c "core: "` = **167**) на `usage\|subscri\|tariff\|billing\|mo-usage` | **0 совпадений** |

**Вывод:** 0 ядер в MAP-167, 0 файлов в src/. Ядро не спроектировано и не написано.
**Это НОРМАЛЬНО** — PRODUCT-VISION-MAP §F: «пакеты — до аудитории»; §B-7/§C-7: «сначала всё бесплатно → пакеты по мере инструментов и аудитории». Семья — самая молодая, работа = проектировать на бумаге.

> **Нюанс для честности (не ядро, но важно):** «слова usage» в коде ЕСТЬ, и они помечают будущие точки крепления. Они НЕ образуют семьи, но именно из них вырастут провода:
> - `src/services/mvsep.service.ts` — блок «Daily Usage» (:103-157) с localStorage-счётчиком;
> - `src/js/ai/types.ts:25` — интерфейс `TokenUsage` (prompt/completion/total), прокидывается в `onDone` (:34);
> - `src/utils/storage-quota.ts` — клиентская квота `navigator.storage` (не деньги, к тарифу отношения не имеет — отмечаю, чтобы не спутали).

---

## §B. КАРТА СЕБЕСТОИМОСТЕЙ — что УЖЕ стоит денег при каждом использовании

Это материал №1 по директиве Никиты: не выдумывать тарифы, а зафиксировать живые расходные механики. **Две такие механики, обе уже работают на shared-ключах.**

### B.1. MVSEP — AI-разделение стемов (живой бэкенд-расход на каждый трек)

Расход: каждый сабмит жжёт платный MVSEP-API (render_id 63 = BS Roformer, 6 стемов).

| где | file:line | что |
|---|---|---|
| Worker-прокси | `src/services/mvsep.service.ts:19` (`VITE_MVSEP_WORKER_URL` → `belive-mvsep` CF Worker) | весь shared-трафик идёт через воркер |
| **Серверный лимит** | `belive-mvsep/index.js:2` — `DAILY_LIMIT = 10` | shared-ключ: 10 треков/день |
| Енфорс | `belive-mvsep/index.js:82` — `usage.count >= DAILY_LIMIT` → 429 | **настоящая** защита (per-userId, KV `MVSEP_RATES`) |
| Quota-эхо | `belive-mvsep/index.js:118-120` — `keySource:'beLive'` (limit 10) vs `'user'` (limit **49**) | два «плана» УЖЕ существуют в зачатке |
| Concurrent-гард | `belive-mvsep/index.js:67-74,86-92` — `mvsep:shared:active`, TTL 600с | 1 одновременный shared-раздел на всё |
| Quota API | `belive-mvsep/index.js:246` — `GET /quota` | готовый endpoint «сколько осталось» |
| **Клиентский дубль** | `src/services/mvsep.service.ts:105-157` — `belive:mvsep-usage` (localStorage), `isWithinDailyLimit`/:139, `incrementDailyUsage`/:144 | **мягкий** счётчик, параллелен серверному, OpenGL-кухня — подделывается |
| BYOK-слот | `src/services/mvsep.service.ts:183-185` — заголовок `X-Mvsep-User-Key`; ключ лежит в профиле: `currentUser.mvsepApiKey` | **принеси свой ключ = бесплатно для нас** —proto free/moat-механизма |

**Ключевая двойственность:** лимит НУЖНО enforced на сервере (воркер), а клиентский localStorage-счётчик — только UX-кэш. Любой будущий `quota.service` наследует именно этот паттерн (клиент — отражение, сервер — правда).

### B.2. OpenRouter — AI-функции через gateway-прокси (токены на каждый запрос)

Расход: каждый AI-вызов жжёт `env.OPENROUTER_API_KEY`.

| где | file:line | что |
|---|---|---|
| Upstream | `gateway/src/index.ts:241` — `fetch('https://openrouter.ai/api/v1/chat/completions')`, `Bearer ${env.OPENROUTER_API_KEY}` (:244) | общая стоимость концентрируется здесь |
| **Сигнал себестоимости УЖЕ в потоке** | `gateway/src/index.ts:268` (`let usage`), `:292` (`if (parsed.usage) usage = parsed.usage`), `:306` — done-event несёт `usage` | **НО: usage нигде не сохраняется — прокидывается клиенту и ТЕРЯЕТСЯ.** Нет записи в D1/KV. Это и есть «нулевая точка» будущего metering-ядра |
| Клиент принимает | `src/js/ai/providers/gateway-provider.ts:209` — `onDone(fullText, event.data.usage)`; тип `TokenUsage` — `src/js/ai/types.ts:25-28` | consumer готов, sink отсутствует |
| **Пер-token квота** | `gateway/src/index.ts:99-116` — `validateEphemeral`: `data.uses >= data.maxUses` (:111), KV `e:${id}`, exp, IP-привязка | **серверный use-счётчик с maxUses уже жив** — ближайший аналог «лимита голосов/сообщений» |
| Rate-limit | `gateway/src/index.ts:119-127` — `checkRateLimit(kv, ip, 20)`, `rate:${ip}:${minute}` | грубый, анонимный (по IP), не per-user |
| Fallback-гард | `src/js/ai/registry.ts:89-90` — openrouter-direct без ключа → fallback на beLive shared | защита от случайного перерасхода |
| BYOK-путь | `src/js/ai/providers/openrouter-direct.provider.ts:9,24` — прямой провайдер мимо gateway | второй «принеси свой ключ» |

**Главный вывод §B:** обе себестоимости уже имеют **локальные, разрозненные, полуклиентские квоты** (константы `10`/`49`/`20`/`maxUses` размазаны по 4 файлам в 2 репо). Тарифного ядра нет — но **квоты-предки уже размножились**, и каждая решает задачу по-своему. Это классический «константный ад до единого source of truth».

### B.3. Сопутствующая инфраструктура metering-а (не себестоимость, но будущий рельс)

| где | что |
|---|---|
| `gateway/src/handlers/metrics.ts` + `gateway/migrations/0005_metrics.sql:4-7` — D1 `user_metrics` (`rehearsals`, `practice_sessions`), `sync_rate_limit` (:27) | **серверные счётчики активности УЖЕ существуют** — это и есть будущие метрики тарифа («сыграно сессий»); rate-limit-таблица — готовый шаблон для usage-таблицы |
| `gateway/src/handlers/metrics.ts:2-4` — «DEPLOY via CF Dashboard: METRICS_DB binding» | junction-дыра G-7: биндинг не автоматизирован |
| `gateway/rehearsal/src/tickets.ts:12-15` — HMAC-тикет `{roomId, role, exp}`, `verifyTicket`/:31 | **паттерн «выданного гранта»** — не квота, но каркас для time-limited доступа (trial/preview) |
| `TextAppDB` | hold до wave-4 — кандидат на учётную БД (решение не за мной) |

---

## §C. СОСЕДИ-КАНДИДАТЫ БУДУЩИХ ПРОВОДОВ

| сосед | семейство | что отдаёт | стык с usage |
|---|---|---|---|
| `user-profile.store` | MO-user-room | идентификация (`authToken`, `mvsepApiKey`) | кто платит/чей ключ |
| session-SP | MO-session-SP | «сыграно сессий» | метрика тарифа |
| `metrics.store` → `user_metrics` (D1) | rehearsals | счётчики активности | бесплатные tier-границы |
| mvsep-воркер | — | `quota{used,limit,keySource}` | расход + BYOK |
| gateway AI-proxy | — | `usage`-токены | расход + BYOK |
| TextAppDB | hold | учётная БД? | решить на wave-4 |

---

## §D. СКЕЛЕТ-КАНДИДАТЫ ЯДЕР ДЛЯ MAP-ВОЛНЫ-4 (3-5, решение за Никитой)

Каждый = ответ на конкретную боль из §B. Не код, не тарифы — кандидаты с обоснованием.

1. **`usage.store` (metering-ledger)** — собрать расход в одну точку.
   Обоснование: сегодня `usage` (gateway :306) вычисляется, прокидывается и **теряется**; mvsep-счётчик жив в localStorage и KV параллельно. Единый per-user ledger (OpenRouter-токены + mvsep-сабмиты + rehearsals/practice_sessions из `user_metrics`) = единственный честный фундамент любого тарифа. Без него любые лимиты — гадание.

2. **`plan.config` (declarative limits)** — единый source of truth квот.
   Обоснование: константы `DAILY_LIMIT=10` (worker), `49` (user-key), `MVSEP_DAILY_LIMIT_LOGGED=10` (client), `limit=20`/min (chat rate-limit), `maxUses` (ephemeral) — размазаны по 4 файлам в 2 репо и расходятся (клиент и сервер могут «не договориться» о лимите). `plan.config` = декларативная лесенка free→tiers, читаемая и клиентом, и воркерами.

3. **`quota.service` (server-side enforcer)** — серверная правда поверх `plan.config`.
   Обоснование: MVSEP уже доказал паттерн — настоящая защита в воркере (`index.js:82`), localStorage — только UX. AI-сторона пока защищена лишь IP-rate-limit-ом (:119) и per-token maxUses (:111). Нужен per-user enforcement на gateway, зеркальный mvsep-воркеру.

4. **`byok.service` (bring-your-own-key)** — управление чужими ключами.
   Обоснование: два независимых BYOK-пути уже живы (`mvsepApiKey` в профиле + `X-Mvsep-User-Key`; `openrouter-direct.provider`), но без единой валидации/фолбэка/учёта (гард `registry.ts:89-90` — точечный костыль). Унифицировать: хранение, проверка годности, честный fallback на shared, биллинг-нейтральность (чей ключ — того и расход).

5. **`entitlement.service` (grants)** — выданные временные/количественные права.
   Обоснование: две живых прецедент-механики — ephemeral-токены с `uses/maxUses/exp` (gateway :111) и HMAC-тикеты с `exp` (`tickets.ts`). Это готовые каркасы для trial/промо/preview-доступа: «3 разделения бесплатно», «голоса — до конца недели». Обобщение вместо изобретения.

> Все 5 — кандидаты. Тарифы, цены, названия пакетов — **не выдумываю** (§B-7: сначала бесплатно). Любой выбор требует слова Никиты.

---

## §E. САНИТАРНЫЙ ХВОСТ (48ч)

- `team-m/zones/mo-usage/drafts/IMMERSION-REPORT-2026-09-17.md` — рекогносцировка 004, корректна по фактам, но помечена «погружение не проводилось»; этот отчёт её закрывает. Не протухла, а была_pre-состоянием.
- В REGISTRY/TRIGGERS строк «семья usage закрыта» **не было** (проверено: grep по `team-m/TRIGGERS/003.md` = 0) — famille была единственной не закрытой из MAP-семейств. Закрываю этим прогоном.
- Расхождения канона: в §B использованы замеры живого дерева (HEAD d14c897). Цифры канон-снапшота (tsc/vitest) к usage-семье не относятся (src/ не тронут, 0 дельта) — отчёт канон-нейтрален.

---

## §F. ЧТО ДЕЛАТЬ ДАЛЬШЕ (владельцу)

1. **№2 Карта стыков** (проектная): user-profile ↔ metrics ↔ session-SP ↔ mvsep/gateway — владельцы и форматы проводов.
2. **№3 Санитарный хвост 48ч** — начат в §E, продолжить после ответа по кандидатам.
3. **СТОП** — ждём план Никиты по скелет-кандидатам §D. Полномочий начинать реализацию у меня нет.

---

## §G. ВЕРИФИКАЦИЯ ОТЧЁТА (команды, которыми проверялся каждый факт)

- honest zero: `find src -iname '*usage*' -o -iname '*subscri*' -o -iname '*billing*' -o -iname '*tariff'` → пусто; `grep -rin subscription src --include=*.ts --include=*.tsx` → 0
- MAP: `grep -c "core: " team-m/zones/004/drafts/MECHANISM-MAP-draft.yaml` → 167; `grep -ni "usage\|subscri\|tariff\|billing"` → 0
- mvsep-расход: `belive-mvsep/index.js` (DAILY_LIMIT:2, enforce:82, quota-эхо:118-120, /quota:246); `src/services/mvsep.service.ts:19,27,105-157,183-185,188-196`
- openrouter-расход: `gateway/src/index.ts:241,244,268,292,306,99-116,119-127`; `src/js/ai/types.ts:25-34`; `src/js/ai/providers/gateway-provider.ts:209`; `src/js/ai/registry.ts:89-90`
- metering-инфра: `gateway/src/handlers/metrics.ts:29-34,53-69`; `gateway/migrations/0005_metrics.sql:4-7,27`; `gateway/rehearsal/src/tickets.ts:12-31`
- src/ **не правлен** (`git status` по usage-семье = чисто)
