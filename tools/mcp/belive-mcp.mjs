#!/usr/bin/env node
// tools/mcp/belive-mcp.mjs — MCP-сервер «belive»: одна доска, один свод фактов.
//
// Зачем: доска зон (team.mjs), мосты, FROZEN и живой git-статус нужны ТРЁМ харнессам
// (DSH, opencode, CodeBuddy). До сих пор каждый читал их по-своему и пересказывал
// соседу файлами. MCP — общий протокол: один сервер, три двери.
//
// Транспорт: stdio, JSON-RPC 2.0, кадры через перевод строки (спецификация MCP stdio).
// Ноль зависимостей — сервер должен запускаться там, где нет node_modules.
//
// Границы прав:
//   по умолчанию — ТОЛЬКО чтение (status / frozen / мосты / реестр / status зоны);
//   BELIVE_MCP_WRITE=1 — плюс claim / renew / release (атомарность держит team.mjs, не мы);
//   никогда — pack / enqueue / apply / break-lock / пуш. Это ворота 007_c, не инструмент.
//
// stdout = только JSON-RPC. Все логи — в stderr.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FROZEN_PATHS, frozenHit, normalizePath, toRepoRelative } from '../dsh/frozen-paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const VERSION = '0.1.0';
const WRITE = process.env.BELIVE_MCP_WRITE === '1';

const BRIDGES = [
  { name: 'beLive-bridge', root: '/mnt/c/Users/nikit/beLive-bridge' },
  { name: 'opencode-bridge', root: '/mnt/c/Users/nikit/opencode-bridge' },
];

const log = (m) => process.stderr.write(`[belive-mcp] ${m}\n`);

// ─────────────────────────────────────────────────────────────── helpers

function git(args, cwd = REPO) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function gitTry(args, cwd = REPO) {
  try {
    return git(args, cwd);
  } catch {
    return null;
  }
}

/** team.mjs пишет JSON в stdout и на отказе тоже — берём stdout даже при ненулевом коде. */
function runTeam(sub, flags = {}) {
  const argv = [path.join(REPO, 'team-m/tools/team.mjs'), sub];
  for (const [k, v] of Object.entries(flags)) {
    if (v === undefined || v === null || v === '') continue;
    argv.push(`--${k}`, String(v));
  }
  let out = '';
  let code = 0;
  try {
    out = execFileSync(process.execPath, argv, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    out = String(e.stdout ?? '');
    code = typeof e.status === 'number' ? e.status : 1;
    if (!out) return { ok: false, exitCode: code, error: String(e.stderr ?? e.message).slice(0, 800) };
  }
  try {
    return { exitCode: code, ...JSON.parse(out) };
  } catch {
    return { ok: false, exitCode: code, raw: out.slice(0, 800) };
  }
}

function listBridge({ agent, limit }) {
  const found = [];
  for (const bridge of BRIDGES) {
    const dirs = [];
    if (agent) {
      dirs.push(path.join(bridge.root, 'inbox', agent));
      dirs.push(path.join(bridge.root, 'outbox'));
    } else {
      dirs.push(path.join(bridge.root, 'inbox'));
    }
    for (const dir of dirs) {
      let names = [];
      try {
        names = fs.readdirSync(dir);
      } catch {
        continue;
      }
      for (const n of names) {
        if (!n.endsWith('.md')) continue;
        const full = path.join(dir, n);
        let st;
        try {
          st = fs.statSync(full);
        } catch {
          continue;
        }
        if (!st.isFile()) continue;
        found.push({
          bridge: bridge.name,
          dir: path.relative(bridge.root, dir) || '.',
          file: n,
          bytes: st.size,
          mtime: st.mtime.toISOString(),
        });
      }
    }
  }
  found.sort((a, b) => (a.mtime < b.mtime ? 1 : -1));
  return found.slice(0, Math.max(1, Math.min(limit ?? 10, 50)));
}

function repoState() {
  const branch = gitTry(['rev-parse', '--abbrev-ref', 'HEAD']) ?? '(detached)';
  const head = gitTry(['log', '-1', '--format=%h %ad %s', '--date=short']) ?? null;
  const main = gitTry(['log', '-1', '--format=%h %ad %s', '--date=short', 'origin/main']) ?? null;
  const counts = gitTry(['rev-list', '--left-right', '--count', 'HEAD...origin/main']) ?? '';
  const [ahead, behind] = counts.split(/\s+/).map((n) => Number(n) || 0);
  const staged = Number(gitTry(['diff', '--cached', '--name-only'])?.split('\n').filter(Boolean).length ?? 0);
  const untracked = Number(
    gitTry(['ls-files', '--others', '--exclude-standard'])?.split('\n').filter(Boolean).length ?? 0,
  );
  return { repo: REPO, branch, head, originMain: main, ahead, behind, staged, untracked };
}

// ─────────────────────────────────────────────────────────────── tools

const TOOLS = [
  {
    name: 'belive_status',
    description:
      'Живой git-свод beLive: ветка, HEAD, origin/main, ahead/behind, число staged и untracked. ' +
      'Читать перед любой работой вместо догадок о состоянии дерева.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run: () => repoState(),
  },
  {
    name: 'belive_frozen_check',
    description:
      'Проверить пути против FROZEN-списка beLive. Возвращает для каждого пути зону или null. ' +
      'Список — объединение трёх источников (см. tools/dsh/frozen-paths.mjs).',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, description: 'Пути от корня репо (можно абсолютные)' },
      },
      required: ['paths'],
      additionalProperties: false,
    },
    run: ({ paths }) => {
      const rows = (Array.isArray(paths) ? paths : []).map((p) => {
        const rel = toRepoRelative(p, REPO);
        return { path: rel, frozen: frozenHit(rel) };
      });
      return { frozenPaths: FROZEN_PATHS, checked: rows, anyFrozen: rows.some((r) => r.frozen) };
    },
  },
  {
    name: 'belive_bridge_inbox',
    description:
      'Свежие сообщения в мостах (beLive-bridge + opencode-bridge). Без agent — все входящие, ' +
      'с agent — его inbox/<agent> плюс общий outbox. Только перечень файлов, не содержимое.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        agent: { type: 'string', description: 'Например 007, 806, hub' },
        limit: { type: 'number', description: 'Сколько последних (по умолчанию 10, максимум 50)' },
      },
      additionalProperties: false,
    },
    run: ({ agent, limit }) => ({ messages: listBridge({ agent, limit }) }),
  },
  {
    name: 'belive_registry_tail',
    description:
      'Хвост живого реестра team-m/SHARED-REGISTRY.md (не REGISTRY.md — тот мёртв с 30.08).',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: { lines: { type: 'number', description: 'Строк с конца, по умолчанию 40, максимум 200' } },
      additionalProperties: false,
    },
    run: ({ lines }) => {
      const file = path.join(REPO, 'team-m/SHARED-REGISTRY.md');
      const n = Math.max(1, Math.min(lines ?? 40, 200));
      const all = fs.readFileSync(file, 'utf8').split('\n');
      return { file: 'team-m/SHARED-REGISTRY.md', totalLines: all.length, tail: all.slice(-n) };
    },
  },
  {
    name: 'belive_team_status',
    description:
      'Состояние зоны задачи в доске зон (team.mjs status): кто держит claim, lease, очередь.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        agent: { type: 'string', description: 'Агент, например 806' },
        task: { type: 'string', description: 'Идентификатор задачи, например t72' },
      },
      required: ['agent', 'task'],
      additionalProperties: false,
    },
    run: ({ agent, task }) => runTeam('status', { agent, task }),
  },
  {
    name: 'belive_team_lock_status',
    description: 'Состояние оператора: lock, phase, inflight, очередь (team.mjs lock-status). Read-only.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run: () => runTeam('lock-status'),
  },
  {
    name: 'belive_team_claim',
    description:
      'Взять claim на зону (team.mjs claim). Атомарно: занято → exit 3 и owner в ответе. ' +
      'Включён только при BELIVE_MCP_WRITE=1.',
    annotations: { readOnlyHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        agent: { type: 'string' },
        task: { type: 'string' },
        run: { type: 'string' },
        sid: { type: 'string' },
        paths: { type: 'array', items: { type: 'string' } },
        leaseMin: { type: 'number' },
        base: { type: 'string', description: 'BASE SHA пакета' },
      },
      required: ['agent', 'task', 'run', 'sid', 'paths'],
      additionalProperties: false,
    },
    run: ({ agent, task, run, sid, paths, leaseMin, base }) =>
      runTeam('claim', {
        agent,
        task,
        run,
        sid,
        paths: (paths ?? []).join(','),
        'lease-min': leaseMin,
        base,
      }),
  },
  {
    name: 'belive_team_release',
    description: 'Отпустить claim (team.mjs release). Включён только при BELIVE_MCP_WRITE=1.',
    annotations: { readOnlyHint: false },
    inputSchema: {
      type: 'object',
      properties: { agent: { type: 'string' }, task: { type: 'string' }, token: { type: 'string' } },
      required: ['agent', 'task', 'token'],
      additionalProperties: false,
    },
    run: ({ agent, task, token }) => runTeam('release', { agent, task, token }),
  },
];

