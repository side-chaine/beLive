# A2 · MANIFEST · 2026-12-14

**Фаза:** A2 · Targeted Time-Domain Evidence Audit (DOCUMENT ONLY · READ-ONLY).
**OWNER GO:** только A2 в заданной области. **Astra/009: STRICT NO-CALL.** A3 и Browser QA не запускались. Commit/push/deploy не выполнялись.
**Код, конфиг, permissions, промпты, frozen-зоны:** не менялись.

## 1. Прогон

| факт | значение |
|---|---|
| Агент основного прохода | 001 |
| Модель | `opencode-go/qwen4-max` |
| Сессия | `ses_d8c388ea3ffetd10diVZ3dy74w` (НОВАЯ; сессия A1 не продолжалась) |
| A1-карта в контекст | не передавалась |
| 002 | **не запускался** (см. §3) |
| 009 | не запускался |
| Whitelist | U1–U6, ровно как в A2-диспатче |
| Файлы вне whitelist | не открывались |
| HEAD / ветка | `b2c77fc` · `pitch-solutions-2026-12-10` |

## 2. Артефакты и SHA-256

| файл | SHA-256 |
|---|---|
| `A2-EVIDENCE-AUDIT.md` | `41f13f7bb018dc3ce770a6b0a5e548ac6cb6f02c8b96e730169e654b24ea6b07` |
| `A2-CLAIM-STATUS-MOVEMENT.md` | `737ad2558d75f3488ba50c613148caf936a6dedb147502ef9120faf135da59bd` |
| `A2-USAGE.json` | `305a58b67d734abcac88abde2c541bcb7c06306a04a78a666b4733c0c61cc236` |

Проверка: `cd team-m/reports/stage-0-2026-12-14/a2 && sha256sum A2-EVIDENCE-AUDIT.md A2-CLAIM-STATUS-MOVEMENT.md A2-USAGE.json`.

## 3. Usage (из `opencode session export`, не оценка)

```text
model: opencode-go/qwen4-max
cost: 0 (подписка OpenCode Go)
input: 34 · output: 17 948 · reasoning: 0
cache read: 126 698 · cache write: 53 253
```

Per-message разбивка провайдером не отдаётся; цифры = session-level.

## 4. Результат

```text
U1 CONFIRMED · U2 CONFIRMED (формула NOT-DETERMINABLE) · U3 CONFIRMED (процессор NOT-DET)
U4 CONFIRMED (PROD-mic поле NOT-DET) · U5 CONFIRMED · U6 CONFIRMED (точка применения NOT-DET)
MAIN: DEV = DIFFERENT EPOCH · PROD = NOT-DETERMINABLE
VISIBLE PITCHLINE JUMPS CAUSED BY THIS: NOT-PROVEN
```

## 5. Почему 002 не запускался

Все четыре NOT-DETERMINABLE подпункта требуют файлов вне whitelist:
`src/sandbox702/pitch/pitchviz.ts` · `src/sandbox702/pitch/pcm-capture.processor.js` · `src/audio/pitch/yin-processor.js` · `src/sandbox702/pitch/config.ts`.
Точечный 002 с тем же whitelist не смог бы их разрешить. Расширение области не разрешено в A2-диспатче: ни один файл вне whitelist не открывался.

## 6. STOP

Дальше: независимый review A2 со стороны GPT_11, 702_1 и OWNER. Astra Dossier не собирался, 009 не вызывался, A3 и Browser QA не запускались, найденные проблемы не исправлялись.
