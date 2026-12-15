# CLEANUP · 006 Guided Mechanics artifacts

**Политика:** mirror = disposable, repo = durable evidence. Удаление только по слову OWNER; автоочистка разрешена только зеркалу.

## Пути

```text
MIRROR (Windows-local, hot)   /mnt/c/Users/nikit/beLive-bridge/board/006-guided/
REPO   (durable evidence)     /home/nikit/projects/beLive/team-m/reports/006-GUIDED-MECHANICS-2026-12-12/
ARCHIVE                       team-m/reports/archive/
```

## Правила

1. **Мусор** = любой файл, которого нет в `INDEX.md`. Всё, что создаётся, проходит через INDEX.
2. **Зеркало** живёт только текущую сессию. Очистка — полная, без архива (durable уже в репо).
3. **Репо** хранится до финального `MECHANICS-CHECKLIST-FINAL.md` и приёмки OWNER. После приёмки — архив.
4. **Failed-артефакты не удаляются** до завершения задачи.
5. **Cap:** папка > 100 MB или > 200 файлов → STOP, решение OWNER.
6. Никакого удаления «на глаз»: сначала INDEX, потом удаление.

## Команды

```bash
# очистить зеркало (disposable copy)
rm -rf /mnt/c/Users/nikit/beLive-bridge/board/006-guided/*

# заархивировать сессию после приёмки OWNER
mkdir -p /home/nikit/projects/beLive/team-m/reports/archive
tar -czf /home/nikit/projects/beLive/team-m/reports/archive/006-GUIDED-MECHANICS-2026-12-12.tar.gz \
  -C /home/nikit/projects/beLive/team-m/reports 006-GUIDED-MECHANICS-2026-12-12

# размер / счётчик перед решением
du -sh /home/nikit/projects/beLive/team-m/reports/006-GUIDED-MECHANICS-2026-12-12
find /home/nikit/projects/beLive/team-m/reports/006-GUIDED-MECHANICS-2026-12-12 -type f | wc -l
```
