# BRANCHES FOR CEO — INVENTORY & PROPOSAL · 2026-12-16 (007Git)

- **GO/режим:** OWNER через 007, ~01:00 MSK: «нужно убрать какие-то ветки, которые мы формировали для CEO! выбрать одну и пусть Mirror зеркалит в неё всё, что мы будем обновлять…» → **read-only инвентарь + предложение**. Ничего не удалено/не запушено.
- **Живой срез:** `origin/main` = `2206273caf3a` (2026-12-15 12:08Z), канон `pitch-solutions-2026-12-10` @ `e0476d6`, dirty **459** (178 D / 78 M / 203 ??) на 2026-12-16 ~01:0x MSK.
- **Метод:** `git log -1`, `git rev-list --left-right --count`, `git diff --shortstat/--name-only`, `git rev-parse ^{tree}`, `git ls-tree/show` по веткам (read-only).

---

## 1. Инвентарь веток-кандидатов «для CEO»

### 1.1 Основные кандидаты

| Ветка | SHA | Дата последнего коммита | Что содержит | Отличие от `main` (2206273) | Предложение |
|---|---|---|---|---|---|
| **`pitchline-baseline-2026-12-14`** (local + origin) | `0a5570a` | 2026-12-14 20:07 | CEO View pack: `docs/ceo-view/CEO-VIEW.md` + `MANIFEST.md` + 3 скриншота, `PITCHLINE-ARCHITECTURE.md`, allowlist; история: `da021d8 baseline(pitchline): isolated snapshot` → `58e58a9 complete CEO view pack` → `0a5570a replace stale screenshots` (родитель `d4b3ade`) | 49 ahead / 62 behind; diff 920 файлов, +57 189 / −81 039 | **Оставить как источник CEO-pack; имя датированное** → переехать в единую `ceo-view` (см. §2) |
| **`pitch-solutions-2026-12-10`** (local, HEAD канона) | `e0476d6` | 2026-12-15 08:53 | `_h`-снимок 007/Пич_о: Phase 3a GO + golden F1-F3 + contract rev3.3 → handoff | 51 ahead / 62 behind; diff 896 файлов, +54 913 / −81 035 | **Оставить как рабочую ветку канона** (не CEO-витрину); публикацию держать в `ceo-view` |
| **`origin/pitch-solutions-2026-12-10`** | `d4b3ade` | 2026-12-12 23:22 | «pitch: publish current engine snapshot for CEO review» — прошлая публикация для CEO | 46 ahead / 62 behind; diff 896 файлов, +54 891 / −81 035; от локальной `e0476d6` отличается 1 файлом (+54/−76) | После переезда публикации в `ceo-view` — **кандидат на удаление** (бэкап уже есть) |
| **`origin/review/pitchline-billy-gpt11-gwen5`** | `02bef8d` | 2026-12-06 00:48 | Review/handoff-доки для ревью GPT11/Gwen5 (`docs(review): refresh handoff for Gwen6 prep`, GO-01 clock analysis, CEO feedback v1/v2) | 8 ahead / 4 behind; diff 385 файлов, +82 202 / −157 | **Архивировать тегом** (уникальные 8 коммитов) → удалить по GO; не CEO-витрина |
| **`origin/backup-working`** | `c167359` | 2025-12-02 | Древний backup (rename Index.html) | 1 ahead / 1320 behind; 1 файл | **Удалить по GO** (мусор годичной давности) |
| **`origin/backup/win-V3-finish_2-2026-08-23`** | `446aed0` | 2026-08-28 | Windows backup V3 | **0 ahead / 775 behind** (полностью влит в main) | **Удалить по GO** (содержимое уже в main) |

### 1.2 Прочие давно висящие (не CEO, для полноты)

| Ветка | SHA | Дата | Ahead/Behind | Предложение |
|---|---|---|---|---|
| `origin/s-vibe-code` | `2c2893a` | 2026-06-26 | 2/1050 | Архив/удаление по GO |
| `origin/starbase-phase-1-2026-07-16` | `276edc8` | 2026-07-16 | 1/980 | Архив/удаление по GO |
| `origin/708/trackmap-loop-drag` | `c328445` | 2026-11-08 | 2/182 | Архив (WIP 708) |
| `origin/fix/stem-oth-only` | `a8d094b` | 2026-06-26 | 3/1048 | Архив/удаление по GO |
| `805/frozen-guard-v3` · `fix/remove-guard-test-comments` | `fe9b932` · `e82e865` | 2026-11-10 | по 1 ahead | Разобрать с 805-ниткой |
| 14 dependabot | 2026-05-20 | по 1 ahead | Закрыть PR (OWNER UI) |

