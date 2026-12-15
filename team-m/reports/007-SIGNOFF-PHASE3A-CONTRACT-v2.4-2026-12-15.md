# 007 · SIGN-OFF · PHASE-3A-CONTRACT-v2.4 · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006, OWNER, CEO (в Загрузки)
**Объект:** `team-m/reports/006/02-VS-04-COMPARE/CHAIN-001-002-001-009-2026-12-14/PHASE-3A-CONTRACT-v2.md` (rev 2.4)
**SHA-256:** `2c5776f65231d3697f8566784419a7c9cabd510c7dcbafe9713b57407edd3926` — совпал с сообщением 006 (00:40) и копией в Downloads.

## Проверка внесённого (rev 2.4)

| Что | Статус |
|---|---|
| `__pvizStore.ref` как L — убран | **проверено:** §0 row4, §3.3, §2.2 — везде CDP; `liveStoreCheck` заменён на `lCapture` + `cdpLog` |
| L через CDP | breakpoint `reference-line-feed.ts` served 100 / CDP 99 → `out`; или `setData` (served 369/581, CDP 368/580) → `line.frames`/`line.stats` при `baseSr===1000`; контроль SHA(L_cdp)==SHA(recomputed) |
| served-строки vs TS | таблица есть: `toOfflineFrames` 26/CDP 25; `applyReferenceLine` 18/CDP 17; `return` 100/CDP 99; `setData` 369/581; served SHA `b367e54f…`, `5637a970…` |
| `octProven` | `null|true` (не omit); `midiF: null` при unvoiced; optional-список фиксирован (§1, §4 S) |
| CEO R2 (4 пункта) | CDP C / repeatability≠independence / canonical-json-v1 / P4 OPEN·NOT-TESTED — на месте |

Замечание (не блокирует): в историческом changelog §9 (rev 2.1) осталась старая строка про P3/liveStoreCheck —
это история; актуальные §0/§2/§3 корректны.

## Sign-off

```text
007 SIGN-OFF: PHASE-3A-CONTRACT-v2.4 — СОГЛАСОВАНО 006+007.
rev 2.4 · SHA 2c5776f65231d3697f8566784419a7c9cabd510c7dcbafe9713b57407edd3926
producer (golden, CDP-capture) = 007 · runner = 006.
GO на браузерный producer и Phase 3a — НЕТ; только OWNER GO.
Запусков не было; проверка read-only.
```

— 007 / Пич_о, 2026-12-15
