# RUN A · MANIFEST · 2026-12-14

**Пакет:** STATIC EVIDENCE SUPPLEMENT (Run A).
**Режим:** PREPARATION ONLY. 001/002 не запускались. Runtime не запускался. Astra не вызывалась. Код/конфиг/права/frozen не менялись. Commit/push/deploy не выполнялись.
**Репозиторий:** `/home/nikit/projects/beLive` · branch `pitch-solutions-2026-12-10` · HEAD `b2c77fcd0c4a9ee40034f5f38cf47921d8860401` · DIRTY 453.
**Frozen canon:** `tools/dsh/frozen-paths.mjs`, SHA-256 `99c4d9ed13767c38d54e4ed7db2c2fd9c33f6ca79426c722425eec44bf41e45e`.
**Frozen check:** 8/8 путей SAFE → `pitch-engine.ts` остаётся в whitelist.
**Модели будущего прогона:** 001/002 = `opencode-go/qwen4-max`; независимость модельная не заявляется, blind только процедурный.

## Артефакты Run A

| Файл | SHA-256 |
|---|---|
| `RUN-A-TASK.md` | `7d9b609829a1476c84bf1bd2b98aa0ef69b97fbb549bce09ab8f5e7466ea4f80` |
| `RUN-A-WHITELIST-MAP.md` | `d59f08b3042513690026ff5c998ab2838025a9aa5d67012b6c65b5590b35c6b2` |

Сам `RUN-A-MANIFEST.md` не содержит собственного SHA (self-reference); его хэш фиксируется внешне при передаче.

## Проверка

```bash
cd team-m/reports/run-a-static-supplement-2026-12-14
sha256sum RUN-A-TASK.md RUN-A-WHITELIST-MAP.md
```

## SHA отдельно от Run B

Run A и Run B лежат в РАЗНЫХ каталогах и имеют РАЗНЫЕ SHA. Доказательства A и B не смешиваются. Run B: `team-m/reports/run-b-browser-qa-2026-12-14/`.

## Статус

```text
RUN A PACKAGE READY · NOT LAUNCHED
```
Запуск 001/002 требует отдельного OWNER GO.