### 1.3 Сравнение троих «CEO-подобных»

- `pitchline-baseline` **vs** `pitch-solutions` (local): всего **50 файлов** различаются — `src/components` 26, `src/sandbox702` 10, `docs/ceo-view` 5, `team-m/reports` 2, `src/stores` 2, `src/services` 1, `src/audio` 1, `src/main.tsx` 1, `team-m/HANDOFFS` 1, `node_modules/` 1. Т.е. baseline = почти та же кодовая база + CEO-pack + правка скриншотов.
- Деревья (tree SHA) у всех разные: baseline `6b90a76f0d`, pitch-solutions `0b313c3dde`, origin/pitch-solutions `7673dcf94a`, review `54e7ceddea`.
- CEO View pack (по `CEO-VIEW.md`/`MANIFEST.md`): точка входа, TREE-ID, порядок чтения, скриншоты 01–03, `PITCHLINE-ARCHITECTURE.md` (SHA `ca62d114…`), allowlist. Это **ручная витрина**, а не зеркало кода.

---

## 2. Предложение: одна каноническая ветка + механизм зеркалирования

### 2.1 Рекомендация

**Одна ветка: `ceo-view`** (без даты, постоянное имя), создаётся от `pitchline-baseline-2026-12-14` (`0a5570a`), в неё переносится CEO-pack (`docs/ceo-view/**`) и все последующие обновления. Датированные ветки после переноса удаляются по GO.

Почему не оставляю `pitchline-baseline-2026-12-14` канонической: дата в имени устаревает при каждом обновлении; `pitch-solutions` — рабочая ветка канона с WIP, её нельзя делать витриной CEO.

### 2.2 Механизм зеркала

```
CEO-MIRROR (read-only)
   │  находит обновление (код/доки/скриншоты) и даёт сигнал списком:
   │  «mirror: <что изменилось> · <файлы> · <когда>»
   ▼
007Git (единственные ворота)
   1) GO OWNER (standing GO на обновления ceo-view допустим, но первый push — по слову)
   2) сборка снапшота БЕЗ ТРОГАНИЯ канона (temp index):
        export GIT_INDEX_FILE=/tmp/ceo-view-index
        git read-tree ceo-view
        git add -A -- src docs scripts tools public/Json package.json ...   # без .tmp-*, mp4/raw/parquet, node_modules
        tree=$(git write-tree)
        commit=$(git commit-tree "$tree" -p ceo-view -m "ceo-view snapshot YYYY-MM-DD HH:MM MSK")
        git update-ref refs/heads/ceo-view "$commit"
   3) pregate (typecheck/lint/asany/test/verify:ci/build) в чистом worktree ceo-view
   4) push ТОЛЬКО ветки ceo-view (не main), маркер /tmp/belive-push-ok/<sha>
   5) журнал: team-m/reports/007git/ + decisions.log в каноне
```

- Реальный индекс и рабочее дерево канона (`GIT_INDEX_FILE` подменён) **не меняются**.
- `ceo-view` никогда не мержится в `main`; `main` остаётся единственным источником истины.
- CEO-MIRROR не коммитит и не пушит (read-only): он даёт сигнал/список и проверяет результат.
- Что брать в снапшот: весь tracked-код + untracked из `src/`, `docs/`, `scripts/`, `tools/`, `public/Json`; **исключить** `.tmp-*`, медиа (mp4/jpg/raw/parquet), `node_modules`, `stems/`, `Metallica/`, `inbox/` — иначе ветка распухнет на ~1 ГБ.
- CEO-pack (`docs/ceo-view/CEO-VIEW.md` + MANIFEST) обновляется каждым снапшотом: TREE-ID, HEAD, dirty, SHA ключевых файлов (как сейчас в baseline).

### 2.3 Что нужно от OWNER

1. **Согласовать имя** `ceo-view` (или другое) и standing GO на её обновление.
2. **Список на удаление** (после бэкап-тега): `origin/review/pitchline-billy-gpt11-gwen5`, `origin/backup-working`, `origin/backup/win-V3-finish_2-2026-08-23`, `origin/pitch-solutions-2026-12-10`, `pitchline-baseline-2026-12-14` (после seed), `origin/s-vibe-code`, `origin/starbase-phase-1-2026-07-16`, `origin/708/trackmap-loop-drag`, `origin/fix/stem-oth-only` — по каждой да/нет.
3. **Что включать в снапшот** (полный код vs код+доки; untracked `src/**` да/нет).
4. **Кто и когда инициирует первый снапшот** (сейчас канон dirty 459).

