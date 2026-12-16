# PHASE 3a · SHA-256 ИНВЕНТАРЬ 11 МОДУЛЕЙ · 2026-12-16

**Основание:** OWNER GO 16.12 (шаг (0)–(1-prep) плана цепочки; рекомендация 009 TASK-05).
**Режим:** read-only (git ls-files + sha256sum; ничего не менялось).
**TREE-ID:** HEAD `e0476d6bd2ea10a3fa47ed276543b593f01b807a`, DIRTY 459; ветка `pitch-solutions-2026-12-10`.
**Эталон:** source-tree SHA из `team-m/reports/phase3a-golden-2026-12-15/META.md:9-19` (решение 007 16.12, подтверждено OWNER делегированием; served SHA — Vite-трансформ, не эталон).

| # | Файл | Golden (tree) | Текущий | Статус |
|---|---|---|---|---|
| 1 | `src/components/pitchviz/useLivePitchFeed.ts` | `c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14` | same | SAME |
| 2 | `src/sandbox702/upcoming-notes.ts` | `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` | same | SAME |
| 3 | `src/sandbox702/pitch/yin-core.ts` | `1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc` | same | SAME |
| 4 | `src/sandbox702/pitch/createPitchEngine.ts` | `5942f0f2c838fb7bba1bc89cf004226d198d48ae911ee7f79fcafdc07e6679f7` | same | SAME |
| 5 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `7957719ab5f869d9fca87c9e7d956d7edbdc778a88e2bc98a2edf44b9a2020b5` | `c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7` | **DIFF** — OWNER CONFIRMED post-3a (15-16.12) |
| 6 | `src/sandbox702/pitch/pitch-core-v2.ts` | `21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb` | same | SAME |
| 7 | `src/sandbox702/pitch/config.ts` | `2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162` | same | SAME |
| 8 | `src/sandbox702/PitchVizBridge.tsx` | `5d242130668c8294f75296d6d5f9029f07c6ba776a7b6fecdd92b7713d29669b` | `c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443` | **DIFF** — OWNER CONFIRMED post-3a (16.12 «принято!») |
| 9 | `src/audio/pitch/pitch-engine.ts` | `758eb65357563e052acc71d658cfb9f04ae9124a4c3f68978ee1403afef33b67` | same | SAME |
| 10 | `src/components/pitchviz/reference-line-feed.ts` | `28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820` | same | SAME |
| 11 | `src/sandbox702/pitch/reference-line.ts` | `55947703aa45c05b9d3a988c6e2adf7e37bf9dff4cbbe73e8d30ae54af8253f4` | same | SAME |

**Итог:** **9/11 SAME**, **2/11 DIFF** (оба OWNER CONFIRMED post-3a, `team-m/reports/POST-3A-DRIFT-REGISTRY-2026-12-16.md`).
Утверждение «10/11 = golden» — неверно (009 TASK-05 подтверждён).
Примечание: одноимённые `config.ts` в `src/hints/config.ts` и `src/sync/word-sync/config.ts` — к 11 модулям не относятся (в таблице выше их нет).

**NOT-VERIFIABLE:** parity-поведение (только хеши, без прогона); golden #1 и contract rev 3.4 не менялись.

— 007, 2026-12-16
