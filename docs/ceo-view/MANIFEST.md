# MANIFEST · CEO View · PitchLine baseline · 2026-12-14

**Ветка:** `pitchline-baseline-2026-12-14` · **Родитель:** `da021d85a1145f029b717dbf6831c259c00d653f` (parent `d4b3ade`)
**Коммит этой доработки:** заполняется в финальном отчёте 007; self-reference невозможен.
**Репо:** `side-chaine/beLive` · **OWNER GO** 2026-12-14 18:10.

```text
TREE-ID:
  path: /home/nikit/projects/beLive
  HEAD: b2c77fcd0c4a9ee40034f5f38cf47921d8860401
  dirty: 453
  PitchCanvas.tsx   02c643f987188c4f54492db6b2e8bb1122680fd1c34479ae8c2959840fc1691e
  RehearsalRail.tsx 3a16af09c332e41359d8b98c59844dfbd29f1bc85632cf7faaa4002676a2cd05
  pitchviz.ts       60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf
  config.ts         2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162
```

## Артефакты CEO View

| Артефакт | SHA-256 | Размер | Строк |
|---|---|---:|---:|
| `team-m/reports/PITCHLINE-ARCHITECTURE.md` | `ca62d11498c1f74a6c5e0cc1f869ce6e1393485b487f62b7aa38ad342ef63e56` | 11 242 B | 112 |
| `docs/ceo-view/CEO-VIEW.md` | `d3513cd2ef3a49a624a53051125da588118cf857f2acdea145b7fc21e7baf6b9` | 6 271 B | 71 |
| `docs/ceo-view/screenshots/01-single-area-target.png` | `6ea3d82ea03a0397fbcfb8183bd47c417aa14b24ec0f5882e63f077a2a143ec4` | 191 764 B | 795 |
| `docs/ceo-view/screenshots/02-fullscreen-split-current.png` | `edc22934455c030dc5dc0480ba2051f12d8612dec2d0c94266fdcbe52aacf243` | 1 483 748 B | 4 847 |
| `docs/ceo-view/screenshots/03-mini-billy-current.jpg` | `d1ab8556a6f3ff390ea3366680eb77ad731c0c6c884fc7b90cb34d535492b5f2` | 159 038 B | 588 |
| `team-m/reports/PITCHLINE-BASELINE-ALLOWLIST-2026-12-14.md` | `c8255ce953c2ff2e366521aac1407610d6f8d48d1140621ce0ca19277be93b43` | 21 184 B | 185 |

**Совпадение с принятым значением:** `PITCHLINE-ARCHITECTURE.md` = `ca62d114…` (112 строк) — совпадает с принятым CEO значением. Allowlist = `c8255ce9…` (185 строк) — сверен с каноническим файлом перед копированием.

## Inventory anchors

| Документ | SHA-256 |
|---|---|
| REV01 `PITCHLINE-SOURCE-INVENTORY-REV01-2026-12-14.md` | `21f562d411ae167ca94cdb6db0ce0a11baa85c1dbdaf37e241d72dee936d4c4b` |
| Base `PITCHLINE-SOURCE-INVENTORY-2026-12-14.md` | `e3ca11f5f03c8125f4df80e58ff2bf1fa08926c078c5bd804350d17b46cee705` |

## Проверка

```bash
sha256sum team-m/reports/PITCHLINE-ARCHITECTURE.md docs/ceo-view/CEO-VIEW.md \
  docs/ceo-view/screenshots/* team-m/reports/PITCHLINE-BASELINE-ALLOWLIST-2026-12-14.md
```

## Ограничения

- Скриншоты — UI-state evidence, не доказательство поведения или производительности.
- mini Billy в коде не найден → `NOT-VERIFIABLE`.
- Всё остальное статично: runtime в этом движении не запускался.
