# SOURCE-CHECKOUT · паспорт исходников (объединено: CEO-MIRROR snapshot + 007 pack)

**Состав:**
- `src/` — полный `src` рабочего дерева канона `/home/nikit/projects/beLive` на 2026-12-16 00:07 MSK
  (ветка `pitch-solutions-2026-12-10`, HEAD `e0476d6bd2ea10a3fa47ed276543b593f01b807a`, **DIRTY 459**).
  934 файла; `SOURCE-SHA256SUMS.txt` — sha256 каждого (проверка: `sha256sum -c SOURCE-SHA256SUMS.txt`).
- `package.json`, `tsconfig.json`, `vite.config.ts` — корневые конфиги (из пака 007, сверены).
- `GIT-STATE.md` — ветка/HEAD/DIRTY/ключевые SHA + `git status short` (007).
- `TREE-ID.txt` — TREE-ID + ключевые SHA + git status/diff stat (CEO-MIRROR).
- `007-README-SOURCE-PACK.md` — описание пака 007 (2026-12-16).
- `007-MANIFEST-SHA256.txt` — sha256 файлов пака 007 (281 запись; проверено 281/281 OK).
- В корне пакета — единый `MANIFEST-SHA256.txt` (все файлы пакета, включая src).

**Почему GitHub давал другой SHA:** `git rev-parse HEAD:src/components/pitchviz/PitchCanvas.tsx` =
`7f465e25398aba334092427b6b925e34169004eb` — git blob SHA1 закоммиченной версии в HEAD `e0476d6`
(это видно на GitHub). В отчётах — **sha256 файла рабочего дерева**:
`d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33`. Все 459 изменений uncommitted; коммит/пуш — только по OWNER GO.

**Ключевые SHA (рабочее дерево, сверено 2026-12-16 00:07 MSK):**
```
d436405f1eca4960b1eb151769494e49530c61fb257011ae306beb20d83a7a33  src/components/pitchviz/PitchCanvas.tsx
c892a372f1422430a6f16f2cec8a274c8e7918815585f857ef5fe8daf3e8d443  src/sandbox702/PitchVizBridge.tsx
c997d79d03d229d3481bc80471a151ff0890493776f358088aa88018ac9023e7  src/sandbox702/pitch/PitchEngineV2Adapter.ts
e9bf3e15902de250293d0937d82e455bc7dd57176ae0af87429111e0c4842b0b  src/components/pitchviz/PitchFullscreen.tsx
7ffb56690dd4a890a5ee2df22e1aa9dca3e42289c1928ef22ebfc6c805406a90  src/components/RehearsalRail.tsx
c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14  src/components/pitchviz/useLivePitchFeed.ts
19043292f2da9103bf154b435c301fc00beed7b2281d3683902dff9770715322  src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx
d17df106831ddc7eea0fb33a45109a3e719066d5ad321019ee4d348acffb2834  src/sandbox702/__tests__/pitch-viz-bridge-wiring.test.tsx
```

**Сверка двух источников:** 269 src-файлов из пака 007 ⊂ 934 здесь; расхождений по SHA — 0.
Секреты/`.env`/`team-m/ceo`/мост не включены. Снимок на 00:07 MSK 16.12; если код менялся позже — SHA разойдутся.
