// team-m/tools/lib.mjs — M1 · claim/lease/pack/queue/verify
// Чистые функции, zero-deps. Node >= 22 (path.matchesGlob), проверено на 24.19.0.
//
// Контракты: ARCH-AGENT-TEAM-v2.md §3/§5/§7, ARCH-ADDENDUM-v2.1-009.md (фиксы 1-3),
// STRESS-AGENT-TEAM-2026-10-18.md §6 (усиления 1-6).
// Правила: только execFile с массивом аргументов (никаких shell-строк),
// публикация атомарная (tmp + rename), /mnt/c запрещён.

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------- константы

/** namespace идентификаторов (фикс 009-1.3). */
const ID_RE = /^[A-Za-z0-9._-]{1,64}$/;
/** sid сессии opencode: та же таблица символов, но длиннее. */
const SID_RE = /^[A-Za-z0-9._:-]{1,128}$/;
/** режимы файлов, которые патч имеет право нести (ST-17). */
export const ALLOWED_MODES = ["100644", "100755"];
/** причина отказа Оператора — enum, не свободная строка (ST-15). */
export const REASONS = ["gate", "base", "conflict", "dirty", "crash"];
/** ext4 only: junction/DrvFs для lock/queue запрещены. */
export const FORBIDDEN_PREFIX = "/mnt/c";

// ---------------------------------------------------------------- sanitize

export function sanitizeId(s, label = "id") {
  if (typeof s !== "string" || !ID_RE.test(s) || s === "." || s === "..") {
    throw new Error(`sanitize ${label}: недопустимое значение ${JSON.stringify(s)}`);
  }
  return s;
}

export function sanitizeSid(s, label = "sid") {
  if (typeof s !== "string" || !SID_RE.test(s) || s === "." || s === "..") {
    throw new Error(`sanitize ${label}: недопустимое значение ${JSON.stringify(s)}`);
  }
  return s;
}

/**
 * Не бросает, а возвращает вердикт — им пользуется verify, который обязан
 * отклонить патч структурно, а не упасть.
 */
export function inspectRelPath(p) {
  if (typeof p !== "string" || p.length === 0) return { ok: false, reason: "empty-path" };
  const norm = p.replace(/\\/g, "/");
  if (norm.startsWith("/") || /^[A-Za-z]:/.test(norm)) return { ok: false, reason: "absolute-path", path: norm };
  const parts = norm.split("/");
  for (const seg of parts) {
    if (seg === "") return { ok: false, reason: "empty-segment", path: norm };
    if (seg === "." || seg === "..") return { ok: false, reason: "dot-segment", path: norm };
    if (seg === ".git") return { ok: false, reason: "git-path", path: norm };
  }
  return { ok: true, path: parts.join("/") };
}

export function sanitizeRelPath(p, label = "path") {
  const r = inspectRelPath(p);
  if (!r.ok) throw new Error(`sanitize ${label}: ${r.reason} ${JSON.stringify(p)}`);
  return r.path;
}

/** Глобы claim.paths: те же запреты + `*` / `**`. Проза без `*` — warn (фикс 009-3.2). */
export function sanitizeGlob(p, label = "path") {
  const r = inspectRelPath(p);
  if (!r.ok) throw new Error(`sanitize ${label}: ${r.reason} ${JSON.stringify(p)}`);
  return r.path;
}

