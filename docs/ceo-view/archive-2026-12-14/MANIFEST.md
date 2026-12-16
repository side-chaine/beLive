# MANIFEST · ceo-view · 2026-12-16 01:14 MSK

- **Ветка:** `ceo-view` · seed `pitchline-baseline-2026-12-14` (`0a5570a`)
- **Снапшот канона** `/home/nikit/projects/beLive`: HEAD `e0476d6`, DIRTY `459` (ветка `pitch-solutions-2026-12-10`), `origin/main` `2206273caf3a`
- **Собран:** 007Git (ворота пуша) через temp index — канон не изменён (индекс/рабочее дерево не тронуты).
- **Standing GO OWNER** на обновления, пока работаем с CEO (решение 007 от 2026-12-16, `team-m/reports/007-OWNER-DECISIONS-2026-12-16.md` §7).

```text
TREE-ID:
  path: /home/nikit/projects/beLive
  HEAD: e0476d6
  dirty: 459
  branch: pitch-solutions-2026-12-10
  origin/main: 2206273caf3aea8e10beb864e008b6c29aecf48f
```

## Артефакты

| Артефакт | SHA-256 | Размер |
|---|---|---|
| `docs/ceo-view/CEO-VIEW.md` | `f818420d2190150f141bc94e208dcb68a418b4e83b190e38189105f3583edfe0` | 2 618 B |
| `team-m/ceo/CEO-VIEW.md` (stateSha) | `429902963037788b753634877a9b5757e40243f72e2f4fcc233fa2df8ffda195` | 11 923 B |
| `team-m/ceo/CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16.zip` — пакет v3 (артефакт; в ветку не включён, содержимое — каталогом) | `cff8a8db417269bee1ffbeca06bd862a239f3d9b9508ede87d891ec30ff35c4c` | 4 471 379 B · 1003 файла |
| `team-m/ceo/CEO-DELTA-2026-12-16-0110.md` (дельта) | `5ab7134308d125eb153569a96d7adb30778355ed8f0ccfd055231814cc408e2a` | 4 916 B |
| `docs/ceo-view/screenshots/01-single-area-target.png` | `6ea3d82ea03a0397fbcfb8183bd47c417aa14b24ec0f5882e63f077a2a143ec4` | 191 764 B |
| `docs/ceo-view/screenshots/02-fullscreen-split-current.png` | `edc22934455c030dc5dc0480ba2051f12d8612dec2d0c94266fdcbe52aacf243` | 1 483 748 B |
| `docs/ceo-view/screenshots/03-mini-billy-current.jpg` | `d1ab8556a6f3ff390ea3366680eb77ad731c0c6c884fc7b90cb34d535492b5f2` | 159 038 B |

## Правило обновления

1. CEO-MIRROR (read-only) находит обновление и даёт сигнал: «mirror: что изменилось · файлы · когда».
2. 007Git собирает снапшот через temp index (`GIT_INDEX_FILE`), обновляет `docs/ceo-view/CEO-VIEW.md` + `MANIFEST.md`, пушит только `ceo-view` (маркер pre-push, журнал в `team-m/decisions.log` канона).
3. `ceo-view` никогда не мержится в `main`.
