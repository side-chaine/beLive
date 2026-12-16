# 10 · README-LEGACY · как было раньше (zip / чат-слайсы) — фолбэк

> Основной канал с 16.12 13:15 — **ветка `ceo-view`** (этот каталог `docs/ceo-view/`). Ниже — прежний способ, оставлен как фолбэк.

## 1. Zip-пакет (фолбэк)
- Файл (последний, v5): `CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16.zip`
  - размер **4 562 665 B** · SHA-256 **`1252a26c10af79a77f9739b8fcd52e6967411f9fb50f431d0756e2cc631cfff3`** · 1025 файлов (1024 в `MANIFEST-SHA256.txt` + манифест).
  - описание: `CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16-LATEST.txt` (`1a80c8ae…`); дельта `CEO-MIRROR-TO-CEO-DELTA-2026-12-16.md` (`a3297e33…`).
- Где лежит: `C:\Users\nikit\Downloads\` (витрина для OWNER) + канон `team-m/ceo/` (репо).
- Что внутри: state-файлы (01..10), `d1-capture-2026-12-16/`, `chain/` (STAGE1–4 + PROBE-006 + сводка), `sources/` (38+ первоисточников: OWNER-DECISIONS, DRIFT, QG v0.2, voice-fix, verify и т.д.), `SOURCE-CHECKOUT/` (src 934 файла, DIRTY 459), `CEO-OUTPUTS/` (REPLY-01, REPLY-02), `MANIFEST-SHA256.txt`.
- Проверка: `sha256sum -c MANIFEST-SHA256.txt`.

## 2. Чат-слайсы (для вставки в чат без файлов-загрузок)
- Папка `C:\Users\nikit\Downloads\CEO-MIRROR-TO-CEO-CHAT-2026-12-16\` (сборка 16.12 10:59, stateSha `54bf4e41…` — **устарело**):
  `01-STATE.md`, `02-CHAIN.md`, `03-SOURCES/03-SOURCES-01..05.md`, `_ceo-UPDATE-2026-12-16.md`.
- Калибровка: 500 000 символов текста помещаются в чат (без превращения в файл).
- **Не использовать как актуальное** — с 12:45–13:20 состояние ушло (D1-capture, QG v0.2, v4/v5).

## 3. Правила
- Пакеты/материалы для CEO собирает только **CEO-MIRROR**; 007/006/702_1 отдают материалы в `team-m/reports/` (пути/SHA).
- Новая версия перезаписывает старую (то же имя файла); старые SHA — в `PACKAGES-REGISTRY.md` и `08-CHANGES.md`.
- Решения не принимаю; `CEO ACCEPT ≠ OWNER GO`; golden #1 / contract rev 3.4 не трогать.
