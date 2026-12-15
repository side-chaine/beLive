# CANONICAL RUNTIME BASELINE · 2026-12-14

**Назначение:** зафиксировать, какое дерево кода и какие агентские промпты являются единственным каноном для цепочки 001→002→009, и исключить аудит «не того кода».
**Режим:** READ-ONLY. Ничего не откатывалось, не удалялось, не коммитилось. `revert/reset/stash` запрещены: в дереве живут принятые C-01…C-06.
**Проверено:** 007, 2026-12-14.

---

## 1. Канонический runtime (единственный)

| Поле | Значение |
|---|---|
| Путь | `/home/nikit/projects/beLive` (WSL) |
| Ветка | `pitch-solutions-2026-12-10` |
| HEAD | `b2c77fcd0c4a9ee40034f5f38cf47921d8860401` (`b2c77fc`, 2026-12-14 00:00:35 +0300) |
| DIRTY | **453** записи `git status --porcelain` |
| Dev-сервер | `http://localhost:3000/beLive/`, HTTP 200 |
| Процесс сервера | PID **219357** · `node /home/nikit/projects/beLive/node_modules/.bin/vite --port 3000 --strictPort` · cwd `/home/nikit/projects/beLive` |
| Роль | **единственная прогоняемая конфигурация** для этой цепочки |

Причина: субагенты запускаются из этой сессии, их cwd = `/home/nikit/projects/beLive`, поэтому они читают именно это рабочее дерево (HEAD + 453 незакоммиченных изменения), а не коммит и не другую копию.

## 2. Канонические агентские промпты

Все лежат в каноническом дереве, все dirty относительно HEAD:

| Агент | Файл | Модель сейчас | Модель в HEAD | SHA-256 рабочего файла |
|---|---|---|---|---|
| 001 | `.opencode/agent/001.md` | `opencode-go/qwen4-max` | `b-ai/qwen3.8-flash` | `f9c806b752aff3e3290c61a9936d406a5d492d0635f3c7becb4b2eef8978d716` |
| 002 | `.opencode/agent/002.md` | `opencode-go/qwen4-max` | `b-ai/qwen3.8-flash` | `491eb33a33d532ca3ecf918448a81893f199597b1490364794a95885bccec2e3` |
| 007 | `.opencode/agent/007.md` | `opencode-go/subq-savant-1.4-free` | `atria/Atria-Dawn-Preview` | `0684511ad1fa6e3a6fc5832d19af7a153a2b0a24abbf57c74e2e884c462462f4` |
| 009 | `.opencode/agent/009.md` | `openai/gpt-6.3-astra` | `b-ai/qwen3.8-flash` | `6fb7eca47960c1c34005b5537b787ac0ad32debce70009be51e1e1e2c774ac7d` |

**Вывод:** «актуальный и проработанный промпт» = файлы рабочего дерева, не версии из HEAD. HEAD-версии устарели по моделям.

## 3. Ключевые файлы канона (отпечаток)

```text
src/components/pitchviz/PitchCanvas.tsx   02c643f987188c4f54492db6b2e8bb1122680fd1c34479ae8c2959840fc1691e
src/components/RehearsalRail.tsx           3a16af09c332e41359d8b98c59844dfbd29f1bc85632cf7faaa4002676a2cd05
src/sandbox702/pitch/pitchviz.ts          60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf
src/sandbox702/pitch/config.ts            2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162
```

## 4. НЕканонические копии (перечислены, не удаляются)

| Копия | HEAD | Ветка | Статус |
|---|---|---|---|
| `C:\Users\nikit\OneDrive\Документы\BeLive` (Windows) | `9cc70245a` | `feat/welcome-splash-video` | **НЕ канон**: другая ветка/сборка; 702_1 упоминал её как «Windows 9cc70245» |
| `C:\Users\nikit\beLive-main` | `e0c93db` | `fix/j8-mobile-fallback` | НЕ канон |
| `C:\Users\nikit\beLive-bridge\tmp\beLive-src` | `5cb1091` | `main` | НЕ канон (копия в мосту) |
| WSL worktree `.codebuddy/worktrees/bg-9b78a4fa` | `1b63ead` | `worktree-bg-9b78a4fa` | НЕ канон |
| WSL worktree `tmp/wt-906-lrc` | `d15aaa2` | `906/lrc-name-split` | НЕ канон |
| Прочие WSL worktree (mp01-baseline, mp01-work, beLive-806v22, beLive-yt, gate-*, wt-*, wt702-mobile, wt-007-canon-inbox, wt-700-phase2, wt-702-ab) | см. `git worktree list` | разные | НЕ канон |

