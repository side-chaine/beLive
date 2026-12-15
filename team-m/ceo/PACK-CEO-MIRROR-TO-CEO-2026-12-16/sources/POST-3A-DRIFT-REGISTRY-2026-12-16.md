# POST-3A DRIFT REGISTRY · Phase 3a 11 модулей · 2026-12-16

> Ведёт 007. Правило: golden #1 (`team-m/reports/phase3a-golden-2026-12-15/`) и contract rev 3.4 НЕ изменяются;
> любое отличие текущего файла от golden SHA фиксируется здесь с указанием, кем принято (OWNER CONFIRMED),
> когда/почему, и что не получает обратного сертификата Phase 3a.

## Эталон SHA = SOURCE TREE (решение 007 по делегированию OWNER 16.12)
- Для сверки «текущий код == golden» используется **sha256 файла в репо (tree/source SHA)** из `META.md:9,18` / `golden-04-offline-v2.json` `modules`.
- **served SHA** (`META.md:6` — то, что отдал Vite dev-сервер, трансформированный JS) — производный артефакт браузера, эталоном НЕ является. Совпадение/расхождение served не считается дефектом.
- Основание: OWNER 16.12 поручил 007 принять решение по регистрации («вам лучше знать что и как регистрировать»).

## Записи дрейфа (post-3a)

| # | Файл | Golden SHA | Текущий SHA | Статус | Основание |
|---|---|---|---|---|---|
| 1 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5` | `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7` | OWNER CONFIRMED post-3a | timestamp fix (unvoiced `tAudible: tContentSec` + vocal fallback `ctx.currentTime`); OWNER 15-16.12 |
| 2 | `src/sandbox702/PitchVizBridge.tsx` | `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b` | `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443` | OWNER CONFIRMED post-3a | Voice/clock fix (anchorClock, real seek, statechange pause/resume, monotonic guard, probes); OWNER 16.12 «принято!» |

## Следствия (зафиксировано)
- Среди 11 модулей Phase 3a минимум **2/11** отличаются от golden → утверждение «10/11 = golden» неверно.
- **Phase 3a ACCEPT (P0–P3) относится к исходному сертифицированному снимку** (golden #1), не к текущему дереву. Любая parity-проверка текущего дерева — новая база отдельным прогоном, не ретро-сертификат.
- Любая будущая правка модулей из 11 → отдельная запись в этой таблице + OWNER CONFIRMED (или отдельное решение OWNER/CEO).
- Golden снят на HEAD `334538da…`, DIRTY 455; текущий HEAD `e0476d6`, DIRTY 459 — git-история для сверки не используется, только sha256 файлов.

## Прочие расхождения Phase 3a (не дрейф модулей)
- `META.md` содержит два набора SHA (served :6 vs tree :9,18); эталон = tree (см. выше). Пометка для CEO: это не противоречие, а два артефакта.
- P4 — OPEN / NOT-TESTED; Phase 3b не начата; `reactCommit`/`displayDelivery` — NOT-VERIFIED; full-stem `stats.det` — NOT-VERIFIABLE.
- Erratta к rev 3.4 (историческая строка «GO не выдан; запусков нет») — отдельный документ, rev 3.4 не редактируется.

— 007, 2026-12-16
