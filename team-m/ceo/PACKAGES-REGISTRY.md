# PACKAGES-REGISTRY · пакеты CEO-MIRROR для CEO/OWNER

> as_of 2026-12-16 01:12 MSK · CEO-MIRROR.
> **Правило OWNER (16.12):** пакеты для CEO/наружу собирает **только CEO-MIRROR**; 007/006/702_1 отдают материалы в `team-m/reports/` (пути/SHA), zip в Downloads не собирают. Канон — `team-m/ceo/`, витрина — `C:\Users\nikit\Downloads\` (один zip + `-LATEST.txt` + одна дельта; старые заменяются).

## 0. ПОРЯДОК ОТПРАВКИ OWNER: `_ceo` (MD) → пакет; актуальные файлы в Downloads

| # | что | файл | SHA-256 |
|---|---|---|---|
| 1 | **CEO-MD (`_ceo`)** — первое сообщение CEO (первый заход) | `team-m/ceo/_ceo.md` | `03544b815f220de2bc58c7f1ac9d0e36ab43fa05691d2b0daca5c37497ffeb71` (8567 B) |
| 2 | **Пакет v3** (актуальный; заменяет v2 и v1) | `Downloads/CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16.zip` | `cff8a8db417269bee1ffbeca06bd862a239f3d9b9508ede87d891ec30ff35c4c` (4 471 379 B, 1003 файла) |
| 3 | **LATEST.txt** (описание пакета) | `Downloads/CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16-LATEST.txt` | `562969a3d4dc8aff4ad962b7321cdabe3f57f82a6856921df7f0e5407e307f68` |
| 4 | **DELTA** (последняя точка синхронизации; заменяет прежние) | `Downloads/CEO-MIRROR-TO-CEO-DELTA-2026-12-16.md` = `team-m/ceo/CEO-DELTA-2026-12-16-0110.md` | `5ab7134308d125eb153569a96d7adb30778355ed8f0ccfd055231814cc408e2a` |

Доп.: `007-TO-CEO-NEXT-STEPS-BRIEF-2026-12-16.md` в Downloads оставлен (письмо 007, не пакет).

## 1. АКТУАЛЬНЫЙ ПАКЕТ: v3 · 2026-12-16 01:12 → CEO (GPT-11)

| что | значение |
|---|---|
| ZIP (канон) | `team-m/ceo/CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16.zip` |
| размер / SHA-256 | 4 471 379 байт · `cff8a8db417269bee1ffbeca06bd862a239f3d9b9508ede87d891ec30ff35c4c` |
| каталог-источник | `team-m/ceo/PACK-CEO-MIRROR-TO-CEO-2026-12-16/` — 1003 файла (1002 в `MANIFEST-SHA256.txt` + манифест) |
| собран | 2026-12-16 01:07 MSK |
| stateSha / as_of | `429902963037788b753634877a9b5757e40243f72e2f4fcc233fa2df8ffda195` (sha `02-CEO-VIEW.md`) · `2026-12-16T01:12+03:00` |
| основание | OWNER: «один пакет»; «старые заменяй»; «собрать _ceo первым»; OWNER GO на замер 006 |

**Состав:** `00-README.md`; `01-CEO-HANDOFF-EOD`; `02-CEO-VIEW`; `03-PHASES`; `04-DECISIONS`; `05-EVIDENCE`; `06-OPEN-QUESTIONS`; `07-DEEP-SCAN`; `08-ONBOARDING-MAP`; `09-MANIFEST.json`; `10-_ceo.md`;
`chain/` — STAGE1-001.md, STAGE2-002.md, STAGE3-001-RECONCILE.md, STAGE4-009.md, CHAIN-FINAL-SUMMARY, CHAIN-BRIEF-NEXT-STEPS, **PROBE-006-VOICE-2026-12-16.md/.json**;
`sources/` — 39 первоисточников (вкл. OWNER-DECISIONS, POST-3A-DRIFT-REGISTRY, **007git-BRANCHES-FOR-CEO-INVENTORY**);
`SOURCE-CHECKOUT/` — `src/` 934 файла + SHA/TREE-ID/GIT-STATE + конфиги; `CEO-OUTPUTS/` — INDEX + REPLY-01 (`8bfd88c3…`); `MANIFEST-SHA256.txt`.

## 2. SUPERSEDED (в Downloads заменены; в репо/истории SHA сохранены)

| версия | SHA-256 | файла | что было |
|---|---|---|---|
| v1 (00:15) | `c105651c7070903148bc7ca201d790ccb5348a6e927be629c0cbe25aa75530b7` | 4 378 250 B | 989 файлов; БЕЗ STAGE-файлов, PROBE, OWNER-DECISIONS |
| v2 (01:05) | `54a2d5bd1d23c05f9a9269de95014180fba8e487c49956c9710fb6fbeb7e50cf` | 4 455 323 B | 1000 файлов; + STAGE1-4, OWNER-DECISIONS, DRIFT, CEO-OUTPUTS; без PROBE/BRANCHES |
| `CEO-MIRROR-TO-CEO-SRC-SNAPSHOT-2026-12-16.zip` | `a840714dab6cb7d7692e35203960cb05ea9ed2d1cd2ad8b332fcff2d7af6b146` | — | 934 src (вошло в единый пакет, удалено) |
| `CEO-MIRROR-TO-CEO-EOD-PACKAGE-2026-12-15.zip` | `d76cba25198251369244b73d34f4d55bfb00de30e51dbda180f6e9acd00ae656` | — | 42 файла (вошло, удалено) |
| `007-TO-CEO-SOURCE-CHECKOUT-2026-12-16.zip` (007) | `e86b052c43ef6ddbe1b99daa8b2c5d9820e161bd63cf27ba534a6b437ba3d832` | — | 281 файл (вошло, удалено из Downloads; копия 007 в reports не тронута) |
| `CEO-MIRROR-TO-CEO-CEO-MD-2026-12-16.md` | `03544b81…` (= `_ceo.md`) | — | убрано из Downloads 01:05 (устаревшая stateSha в тексте; канон `_ceo.md` в repo) |

**Замечание:** v3 — последний собранный на 01:12 MSK. Следующая дельта — после ответа CEO/новых решений.
