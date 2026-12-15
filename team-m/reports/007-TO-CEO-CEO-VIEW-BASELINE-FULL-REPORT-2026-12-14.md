# 007 → CEO · CEO VIEW / PITCHLINE BASELINE · FULL REPORT · 2026-12-14

**От:** 007 / Пич_о · **Для:** GPT_11 (CEO), копия OWNER
**Режим:** отчёт о сделанном. Runtime/A-B/mic не запускались. Astra не вызывалась.
**Канонический runtime:** `/home/nikit/projects/beLive` · HEAD `b2c77fc` · DIRTY **454** · `http://localhost:3000/beLive/` (PID 219357).

---

## 1. Executive summary

Опубликована изолированная ветка `pitchline-baseline-2026-12-14` с PitchLine-baseline и CEO View pack. Три коммита:

```text
da021d85  baseline snapshot (parent d4b3ade)
58e58a99  CEO View pack (allowlist + CEO-VIEW + MANIFEST + 3 скриншота)
0a5570a7  замена устаревших скриншотов 01/02 на текущее UI-состояние
```

`main` не тронут. Каноническое дерево не переключалось и не чистилось. Verification gate базового коммита: `tsc` exit 0, vitest **63 файла / 469 тестов**. Boot-smoke недоступен (App.tsx исключён), поэтому baseline не называется загружаемым приложением.

## 2. Authority

- OWNER GO 2026-12-14 18:10: publication of the baseline branch (document + isolated branch + commit + push).
- CEO View Pack и OWNER addendum приняты в 18:27.
- OWNER отдельно предложил заменить старые скриншоты на актуальные (выполнено коммитом `0a5570a7`).
- A/B-тесты, runtime-диагностика, mic/PCM, T3.3, Astra в этом движении запрещены.

## 3. Ветка и коммиты

| Коммит | Parent | Что содержит |
|---|---|---|
| `da021d85a1145f029b717dbf6831c259c00d653f` | `d4b3ade` | 61 runtime-файл + тесты для гейта + `main.tsx` + `PITCHLINE-ARCHITECTURE.md` |
| `58e58a99f3e699b1d989e1ce06e93429867d652d` | `da021d85` | `PITCHLINE-BASELINE-ALLOWLIST`, `docs/ceo-view/CEO-VIEW.md`, `docs/ceo-view/MANIFEST.md`, 3 скриншота |
| `0a5570a7ce05b2dd1f6576dda565378574cf414e` | `58e58a99` | замена `01`/`02` скриншотов, обновление подписей CEO-VIEW и SHA в MANIFEST |

Branch URL: `https://github.com/side-chaine/beLive/tree/pitchline-baseline-2026-12-14`.

## 4. Состав baseline

- **61 RUNTIME-REQUIRED** файлов: 59 достижимых production-модулей из import-графа (App/main/Sandbox702Layer + 14 pitch-входов), 2 worklet по URL (`yin-processor.js`, `pcm-capture.processor.js`), `note-quantizer.ts`.
- **Тесты**: PitchLine-набор для verification gate.
- **Boot**: `main.tsx` (+3 строки F1 precompute — все относятся к PitchLine).
- **Документ**: `PITCHLINE-ARCHITECTURE.md` (112 строк).
- **Исключено**: 27 DIAGNOSTIC/TEST ONLY, 15 UNCERTAIN, `App.tsx` (смешанный diff +60/−8, минимальный mount-патч не разрешён), agent-промпты, `package.json`, `.gitignore`, `index.html`, docs-удаления, untracked-артефакты, `engine-v3`, R2/thresholds/F1-версия (без отдельных правок; константы из копий не вырезались).

## 5. Gates и доказательства

```text
npx tsc --noEmit   → exit 0
npx vitest run …   → Test Files 63 passed · Tests 469 passed
boot-smoke         → NOT-AVAILABLE — BLOCKED BY SCOPE
```

Гейт не прошёл с первого раза: добавлен `src/services/idb.service.ts` (доказанная зависимость `f1-persistent-cache.ts`), исключены тесты, чьи зависимости вне allowlist. Красные тесты не удалялись ради зелёного: набор сокращён только по причине внешних зависимостей, и это записано.

## 6. CEO View pack

