# GRAPHIFY · EVAL · PULSE / beLive · 2026-10-20

**Repo:** `Graphify-Labs/graphify` v0.9.92 (Apache-2.0, YC S26)  
**Package:** `graphifyy` (double-y), CLI `graphify`  
**Pilot:** `/tmp/graphify-pilot` — копия `pulse-harness/src`, code-only, без LLM/API  
**Verdict:** полезен как **offline code-intelligence scout**, не как runtime PULSE и не как замена Impeccable.

---

## 0. Что это

Graphify строит knowledge graph из кода/доков/PDF/медиа:

```text
graphify-out/
  graph.json       NetworkX node-link graph
  GRAPH_REPORT.md  god nodes / communities / paths
  graph.html       интерактивный граф
```

Ключевое:

- code → tree-sitter AST, **локально, без LLM**;
- docs/PDF/images/video → semantic pass через модель/API (только если настроено);
- нет embeddings/vector store — это граф, а не RAG;
- каждое ребро помечено `EXTRACTED` (явно в источнике) или `INFERRED` (выведено резолвом);
- query / path / explain / affected / god-nodes;
- 40 языков, TypeScript/TSX поддержан;
- `.gitignore`, `--exclude`, `.graphifyignore`;
- OpenCode support: `graphify install --platform opencode`.

---

## 1. Пилот на pulse-harness

Команда:

```bash
uvx --from graphifyy graphify extract .
```

Результат:

```text
found 54 code, 0 docs, 0 papers, 0 images
AST extraction on 54 code files...
532 nodes, 1219 edges, 15 communities
graph.json — 412 KB
```

Скорость: секунды, без API-ключа.  
CSS skipped:

```text
3 file(s) not classified: index.css, pulse-skin.css, skeleton.css
```

Проверки:

```bash
graphify explain "ReportCard"
# ReportCard() → src/panels/MessageRenderer.tsx:L50
# calls reportParts()/cleanMd(); caller TextMsg(); contains MessageRenderer.tsx

graphify path "ReportCard" "MessageRenderer"
# ReportCard() <--contains-- MessageRenderer.tsx --contains--> MessageRenderer()

graphify god-nodes
# useHarness 35 · useApp 26 · CenterStage() 20 · useMissionData() 19
# AgentNavigator() 19 · StepsPanel() 16 · useAgentLink() 15

graphify query "where is report card rendered..."
# BFS depth=2 → 215 nodes, truncated at 500-token budget
```

Вывод пилота: **symbol-level карта хорошая**, но query broad; для точности нужны `path/explain/affected`, а не свободный вопрос.

---

## 2. Чего Graphify НЕ делает

- **Не анализирует CSS** — `pulse-skin.css`, `skeleton.css` skipped. Отступы, типографику, сетку, цвета он не увидит.
- Не заменяет Impeccable: у Impeccable — browser/layout/detector; у Graphify — AST-граф символов.
- Не знает runtime-состояние, assignments, RUNS, ROADMAP, PULSE-дверь; это не mission registry.
- `INFERRED` edges — гипотезы; их нельзя выдавать за факт без `file:line`.
- Semantic pass по docs/PDF может уходить во внешнюю модель; для приватных доков это риск.

---

## 3. Где реально полезен

### 3.1 Для 007 / скаутов

Перед упаковкой контекста:

```bash
graphify explain "AudioEngineV2"
graphify path "upload.service.ts" "stem.store.ts"
graphify affected "CenterStage()" --depth 2
graphify query "what connects upload to stem order" --budget 2000
```

Даёт:
- callers/callees без grep;
- impact map перед правкой;
- cross-file path для B08 D1–D4 / upload×stem;
- god-nodes как карту архитектурных хабов.

### 3.2 Для big-codebase onboarding

Новый агент/человек получает `graph.html` + `GRAPH_REPORT.md` вместо чтения сотен файлов. Это дешевле, чем grep, но graph нужно обновлять.

### 3.3 Для PR/refactor

`affected` + `path` помогают оценить blast radius. Но только после проверки `INFERRED`-рёбер.

---

## 4. Где НЕ нужен

- **Визуальный рефактор PULSE** — CSS не парсится; используем Impeccable `layout`/`detect` и DOM-замеры.
- **Runtime PULSE** — не встраивать graph.html в панель; это отдельный scout-инструмент.
- **Замена `team-m`** — registry/roadmap/RUNS остаются SSOT.
- **Graphify Cloud** — пока нет: приватный код, стоимость, vendor lock; локального CLI достаточно.

---

## 5. Как использовать, если идём

### Вариант A — рекомендуемый: offline scout

1. Поставить **изолированно**, без глобального skill:
   ```bash
   uvx --from graphifyy==0.9.92 graphify --help
   ```
2. Собирать граф **не в боевом корне**, а в snapshot/worktree:
   - копия `src` + нужные docs;
   - `.graphifyignore`: `node_modules/`, `dist/`, `.git/`, `team-m/`, `raw/`, media;
   - code-only: не задавать API-ключи; docs semantic pass не запускать.
3. Хранить `graphify-out/` в `~/.cache/pulse/graphify/beLive/` или в gitignored `team-m/graphify/`; **не коммитить**.
4. Добавить `team-m/tools/graphify-scout.sh`:
   ```bash
   graphify explain "$1" --graph "$GRAPH"
   graphify path "$1" "$2" --graph "$GRAPH"
   graphify affected "$1" --depth 2 --graph "$GRAPH"
   ```
5. Правило для агентов: `EXTRACTED` — факт; `INFERRED` — гипотеза, проверять `file:line`.
6. Обновлять on-demand после крупных изменений, не на каждый коммит.

### Вариант B — OpenCode skill

`graphify install --platform opencode` + `/graphify .`  
Плюс: агент сам зовёт skill.  
Минус: hooks/instructions, конфликт с PULSE-ролями, лишний слой.  
**Не делать до пилота A.**

### Вариант C — Cloud

Не сейчас. Только после privacy/security review и если понадобится always-on cross-repo.

---

## 6. Нужно ли именно нам?

**Для визуала PULSE — нет.** CSS не индексируется, spacing не измеряет. Это работа Impeccable.

**Для кодовой разведки beLive — да, но как пилот.**  
beLive большой и грязный (164 dirty), B08/upload×stem —跨-file; Graphify может дать быстрый `path/affected` и снизить grep-контекст. Но graph должен строиться из snapshot и обновляться, иначе он врёт.

**Критерий продолжения:**
- 007 использует `explain/path/affected` минимум в 2 реальных задачах;
- graph свежий (обновлён после изменений);
- findings проверяются `file:line`;
- build < 2–3 мин на beLive `src`;
- не тянет docs/PDF в облако.

Если после 2 задач агенту всё равно проще grep — **не внедрять**.

---

## 7. Одна фраза

**Graphify — хороший компас по символам и зависимостям, но не линейка для отступов. Для PULSE visual оставляем Impeccable; Graphify берём только как offline scout для кода, с проверкой `INFERRED` и без Cloud.**