export function isGlob(p) {
  return typeof p === "string" && /[*?[]/.test(p);
}

/** `*` не пересекает `/`, `**` пересекает (path.matchesGlob, Node >= 22). Точный путь совпадает сам с собой. */
export function matchesGlob(p, pattern) {
  if (typeof p !== "string" || typeof pattern !== "string") return false;
  if (p === pattern) return true; // claim может содержать ТОЧНЫЙ путь, а не глоб
  if (typeof path.matchesGlob === "function") return path.matchesGlob(p, pattern);
  const rx = pattern
    .split("/")
    .map((seg) => (seg === "**" ? "**" : seg.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]")))
    .join("/")
    .replace(/\/\*\*\//g, "(?:/.*)?/");
  return new RegExp(`^${rx}$`).test(p);
}

export function matchesAnyGlob(p, patterns) {
  for (const pat of patterns || []) if (matchesGlob(p, pat)) return true;
  return false;
}

/** claim ∪ zone (ST-03: пересечение глобов — warn на claim, отказ на конкретных путях патча). */
export function inScope(p, patterns, zone) {
  if (Array.isArray(patterns) && patterns.includes(p)) return true; // точный путь из claim
  if (matchesAnyGlob(p, patterns)) return true;
  if (zone && (p === `team-m/zones/${zone}` || p.startsWith(`team-m/zones/${zone}/`))) return true;
  return false;
}

// ---------------------------------------------------------------- хэши/ключи

export function sha256(data) {
  return crypto.createHash("sha256").update(typeof data === "string" ? Buffer.from(data, "utf8") : data).digest("hex");
}

/** idem = sha256(taskId:stepId:sha(patch):baseCommit) — повторный pack даёт тот же ключ. */
export function idemKey(task, step, patchSha, base) {
  return sha256(`${task}:${step}:${patchSha}:${base}`);
}

export const uuid = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------- файлы

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function readJson(file) {
  const raw = fs.readFileSync(file, "utf8");
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`readJson ${file}: битый JSON (${e.message})`);
  }
}

export function tryReadJson(file) {
  try {
    return readJson(file);
  } catch {
    return null;
  }
}

export function writeJson(file, obj) {
  ensureDir(path.dirname(file));
  const tmp = `${file}.tmp-${uuid()}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, file);
  return file;
}

export function appendJsonl(file, obj) {
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, JSON.stringify(obj) + "\n", "utf8");
  return file;
}

/** Одна битая строка не роняет журнал: она пропускается и считается (README §2). */
export function readJsonl(file) {
  let raw = "";
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch {
    return { events: [], skipped: 0 };
  }
  const events = [];
  let skipped = 0;
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t) continue;
    try {
      const e = JSON.parse(t);
      if (e && typeof e === "object") events.push(e);
      else skipped++;
    } catch {
      skipped++;
    }
  }
  return { events, skipped };
}

export function nextSeq(file) {
  const { events } = readJsonl(file);
  let max = 0;
  for (const e of events) if (Number.isFinite(Number(e.seq)) && Number(e.seq) > max) max = Number(e.seq);
  return max + 1;
}

/**
 * Fold журнала: порядок по `seq`, НЕ по `ts` (часы врут).
 * Считаются только события текущего planRev; остальные — orphans (I13, ST-16).
 */
export function foldEvents(events, planRev) {
  const list = (Array.isArray(events) ? events : []).filter((e) => e && typeof e === "object");
  const ordered = [...list].sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0));
  const orphans = ordered.filter((e) => e.planRev !== planRev).length;
  const byStep = new Map();
  for (const e of ordered) {
    if (e.planRev !== planRev) continue;
    if (!e.stepId) continue;
    const st = byStep.get(e.stepId) || { stepId: e.stepId, state: "active", agent: e.agent ?? null, lastSeq: 0, evidence: null };
    st.lastSeq = e.seq;
    if (e.type === "step.started") st.state = "active";
    else if (e.type === "step.done") {
      st.state = "done";
      st.evidence = e.evidence ?? st.evidence;
    } else if (e.type === "step.failed") st.state = "failed";
    else if (e.type === "step.waiting") st.state = "waiting";
    byStep.set(e.stepId, st);
  }
  const steps = [...byStep.values()].sort((a, b) => a.lastSeq - b.lastSeq);
  return { planRev: planRev ?? null, steps, orphans, total: ordered.length };
}

// ---------------------------------------------------------------- публикация

export function runsRoot() {
  const repo = repoRoot(process.env.TEAM_REPO || process.cwd());
  const root = path.resolve(process.env.TEAM_RUNS_DIR || path.join(repo, "team-m", "RUNS"));
  if (root.startsWith(FORBIDDEN_PREFIX)) {
    throw new Error(`runsRoot: ${FORBIDDEN_PREFIX} запрещён для lock/queue (только ext4): ${root}`);
  }
  return root;
}

export function repoRoot(from) {
  const r = gitTry(from, ["rev-parse", "--show-toplevel"], [0, 128]).out.toString("utf8").trim();
  if (!r) throw new Error(`repoRoot: ${from} не внутри git-репозитория`);
  return r;
}

export function tmpRoot(root = runsRoot()) {
  return ensureDir(path.join(root, ".tmp"));
}

/**
 * Фикс 009-2: пишем в RUNS/.tmp/<uuid>/, публикуем ОДНИМ rename.
 * Каталог, созданный mkdir-CAS (пустой), rename перезаписывает — это и есть
 * атомарная публикация. Непустой существующий каталог ⇒ duplicate.
 */
export function atomicPublish(targetDir, files, opts = {}) {
  const onExisting = opts.onExisting || "duplicate";
  const tmp = ensureDir(path.join(tmpRoot(opts.runsRoot), uuid()));
  try {
    for (const f of files) {
      const dest = path.join(tmp, f.name);
      ensureDir(path.dirname(dest));
      fs.writeFileSync(dest, f.data ?? "", f.encoding);
    }
    try {
      fs.renameSync(tmp, targetDir);
      return { published: true, duplicate: false, dir: targetDir };
    } catch (e) {
      if (e.code === "ENOTEMPTY" || e.code === "EEXIST" || e.code === "EISDIR") {
        if (onExisting === "replace") {
          const aside = `${targetDir}.replaced-${uuid()}`;
          fs.renameSync(targetDir, aside);
          fs.renameSync(tmp, targetDir);
          return { published: true, duplicate: false, replaced: aside, dir: targetDir };
        }
        return { published: false, duplicate: true, dir: targetDir, owner: opts.owner ? opts.owner() : null };
      }
      if (e.code === "ENOENT") {
        ensureDir(path.dirname(targetDir));
        fs.renameSync(tmp, targetDir);
        return { published: true, duplicate: false, dir: targetDir };
      }
      throw e;
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** Каталог считается опубликованным, только если внутри валидный *.json (фикс 009-2.3). */
export function publishedJson(dir, name) {
  const j = tryReadJson(path.join(dir, name));
  if (!j || typeof j !== "object") return null;
  return j;
}

// ---------------------------------------------------------------- git

export function git(repo, args) {
  return execFileSync("git", args, { cwd: repo, maxBuffer: 1 << 26 });
}

export function gitTry(repo, args, allow = [0]) {
  try {
    return { status: 0, out: git(repo, args), err: Buffer.alloc(0) };
  } catch (e) {
    if (allow.includes(e.status)) {
      return { status: e.status, out: e.stdout ?? Buffer.alloc(0), err: e.stderr ?? Buffer.alloc(0) };
    }
    throw e;
  }
}

export const gitText = (repo, args, allow) => gitTry(repo, args, allow).out.toString("utf8");

/** Порядок очереди — mtime каталога `queue/<idem>`, tie-break по idem (ST-19). */
export function listQueue(root = runsRoot()) {
  const dir = path.join(root, "queue");
  let names = [];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  const items = [];
  for (const idem of names) {
    const d = path.join(dir, idem);
    let st;
    try {
      st = fs.statSync(d);
    } catch {
      continue;
    }
    if (!st.isDirectory()) continue;
    items.push({ idem, dir: d, mtimeMs: st.mtimeMs, mtime: new Date(st.mtimeMs).toISOString(), request: publishedJson(d, "request.json") });
  }
  return items.sort((a, b) => a.mtimeMs - b.mtimeMs || (a.idem < b.idem ? -1 : a.idem > b.idem ? 1 : 0));
}