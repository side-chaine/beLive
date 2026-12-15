// tools/mcp/belive-mcp.test.mjs — живой контракт MCP-сервера, не мок.
//
// Гоняем настоящий stdio-хендшейк так, как это делает любой MCP-клиент
// (DSH, opencode, CodeBuddy): spawn → initialize → tools/list → tools/call.
//
// Запуск: node --test tools/mcp/belive-mcp.test.mjs

import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const SERVER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'belive-mcp.mjs');
const REPO = path.resolve(path.dirname(SERVER), '../..');

/** Минимальный MCP-клиент: построчный JSON-RPC поверх stdio. */
function connect(env = {}) {
  const child = spawn(process.execPath, [SERVER], {
    cwd: REPO,
    env: { ...process.env, ...env },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const pending = new Map();
  let buf = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buf += chunk;
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      const waiter = pending.get(msg.id);
      if (waiter) {
        pending.delete(msg.id);
        waiter(msg);
      }
    }
  });
  let nextId = 1;
  const call = (method, params) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, resolve);
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      setTimeout(() => {
        if (pending.delete(id)) reject(new Error(`timeout: ${method}`));
      }, 20000);
    });
  const tool = async (name, args = {}) => {
    const res = await call('tools/call', { name, arguments: args });
    assert.ok(res.result, `tools/call ${name}: ${JSON.stringify(res.error ?? res)}`);
    return { value: res.result.structuredContent, isError: res.result.isError === true };
  };
  return { call, tool, close: () => child.stdin.end() };
}

test('handshake, каталог инструментов и живой свод', async () => {
  const c = connect();
  try {
    const init = await c.call('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    });
    assert.equal(init.result.protocolVersion, '2025-06-18');
    assert.equal(init.result.serverInfo.name, 'belive');
    assert.ok(init.result.capabilities.tools);

    const list = await c.call('tools/list', {});
    const names = list.result.tools.map((t) => t.name);
    for (const want of ['belive_status', 'belive_frozen_check', 'belive_bridge_inbox', 'belive_team_status']) {
      assert.ok(names.includes(want), `нет инструмента ${want}`);
    }
    // без BELIVE_MCP_WRITE запись не публикуется
    assert.ok(!names.includes('belive_team_claim'), 'claim не должен быть виден без BELIVE_MCP_WRITE');
    for (const t of list.result.tools) {
      assert.equal(t.inputSchema.type, 'object', `${t.name}: inputSchema не object`);
    }

    const status = await c.tool('belive_status');
    assert.equal(status.isError, false);
    assert.ok(typeof status.value.branch === 'string' && status.value.branch.length > 0);
    assert.ok(status.value.head, 'нет HEAD');
    assert.ok(Number.isInteger(status.value.staged));
    assert.ok(Number.isInteger(status.value.untracked));
  } finally {
    c.close();
  }
});

test('FROZEN-проверка ловит зону и не трогает обычный путь', async () => {
  const c = connect();
  try {
    await c.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    const res = await c.tool('belive_frozen_check', {
      paths: [
        'src/bridges/foo.ts',
        'src/audio/engine-v3/mic/MicClock.ts',
        'src/audio/compat/patchV1.ts',
        'vendor/x/y.js',
        'src/services/track.orchestrator.ts',
        'src/components/WagonTrain.tsx',
        '/home/nikit/projects/beLive/src/Rehearsal/bridge/a.ts',
      ],
    });
    const by = Object.fromEntries(res.value.checked.map((r) => [r.path, r.frozen]));
    assert.ok(by['src/bridges/foo.ts'], 'src/bridges/ не поймал');
    assert.ok(by['src/audio/engine-v3/mic/MicClock.ts'], 'engine-v3/ не поймал');
    assert.ok(by['src/audio/compat/patchV1.ts'], 'patchV1.ts не поймал');
    assert.ok(by['vendor/x/y.js'], 'vendor/ не поймал');
    assert.ok(by['src/services/track.orchestrator.ts'], 'orchestrator не поймал');
    assert.ok(by['src/Rehearsal/bridge/a.ts'], 'абсолютный путь в Rehearsal/bridge/ не поймал');
    assert.equal(by['src/components/WagonTrain.tsx'], null, 'обычный путь ошибочно FROZEN');
    assert.equal(res.value.anyFrozen, true);
  } finally {
    c.close();
  }
});

test('BELIVE_MCP_WRITE=1 публикует claim/release', async () => {
  const c = connect({ BELIVE_MCP_WRITE: '1' });
  try {
    await c.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    const list = await c.call('tools/list', {});
    const names = list.result.tools.map((t) => t.name);
    assert.ok(names.includes('belive_team_claim'));
    assert.ok(names.includes('belive_team_release'));
  } finally {
    c.close();
  }
});

test('неизвестный инструмент и метод — корректные ошибки, сервер жив', async () => {
  const c = connect();
  try {
    await c.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    const bad = await c.call('tools/call', { name: 'nope', arguments: {} });
    assert.equal(bad.error.code, -32602);
    const badMethod = await c.call('no/such', {});
    assert.equal(badMethod.error.code, -32601);
    const ping = await c.call('ping', {});
    assert.deepEqual(ping.result, {});
    const still = await c.tool('belive_status');
    assert.equal(still.isError, false, 'сервер умер после ошибок');
  } finally {
    c.close();
  }
});