---

## 3. N-9 backup: статус расхождения

**Факты (без правок бэкапа):**
- `sha256sum -c SHA256SUMS` → 3 FAILED:
  | Файл | SHA в SHA256SUMS (15:52) | SHA сейчас | mtime сейчас | размер сейчас |
  |---|---|---|---|---|
  | `worktree-dirty.txt` | `d93e6d3c…745f7` | `903ccbc0…11c9a7` | 2026-12-15 22:27:16 | 27 398 B (было 34 368 B) |
  | `worktree-patches/home__nikit__projects__beLive.patch` | `6fc82091…683b4889` | `da293ebe…94adf9` | 2026-12-15 22:26:42 | 28 160 417 B (было 28 148 703 B) |
  | `worktree-untracked/home__nikit__projects__beLive.untracked.tgz` | `731d1d0a…33e3d11` | `6a609043…62fa2b` | 2026-12-15 22:27:11 | 845 275 136 B |
- Остальные файлы бэкапа SHA прошли (в т.ч. `bundle.bundle` — точка отката цела). Многие `worktree-patches/*` тоже имеют mtime 22:26–22:27, но байт-в-байт совпадают с исходными.
- Текущий `…beLive.untracked.tgz` проходит `tar -tzf` (не повреждён). Строка в новом `worktree-dirty.txt` для канона: `dirty=458 (M=78 ??=203 D=178)` — сумма 459: это снова off-by-one `printf '%s'` без `\n`, тот же счётный баг, что я исправил в Phase 1.
- Между 15:52 и 22:26 канон изменился: +1 M (`src/sandbox702/pitch/PitchEngineV2Adapter.ts`) → 459; untracked тоже менялся.

**Вывод:** в 22:26–22:27 кто-то (похоже, ещё один прогон той же процедуры бэкапа из другой сессии/N-9) **перезаписал** canon-производные файлы более новым снимком. Это не порча: бандл и прочие файлы целы, новый tgz валиден. Но `SHA256SUMS` от 15:52 теперь не соответствует 3 файлам.

**Предлагаю (без правок сейчас):**
1. Считать состояние 22:27 актуальным снимком канона (он новее моего 15:52) и **после GO OWNER** перегенерировать `SHA256SUMS` с audit-строкой (что/когда/почему изменилось).
2. Ввести правило: **бэкап write-once** — каждый прогон пишет в новую папку с timestamp (`/home/nikit/belive-backups/<YYYY-MM-DD-HHMM>/`), старые не перезаписываются.
3. Старый `SHA256SUMS` сохранить как историческое доказательство состояния 15:52 (не удалять).
4. Не трогать бэкап до ГО; при желании могу снять копию текущих 3 файлов с их новыми SHA в отдельную папку `2026-12-15-2227-snapshot/` (тоже запись → нужен GO).

---

## 4. Сводка на решение OWNER

| # | Вопрос | Рекомендация 007Git |
|---|---|---|
| 1 | Имя единой CEO-ветки | `ceo-view` (от `pitchline-baseline-2026-12-14`) |
| 2 | Standing GO на зеркалирование | да, но первый push — по слову |
| 3 | Удалить `review/pitchline-billy-gpt11-gwen5` | архив-тег → да |
| 4 | Удалить `backup-working` | да |
| 5 | Удалить `backup/win-V3-finish_2-2026-08-23` | да (0 ahead, в main) |
| 6 | Удалить `origin/pitch-solutions-2026-12-10` | после seed `ceo-view` |
| 7 | Удалить `pitchline-baseline-2026-12-14` | после seed `ceo-view` |
| 8 | s-vibe-code / starbase / 708-trackmap / fix-stem-oth-only | архив → да |
| 9 | Что включать в снапшот | tracked-код + untracked `src/docs/scripts/tools`, без медиа/.tmp |
| 10 | SHA256SUMS бэкапа | перегенерировать после GO |

## 5. Не установлено

- Кто именно запускал бэкап в 22:26–22:27 (в этой сессии этого не было; запускался ли N-9 другой сессией — не проверено).
- Точное содержимое 15:52-версий 3 перезаписанных файлов (есть только их SHA256 в старом SHA256SUMS).