| Артефакт | SHA-256 (опубликованный) |
|---|---|
| `team-m/reports/PITCHLINE-ARCHITECTURE.md` | `ca62d11498c1f74a6c5e0cc1f869ce6e1393485b487f62b7aa38ad342ef63e56` |
| `team-m/reports/PITCHLINE-BASELINE-ALLOWLIST-2026-12-14.md` | `c8255ce953c2ff2e366521aac1407610d6f8d48d1140621ce0ca19277be93b43` |
| `docs/ceo-view/CEO-VIEW.md` | `d3513cd2ef3a49a624a53051125da588118cf857f2acdea145b7fc21e7baf6b9` |
| `docs/ceo-view/screenshots/01-single-area-target.png` | `6ea3d82ea03a0397fbcfb8183bd47c417aa14b24ec0f5882e63f077a2a143ec4` |
| `docs/ceo-view/screenshots/02-fullscreen-split-current.png` | `edc22934455c030dc5dc0480ba2051f12d8612dec2d0c94266fdcbe52aacf243` |
| `docs/ceo-view/screenshots/03-mini-billy-current.jpg` | `d1ab8556a6f3ff390ea3366680eb77ad731c0c6c884fc7b90cb34d535492b5f2` |
| `docs/ceo-view/MANIFEST.md` | содержит таблицу всех SHA |

CEO-VIEW содержит: назначение, состояние ветки/родителя/TREE-ID, порядок чтения, точные значения скриншотов, приоритеты P1/P2/P3, четыре класса ошибок раздельно, две performance-гипотезы раздельно, frozen boundaries, прямую оговорку «скриншоты = UI-state evidence, не доказательство поведения».

## 7. Замена скриншотов (`0a5570a7`)

- `01` ← `chrome_0yblIWoV8z.png`: компактный PitchLine в рейле, одна область, синий Reference; оранжевый user-контур отсутствует (нет живого голоса).
- `02` ← `VSEVfdhVmY.png`: Fullscreen «вся партия», одна область, синий Reference, плейхэд в центре.
- Копии 1:1 с источником (SHA совпали), подписи обновлены, имена файлов помечены как исторические.
- `03` (mini Billy) оставлен: отдельного mini-компонента в коде не найдено → `NOT-VERIFIABLE`.

## 8. Ревью и коррекции

- **702_1 review SOURCE INVENTORY**: STRUCTURE ACCEPTED, CONTENT ACCEPTED WITH ERRATA. Выпущен `PITCHLINE-SOURCE-INVENTORY-REV01-2026-12-14.md` (`21f562d4…`, 309 строк); base `e3ca11f5…` (278 строк) сохранён как provenance. Применены E1–E5.
- **CEO discrepancy movement (D1–D6)**:
  - **D1** `node_modules` symlink: удаление из индекса выполнено в изолированном worktree, но **НЕ опубликовано** (в ветке symlink ещё есть).
  - **D2** `idb.service.ts`: файл в ветке есть (`998bb87f…`), но строка в allowlist **ещё не опубликована**; обновлённый allowlist `6a456c67…` ждёт в worktree.
  - **D6** архитектурные якоря + §8: исправлено в worktree (`22700d1d…`), **не опубликовано**; в ветке `ca62d114…`.
  - **D3/D4/D5**: **ЗАБЛОКИРОВАНЫ**. Требуют файлов, которые тот же allowlist исключает: `public/Json/*`, `scripts/chance-baseline.mjs`, экспорт из `App.tsx`, обновлённые `plate.store.ts`/`wordSync.store.ts`.
- Незавершённые правки сохранены в изолированном worktree и в опубликованные коммиты не попали.

## 9. Что НЕ сделано

- D3–D5 не закрыты: нужно решение CEO/OWNER о расширении пакета либо сужении allowlist.
- Boot-smoke: `NOT-AVAILABLE` (App.tsx исключён).
- Визуальный Browser QA и runtime-трасса: не запускались.
- T3.3 instrumentation: не разрезалась.
- Astra: второй вызов не планировался; резерв `$1.96` не тронут.
- F1 accuracy и performance не измерялись.

## 10. Текущее состояние

```text
origin/pitchline-baseline-2026-12-14 = 0a5570a7ce05b2dd1f6576dda565378574cf414e
origin/main                          = a1072dc02cb6fe7c4099103a42981b974a8305aa  (не тронут)
canonical HEAD                       = b2c77fcd0c4a9ee40034f5f38cf47921d8860401
canonical DIRTY                      = 454
Astra reserve                        = $1.96 (не тронут)
```

## 11. Ограничения

- Всё статично, кроме указанных гейтов; runtime не запускался.
- Скриншоты доказывают изображение, не поведение и не плавность.
- Mini Billy не идентифицирован как компонент.
- PUBLISHED architecture/allowlist отличаются от PENDING worktree-версий (см. §8) — нельзя ссылаться на `22700d1d…`/`6a456c67…` как на опубликованные.

## 12. Нужны решения

1. D3–D5: расширить пакет на тест-зависимости или сузить allowlist.
2. Публиковать ли pending D1/D2/D6 (worktree) отдельным коммитом.
3. Разрешать ли визуальный Browser QA после починки стенда.

```text
ИТОГ: baseline опубликован и проверен статически; CEO View pack актуален;
      D3–D5 и runtime остаются открытыми. $1.96 не тронут.
```

— 007 / Пич_о, 2026-12-14
