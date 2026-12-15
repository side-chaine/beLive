# RUN B · MANIFEST · 2026-12-14

**Пакет:** BROWSER QA / RUNTIME EVIDENCE (Run B).
**Режим:** PREPARATION ONLY. Runtime не запускался. 001/002 не запускались. Astra не вызывалась. A3 не запускался. Код/конфиг/права/frozen не менялись. Commit/push/deploy не выполнялись.
**Репозиторий:** `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `b2c77fcd0c4a9ee40034f5f38cf47921d8860401` · DIRTY 453.
**Граница T3.3:** новые диагностические хуки, события и временные записи в код НЕ добавлялись. Покадровая трасса 12 полей требует отдельного OWNER GO на T3.3.

## Артефакты Run B

| Файл | SHA-256 |
|---|---|
| `RUN-B-QA-PROTOCOL.md` | `67843175fdb6deee8240c8d9722c943b2dcbb48b09bf4afc87511a4b043ea3e9` |
| `RUN-B-STAND-STATE.md` | `68318398f84fd4eaed3f5d0256e5348c96ec4ea21e36ff0fc24d83e60976648d` |

Сам `RUN-B-MANIFEST.md` не содержит собственного SHA (self-reference).

## Проверка

```bash
cd team-m/reports/run-b-browser-qa-2026-12-14
sha256sum RUN-B-QA-PROTOCOL.md RUN-B-STAND-STATE.md
```

## SHA отдельно от Run A

Run B и Run A лежат в РАЗНЫХ каталогах и имеют РАЗНЫЕ SHA. Доказательства B и A не смешиваются. Run A: `team-m/reports/run-a-static-supplement-2026-12-14/`.

## Статус

```text
RUN B PROTOCOL READY · RUNTIME NOT RUN
```
Запуск runtime требует отдельного OWNER GO; instrumentation — отдельного GO на T3.3.