const WRITE_TOOLS = new Set(['belive_team_claim', 'belive_team_release']);
const visibleTools = () => TOOLS.filter((t) => WRITE || !WRITE_TOOLS.has(t.name));

// ─────────────────────────────────────────────────────────────── JSON-RPC

const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function reply(id, result) {
  send({ jsonrpc: '2.0', id, result });
}

function replyError(id, code, message) {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

async function handle(msg) {
  const { id, method, params } = msg;

  if (method === 'initialize') {
    const asked = params?.protocolVersion;
    return reply(id, {
      protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'belive', version: VERSION },
      instructions:
        'Свод фактов beLive: git-статус, FROZEN-зоны, мосты, реестр, доска зон. ' +
        (WRITE ? 'claim/release включены.' : 'Только чтение (BELIVE_MCP_WRITE!=1).'),
    });
  }

  if (method === 'tools/list') {
    return reply(id, {
      tools: visibleTools().map(({ name, description, inputSchema, annotations }) => ({
        name,
        description,
        inputSchema,
        annotations,
      })),
    });
  }

  if (method === 'tools/call') {
    const name = params?.name;
    const tool = visibleTools().find((t) => t.name === name);
    if (!tool) return replyError(id, -32602, `unknown tool: ${name}`);
    let value;
    try {
      value = await tool.run(params?.arguments ?? {});
    } catch (e) {
      return reply(id, {
        content: [{ type: 'text', text: `${name}: ${String(e?.message ?? e)}` }],
        isError: true,
      });
    }
    return reply(id, {
      content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      structuredContent: value,
    });
  }

  if (method === 'ping') return reply(id, {});
  if (method?.startsWith('notifications/')) return undefined;

  return replyError(id, -32601, `method not found: ${method}`);
}

function main() {
  log(`v${VERSION} repo=${REPO} write=${WRITE ? 'on' : 'off'}`);
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buf += chunk;
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        replyError(null, -32700, 'parse error');
        continue;
      }
      Promise.resolve(handle(msg)).catch((e) => replyError(msg?.id ?? null, -32603, String(e?.message ?? e)));
    }
  });
  process.stdin.on('end', () => process.exit(0));
}

main();
