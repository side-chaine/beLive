// tools/dsh/frozen-guard.test.mjs — контракт стража без запуска харнесса.
//
// Проверяем ровно то, что решает FROZEN-судьбу вызова: какой путь, какая зона,
// есть ли законный проход, что легло в журнал.
//
// Запуск: node --test tools/dsh/frozen-guard.test.mjs

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { apply } from './frozen-guard.mjs';
import { FROZEN_PATHS, frozenHit, toRepoRelative } from './frozen-paths.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Поднимаем плагин с поддельным ctx — берём ровно ту функцию, что уйдёт в tools.guard(). */
function mount(config = {}) {
  let guard = null;
  const ctx = {
    tools: { guard: (fn) => ((guard = fn), () => {}) },
    logger: { info: () => {} },
  };
  apply(ctx, { repoRoot: REPO, ...config });
  assert.ok(guard, 'плагин не зарегистрировал guard');
  return (name, args) => guard({ name, arguments: args, callId: 'test', signal: new AbortController().signal });
}

const tmpLog = () => path.join(os.tmpdir(), `frozen-guard-${process.pid}-${Math.random().toString(16).slice(2)}.log`);

test('запись в FROZEN-зону блокируется, обычный путь проходит', () => {
  const logFile = tmpLog();
  const g = mount({ logFile });
  try {
    assert.match(g('write', { file_path: 'src/bridges/deep/x.ts', content: 'x' }), /FROZEN/);
    assert.match(g('edit', { file_path: 'src/audio/engine-v3/mic/MicClock.ts' }), /FROZEN/);
    assert.match(
      g('str_replace_editor', { command: 'str_replace', path: path.join(REPO, 'src/audio/compat/patchV1.ts') }),
      /FROZEN/,
      'str_replace по абсолютному пути patchV1.ts не поймал',
    );
    assert.match(g('write', { file_path: 'vendor/lib.js' }), /FROZEN/);
    assert.match(g('edit', { file_path: 'src/services/track.orchestrator.ts' }), /FROZEN/);
    // абсолютный путь под корнем репо — тоже ловится
    assert.match(g('write', { file_path: path.join(REPO, 'src/bridges/a.ts') }), /FROZEN/);

    assert.equal(g('write', { file_path: 'src/components/WagonTrain.tsx' }), undefined);
    assert.equal(g('edit', { file_path: 'src/blocks/c36/apply.ts' }), undefined);
    // аргументов с путём нет — не наше дело
    assert.equal(g('todo_write', { todos: [] }), undefined);
  } finally {
    fs.rmSync(logFile, { force: true });
  }
});

test('чтение FROZEN разрешено: read и str_replace_editor view', () => {
  const g = mount({ logFile: tmpLog() });
  assert.equal(g('read', { file_path: 'src/bridges/x.ts' }), undefined);
  assert.equal(g('read_image', { file_path: 'vendor/a.png' }), undefined);
  assert.equal(g('str_replace_editor', { command: 'view', path: '/src/audio/engine-v3/a.ts' }), undefined);
  assert.equal(g('bash', { command: 'grep -rn patchV1 src/audio/compat/patchV1.ts' }), undefined);
});

test('FROZEN_REQUEST открывает законный проход и пишет EDIT-OK в журнал', () => {
  const logFile = tmpLog();
  const g = mount({ logFile });
  const prev = process.env.FROZEN_REQUEST;
  process.env.FROZEN_REQUEST = 'GO-BOSS-16.11';
  try {
    assert.equal(g('write', { file_path: 'src/bridges/gate.ts' }), undefined, 'проход не сработал');
    const log = fs.readFileSync(logFile, 'utf8');
    assert.match(log, /FROZEN EDIT-OK file=src\/bridges\/gate\.ts/);
    assert.match(log, /request=GO-BOSS-16\.11/);
  } finally {
    if (prev === undefined) delete process.env.FROZEN_REQUEST;
    else process.env.FROZEN_REQUEST = prev;
    fs.rmSync(logFile, { force: true });
  }
});

test('блок пишется в журнал строкой того же формата, что у CodeBuddy', () => {
  const logFile = tmpLog();
  const g = mount({ logFile });
  try {
    g('write', { file_path: 'src/bridges/y.ts' });
    const [line] = fs.readFileSync(logFile, 'utf8').trim().split('\n');
    // формат `date -Is`: локальное время с оффсетом, НЕ `Z` — поправка Hub 16.11
    assert.match(
      line,
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}[+-]\d{2}:\d{2} FROZEN BLOCK file=src\/bridges\/y\.ts agent=\S+ harness=dsh tool=write request=none$/,
      'формат строки журнала разошёлся с хуками CodeBuddy',
    );
    assert.doesNotMatch(line, /Z FROZEN/, 'остался UTC-суффикс Z вместо локального оффсета');
  } finally {
    fs.rmSync(logFile, { force: true });
  }
});

test('вложенные аргументы тоже проверяются', () => {
  const g = mount({ logFile: tmpLog() });
  assert.match(g('write', { nested: { file_path: 'src/bridges/z.ts' } }), /FROZEN/);
});

test('FROZEN-список — объединение трёх источников, без потерь', () => {
  for (const p of [
    'src/audio/engine-v3/mic/MicClock.ts',
    'src/audio/core/AudioEngineV2.ts',
    'src/audio/compat/patchV1.ts',
    'src/Rehearsal/bridge/a.ts',
    'src/bridges/a.ts',
    'src/services/track.orchestrator.ts',
    'vendor/a.js',
  ]) {
    assert.ok(frozenHit(p), `${p} не в FROZEN-списке`);
  }
  assert.equal(frozenHit('src/bridgesx/a.ts'), null, 'префикс-ловушка: bridgesx не должен ловиться');
  assert.equal(frozenHit('src/audio/engine-v30/a.ts'), null, 'engine-v30 не должен ловиться');
  assert.equal(frozenHit('src/audio/engine-v3'), 'src/audio/engine-v3/', 'сам каталог ловится');
  assert.ok(FROZEN_PATHS.length >= 7);
});

test('нормализация путей: бэкслеши, ./ и абсолютный путь репо', () => {
  assert.equal(toRepoRelative('.\\src\\bridges\\a.ts', REPO), 'src/bridges/a.ts');
  assert.equal(toRepoRelative(path.join(REPO, 'vendor/x.js'), REPO), 'vendor/x.js');
  assert.equal(toRepoRelative('/mnt/c/elsewhere/a.ts', REPO), '/mnt/c/elsewhere/a.ts');
});
