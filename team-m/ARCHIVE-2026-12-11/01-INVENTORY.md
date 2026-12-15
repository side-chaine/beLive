# 🗄 ИНВЕНТАРЬ РЕПОЗИТОРИЯ · срез 11.12.2026

**Ветка:** pitch-solutions-2026-12-10 · HEAD 93abfd9 · автор последнего коммита Никита Черемисинов.
**Правило:** каждая цифра снята командой; путь указан у каждого класса.

---

## 1. Масштаб

| Метрика | Значение |
|---|---:|
| Продакшн-код `src/` | **106 321 строка · 607 файлов** |
| Тесты `src/` | **27 980 строк · 197 файлов** |
| `docs/architecture/` | **57 файлов** (39 доков + README + 17 ADR) |
| `team-m/` | **1 255 md-файлов** (реестр, паки, зоны, брифинги) |
| Git-трекается | **1 482 файла** |
| Рабочее дерево | **432 изменения**: 178 удалений · 67 правок · 188 новых |
| JS boundary shells | `js/` + `src/js/` — **1 975 строк** (monitor-mix 1 224 · track-catalog 319 · marker-manager 83 · lyrics-display 55 · прочее) |

### Вес по каталогам `src/` (прод-код, строки)

```
24 750  components/        111 файлов     7 125  blocks/           46
21 117  sandbox702/        128 файлов     6 394  takes/            25
17 108  services/           54 файла      6 303  stores/           53
10 267  audio/              62 файла      4 944  sync/             35
 4 759  catalog/            27 файлов     3 770  exercises/        28
 3 119  slot-matrix/        11 файлов     2 953  foundation/       33
 2 602  utils/              23 файла      1 693  hooks/            12
```

### Внутри `audio/`
```
7 554  engine-v3/   28 прод-модулей
2 310  pitch/       12
   35  core/        1 (audioContext.ts)
```

---

## 2. Доковая система

**`docs/architecture/` = 57 файлов.** Индекс `README.md` сверен машинно (сам док это декларирует): 48 живых ✅, 9 исторических 🕰️, 30 битых относительных ссылок (28 в ADR намеренно, 2 в живых доках: `n-stem-architecture.md` → `track-load-optimization-dec-01-02.md`, `practice-experience-layer.md` → `quest-scenario-system.md`).

**Док-корни, не вошедшие в architecture:**
- `team-m/` — 1 255 md: реестр, паки Центра, зоны, брифинги, отчёты.
- `SPEC/` — 1 файл (`HANDOFF-CEO_1-2026-09-17-1100.md`).
- `docs/agents/`, `docs/agents-hub/`, `docs/sync/`, `docs/archive/` — остатки после ужатия дерева.
- ⚠️ **178 доков удалены на диске, но живы в HEAD** (`git status D`): `docs/audit/`, `docs/modernization/`, `docs/auto-lyrics/`, `docs/governance/`… Дерево не зафиксировано: либо это намеренное ужатие, либо потеря. До любой чистки — разобрать.

---

## 3. Метрики «современности стека» (src, без тестов и .d.ts)

| Паттерн | Вхождений | Класс |
|---|---:|---|
| `window as any` | **402** | legacy boundary |
| `__belive` | 120 | глобальный контракт |
| `as any` | **568** | типовой долг |
| `: any` | 207 | типовой долг |
| `console.*` | **732** | обсервабилити (ADR-0007) |
| `setTimeout` | 168 | тайминги рядом с аудио |
| `localStorage` | 85 | персистентность мимо IDB |
| `document.dispatchEvent` | 47 | событийный контракт |
| `window.dispatchEvent` | 13 | событийный контракт |
| `legacy` | 258 | легаси-зона |
| `frozen` / `FROZEN` | 47 / 28 | исторические метки |
| `deprecated` | 18 | API-долг |
| `eslint-disable` | 15 | подавления |
| `@ts-expect-error` / `@ts-ignore` | 4 / 2 | подавления |
| `TODO` | 8 | маркеры |
| `FIXME` / `HACK` | 0 / 0 | — |

**Топ файлов по `any`-утечкам:** `boot/legacyHost.ts` 57 · `components/TrackInfoBoard/ai-tools.ts` 28 · `services/track.loader.ts` 26 · `services/auto-lyrics.service.ts` 26 · `boot/aetherBoot.ts` 26 · `services/upload.service.ts` 23 · `sync/components/SyncEditorPanel.tsx` 22 · `services/lyrics.service.ts` 22.

> Эти 22 файла дают ~40 % всего типового долга. Точечная работа по ним = максимальный эффект.

---

## 4. Инвентарь сирот (машинный скан импортов)

**Метод:** по всем 607 прод-файлам собран граф `import` / `export-from` / dynamic `import()` / `new URL(...)`. Сирота = нет ни одного импортёра. Не считаются: `main.tsx`, `App.tsx`, ambient `.d.ts`, test-setup.

**Итог переписи 607 файлов (`19-FILE-CENSUS.tsv`): 47 без импортёра.** Из них вычитаем `main.tsx` (точка входа), `test/setup.ts` (конфиг vitest) и 6 ambient `.d.ts` → **39 реальных сирот**. Сгруппированы:

| Группа | Файлы | Строк |
|---|---|---:|
| **Лаборатория питча** (ref-boundary-evidence, note-score, miss-decomposition, boundary-following, loopback-calibration, ref-period-probe, decision-gate, spectral-curvature, graph-components, LatencyModel, pass-digest) | 11 | ~1 348 |
| **Лаборатория PitchLine** (r2, operators, matchNotes, hopCost, editSet, bth-probe-fixture) | 6 | ~1 035 |
| **C36-остатки** (legacy, learned-splits, hungarian, metrics, corpus/run-corpus, corpus/run-near-theta) | 6 | ~560 |
| **Каталог/фид** (CatalogBillyChat, TrackScroll, EventList, HeroStack) | 4 | ~291 |
| **Слот-матрица** (compute-slot-canvas, compute-slot-groups) | 2 | 407 |
| **Пробники/превью** (oct-probe, a8-probe, roll-preview) | 3 | 560 |
| **Прочее** (storage, line-link, artist-title, layer2-report-emitter, clock-scheduler.worker, block-editor-events, RecipeCardPopover) | 7 | ~300 |

⚠️ Сирота ≠ мусор: часть может грузиться через `window.*`, `import.meta.glob`, HTML-страницы стендов (`sandbox-702.html`, `a8-probe.html`). Каждый кандидат перед удалением проверяется вручную. Но 52 сироты из 607 (8.6 %) — это большой запас для чистки.

---

## 5. Дубли и однотипные контракты (первые замеры)

- `median()` — ≥8 независимых копий.
- `q()`-квантиль — ≥5 копий.
- `c1Need()` — 3 дословные копии.
- `deriveDipDepth()` — 2 копии с РАЗНЫМ поведением на `q90C == 0`.
- YIN/CMND — 3 реализации.
- Frame-подобные контракты — ≥8.
- `hzOf()` — 3.
- Goertzel/energyAt — 2.

---

## 6. Ветка и состояние

- Ветка `pitch-solutions-2026-12-10` ушла вперёд main на серию pitch-коммитов (F1 v2, гармоническая октавная проверка, R2-харнесс).
- Незакоммиченные изменения: 432, из них 178 удалений доков.
- `REPO-STATE.md` авто-генерирован и в дереве (10.12 20:11 UTC).