Ни одна из них не используется этой сессией. Каждая может содержать свою версию `.opencode/agent/*.md`; запуск цепочки из другой копии дал бы другие промпты и другой код.

## 5. Расхождения HEAD ↔ каноническое дерево

| Тема | HEAD `b2c77fc` | Рабочее дерево (канон) |
|---|---|---|
| `splitMode` в PitchCanvas | отсутствует | есть: `PitchCanvas.tsx:739-745` (`presentationMode ?? 'split'`) |
| Цвет F1-контура | синий `#60A5FA` (`:1167`, `:1184` в HEAD) | оранжевый `#FFB020` (`:1242`, `:1259`) |
| Палитра | `ref: '#FFB020'`, `voice: '#60A5FA'` | та же |
| Модели агентов | `b-ai/qwen3.8-flash`, 007 `atria/Atria-Dawn-Preview` | `qwen4-max`, `gpt-6.3-astra`, `subq-savant` |
| PitchCanvas | 1 файл | `+194/−102` против HEAD |

## 6. Конфликт визуального контракта (требует слова OWNER)

702_1 передаёт контракт OWNER: **синяя = Reference, оранжевая = user/mic/rehearsal**, одна область по умолчанию. Но в коде палитра обратная: `ref: '#FFB020'` (оранжевый), `voice: '#60A5FA'` (синий), а split включается по умолчанию при обоих готовых источниках (`RehearsalRail.tsx:44` + хардкод `PROVISIONAL` `:417`).

Это нельзя решать в этом документе: нужно прямое подтверждение OWNER, какая цветовая семантика верна. Фиксирую как **OPEN-OWNER**.

## 7. TREE-ID для каждого будущего диспатча (обязательно)

```text
TREE-ID:
  path: /home/nikit/projects/beLive
  HEAD: b2c77fcd0c4a9ee40034f5f38cf47921d8860401
  dirty: 453
  PitchCanvas.tsx  02c643f987188c4f54492db6b2e8bb1122680fd1c34479ae8c2959840fc1691e
  RehearsalRail.tsx 3a16af09c332e41359d8b98c59844dfbd29f1bc85632cf7faaa4002676a2cd05
  pitchviz.ts      60143857cffcf5739c8970e3b5a160402d60bb2ddf35301c13fe2de6332ca9bf
  config.ts        2723a912466d7cc65f49934eecb4ea3c026f7a1012387665e8662906535e4162
  agent 001        f9c806b752aff3e3290c61a9936d406a5d492d0635f3c7becb4b2eef8978d716
  agent 002        491eb33a33d532ca3ecf918448a81893f199597b1490364794a95885bccec2e3
  agent 007        0684511ad1fa6e3a6fc5832d19af7a153a2b0a24abbf57c74e2e884c462462f4
  agent 009        6fb7eca47960c1c34005b5537b787ac0ad32debce70009be51e1e1e2c774ac7d
```

Правило: если TREE-ID в диспатче не совпадает с живым отпечатком перед запуском — STOP, не запускать. Любое изменение файла из TREE-ID делает пакет недействительным.

## 8. Открытые решения (каждое требует OWNER GO)

1. **Визуальный контракт:** подтвердить цвета Reference/user и нужен ли split по умолчанию (`OPEN-OWNER`).
2. **GO-1 REV03:** подготовлен, не выполнялся; запуск диагностики — отдельный GO.
3. **Коммит дерева:** 453 изменения не закоммичены; когда и что коммитить — отдельный GO. До этого HEAD не отражает runtime.
4. **Исправления регрессий** (цвет F1, split-default) — только после подтверждения контракта и отдельного GO.

## 9. Что сделано в этом документе

Только чтение и фиксация: `git show`, `git diff`, `git worktree list`, `sha256sum`, `opencode models`. Код, конфиг, agent-файлы, Git state не менялись. Ни одна копия не удалялась и не переключалась.
