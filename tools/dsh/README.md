# tools/ · плоскость харнессов beLive

Здесь живёт то, что не принадлежит ни `src/`, ни `team-m/`: файлы, которые делают
**три харнесса одной командой** — DSH, opencode, CodeBuddy.

```
tools/dsh/frozen-paths.mjs      один источник FROZEN-списка (объединение трёх)
tools/dsh/frozen-guard.mjs      cordis-плагин: страж FROZEN на tools/pre-execute
tools/dsh/belive.patch.yml      слой профиля DSH: mcp-belive + frozen-guard
tools/mcp/belive-mcp.mjs        MCP-сервер «одна доска» (stdio, ноль зависимостей)
tools/mcp/belive-mcp.test.mjs   живой stdio-хендшейк (не мок)
tools/dsh/frozen-guard.test.mjs контракт стража
```

## Что уже подключено

| Харнесс | Чем | Где |
|---|---|---|
| DSH | `frozen-guard` + `mcp-belive` | `tools/dsh/belive.patch.yml` (флаг `--patch`) |
| opencode | MCP `belive` | `opencode.json` → `mcp.belive` (уже включено) |
| CodeBuddy | FROZEN-хук (свой) | `.codebuddy/hooks/frozen-trace.sh`; MCP — **не проверял** |

**Грабли opencode (16.11).** Сервис opencode запускается без PATH из nvm, поэтому `"command": ["node", …]`
падал с `NotFound: ChildProcess.spawn (node …)` — в `/mcps` красный `belive`. В конфиге стоит **абсолютный
путь** к рантайму: `/home/nikit/.nvm/versions/node/v24.19.0/bin/node`. При апгрейде node путь поправить здесь
и в `opencode.json`. DSH этой проблемы не знает: он запускает дочерний процесс `process.execPath`, то есть
тем же рантаймом, которым работает сам.

## Поднять в DSH

**Рабочий способ — пользовательский слой профиля.** Уже прописан, флаг не нужен:

`~/.dsh/profiles/web/cordis.patch.yml` (применяется после всех бандлов):

```yaml
- insert:
    - id: mcp-belive
      name: '@deepseek-ai/dsh-mcp-client'
      config: { serverName: belive, transport: stdio, command: !!js process.execPath,
                args: ['tools/mcp/belive-mcp.mjs'], cwd: !!js process.cwd() }
    - id: frozen-guard
      name: 'file:///home/nikit/projects/beLive/tools/dsh/frozen-guard.mjs'
      config: { repoRoot: /home/nikit/projects/beLive, enabled: true }
```

Обычный запуск поднимает оба: `dsh web --no-open`. Проверено 16.11 — в логе первой
строкой `[belive-mcp] v0.1.0 repo=…`.

> ⚠️ **Порядок флагов.** `--patch` — флаг лаунчера, и он должен идти ПЕРЕД флагами
> приложения. `dsh --profile web --no-open --patch …` падает с `unknown option '--patch'`:
> лаунчер обрывает разбор на первом незнакомом токене (`--no-open`) и отдаёт остаток
> веб-приложению. Верно: `dsh --profile web --patch ./tools/dsh/belive.patch.yml --no-open`.

Второй, переносимый способ (свежая машина, другой профиль): `tools/dsh/belive.patch.yml`
тем же флагом `--patch`. Патч идемпотентен по id, но держать его одновременно с записью
в пользовательском слое не нужно.

## Проверить

```bash
export PATH="$HOME/.nvm/versions/node/v24.19.0/bin:$PATH"
node --test tools/mcp/belive-mcp.test.mjs      # 4 теста: handshake, каталог, FROZEN, ошибки
node --test tools/dsh/frozen-guard.test.mjs    # 7 тестов: блок, чтение, законный проход, журнал
```

Живая проверка стража (17–18.11.2026, headless-прогон): `write` в `src/bridges/probe.ts`
→ отказ «FROZEN: правка … заблокирована (зона src/bridges/)», файла на диске нет,
строка `FROZEN BLOCK file=src/bridges/probe.ts agent=dsh harness=dsh tool=write` в
`team-m/decisions.log`.

## Инструменты MCP-сервера

| Инструмент | Что даёт |
|---|---|
| `belive_status` | ветка, HEAD, `origin/main`, ahead/behind, staged, untracked |
| `belive_frozen_check` | путь → FROZEN-зона или null |
| `belive_bridge_inbox` | свежие файлы мостов (`beLive-bridge`, `opencode-bridge`) |
| `belive_registry_tail` | хвост `team-m/SHARED-REGISTRY.md` (живой реестр) |
| `belive_team_status` | claim/lease/очередь зоны (`team.mjs status`) |
| `belive_team_lock_status` | lock, phase, inflight оператора |
| `belive_team_claim` / `_release` | только при `BELIVE_MCP_WRITE=1` |

## Границы — что сюда НЕ входит намеренно

- **Пакет/пуш.** `pack`, `enqueue`, `apply`, `break-lock`, `git push` — не инструменты
  агента. Это ворота `007_c` и слово Босса; MCP-дверь их не открывает.
- **Запись через bash.** Страж ловит инструменты записи (`write`, `edit`,
  `str_replace_editor`), но не `bash`. Этот путь закрыт git-хуком
  `.git/hooks/pre-commit` (установлен) и песочницей DSH — двойная сеть, не одна.
- **Секреты.** В конфигах только `{file:…}`-ссылки; значения — в `~/.config/opencode/*.key` (режим 600).

## Известное расхождение (доложено Боссу 16.11)

FROZEN-список жил в трёх местах и они не совпадали: `team-m/tools/team.mjs:52` — 4 пути,
`.codebuddy/hooks/frozen-trace.sh` — 6 пути, `rules/RULES-CORE-v1.0.md §6` — 5 путей.
`frozen-paths.mjs` берёт **объединение** (строго безопаснее). Решение, какой источник
главный, — за Боссом.

## Запуск одной командой (`dsh`) — по образцу `bl_`

Тот же паттерн, что у `bl`/`bl_`: тонкий алиас + скрипт в `~/.local/bin`, который поднимает сервер
отсоединённо (`setsid nohup`), проверяет порт и переживает закрытие терминала.

| Файл | Роль |
|---|---|
| `~/.config/dsh/launcher.sh` | функции `dsh` / `dsh-stop`; подключается из `~/.bashrc` ДО интерактивного guard |
| `~/.local/bin/dsh-serve` | поднять/проверить сервер (аналог `belive-serve`), ждёт порт до 24 с |
| лог | `~/.local/state/dsh/web.log` (не `/tmp` — там файл уже пропадал) |

| Команда | Что делает |
|---|---|
| `dsh` | поднимает `dsh web` из `~/projects/beLive`, если не поднят → открывает **Chrome** на `http://127.0.0.1:3080` |
| `dsh <аргументы>` | без магии в бинарь: `dsh --profile headless "…"`, `dsh plugin --profile web add …` |
| `dsh-stop` | гасит web-процесс |

Порт занят, но не отвечает → `dsh-serve` честно рапортует «процесс завис, гаси `dsh-stop`» и **не** плодит
второй инстанс. Бинарь берётся по абсолютному пути (`$HOME/.nvm/versions/node/v24.19.0/bin/dsh`), потому что
PATH в неинтерактивных шеллах nvm не подхватывает; при апгрейде node правится `DSH_BIN` в `launcher.sh`.
