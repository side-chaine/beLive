#!/usr/bin/env node
// tools/dsh/doctor.mjs — проверка целостности плоскости харнессов beLive.
//
// Зачем: 16.11 параллельная сессия перезаписала профиль DSH целиком и молча
// снесла плагины — живой процесс поднялся без MCP-моста и без FROZEN-стража,
// и заметно это было только по отсутствию строки в логе. Doctor отвечает на
// один вопрос за секунду: «всё ли на месте, а если нет — что вставить».
//
// Запуск:  node tools/dsh/doctor.mjs [--fix]
//   без флагов — только диагностика, exit 1 при расхождении;
//   --fix       — переписать зону beLive в профиле из репозитория (остальное не трогает).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const PROFILE = path.join(os.homedir(), '.dsh/profiles/web/cordis.patch.yml');
const OPENCODE = path.join(REPO, 'opencode.json');

const MARK_START = '# ── зона beLive';
const MARK_END = '# ── зона каталога моделей';

const problems = [];
const notes = [];

function readProfile() {
  try {
    return fs.readFileSync(PROFILE, 'utf8');
  } catch {
    return null;
  }
}

function checkProfile() {
  const text = readProfile();
  if (text === null) {
    problems.push(`профиля нет: ${PROFILE}`);
    return;
  }
  for (const id of ['mcp-belive', 'frozen-guard']) {
    if (!text.includes(`id: ${id}`)) problems.push(`в профиле нет строки \`${id}\``);
  }
  if (!text.includes('belive-mcp.mjs')) problems.push('в профиле нет пути к tools/mcp/belive-mcp.mjs');
  if (text.includes("id: include-belive")) {
    problems.push('в профиле вложенный include-belive — на загрузке падает, заменить на прямые строки');
  }
  if (!text.includes(MARK_START)) notes.push('в профиле нет метки зоны beLive — восстановление по маркеру невозможно');
}

function checkOpencode() {
  let cfg;
  try {
    cfg = JSON.parse(fs.readFileSync(OPENCODE, 'utf8'));
  } catch (e) {
    problems.push(`opencode.json не читается как JSON: ${e.message}`);
    return;
  }
  const bel = cfg?.mcp?.belive;
  if (!bel) {
    problems.push('в opencode.json нет mcp.belive');
    return;
  }
  const cmd = Array.isArray(bel.command) ? bel.command : [];
  const nodeBin = cmd[0] ?? '';
  if (!path.isAbsolute(nodeBin)) {
    problems.push(`opencode: command[0] не абсолютный путь (${nodeBin || 'пусто'}) — сервис без nvm-PATH его не найдёт`);
  } else if (!fs.existsSync(nodeBin)) {
    problems.push(`opencode: command[0] не существует (${nodeBin})`);
  }
  if (!/belive-mcp\.mjs$/.test(cmd[1] ?? '')) problems.push('opencode: command[1] не tools/mcp/belive-mcp.mjs');
  if (cfg?.provider?.tokenrouter?.options?.apiKey?.startsWith('sk-')) {
    problems.push('opencode: в tokenrouter apiKey лежит значение ключа — вынести в {file:…}');
  }
}

function checkRuntime() {
  const src = path.join(REPO, 'tools/mcp/belive-mcp.mjs');
  if (!fs.existsSync(src)) problems.push('нет tools/mcp/belive-mcp.mjs');
  const guard = path.join(REPO, 'tools/dsh/frozen-guard.mjs');
  if (!fs.existsSync(guard)) problems.push('нет tools/dsh/frozen-guard.mjs');
  const patch = path.join(REPO, 'tools/dsh/belive.patch.yml');
  if (!fs.existsSync(patch)) notes.push('нет переносимой копии tools/dsh/belive.patch.yml');
}

/** Скиллы: каталог читает dsh-skill-filesystem, но профиль может остаться без них.
 *  Пробел был найден центром анализа 16.11 — doctor не смотрел эту зону. */
function checkSkills() {
  const root = path.join(REPO, '.dsh/skills');
  if (!fs.existsSync(root)) {
    problems.push('нет каталога .dsh/skills — 907 останется без карточек ролей');
    return;
  }
  const dirs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory());
  if (dirs.length === 0) problems.push('.dsh/skills пуст');
  const missing = [];
  for (const name of ['belive-907', 'belive-007', 'belive-pitch', 'belive-c36']) {
    if (!fs.existsSync(path.join(root, name, 'SKILL.md'))) missing.push(name);
  }
  if (missing.length) problems.push(`в .dsh/skills нет карточек: ${missing.join(', ')}`);
  for (const d of dirs) {
    const f = path.join(root, d.name, 'SKILL.md');
    if (!fs.existsSync(f)) continue;
    const head = fs.readFileSync(f, 'utf8').slice(0, 400);
    if (!/^---\s*\nname:/m.test(head)) problems.push(`скилл ${d.name}: нет frontmatter с name — не попадёт в каталог`);
  }
  notes.push(`скиллов в .dsh/skills: ${dirs.length}`);
}

/** Переписать зону beLive в профиле, сохранив всё, что вне её. */
function fixProfile() {
  const text = readProfile();
  const patch = fs.readFileSync(path.join(REPO, 'tools/dsh/belive.patch.yml'), 'utf8');
  // из переносимого патча берём только строки insert (без комментариев-шапки)
  const rows = patch.slice(patch.indexOf('- insert:'));
  const block =
    `${MARK_START} (владелец — 907) ─────────────────────────────────────────────\n` +
    `# Источник правды: tools/dsh/belive.patch.yml. Вложенный include на загрузке падает.\n` +
    `${rows.trimEnd()}\n\n`;
  let out;
  if (text && text.includes(MARK_START) && text.includes(MARK_END)) {
    const a = text.indexOf(MARK_START);
    const b = text.indexOf(MARK_END);
    out = text.slice(0, a) + block + text.slice(b);
  } else if (text) {
    out = `${text.trimEnd()}\n\n${block}`;
  } else {
    out = block;
  }
  fs.mkdirSync(path.dirname(PROFILE), { recursive: true });
  fs.writeFileSync(PROFILE, out);
  console.log(`профиль перезаписан по зоне beLive: ${PROFILE}`);
}

const fix = process.argv.includes('--fix');
checkProfile();
checkOpencode();
checkRuntime();
checkSkills();

if (problems.length === 0) {
  console.log('OK: профиль DSH, opencode.json и файлы плоскости beLive на месте.');
  for (const n of notes) console.log(`  · ${n}`);
  process.exit(0);
}

console.log(`${fix ? 'ЧИНЮ' : 'РАСХОЖДЕНИЯ'} (${problems.length}):`);
for (const p of problems) console.log(`  ✗ ${p}`);
for (const n of notes) console.log(`  · ${n}`);

if (fix) {
  fixProfile();
  console.log('Перепроверь: node tools/dsh/doctor.mjs');
  console.log('Затем перезапуск DSH, чтобы плагины поднялись в живом процессе.');
  process.exit(0);
}
console.log('\nПочинить зону beLive: node tools/dsh/doctor.mjs --fix');
process.exit(1);
