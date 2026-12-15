# RUN A · MANIFEST FINAL · 2026-12-14

**Пакет:** STATIC EVIDENCE SUPPLEMENT (Run A) · **запущен по OWNER GO** · завершён.
**Модели:** 001/002 = `opencode-go/qwen4-max` (одна модель, независимость модельная не заявляется).
**Репозиторий:** `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `b2c77fcd0c4a9ee40034f5f38cf47921d8860401` · DIRTY 453.
**Frozen:** `tools/dsh/frozen-paths.mjs` SHA `99c4d9ed…`; 8/8 путей SAFE. Код/конфиг/frozen не менялись. Astra, Browser QA, runtime, T3.3 не запускались. Commit/push/deploy не выполнялись.
**Supersedes:** `RUN-A-MANIFEST.md` (ранний, без SHA).

## 1. Артефакты и SHA-256

| Артефакт | SHA-256 | Строк |
|---|---|---:|
| `RUN-A-TASK.md` | `7d9b609829a1476c84bf1bd2b98aa0ef69b97fbb549bce09ab8f5e7466ea4f80` | 111 |
| `RUN-A-WHITELIST-MAP.md` | `d59f08b3042513690026ff5c998ab2838025a9aa5d67012b6c65b5590b35c6b2` | 97 |
| `RUN-A-001-INITIAL.md` | `13693cdf681b952f78992ff1c33dddf4a5b79ebafffe4855d09879b4e67505fe` | 126 |
| `RUN-A-002-ADVERSARIAL.md` | `63c9549421f190ee64a03e2425bb6de1bc88dcf5abb0f7c561376117a760e5eb` | 261 |
| `RUN-A-001-RECONCILIATION.md` | `431eac2b168e23f3150bc0158d9e1969466c09e357acaa25541132af6bdc1138` | 78 |
| `RUN-A-CLAIM-REGISTER.md` | `804d33e6e5d2353759980b058f0ee15af0ff4c7eaf67d0d572accab32e86dfaf` | 91 |
| `RUN-A-USAGE-PASS1.json` | `c3457e8e497d8ff4ed1331f04777ff736159afdec21ed1ba4bf96ec940077831` | — |
| `RUN-A-USAGE-PASS2.json` | `9f4d78ad2bfab8543bfdfd4d5bde2b7e409faf0bd4d30ae703a0261ce4bec11f` | — |
| `RUN-A-USAGE-PASS1-3.json` | `20265eb96ca76d47338c68064fd31773dcbb89a90a6626cc768776d4a4a56044` | — |

Сам `RUN-A-MANIFEST-FINAL.md` собственного SHA не содержит (self-reference).

## 2. Usage (из `opencode session export`, не оценка)

| Проход | Сессия | cost | input | output | cache read | cache write |
|---|---|---:|---:|---:|---:|---:|
| PASS 1 · 001 | `ses_d8bf78fb…` | 0 | 41 | 13 915 | 191 056 | 91 119 |
| PASS 2 · 002 | `ses_d8bf4a41…` | 0 | 48 | 24 029 | 237 147 | 91 091 |
| PASS 1+3 · 001 (кумулятив) | `ses_d8bf78fb…` | 0 | 54 | 25 094 | 295 857 | 206 399 |

Cost 0 = подписка OpenCode Go. Per-pass split для PASS 3 NOT-VERIFIABLE (провайдер не отдаёт tokens по сообщениям); дельта = INFERENCE.

## 3. Итог Run A

- 63 claim'а: CONFIRMED 34 · NOT-DETERMINABLE 9 · RUNTIME-REQUIRED/HYPOTHESIS 7 · принято/защищено/усилено 13 · **REJECTED 0**.
- 6 из 9 вопросов Q-A1…Q-A9 закрыты хотя бы частично по whitelist.
- Сильнейшая новая находка: **R2-03/RC-02** — `no_pitch`/`silence` без timestamp чередуют клоки в одном буфере; при `lag≥1` возможна инверсия `tContent` → отказ ВСЕЙ публикации → контур замирает до 600 с. Триггер зависит от `config.ts` (lag), эффект — от конвертера; оба вне whitelist.
- Подтверждено: epoch-мешание perf/ctx в DEV V2 (величина неизвестна), PROD V1 без компенсации, теневой offline-producer с ложным provenance, смерть писателя, два писателя feed, `publishVoice` мимо валидации, `retarget` без DSP-reset.
- Не решено статикой 8 файлов: кратность latency (display/lookup), соответствие f0↔timestamp после Viterbi/медиан, тело `validatePublish`.
- Арифметика `162.540 мс` подтверждена; историческая атрибуция дампа NOT-DETERMINABLE.
- Запрошено 10 файлов расширения; **ни один не открыт**, решение за OWNER.

## 4. Риск-оценка

| Риск | Уровень | Почему | Что решит |
|---|---|---|---|
| Отказ публикации из-за инверсии `tContent` (R2-03) | **HIGH** | механизм в whitelist, отказ блокирует ref+voice целиком, буфер 600 с | runtime-трасса + `config.ts` |
| perf/ctx эпохи в DEV V2 (R2-02) | **HIGH** механизм · LOW величина | сдвиг зависит от времени старта ctx/suspend | runtime-замер |
| Теневой offline-producer и ложный provenance (R2-12) | **HIGH** | показывается не тот контур, meta врёт | `useLivePitchFeed` + runtime |
| Мёртвый писатель/stale payload (R2-17) | **MEDIUM** | стейл живёт неограниченно при `pub=null` | cleanup-протокол |
| Pause/rate-рассинхрон (R2-15, RC-08) | **MEDIUM** | постоянный сдвиг при дропе блоков — гипотеза | `pitch-core-v2.ts`, runtime |
| Кратность latency (R2-09/10/11, RC-13) | **MEDIUM** | формула держится, применение не проверено | `pitchviz.ts`, `context.ts` |
| Методология: лимит 40 строк у 001 | **MEDIUM** | плотность ответа, возможное усечение | решение OWNER о лимитах |
| Методология: одна модельная семья | **MEDIUM** | коррелированные слепые зоны | 009 (Astra) для независимости |

## 5. Статус

```text
RUN A COMPLETE · NO CODE CHANGED · NO ASTRA SPENT
```
Следующие шаги (Run B, расширение whitelist, T3.3) — только по отдельным OWNER GO.
