// tools/dsh/frozen-guard.mjs — FROZEN-страж для DSH: cordis-плагин.
//
// Зачем: у CodeBuddy правило FROZEN держит PreToolUse-хук (.codebuddy/hooks/frozen-trace.sh),
// у opencode — git pre-commit/pre-push. У DSH дырка: запись в FROZEN-путь через
// инструмент write/edit проходила молча до коммита. Этот плагин закрывает окно так же,
// как хук CodeBuddy: монотонный guard ДО выполнения, законный проход FROZEN_REQUEST,
// строка в team-m/decisions.log на каждую попытку.
//
// Монотонность: ctx.tools.guard() нельзя «переиграть» более поздним listener'ом
// (contract: dsh-tools/lib/types/index.d.ts:25,488 — ToolGuard = (execution) => string | undefined).
//
// Чего плагин НЕ ловит и не должен: запись через bash. Это закрыто git pre-commit
// (он установлен в .git/hooks/pre-commit) и песочницей DSH. Двойная сеть, не одна.

import fs from 'node:fs';
import path from 'node:path';
import { frozenHit, frozenReason, normalizePath, toRepoRelative } from './frozen-paths.mjs';

export const name = 'belive-frozen-guard';

/** cordis: сервис `tools` нельзя читать без объявленного inject — иначе
 *  «cannot get property "tools" without inject» на загрузке (проверено живым boot'ом). */
export const inject = ['tools'];

/** Инструменты, которые только читают — их не трогаем: FROZEN можно и нужно читать. */
const READ_ONLY = new Set(['read', 'read_image', 'grep', 'glob', 'bash', 'ask_user_question']);

/** Где инструменты пишут путь. Проверяем по аргументам, а не только по имени:
 *  новый инструмент записи тоже попадёт под стражу. */
const PATH_KEYS = ['file_path', 'path', 'notebook_path', 'target_file', 'filePath'];

function collectPaths(args, depth = 0) {
  if (!args || typeof args !== 'object' || depth > 2) return [];
  const out = [];
  for (const key of PATH_KEYS) {
    const v = args[key];
    if (typeof v === 'string' && v.trim()) out.push(v);
    if (Array.isArray(v)) out.push(...v.filter((x) => typeof x === 'string'));
  }
  for (const v of Object.values(args)) {
    if (v && typeof v === 'object') out.push(...collectPaths(v, depth + 1));
  }
  return out;
}

/** `view` у str_replace_editor — чтение, а не запись. */
function isReadOnlyCall(execName, args) {
  if (READ_ONLY.has(execName)) return true;
  if (execName === 'str_replace_editor' && args && args.command === 'view') return true;
  return false;
}

function appendLog(logFile, line) {
  try {
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    fs.appendFileSync(logFile, line + '\n');
  } catch {
    /* журнал — не повод падать: отказ всё равно вернётся модели */
  }
}

/**
 * Локальное ISO с оффсетом — ровно как `date -Is` в хуках CodeBuddy.
 * Раньше писался `…Z`, и в журнале смешивались два формата (поправка Hub 16.11):
 * `2026-11-15T21:24:59.319Z` и `2026-11-16T00:24:59.319+03:00` — одно событие,
 * два разных прочтения.
 */
function isoLocal(d = new Date()) {
  const pad = (n, w = 2) => String(Math.abs(n)).padStart(w, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `.${pad(d.getMilliseconds(), 3)}${sign}${pad(Math.floor(Math.abs(off) / 60))}:${pad(Math.abs(off) % 60)}`
  );
}

export function apply(ctx, config = {}) {
  const repoRoot = normalizePath(config.repoRoot ?? process.cwd());
  const logFile = config.logFile ?? path.join(repoRoot, 'team-m/decisions.log');
  const enabled = config.enabled !== false;

  if (!enabled) {
    ctx.logger?.info?.('frozen-guard: выключен конфигом');
    return;
  }

  const agentTag = () => (ctx.agent?.id ? String(ctx.agent.id).slice(0, 12) : 'dsh');

  ctx.tools.guard((exec) => {
    const execName = String(exec?.name ?? '');
    const args = exec?.arguments;
    if (isReadOnlyCall(execName, args)) return undefined;

    const candidates = collectPaths(args)
      .map((p) => toRepoRelative(p, repoRoot))
      .filter(Boolean);
    if (candidates.length === 0) return undefined;

    for (const rel of candidates) {
      const hit = frozenHit(rel);
      if (!hit) continue;
      const legalPass = process.env.FROZEN_REQUEST;
      const agent = agentTag();
      appendLog(
        logFile,
        `${isoLocal()} FROZEN ${legalPass ? 'EDIT-OK' : 'BLOCK'} file=${rel} ` +
          `agent=${agent} harness=dsh tool=${execName} request=${legalPass || 'none'}`,
      );
      if (legalPass) return undefined;
      return frozenReason(rel, hit, null);
    }
    return undefined;
  });

  ctx.logger?.info?.(`frozen-guard: страж поднят (repo=${repoRoot})`);
}
