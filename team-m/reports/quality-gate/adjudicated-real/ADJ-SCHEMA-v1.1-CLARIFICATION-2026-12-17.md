# 702_1 · A-КОРПУС · ADJUDICATED-REAL · СХЕМА v1.1 · НОРМАТИВНОЕ УТОЧНЕНИЕ (CLARIFICATION) · 2026-12-17 (READ-ONLY)

**От:** 702_1 · **Кому:** 007, OWNER, CEO (через 007)
**Статус:** **CLARIFICATION (нормативное уточнение формулировки)** — фиксирует приоритет версий между схемой v1.1 и QG F1 v0.2.3 §7.2 для A-корпуса. Новая версия схемы (v1.2) не выпускается; аддендум v1.1 и подписанные артефакты **НЕ переписываются** (SHA сохранены). Код/Git/runtime/пороги/golden #1/rev 3.4 не тронуты; в Downloads/буфер/CEO-пакет не клал.
**Основание:** CEO REPLY-09 `team-m/reports/ceo-outputs/2026-12-17_CEO-REPLY-09.md` (`d87f33e6127bc85f959e1a1c76b0fc1b5fa31219103a2506add1616669ce4b9e`): аддендум v1.1 — **ACCEPT · SUFFICIENT IN SCOPE**; schema-note REPLY-08 — **CLOSED · ACCEPT v1.1**; не-блокирующее уточнение формулировки (ниже).
**Ссылки:** аддендум v1.1 `team-m/reports/quality-gate/adjudicated-real/ADJ-SCHEMA-v1.1-ADDENDUM-2026-12-17.md` (`252bdc00e824923e73d8f38b7205638a9426368ed0c98ef7c1746e657a0453b8`); QG F1 v0.2.3 `702_1-QUALITY-GATE-F1-v0.2.3-2026-12-16.md` (`a147ba972565746fcc394db4ebf28c0dddea087a662f04b0dee36b025b1bac63`), §7.2 стр. 271–278; verify `702_1-A-CORPUS-VERIFY-2026-12-17.md` (`44cb17c4…`); `ADJ-REGISTRY.md` (`d5e6dab1…`).

**TREE-ID START:** `pitch-solutions-2026-12-10` · HEAD `b89ef0643881cdc2c533b31564258698a77e278c` · dirty 465 · src porcelain 82.
**TREE-ID END:** `pitch-solutions-2026-12-10` · HEAD `b89ef0643881cdc2c533b31564258698a77e278c` · dirty 465 · src porcelain 82.

---

## 1. Уточнение CEO (дословно, REPLY-09)

> Для кейсов типа `octave-case (screenshot-adjudicated, OWNER)` схема v1.1 является применимой версией схемы полей и enum для A-корпуса и уточняет соответствующие требования QG v0.2.3 §7.2. Порог §7.2 и разделение ETALON / OBSERVATION / DIAGNOSIS остаются без изменений.

## 2. Нормативная формулировка (приоритет версий для A-корпуса)

Для кейсов типа **`octave-case (screenshot-adjudicated, OWNER)`** схема **v1.1** (`ADJ-SCHEMA-v1.1-ADDENDUM-2026-12-17.md`, SHA `252bdc00…`) является **применимой версией схемы полей и enum для A-корпуса** и **уточняет** соответствующие требования QG F1 v0.2.3 §7.2 (`a147ba97…`, стр. 271–278).

**При расхождении формулировок для A-корпуса действует v1.1:**

| Тема | §7.2 QG v0.2.3 (текст) | Действующая норма для A (v1.1) |
|---|---|---|
| `expected_note` / `observed_note` / per-case MIDI | перечислены как поля кейса | **N/A** для octave-case (визуальная OWNER-разметка по скриншоту; MIDI — на уровне трека) |
| `time_end_s` | поле кейса | `null` = **point-in-time / не измерялось** (допустим; число — если измерено) |
| `direction` | `up`/`down`/`none` | `up`/`down`/`na`, где **`na` ≡ `none`** |
| `role` | `REGRESSION_CONTROL` / `ADJUDICATED_REAL` | + **`OBSERVATION`** для не-октавных окон (в счёт ↑/↓ не входят) |
| Скриншоты | копии `ADJ-xx.png` | остаются в папках OWNER; `screenshot_path` + `screenshot_sha256` — якорь целостности |
| **Порог §7.2** | ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓ | **БЕЗ ИЗМЕНЕНИЙ** |
| **ETALON / OBSERVATION / DIAGNOSIS** | три слоя, не смешивать | **БЕЗ ИЗМЕНЕНИЙ** |

## 3. Счётчики и статусы — без изменений

- Подтверждённая выборка: **89 окон / 3 трека / 26↑ / 13↓** (из них **39 октавных новых окон**); всего по A: **96 окон / 4 трека / 31↑ / 14↓** (с legacy ADJ-01..06); не-октавных новых 51; кластеры новых 30 (12 up / 11 down; caveat gap≤8с → 18; независимость не заявляется).
- **ADJ-45** (ITE seq 16, 1:14) — `NEEDS_REVIEW` (решение за OWNER; на порог не влияет).
- **Level 2 PASS — NOT ACCEPTED** (CEO REPLY-09); A-корпус — ACCEPT · CONFIRMED WITH 1 FINDING; порог A — MET. P (pYIN) и S (SYN) с A не смешиваются.

## 4. Неизменность подписанных артефактов (SHA до/после совпали)

| Артефакт | SHA-256 |
|---|---|
| `ADJ-SCHEMA-v1.1-ADDENDUM-2026-12-17.md` | `252bdc00e824923e73d8f38b7205638a9426368ed0c98ef7c1746e657a0453b8` |
| `ADJ-REGISTRY.md` | `d5e6dab16b6de81f666e0069271405fe548409b236e2a3b241f5a3e8fa2df22d` |
| `cases/SHA256SUMS.txt` (96/96 OK) | `a1dcca737c74c82b1cf443c2bf1fbc152905cce26c214a02089beccf5fda37ef` |
| `cases/ADJ-01..96.json` (bundle) | `5c348149559a623de6ed3c4b5a514b75304c5bc994666c63718f6f3b6b24be9b` |
| `702_1-A-CORPUS-VERIFY-2026-12-17.md` | `44cb17c4554a258f73e22cbe0065c7f53a6f3c9213a77ab4622b2e1f309090f3` |
| QG F1 v0.2.3 | `a147ba972565746fcc394db4ebf28c0dddea087a662f04b0dee36b025b1bac63` |
| CEO REPLY-09 | `d87f33e6127bc85f959e1a1c76b0fc1b5fa31219103a2506add1616669ce4b9e` |

Настоящий файл — новый документ; он не изменяет аддендум v1.1 и подписанные артефакты.

## 5. Позиция 702_1

**Да — уточнение CEO закрывается полностью:** приоритет версий для A-корпуса зафиксирован явно (v1.1 уточняет §7.2 по note-полям, `time_end_s`, `na≡none`, ролям и скриншотам; порог §7.2 и слои ETALON/OBSERVATION/DIAGNOSIS без изменений); v1.2 не требуется; подписанные артефакты не тронуты. **Осталось (вне этого уточнения):** ADJ-45 — решение OWNER; held-out commitment — отдельный GO OWNER; Level 2 PASS — NOT ACCEPTED; при будущей необходимости note-level/duration метрик — отдельное расширение v1.2.

— 702_1, 2026-12-17 (READ-ONLY; подписанные артефакты и аддендум v1.1 не переписывались; код/Git/runtime/пороги не менялись)
