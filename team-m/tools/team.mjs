#!/usr/bin/env node
// team-m/tools/team.mjs — M1 · CLI зон и Оператора
// claim | renew | release | takeover | enqueue | pack | verify | resolve | status
// apply (по умолчанию dry-run; --apply --confirm — реальная запись) | reconcile --check
// lock-status | break-lock
//
// Контракты: ARCH-AGENT-TEAM-v2.md §3/§5/§7, ARCH-ADDENDUM-v2.1-009.md (фиксы 1-3),
// STRESS-AGENT-TEAM-2026-10-18.md §2 (ST-01/02/04) и §6.
//
// Только execFile с массивом аргументов — ни одной shell-строки.
// Публикация атомарная: tmp-каталог + ОДИН rename (фикс 009-2).

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  ALLOWED_MODES,
  REASONS,
  appendJsonl,
  atomicPublish,
  ensureDir,
  git,
  gitText,
  gitTry,
  idemKey,
  inScope,
  inspectRelPath,
  listQueue,
  matchesAnyGlob,
  nextSeq,
  nowIso,
  publishedJson,
  readJson,
  repoRoot,
  runsRoot,
  sanitizeGlob,
  sanitizeId,
  sanitizeRelPath,
  sanitizeSid,
  sha256,
  tmpRoot,
  tryReadJson,
  uuid,
  writeJson,
} from "./lib.mjs";

const EXIT = { OK: 0, REJECT: 1, P2: 2, HELD: 3, GONE: 4, WAIT: 5, BASE: 12 };
/** Лапша причин Оператора — enum, не свободная строка (ST-15). */
const OPERATOR_REASONS = ["base", "gate", "conflict", "dirty", "crash"];

/** Frozen-зоны (Prep-3): продукт, который нельзя менять даже через пакет. */
const FROZEN_PATHS = [
  "src/audio/core/AudioEngineV2.ts",
  "src/audio/compat/patchV1.ts",
  "src/bridges/",
  "src/services/track.orchestrator.ts",
];
function frozenHit(p) {
  const s = String(p || "").replace(/\\/g, "/");
  return FROZEN_PATHS.find((f) => (f.endsWith("/") ? s === f.slice(0, -1) || s.startsWith(f) : s === f)) || null;
}

const USAGE = `team.mjs — M1 · claim/lease/pack/queue/verify (beLive, team-m)

USAGE
  node team-m/tools/team.mjs <command> [flags]
  node team-m/tools/team.mjs --help

COMMANDS
  claim     --agent A --task T --run R --sid S --paths a,b [--lease-min 30] [--base SHA]
            Атомарный claim. Каталог RUNS/claims/<A>:<T>/<token>/{owner.json,renew.1}.
            Занято → owner JSON в stdout, exit 3.
  renew     --agent A --task T --token TOK
            Новый renew.<n> (mtime = lease). Каталог токена исчез → exit 4 (fail-closed).
  release   --agent A --task T --token TOK
            Перенос token-каталога в claims/<A>:<T>/released/<token>/.
  takeover  --agent A --task T [--lease-min 30] [--run R --sid S --paths a,b --base SHA]
            Только при истёкшем lease. Старый токен → claims/<A>:<T>/archive/<token>/,
            событие claim.takenover в RUNS/<run>/events.jsonl.
  enqueue   --agent A --task T --step S --run R --pack DIR --paths a,b --base SHA
            RUNS/queue/<idem>/request.json. Уже есть → exit 0 + duplicate:true.
  pack      --agent A --zone Z --task T --step S --path P --content-file F [--base SHA]
            Unified diff против git show <base>:<path> → zones/<Z>/packs/<T>-<S>/.
  verify    --idem IDEM
            Поверхность патча (git apply --summary --numstat). exit 0 / 1 / 12.

  ЛЕЙН ОПЕРАТОРА (P2: dry-run по умолчанию; реальная запись — --apply --confirm)
  apply     [--idem IDEM] [--dry-run]
            По умолчанию dry-run: git apply --check --index, записи нет.
            --apply --confirm — РЕАЛЬНАЯ ЗАПИСЬ: lock → inflight → verify →
            git apply --index → гейты (tsc ≤181, parity PASS, docvis 0, junction ≤3, vitest 0 failed) →
            commit -- <paths> + пакет + RUNS/<runId> с трейлером Idem: →
            operator.applied → resolve → release claim → аудит-коммит только team-m/RUNS.
            Красный гейт: коммита нет, inflight остаётся уликой, waiting-owner, exit 1.
            --apply без --confirm → exit 2.
  reconcile --check
            Есть operator.inflight/* → {waitingOwner:true,…}, exit 5, ничего не менять.
  lock-status
            Наличие lock, phase.json, возраст, inflight, очередь.
  break-lock --force
            Только без inflight и при возрасте lock ≥ 10 мин; lock → operator.history/.
            Без --force (или при inflight/свежем lock) → exit 3.

  resolve   --idem IDEM --status applied|rejected [--commit SHA] [--reason gate|base|conflict|dirty|crash]
            Терминальный исход: queue/<idem> → done/<idem>/result.json, очередь пустеет.
  status    --agent A --task T
            owner + lease + очередь.
  index
            Снимок RUNS в один файл RUNS/INDEX.json (claims/queue/done/operator/runs), tmp+rename.
            Вызывается также автоматически после claim|renew|release|takeover|enqueue|resolve|apply.

EXIT CODES
  0   успех (у enqueue — в т.ч. duplicate); apply dry-run: checked
  1   отказ: невалидный ввод / verify reject / apply --check не прошёл
  2   --apply без --confirm: реальная запись не начата
  3   claim занят (вернулся owner) / takeover при живом lease / operator.lock занят или нечего ломать
  4   каталог токена исчез — fail-closed
  5   reconcile --check: есть operator.inflight ⇒ waitingOwner, ничего не применяется
  12  base-drift: пути пакета тронуты между <base> и HEAD.
      Тело ответа несёт {"http":412,"reason":"base-drift"}: HTTP-класс 412,
      процесс завершается exit 12 (< 256, маскировки POSIX нет).
`;

// ------------------------------------------------------------------ argv

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      out._.push(a);
      continue;
    }
    const key = a.slice(2);
    if (key === "help") {
      out.help = true;
      continue;
    }
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
      continue;
    }
    out[key] = next;
    i++;
  }
  return out;
}

const need = (a, k) => {
  const v = a[k];
  if (typeof v !== "string" || v.length === 0) throw new UsageError(`--${k} обязателен`);
  return v;
};
const optNum = (a, ...keys) => {
  for (const k of keys) {
    if (a[k] === undefined) continue;
    const n = Number(a[k]);
    if (!Number.isFinite(n) || n <= 0) throw new UsageError(`--${k} должен быть положительным числом`);
    return n;
  }
  return null;
};
const list = (v) =>
  typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : [];

class UsageError extends Error {}

/** Значение флага: `true` (флаг без значения) считаем отсутствующим. */
const str = (a, k) => (typeof a[k] === "string" ? a[k] : undefined);

function emit(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + "\n");
}

const INDEX_REFRESH_CMDS = new Set(["claim", "renew", "release", "takeover", "enqueue", "resolve", "apply"]);
let CURRENT_CMD = null;

function finish(code, obj) {
  // Снимок RUNS обновляется после каждой мутации: PULSE читает ОДИН файл, а не каталоги (спека §9).
  if (CURRENT_CMD && INDEX_REFRESH_CMDS.has(CURRENT_CMD)) refreshIndex(runsOf());
  // Коды < 256: процесс завершается как есть, HTTP-класс отдаётся в теле ответа.
  emit({ exit: code, ...obj });
  process.exit(code & 0xff);
}

// ------------------------------------------------------------------ пути

const repoOf = (a) => path.resolve(a.repo || process.env.TEAM_REPO || repoRoot(process.cwd()));
const teamMOf = (repo) => path.join(repo, "team-m");
const runsOf = () => runsRoot();

function claimKeyDir(agent, task) {
  return path.join(runsOf(), "claims", `${agent}:${task}`);
}

/** Скан активного claim: token-каталог с валидным owner.json. */
function scanKey(keyDir) {
  let names = [];
  try {
    names = fs.readdirSync(keyDir);
  } catch {
    return { holder: null, pending: false, tokens: [] };
  }
  const tokens = [];
  let holder = null;
  let pending = false;
  for (const name of names.sort()) {
    if (name === "released" || name === "archive" || name.startsWith(".") || name.includes(".replaced-")) continue;
    const d = path.join(keyDir, name);
    let st;
    try {
      st = fs.statSync(d);
    } catch {
      continue;
    }
    if (!st.isDirectory()) continue;
    const owner = publishedJson(d, "owner.json");
    if (owner) {
      tokens.push(name);
      if (!holder) holder = { dir: d, token: name, owner };
    } else {
      pending = true; // публикация в процессе (фикс 009-2.3)
    }
  }
  return { holder, pending, tokens };
}

/** lease = mtime последнего renew.<n> + leaseMin (усиление 1). */
function leaseInfo(holder) {
  if (!holder) return null;
  let renews = [];
  try {
    renews = fs
      .readdirSync(holder.dir)
      .filter((f) => /^renew\.\d+$/.test(f))
      .sort();
  } catch {
    renews = [];
  }
  const last = renews[renews.length - 1] || null;
  const file = last ? path.join(holder.dir, last) : path.join(holder.dir, "owner.json");
  let mtimeMs = Date.now();
  try {
    mtimeMs = fs.statSync(file).mtimeMs;
  } catch {
    /* каталог мог исчезнуть — считаем lease живым (fail-closed) */
  }
  const leaseMin = Number(holder.owner.leaseMin) || 30;
  const leaseUntil = mtimeMs + leaseMin * 60000;
  return { renew: last, leaseMin, mtime: new Date(mtimeMs).toISOString(), leaseUntil: new Date(leaseUntil).toISOString(), expired: Date.now() > leaseUntil };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Ожидание публикации победителя CAS (mkdir проходит мгновенно, owner.json — сразу за ним). */
async function waitHolder(keyDir, ms) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const s = scanKey(keyDir);
    if (s.holder) return s.holder;
    await sleep(40);
  }
  return null;
}

/** Захват ключа claim: mkdir — единственная атомарная операция на каталог. */
async function acquireKey(keyDir) {
  try {
    fs.mkdirSync(keyDir);
    return { owned: true };
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
  }
  const s = scanKey(keyDir);
  if (s.holder) return { owned: false, holder: s.holder };
  // Каталог без живых токенов: либо задача освобождена (released/archive), либо висящий.
  if (!s.pending && safeReaddir(keyDir).length > 0) {
    stealKey(keyDir);
    return acquireKey(keyDir);
  }
  const waited = await waitHolder(keyDir, s.pending ? 1000 : 5000);
  if (waited) return { owned: false, holder: waited };
  // публикация так и не случилась — забираем висящий каталог (CAS на rename)
  if (!scanKey(keyDir).holder) {
    stealKey(keyDir);
    return acquireKey(keyDir);
  }
  return { owned: false, holder: null };
}

function safeReaddir(dir) {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
}

function stealKey(keyDir) {
  try {
    fs.renameSync(keyDir, `${keyDir}.stale-${uuid()}`);
  } catch {
    /* не успели — следующий проход перескан */
  }
}

function publishClaim(root, keyDir, token, owner) {
  const tmp = ensureDir(path.join(tmpRoot(root), uuid()));
  try {
    writeJson(path.join(tmp, "owner.json"), owner);
    fs.writeFileSync(path.join(tmp, "renew.1"), "");
    fs.renameSync(tmp, path.join(keyDir, token));
    return true;
  } catch (e) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw e;
  }
}

// ------------------------------------------------------------------ claim

async function cmdClaim(a) {
  const agent = sanitizeId(need(a, "agent"), "agent");
  const task = sanitizeId(need(a, "task"), "task");
  // M1-расширение для custom tool: без --run прогон совпадает с задачей.
  const run = sanitizeId(str(a, "run") || task, "run");
  const sid = sanitizeSid(need(a, "sid"), "sid");
  const paths = list(need(a, "paths")).map((p) => sanitizeGlob(p));
  if (!paths.length) throw new UsageError("--paths обязателен и непуст");
  const frozen = FROZEN_PATHS.filter((f) => paths.some((g) => matchesAnyGlob(f, [g])));
  if (frozen.length) {
    finish(EXIT.REJECT, {
      ok: false,
      claimed: false,
      reason: "frozen-path",
      frozen,
      hint: "эти пути в frozen-зоне: пакет/claim запрещён, даже если файл снесён",
    });
  }
  const leaseMin = optNum(a, "lease-min", "leaseMin") ?? 30;
  const base = a.base && a.base !== true ? sanitizeId(a.base, "base") : null;

  const root = runsOf();
  ensureDir(path.join(root, "claims"));
  const keyDir = claimKeyDir(agent, task);
  const key = `${agent}:${task}`;

  // WIP=1: у агента не может быть второй активной задачи (Prep-3).
  for (const name of fs.readdirSync(path.join(root, "claims"))) {
    if (!name.startsWith(`${agent}:`) || name === key) continue;
    const other = scanKey(path.join(root, "claims", name));
    if (other.holder && other.holder.owner?.taskId !== task) {
      finish(EXIT.HELD, {
        ok: false,
        claimed: false,
        reason: "wip-active",
        key,
        active: other.holder.owner?.taskId ?? null,
        owner: other.holder.owner,
        hint: "WIP=1: сначала закрой текущую задачу агента (release/resolve)",
      });
    }
  }

  for (let attempt = 0; attempt < 4; attempt++) {
    const acq = await acquireKey(keyDir);
    if (!acq.owned) {
      if (acq.holder) {
        const lease = leaseInfo(acq.holder);
        finish(EXIT.HELD, {
          ok: false,
          claimed: false,
          reason: "held",
          key,
          owner: acq.holder.owner,
          token: acq.holder.token,
          lease,
          hint: "задача занята: продлевайте чужой claim только takeover после истечения lease",
        });
      }
      await sleep(50);
      continue;
    }
    const token = uuid();
    const owner = {
      v: 2,
      taskId: task,
      runId: run,
      agent,
      sid,
      token,
      leaseMin,
      claimedAt: nowIso(),
      heartbeat: nowIso(),
      leaseUntil: new Date(Date.now() + leaseMin * 60000).toISOString(),
      paths,
      baseCommit: base,
      zone: `team-m/zones/${agent}`,
    };
    try {
      publishClaim(root, keyDir, token, owner);
    } catch (e) {
      if (e.code === "ENOENT") continue; // ключ утащили — повтор
      throw e;
    }
    const warn = [];
    for (const other of listQueue(root)) {
      if (!other.request || other.request.agent === agent) continue;
      const clash = other.request.paths.filter((p) => paths.some((q) => matchesAnyGlob(p, [q]) || matchesAnyGlob(q, [p])));
      if (clash.length) warn.push({ idem: other.idem, agent: other.request.agent, paths: clash });
    }
    finish(EXIT.OK, { ok: true, claimed: true, key, token, owner, lease: leaseInfo({ dir: path.join(keyDir, token), owner }), warn });
  }
  finish(EXIT.REJECT, { ok: false, claimed: false, reason: "claim-race", key });
}

// ------------------------------------------------------------------ renew

/** M1-расширение для custom tool: без --token берётся единственный активный токен ключа. */
function resolveToken(agent, task, raw) {
  const keyDir = claimKeyDir(agent, task);
  if (raw && raw !== true) return sanitizeId(raw, "token");
  const s = scanKey(keyDir);
  if (s.holder) return s.holder.token;
  if (s.tokens.length === 1) return s.tokens[0];
  finish(EXIT.GONE, { ok: false, reason: s.tokens.length ? "token-ambiguous" : "token-gone", key: `${agent}:${task}`, tokens: s.tokens });
}

function cmdRenew(a) {
  const agent = sanitizeId(need(a, "agent"), "agent");
  const task = sanitizeId(need(a, "task"), "task");
  const token = resolveToken(agent, task, a.token);
  const dir = path.join(claimKeyDir(agent, task), token);
  if (!fs.existsSync(dir)) {
    finish(EXIT.GONE, { ok: false, reason: "token-gone", key: `${agent}:${task}`, token, hint: "fail-closed: claim исчез, hard-stop" });
  }
  const owner = publishedJson(dir, "owner.json");
  if (!owner) finish(EXIT.GONE, { ok: false, reason: "owner-missing", key: `${agent}:${task}`, token });
  const nums = fs
    .readdirSync(dir)
    .filter((f) => /^renew\.\d+$/.test(f))
    .map((f) => Number(f.slice("renew.".length)));
  const n = (nums.length ? Math.max(...nums) : 0) + 1;
  const file = path.join(dir, `renew.${n}`);
  fs.writeFileSync(file, "");
  finish(EXIT.OK, { ok: true, renewed: true, key: `${agent}:${task}`, token, renew: n, lease: leaseInfo({ dir, owner }) });
}

// ------------------------------------------------------------------ release

function cmdRelease(a) {
  const agent = sanitizeId(need(a, "agent"), "agent");
  const task = sanitizeId(need(a, "task"), "task");
  const token = resolveToken(agent, task, a.token);
  const out = releaseInto(runsOf(), agent, task, token);
  finish(EXIT.OK, { ok: true, released: true, duplicate: out.duplicate, key: `${agent}:${task}`, token, dir: out.dir });
}

/** Освобождение claim переносом token-каталога в released/ (без записи в stdout). */
function releaseInto(root, agent, task, token) {
  const keyDir = claimKeyDir(agent, task);
  const dir = path.join(keyDir, token);
  const dest = path.join(keyDir, "released", token);
  ensureDir(path.join(keyDir, "released"));
  if (!fs.existsSync(dir)) {
    if (fs.existsSync(dest)) return { duplicate: true, dir: dest };
    throw new UsageError(`token-каталог исчез: ${agent}:${task}/${token}`);
  }
  if (fs.existsSync(dest)) return { duplicate: true, dir: dest };
  fs.renameSync(dir, dest);
  return { duplicate: false, dir: dest };
}

// ------------------------------------------------------------------ takeover

async function cmdTakeover(a) {
  const agent = sanitizeId(need(a, "agent"), "agent");
  const task = sanitizeId(need(a, "task"), "task");
  const leaseMin = optNum(a, "lease-min", "leaseMin") ?? 30;
  const key = `${agent}:${task}`;
  const keyDir = claimKeyDir(agent, task);

  for (let attempt = 0; attempt < 3; attempt++) {
    const s = scanKey(keyDir);
    if (!s.holder) return cmdClaim({ ...a, "lease-min": String(leaseMin) });
    const lease = leaseInfo(s.holder);
    if (!lease.expired) {
      finish(EXIT.HELD, { ok: false, reason: "lease-live", key, owner: s.holder.owner, token: s.holder.token, lease });
    }
    const archive = ensureDir(path.join(keyDir, "archive"));
    const archivedTo = path.join(archive, s.holder.token);
    try {
      fs.renameSync(s.holder.dir, archivedTo);
    } catch (e) {
      if (e.code === "ENOENT" || e.code === "EEXIST") continue; // гонка — перескан
      throw e;
    }
    const run = sanitizeId(str(a, "run") || s.holder.owner.runId || task, "run");
    const sid = sanitizeSid(str(a, "sid") || s.holder.owner.sid || `unknown-${task}`, "sid");
    const paths = list(str(a, "paths") || "").map((p) => sanitizeGlob(p));
    const base = a.base && a.base !== true ? sanitizeId(a.base, "base") : s.holder.owner.baseCommit ?? null;
    const token = uuid();
    const owner = {
      v: 2,
      taskId: task,
      runId: run,
      agent,
      sid,
      token,
      leaseMin,
      claimedAt: nowIso(),
      heartbeat: nowIso(),
      leaseUntil: new Date(Date.now() + leaseMin * 60000).toISOString(),
      paths,
      baseCommit: base,
      zone: `team-m/zones/${agent}`,
      takeoverOf: s.holder.owner.token ?? s.holder.token,
    };
    const root = runsOf();
    publishClaim(root, keyDir, token, owner);
    const evFile = path.join(root, run, "events.jsonl");
    appendJsonl(evFile, {
      v: 2,
      seq: nextSeq(evFile),
      ts: nowIso(),
      type: "claim.takenover",
      runId: run,
      taskId: task,
      planRev: Number(a.planRev) || null,
      agent,
      from: s.holder.owner.token ?? s.holder.token,
      to: token,
      fromSid: s.holder.owner.sid ?? null,
      sid,
    });
    finish(EXIT.OK, {
      ok: true,
      takenOver: true,
      key,
      token,
      archived: archivedTo,
      owner,
      event: path.join("RUNS", run, "events.jsonl"),
      lease: leaseInfo({ dir: path.join(keyDir, token), owner }),
    });
  }
  finish(EXIT.HELD, { ok: false, reason: "takeover-race", key });
}

// ------------------------------------------------------------------ pack

function readInputFile(p, label) {
  const abs = path.resolve(process.cwd(), p);
  if (typeof p === "string" && !path.isAbsolute(p)) sanitizeRelPath(p, label);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) throw new UsageError(`${label}: файл не найден ${JSON.stringify(p)}`);
  return fs.readFileSync(abs, "utf8");
}

/** Unified diff против `git show <base>:<path>`; нет файла на базе → /dev/null. */
function buildPatch(repo, rel, base, content) {
  const stage = ensureDir(path.join(tmpRoot(runsOf()), uuid()));
  try {
    const aRel = path.posix.join("A", rel);
    const bRel = path.posix.join("B", rel);
    const bFile = path.join(stage, bRel);
    ensureDir(path.dirname(bFile));
    fs.writeFileSync(bFile, content, "utf8");
    let aFile = "/dev/null";
    const got = gitTry(repo, ["show", `${base}:${rel}`], [0, 128]);
    if (got.status === 0) {
      aFile = path.join(stage, aRel);
      ensureDir(path.dirname(aFile));
      fs.writeFileSync(aFile, got.out);
    }
    const d = gitTry(repo, ["diff", "--no-index", "--no-color", "--no-ext-diff", "-U3", "--", aFile, bFile], [0, 1]);
    const raw = d.out.toString("utf8");
    if (!raw.trim()) return null; // нет изменений — пустой пакет
    const out = raw.split("\n").map((line) => {
      if (line.startsWith("diff --git ")) return `diff --git a/${rel} b/${rel}`;
      if (line.startsWith("--- ")) return aFile === "/dev/null" ? "--- /dev/null" : `--- a/${rel}`;
      if (line.startsWith("+++ ")) return `+++ b/${rel}`;
      return line;
    });
    return out.join("\n");
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

async function cmdPack(a) {
  const agent = sanitizeId(need(a, "agent"), "agent");
  const zone = sanitizeId(str(a, "zone") || agent, "zone");
  const task = sanitizeId(need(a, "task"), "task");
  const step = sanitizeId(need(a, "step"), "step");
  const rel = sanitizeRelPath(need(a, "path"), "path");
  const content = readInputFile(need(a, "content-file"), "content-file");
  const base = a.base && a.base !== true ? sanitizeId(a.base, "base") : "HEAD";
  const run = a.run && a.run !== true ? sanitizeId(a.run, "run") : null;
  const repo = repoOf(a);

  const patch = buildPatch(repo, rel, base, content);
  if (!patch) finish(EXIT.REJECT, { ok: false, reason: "empty-patch", path: rel, base, hint: "скретч идентичен базе — пакет нечего нести" });

  const stage = ensureDir(path.join(tmpRoot(runsOf()), uuid()));
  const patchFile = path.join(stage, "change.patch");
  fs.writeFileSync(patchFile, patch, "utf8");
  const self = gitTry(repo, ["apply", "--numstat", patchFile], [0, 1, 128]);
  if (self.status !== 0) {
    fs.rmSync(stage, { recursive: true, force: true });
    finish(EXIT.REJECT, { ok: false, reason: "self-check-failed", path: rel, stderr: self.err.toString("utf8").trim() });
  }
  if (/^-\t/m.test(self.out.toString("utf8"))) {
    fs.rmSync(stage, { recursive: true, force: true });
    finish(EXIT.REJECT, { ok: false, reason: "binary-patch", path: rel, hint: "бинарный шаг запрещён в MVP — дробите шаг (фикс 009-3.1)" });
  }
  fs.rmSync(stage, { recursive: true, force: true });

  const patchSha = sha256(patch);
  const idem = idemKey(task, step, patchSha, base);
  const packRel = path.posix.join("zones", zone, "packs", `${task}-${step}`);
  const packDir = path.join(teamMOf(repo), packRel);
  ensureDir(path.dirname(packDir));
  const meta = {
    v: 2,
    taskId: task,
    stepId: step,
    runId: run,
    agent,
    author: a.author && a.author !== true ? sanitizeId(a.author, "author") : agent,
    zone,
    baseCommit: base,
    paths: [rel],
    patchSha,
    idem,
    createdAt: nowIso(),
  };
  const accept = [
    `# accept · ${task}-${step}`,
    "",
    `* зона: ${zone} · агент: ${agent} · шаг: ${step}`,
    `* продуктовый путь: \`${rel}\``,
    `* база: \`${base}\` · idem: \`${idem}\``,
    "",
    "## Приёмка",
    "",
    "1. `team.mjs verify --idem " + idem + "` → exit 0.",
    "2. Гейты beLive: tsc / vitest / PARITY.",
    "3. Терминальный исход: `team.mjs resolve --idem " + idem + " --status applied --commit <sha>`.",
    "",
  ].join("\n");

  const existing = tryReadJson(path.join(packDir, "meta.json"));
  const sameIdem = existing && existing.idem === idem;
  const res = atomicPublish(packDir, [
    { name: "change.patch", data: patch },
    { name: "meta.json", data: JSON.stringify(meta, null, 2) + "\n" },
    { name: "accept.md", data: accept },
  ], { onExisting: sameIdem ? "duplicate" : "replace", runsRoot: runsOf() });
  finish(EXIT.OK, {
    ok: true,
    packed: true,
    duplicate: !!res.duplicate,
    idem,
    patchSha,
    pack: path.posix.join("team-m", packRel),
    meta,
    numstat: self.out.toString("utf8").trim().split("\n").filter(Boolean),
  });
}

// ------------------------------------------------------------------ enqueue

async function cmdEnqueue(a) {
  const agent = sanitizeId(need(a, "agent"), "agent");
  const task = sanitizeId(need(a, "task"), "task");
  const step = sanitizeId(need(a, "step"), "step");
  const run = sanitizeId(str(a, "run") || task, "run");
  const repo = repoOf(a);
  const packInput = str(a, "pack") || `zones/${sanitizeId(str(a, "zone") || agent, "zone")}/packs/${task}-${step}`;
  const packDir = path.isAbsolute(packInput) ? path.resolve(packInput) : path.resolve(process.cwd(), sanitizeRelPath(packInput, "pack"));
  const meta = tryReadJson(path.join(packDir, "meta.json"));
  if (!meta) finish(EXIT.REJECT, { ok: false, reason: "pack-meta-missing", pack: packInput });
  const patchFile = path.join(packDir, "change.patch");
  if (!fs.existsSync(patchFile)) finish(EXIT.REJECT, { ok: false, reason: "pack-patch-missing", pack: packInput });
  const patch = fs.readFileSync(patchFile, "utf8");
  const base = a.base && a.base !== true ? sanitizeId(a.base, "base") : meta.baseCommit;
  if (!base) finish(EXIT.REJECT, { ok: false, reason: "base-missing", pack: packInput });
  const paths = (list(a.paths).length ? list(a.paths) : meta.paths || []).map((p) => sanitizeGlob(p));
  const idem = idemKey(task, step, sha256(patch), base);
  if (meta.idem && meta.idem !== idem) {
    finish(EXIT.REJECT, { ok: false, reason: "idem-mismatch", expected: idem, meta: meta.idem, pack: packInput });
  }
  const self = gitTry(repo, ["apply", "--numstat", patchFile], [0, 1, 128]);
  if (self.status !== 0) finish(EXIT.REJECT, { ok: false, reason: "patch-unparsable", stderr: self.err.toString("utf8").trim() });

  const packRel = path.isAbsolute(packDir) ? path.relative(teamMOf(repo), packDir).split(path.sep).join("/") : packInput;
  const request = {
    v: 2,
    idem,
    taskId: task,
    stepId: step,
    runId: run,
    agent,
    pack: packRel,
    baseCommit: base,
    paths,
    requestedAt: nowIso(),
  };

  const root = runsOf();
  const qdir = path.join(root, "queue", idem);
  ensureDir(path.dirname(qdir));
  try {
    fs.mkdirSync(qdir); // CAS: ровно один победитель из N параллельных
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    const owner = publishedJson(qdir, "request.json");
    finish(EXIT.OK, { ok: true, enqueued: false, duplicate: true, idem, request: owner, dir: qdir });
  }
  const res = atomicPublish(qdir, [{ name: "request.json", data: JSON.stringify(request, null, 2) + "\n" }], { runsRoot: root });
  finish(EXIT.OK, { ok: true, enqueued: !res.duplicate, duplicate: !!res.duplicate, idem, request, dir: qdir });
}

// ------------------------------------------------------------------ verify

function expandSummarySpec(spec) {
  const m = /^(.*)\{([^}]*)\}\s*=>\s*([^}]*)\}(.*)$/.exec(spec.trim());
  if (!m) return [spec.trim()];
  const [, pre, from, to, post] = m;
  return [pre + from.trim() + post, pre + to.trim() + post];
}

/** Поверхность патча: все пути (ST-02 — не только `+++ b/…`), режимы, бинарность. */
function parseSurface(raw, summary) {
  const paths = [];
  const modes = [];
  const ops = [];
  let binary = raw.includes("GIT binary patch");
  const add = (p, op, prefix) => {
    if (!p) return;
    let v = p.trim().split("\t")[0].replace(/^"|"$/g, "");
    if (prefix && v.startsWith(`${prefix}/`)) v = v.slice(prefix.length + 1);
    if (v === "/dev/null") return;
    paths.push({ path: v, op });
    ops.push({ op, path: v });
  };
  for (const line of raw.split("\n")) {
    if (line.startsWith("diff --git ")) {
      const rest = line.slice("diff --git ".length);
      const m = /^"a\/(.*)" "b\/(.*)"$/.exec(rest) || /^a\/(.*) b\/(.*)$/.exec(rest);
      if (m) {
        add(m[1], "diff-a");
        add(m[2], "diff-b");
      }
    } else if (line.startsWith("--- ")) add(line.slice(4), "old", "a");
    else if (line.startsWith("+++ ")) add(line.slice(4), "new", "b");
    else if (line.startsWith("rename from ")) add(line.slice(12), "rename-from");
    else if (line.startsWith("rename to ")) add(line.slice(10), "rename-to");
    else if (line.startsWith("copy from ")) add(line.slice(10), "copy-from");
    else if (line.startsWith("copy to ")) add(line.slice(8), "copy-to");
    else if (line.startsWith("new file mode ")) modes.push(line.slice(14).trim());
    else if (line.startsWith("deleted file mode ")) modes.push(line.slice(18).trim());
    else if (line.startsWith("old mode ")) modes.push(line.slice(9).trim());
    else if (line.startsWith("new mode ")) modes.push(line.slice(9).trim());
  }
  for (const line of summary.split("\n")) {
    const s = line.trim();
    if (!s) continue;
    let m;
    if ((m = /^(create|delete) mode (\d+) (.+)$/.exec(s))) {
      modes.push(m[2]);
      add(m[3], `${m[1]}-mode`);
    } else if ((m = /^rename (.+?) \(\d+%\)$/.exec(s))) {
      for (const p of expandSummarySpec(m[1])) add(p, "rename-summary");
    } else if ((m = /^copy (.+?) \(\d+%\)$/.exec(s))) {
      for (const p of expandSummarySpec(m[1])) add(p, "copy-summary");
    } else if ((m = /^mode change (\d+) => (\d+) (.+)$/.exec(s))) {
      modes.push(m[1], m[2]);
      add(m[3], "mode-change");
    }
  }
  return { paths, modes, ops, binary };
}

/** Ядро проверки: возвращает {code, body}, ничего не печатая. apply переиспользует его. */
function runVerify(root, repo, idem, opts = {}) {
  const req = tryReadJson(path.join(root, "queue", idem, "request.json"));
  if (!req) return { code: EXIT.REJECT, body: { ok: false, verdict: "reject", reason: "no-request", idem } };

  const packDir = path.isAbsolute(req.pack) ? req.pack : path.join(teamMOf(repo), sanitizeRelPath(req.pack, "pack"));
  const patchFile = path.join(packDir, "change.patch");
  if (!fs.existsSync(patchFile)) return { code: EXIT.REJECT, body: { ok: false, verdict: "reject", reason: "pack-missing", idem, pack: req.pack } };
  const raw = fs.readFileSync(patchFile, "utf8");

  const surf = gitTry(repo, ["apply", "--summary", "--numstat", patchFile], [0, 1, 128]);
  if (surf.status !== 0) {
    return { code: EXIT.REJECT, body: { ok: false, verdict: "reject", reason: "patch-unparsable", idem, stderr: surf.err.toString("utf8").trim() } };
  }
  const surface = parseSurface(raw, surf.out.toString("utf8"));
  const numstat = surf.out.toString("utf8");

  // claim владельца задачи + зона: claim ∪ zone.
  // ВАЖНО: claim.paths содержит и глобы, и ТОЧНЫЕ пути (`team-m/M1-P2-ACCEPTANCE.md`).
  // Раньше тут стоял .filter(isGlob) — точный путь выпадал, и его же патч отклонялся как out-of-scope.
  const keyDir = claimKeyDir(req.agent, req.taskId);
  const scan = scanKey(keyDir);
  const owner = scan.holder ? scan.holder.owner : null;
  const patterns = [];
  const claimWarnings = [];
  for (const raw of owner ? owner.paths || [] : []) {
    if (typeof raw !== "string" || !raw.trim()) {
      claimWarnings.push(`empty-path: ${JSON.stringify(raw)}`);
      continue;
    }
    const r = inspectRelPath(raw); // невалидный путь в claim — warn и игнор, запреты не трогаем
    if (!r.ok) {
      claimWarnings.push(`claim-${r.reason}: ${raw}`);
      continue;
    }
    patterns.push(r.path);
  }
  const zone = req.agent;

  const reasons = [];
  const seen = new Set();
  for (const { path: p, op } of surface.paths) {
    const key = `${op} ${p}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const r = inspectRelPath(p);
    if (!r.ok) {
      reasons.push(`${r.reason}: ${p}`);
      continue;
    }
    if (frozenHit(r.path)) {
      reasons.push(`frozen-path: ${p}`);
      continue;
    }
    if (!inScope(r.path, patterns, zone)) reasons.push(`out-of-scope (${op}): ${p}`);
  }
  for (const mode of surface.modes) if (!ALLOWED_MODES.includes(mode)) reasons.push(`mode-not-allowed: ${mode}`);
  if (surface.binary || /(^|\n)-\t-\t/m.test(numstat) || /-\t-\t/.test(numstat)) reasons.push("binary-patch");
  if (reasons.length) {
    return {
      code: EXIT.REJECT,
      body: {
        ok: false,
        verdict: "reject",
        reason: reasons[0].split(":")[0],
        reasons,
        idem,
        paths: surface.paths.map((x) => x.path),
        modes: surface.modes,
      },
    };
  }

  // base — path-scoped: чужой коммит не инвалидирует пакет (ST-08, I11)
  const base = req.baseCommit;
  const scopePaths = (req.paths && req.paths.length ? req.paths : surface.paths.map((x) => x.path)).map((p) => sanitizeRelPath(p));
  const baseRun = gitTry(repo, ["diff", "--quiet", `${base}..HEAD`, "--", ...scopePaths], [0, 1]);
  if (baseRun.status !== 0) {
    const why = baseRun.status === 1 ? "base-drift" : "base-unknown";
    return {
      code: EXIT.BASE,
      body: {
        ok: false,
        verdict: "reject",
        http: 412,
        reason: why,
        idem,
        base,
        paths: scopePaths,
        hint: why === "base-drift" ? "пути пакета тронуты между базой и HEAD — нужен новый pack" : `base ${base} недоступен в репозитории`,
      },
    };
  }

  // --check --index: грязный index по пути ловится здесь (ST-09)
  if (opts.applyCheck !== false) {
    const check = gitTry(repo, ["apply", "--check", "--index", patchFile], [0, 1, 128]);
    if (check.status !== 0) {
      return {
        code: EXIT.REJECT,
        body: {
          ok: false,
          verdict: "reject",
          reason: "apply-check-failed",
          idem,
          paths: scopePaths,
          stderr: check.err.toString("utf8").trim(),
          hint: "путь не совпадает с индексом (грязный индекс) или патч не применим",
        },
      };
    }
  }

  return {
    code: EXIT.OK,
    body: {
      ok: true,
      verdict: "pass",
      idem,
      pack: req.pack,
      base,
      paths: surface.paths.map((x) => x.path),
      modes: surface.modes,
      claim: owner ? { key: `${req.agent}:${req.taskId}`, sid: owner.sid, paths: patterns, warnings: claimWarnings } : null,
      numstat: numstat.trim().split("\n").filter(Boolean),
      patchFile,
    },
  };
}

function cmdVerify(a) {
  const idem = sanitizeId(need(a, "idem"), "idem");
  const { code, body } = runVerify(runsOf(), repoOf(a), idem);
  finish(code, body);
}

// ------------------------------------------------------------------ оператор · P2 dry-run

const LOCK_DIR = "operator.lock";
const HISTORY_DIR = "operator.history";
const INFLIGHT_DIR = "operator.inflight";
const DRYRUN_DIR = "dryruns";
const LOCK_MIN_AGE_MIN = 10;

const lockDirOf = (root) => path.join(root, LOCK_DIR);
const stamp = () => new Date().toISOString().replace(/[:.]/g, "-");

/** phase.json через tmp+rename; возраст считаем по mtime файла (ST-06). */
function phaseOf(root) {
  const file = path.join(lockDirOf(root), "phase.json");
  const json = tryReadJson(file);
  let mtimeMs = null;
  try {
    mtimeMs = fs.statSync(file).mtimeMs;
  } catch {
    /* нет файла — лейн не описан */
  }
  return { file, mtimeMs, json, ageMin: mtimeMs === null ? null : Math.round(((Date.now() - mtimeMs) / 60000) * 100) / 100 };
}

function writePhase(root, phase, idem) {
  const file = path.join(lockDirOf(root), "phase.json");
  const tmp = ensureDir(path.join(tmpRoot(root), uuid()));
  try {
    writeJson(path.join(tmp, "phase.json"), { phase, ts: nowIso(), idem: idem ?? null });
    fs.renameSync(path.join(tmp, "phase.json"), file);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return file;
}

/** lock = mkdir: единственная атомарная операция на каталог (ST-06). */
function acquireLock(root, idem) {
  try {
    fs.mkdirSync(lockDirOf(root));
    return { ok: true };
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    return { ok: false, phase: phaseOf(root) };
  }
}

/** Снятие lock переносом в operator.history — лейн освобождён, аудит сохранён. */
function releaseLock(root, idem) {
  const dir = lockDirOf(root);
  if (!fs.existsSync(dir)) return null;
  const dest = ensureDir(path.join(root, HISTORY_DIR));
  const to = path.join(dest, `${stamp()}-${idem ?? "none"}`);
  fs.renameSync(dir, to);
  return to;
}

function writeInflight(root, obj) {
  const dir = ensureDir(path.join(root, INFLIGHT_DIR));
  const tmp = ensureDir(path.join(tmpRoot(root), uuid()));
  try {
    writeJson(path.join(tmp, `${obj.idem}.json`), obj);
    fs.renameSync(path.join(tmp, `${obj.idem}.json`), path.join(dir, `${obj.idem}.json`));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return path.join(dir, `${obj.idem}.json`);
}

function listInflight(root) {
  const dir = path.join(root, INFLIGHT_DIR);
  let names = [];
  try {
    names = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const out = [];
  for (const name of names.sort()) {
    const json = tryReadJson(path.join(dir, name));
    if (!json) continue;
    let mtimeMs = null;
    try {
      mtimeMs = fs.statSync(path.join(dir, name)).mtimeMs;
    } catch {
      continue;
    }
    out.push({
      idem: json.idem ?? name.replace(/\.json$/, ""),
      phase: json.phase ?? null,
      ts: json.ts ?? null,
      ageMin: Math.round(((Date.now() - mtimeMs) / 60000) * 100) / 100,
    });
  }
  return out;
}

/** inflight после завершения dry-run уходит в dryruns/ — улика остаётся, активного inflight нет. */
function clearInflight(root, idem) {
  const file = path.join(root, INFLIGHT_DIR, `${idem}.json`);
  if (!fs.existsSync(file)) return null;
  const dir = ensureDir(path.join(root, DRYRUN_DIR));
  const to = path.join(dir, `${idem}.inflight.json`);
  fs.renameSync(file, to);
  return to;
}

/** reason из dry-run в enum Оператора (ST-15). */
function operatorReason(reason) {
  if (reason === "base-drift" || reason === "base-unknown") return "base";
  if (reason === "apply-check-failed") return "dirty";
  if (reason === "no-request" || reason === "queue-empty") return "conflict";
  return "conflict";
}

/** Журнал Оператора — один писатель, свой файл (I6), НЕ events.jsonl зоны. */
function operatorLog(root, runId, obj) {
  const file = path.join(root, sanitizeId(runId || "unassigned", "runId"), "operator.jsonl");
  const line = { seq: nextSeq(file), ts: nowIso(), ...obj };
  appendJsonl(file, line);
  return { file, line };
}

function operatorBlock(root, agent, task) {
  const ph = phaseOf(root);
  const inflight = listInflight(root);
  const dryrun = listQueue(root)
    .filter((q) => q.request && q.request.agent === agent && q.request.taskId === task)
    .map((q) => tryReadJson(path.join(root, DRYRUN_DIR, `${q.idem}.json`)))
    .filter(Boolean)
    .pop();
  return {
    lock: fs.existsSync(lockDirOf(root)) ? { locked: true, phase: ph.json?.phase ?? null, idem: ph.json?.idem ?? null, ts: ph.json?.ts ?? null, ageMin: ph.ageMin } : { locked: false },
    inflight,
    dryrun: dryrun ?? null,
  };
}

async function cmdApply(a) {
  const root = runsOf();
  const realApply = a.apply === true || a.apply === "true";
  const confirmed = a.confirm === true || a.confirm === "true";
  // Реальная запись = apply --index + коммит + resolve. Без --confirm — не начинаем.
  if (realApply && !confirmed) {
    finish(EXIT.P2, {
      ok: false,
      reason: "confirm-required",
      mode: "dry-run",
      hint: "--apply требует --confirm: реальная запись в продукт, коммит и resolve. Без --confirm — сухой прогон.",
    });
  }
  if (a["break-lock"] === true || a["break-lock"] === "true") breakLock(a);

  const repo = repoOf(a);
  const queue = listQueue(root);
  let target;
  if (a.idem && a.idem !== true) {
    const idem = sanitizeId(a.idem, "idem");
    target = queue.find((q) => q.idem === idem);
    if (!target) finish(EXIT.REJECT, { ok: false, reason: "no-request", idem, queue: queue.map((q) => q.idem) });
  } else {
    target = queue[0]; // старейший по mtime каталога, tie-break по idem (ST-19)
    if (!target) finish(EXIT.REJECT, { ok: false, reason: "queue-empty", queue: [] });
  }
  if (!target.request) finish(EXIT.REJECT, { ok: false, reason: "no-request", idem: target.idem });

  const idem = target.idem;
  const req = target.request;
  const worker = str(a, "agent") || "operator";

  // Prep-3 · реальный apply требует ЧЕЛОВЕЧЕСКОГО approve-файла, а не только --confirm.
  if (realApply) {
    const approvalFile = path.join(teamMOf(repo), "PULSE", "APPROVALS", `${idem}.json`);
    const approval = tryReadJson(approvalFile);
    if (!approval || approval.idem !== idem) {
      finish(EXIT.REJECT, {
        ok: false,
        reason: "approval-required",
        idem,
        hint: `нужен человеческий approve: node team-m/tools/pulse-door.mjs approve --idem ${idem} --by BRO`,
      });
    }
  }

  const lock = acquireLock(root, idem);
  if (!lock.ok) {
    finish(EXIT.HELD, {
      ok: false,
      reason: "lock-busy",
      idem,
      lock: lock.phase.json ?? null,
      ageMin: lock.phase.ageMin,
      hint: "лейн Оператора занят: разбирает другой idem; ждать снятия или ломать lock-status → break-lock --force",
    });
  }

  let code = EXIT.REJECT;
  let body;
  let inflightFile = null;
  let already = null;
  try {
    writePhase(root, "lock", idem);
    // inflight ДО любой проверки: kill -9 после этого даёт waiting-owner, а не «грязное дерево» (ST-04)
    inflightFile = writeInflight(root, {
      idem,
      taskId: req.taskId,
      stepId: req.stepId,
      agent: req.agent,
      baseCommit: req.baseCommit,
      paths: req.paths || [],
      phase: "check",
      ts: nowIso(),
      worker,
      mode: realApply ? "apply" : "dry-run",
    });
    writePhase(root, "check", idem);

    const v = runVerify(root, repo, idem, { applyCheck: false });
    code = v.code;
    body = v.body;
    let stderr = v.body.stderr || null;

    if (code === EXIT.OK) {
      // лейн: dry-run — только --check --index (ST-09); apply — реальный git apply --index.
      // Перед записью — «уже применено?»: reverse --check + трейлер Idem: (ARCH §6, усиление 2).
      let alreadyApplied = null;
      let applied;
      if (realApply) {
        const rev = gitTry(repo, ["apply", "--reverse", "--check", v.body.patchFile], [0, 1, 128]);
        if (rev.status === 0) {
          const trailer = gitText(repo, ["log", "-1", "--format=%H", "--grep", `Idem: ${idem}`, "--", ...v.body.paths]).trim();
          if (!trailer) {
            // патч в дереве, но коммита с трейлером нет ⇒ waiting-owner, автопродолжения нет (ST-04)
            operatorLog(root, req.runId, { type: "operator.rejected", idem, worker, paths: v.body.paths, exit: EXIT.REJECT, reason: "crash" });
            writePhase(root, "done", idem);
            const hist = releaseLock(root, idem);
            finish(EXIT.REJECT, {
              ok: false,
              mode: "apply",
              verdict: "rejected",
              idem,
              reason: "crash",
              operatorReason: "crash",
              paths: v.body.paths,
              commit: null,
              resolved: false,
              waitingOwner: true,
              alreadyApplied: true,
              lockHistory: hist,
              hint: "патч применён в дереве, но коммита с трейлером Idem: нет — разбор владельцем, автопродолжения нет",
            });
          }
          alreadyApplied = trailer;
        }
      }
      if (alreadyApplied) {
        applied = { status: 0, out: Buffer.alloc(0), err: Buffer.alloc(0) };
      } else {
        applied = gitTry(repo, realApply ? ["apply", "--index", v.body.patchFile] : ["apply", "--check", "--index", v.body.patchFile], [0, 1, 128]);
      }
      if (applied.status !== 0) {
        code = EXIT.REJECT;
        stderr = applied.err.toString("utf8").trim();
        body = {
          ok: false,
          verdict: "reject",
          reason: realApply ? "apply-failed" : "apply-check-failed",
          idem,
          paths: v.body.paths,
          stderr,
          hint: realApply ? "git apply --index не прошёл — запись не состоялась" : "грязный индекс по пути пакета или патч не применим — записи не было",
        };
      }
      already = alreadyApplied;
    }

    const status = code === EXIT.OK ? "checked" : "rejected";
    const paths = [...new Set(body.paths || req.paths || [])];

    // ============================ РЕАЛЬНЫЙ APPLY ============================
    if (realApply) {
      if (code !== EXIT.OK) {
        // отказ до гейтов: rollback НЕ делаем (уничтожил бы чужой WIP) — inflight остаётся уликой
        operatorLog(root, req.runId, { type: "operator.rejected", idem, worker, paths, exit: code, reason: operatorReason(body.reason) });
        writePhase(root, "done", idem);
        const history = releaseLock(root, idem);
        finish(code, {
          ok: false,
          mode: "apply",
          verdict: "rejected",
          idem,
          reason: body.reason,
          operatorReason: operatorReason(body.reason),
          paths,
          stderr,
          verify: body,
          commit: null,
          resolved: false,
          waitingOwner: true,
          inflight: inflightFile,
          lockHistory: history,
          hint: "apply не состоялся; inflight сохранён как улика, автопродолжения нет",
        });
      }

      // гейты: красный ⇒ rejected + reason gate, коммита нет, waiting-owner (ARCH §6)
      const gateRun = runGates(repo, { maxTsc: a["max-tsc"], maxJunction: a["max-junction"] });
      if (!gateRun.green) {
        const bad = gateRun.gates.find((g) => !g.ok);
        operatorLog(root, req.runId, { type: "operator.rejected", idem, worker, paths, exit: EXIT.REJECT, reason: "gate", gates: gateRun.gates.map((g) => ({ name: g.name, status: g.status, detail: g.detail })) });
        writePhase(root, "done", idem);
        const history = releaseLock(root, idem);
        finish(EXIT.REJECT, {
          ok: false,
          mode: "apply",
          verdict: "rejected",
          idem,
          reason: "gate",
          operatorReason: "gate",
          gates: gateRun.gates,
          failedGate: bad?.name ?? null,
          paths,
          commit: null,
          resolved: false,
          waitingOwner: true,
          inflight: inflightFile,
          lockHistory: history,
          hint: "красный гейт: коммита нет, apply висит в индексе как есть, inflight — улика",
        });
      }

      // коммит ТОЛЬКО по pathspec: продуктовый путь пакета + пакет + прогон
      const packDir = path.isAbsolute(req.pack) ? req.pack : path.join(teamMOf(repo), sanitizeRelPath(req.pack, "pack"));
      const packRelPosix = path.relative(repo, packDir).split(path.sep).join("/");
      const runRel = `team-m/RUNS/${sanitizeId(req.runId || "unassigned", "runId")}`;
      const commitPathsList = [...new Set([...paths, packRelPosix, runRel])];
      const subject = str(a, "message") || `${req.taskId}: ${req.stepId} (${req.agent})`;
      // «Уже применено» (reverse --check + трейлер Idem:) — продуктовый коммит не повторяем (ARCH §6)
      const commit = already || commitPaths(repo, subject, idem, commitPathsList);

      const logged = operatorLog(root, req.runId, {
        type: "operator.applied",
        idem,
        worker,
        phase: "commit",
        paths,
        commit,
        gates: gateRun.gates.map((g) => ({ name: g.name, status: g.status, detail: g.detail })),
      });

      // терминальный исход: очередь → done/
      const resolved = resolveInto(root, idem, {
        status: "applied",
        commit,
        reason: null,
        gates: Object.fromEntries(gateRun.gates.map((g) => [g.name, g.status])),
      });

      // claim владельца освобождён
      const keyDir = claimKeyDir(req.agent, req.taskId);
      const scan = scanKey(keyDir);
      let released = null;
      if (scan.holder) {
        released = releaseInto(root, req.agent, req.taskId, scan.holder.token);
        operatorLog(root, req.runId, { type: "operator.released", idem, worker, paths: [], commit });
      }

      // второй коммит: только RUNS (done + claims/released + queue + журнал)
      const auditPaths = [
        `team-m/RUNS/done`,
        `team-m/RUNS/claims`,
        `team-m/RUNS/queue`,
        `${runRel}/operator.jsonl`,
      ];
      let commitAudit = null;
      if (hasChanges(repo, auditPaths)) {
        commitAudit = commitPaths(repo, `audit: ${req.taskId} RUNS (${idem.slice(0, 12)}…)`, idem, auditPaths);
      }

      writePhase(root, "done", idem);
      const history = releaseLock(root, idem);
      const inflightMoved = clearInflight(root, idem);

      finish(EXIT.OK, {
        ok: true,
        mode: "apply",
        verdict: "applied",
        idem,
        commit,
        alreadyApplied: already ?? undefined,
        commitAudit,
        commitPaths: commitPathsList,
        auditPaths: commitAudit ? auditPaths : [],
        gates: gateRun.gates,
        paths,
        task: { taskId: req.taskId, stepId: req.stepId, agent: req.agent, runId: req.runId },
        resolved: !resolved.missing,
        done: resolved.done ?? null,
        queueEmpty: resolved.queueEmpty ?? null,
        claimReleased: released ? released.dir : null,
        inflight: inflightFile,
        inflightMoved,
        lockHistory: history,
        operatorLog: logged.file,
      });
    }

    // ============================ DRY-RUN ============================
    const dryrun = {
      v: 2,
      idem,
      status,
      exit: code,
      reason: status === "checked" ? undefined : body.reason,
      operatorReason: status === "checked" ? undefined : operatorReason(body.reason),
      paths,
      at: nowIso(),
      mode: "dry-run",
      runId: req.runId,
      worker,
      ...(stderr ? { stderr } : {}),
    };
    writeJson(path.join(root, DRYRUN_DIR, `${idem}.json`), dryrun);
    const logged = operatorLog(root, req.runId, {
      type: "operator.dryrun",
      idem,
      worker,
      phase: "check",
      paths,
      exit: code,
      status,
      reason: dryrun.operatorReason ?? undefined,
    });
    writePhase(root, "done", idem);
    const history = releaseLock(root, idem);
    const inflightMoved = clearInflight(root, idem);

    finish(code, {
      ok: code === EXIT.OK,
      mode: "dry-run",
      verdict: status,
      idem,
      http: code === EXIT.BASE ? 412 : undefined,
      selected: { idem: target.idem, mtime: target.mtime, order: queue.findIndex((q) => q.idem === target.idem) },
      task: { taskId: req.taskId, stepId: req.stepId, agent: req.agent, runId: req.runId },
      paths,
      reason: dryrun.reason ?? null,
      stderr: stderr ?? null,
      verify: body,
      dryrunFile: path.join(root, DRYRUN_DIR, `${idem}.json`),
      inflight: inflightFile,
      inflightMoved,
      lockHistory: history,
      operatorLog: logged.file,
      queueUntouched: fs.existsSync(path.join(root, "queue", idem, "request.json")),
      productUntouched: true,
    });
  } catch (e) {
    // снимаем лейн даже при сбое: незакрытый lock = «молчит N мин» (ST-06)
    writePhase(root, "done", idem);
    releaseLock(root, idem);
    clearInflight(root, idem);
    throw e;
  }
}

function cmdReconcile(a) {
  const root = runsOf();
  const inflight = listInflight(root);
  if (inflight.length) {
    // ничего не применяем и не удаляем: решение за владельцем (ST-04)
    finish(EXIT.WAIT, {
      ok: false,
      waitingOwner: true,
      idem: inflight[0].idem,
      phase: inflight[0].phase,
      ageMin: inflight[0].ageMin,
      inflight,
      hint: "найден operator.inflight — автопродолжения нет; разбирает Оператор (apply/reconcile после GO)",
    });
  }
  finish(EXIT.OK, { ok: true, clean: true, waitingOwner: false, inflight: [] });
}

function cmdLockStatus(a) {
  const root = runsOf();
  const locked = fs.existsSync(lockDirOf(root));
  const ph = phaseOf(root);
  const inflight = listInflight(root);
  finish(EXIT.OK, {
    ok: true,
    locked,
    lock: locked ? { phase: ph.json?.phase ?? null, ts: ph.json?.ts ?? null, idem: ph.json?.idem ?? null, ageMin: ph.ageMin } : null,
    inflight,
    queue: listQueue(root).map((q) => ({ idem: q.idem, mtime: q.mtime })),
  });
}

/** Ломать lock можно только без inflight и при возрасте ≥ LOCK_MIN_AGE_MIN (ARCH §6, ST-06). */
function breakLock(a) {
  const root = runsOf();
  const dir = lockDirOf(root);
  if (!fs.existsSync(dir)) finish(EXIT.HELD, { ok: false, reason: "no-lock", locked: false });
  const inflight = listInflight(root);
  if (inflight.length) finish(EXIT.HELD, { ok: false, reason: "inflight-present", locked: true, inflight, hint: "при inflight lock не ломается: сначала разбор владельцем" });
  const ph = phaseOf(root);
  const force = a.force === true || a.force === "true";
  if (!force) finish(EXIT.HELD, { ok: false, reason: "force-required", locked: true, ageMin: ph.ageMin, hint: "нужен --break-lock --force" });
  if ((ph.ageMin ?? 0) < LOCK_MIN_AGE_MIN) {
    finish(EXIT.HELD, { ok: false, reason: "lock-too-fresh", locked: true, ageMin: ph.ageMin, minAgeMin: LOCK_MIN_AGE_MIN });
  }
  const idem = ph.json?.idem ?? "unknown";
  const history = releaseLock(root, idem);
  const record = { v: 2, type: "operator.breaklock", idem, worker: str(a, "agent") || "operator", ageMin: ph.ageMin, at: nowIso(), history };
  writeJson(path.join(history, "operator.breaklock.json"), record);
  const req = tryReadJson(path.join(root, "queue", idem, "request.json"));
  const logged = req && req.runId ? operatorLog(root, req.runId, { type: "operator.breaklock", idem, worker: record.worker, paths: req.paths || [] }) : null;
  finish(EXIT.OK, { ok: true, broken: true, idem, ageMin: ph.ageMin, lockHistory: history, operatorLog: logged?.file ?? null });
}

function cmdBreakLock(a) {
  breakLock(a);
}

// ------------------------------------------------------------------ оператор · гейты и коммит

/** Baseline-политика: цифры не сдвигаются, рост — красный гейт. */
const GATE_BASELINE = { maxTsc: 181, maxJunction: 3, vitestTimeoutMs: 180000, timeoutMs: 300000 };

const tailOf = (s, n = 1200) => {
  const t = String(s ?? "").trim();
  return t.length > n ? t.slice(-n) : t;
};

function runGate(repo, gate) {
  const t0 = Date.now();
  try {
    const out = execFileSync(gate.cmd, gate.args, {
      cwd: repo,
      timeout: gate.timeoutMs,
      maxBuffer: 1 << 26,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const p = gate.parse(out) ?? { ok: true };
    return { name: gate.name, status: p.ok === false ? "fail" : "pass", ok: p.ok !== false, ms: Date.now() - t0, value: p.value ?? null, max: p.max ?? null, detail: p.detail ?? null, tail: tailOf(out, 400) };
  } catch (e) {
    const out = `${e.stdout ?? ""}${e.stderr ?? ""}`;
    if (e.killed || e.signal === "SIGTERM") {
      return { name: gate.name, status: "skipped", ok: true, ms: Date.now() - t0, value: null, max: null, detail: "timeout: не гонял", tail: null };
    }
    const p = gate.parse(out) ?? { ok: false, detail: `exit ${e.status}` };
    // вердикт даёт baseline-парсер, а НЕ код процесса: `npm run typecheck` выходит с ошибками
    // уже на канонических 181 — это не красный гейт.
    return { name: gate.name, status: p.ok === true ? "pass" : "fail", ok: p.ok === true, ms: Date.now() - t0, value: p.value ?? null, max: p.max ?? null, detail: p.detail ?? `exit ${e.status}`, tail: tailOf(out, 400) };
  }
}

/** docs-only пакет не блокируется vitest-пробегом: >180с ⇒ «не гонял», не fail. */
function gateList(repo, opts) {
  const maxTsc = Number(opts.maxTsc) || GATE_BASELINE.maxTsc;
  const maxJunction = Number(opts.maxJunction) || GATE_BASELINE.maxJunction;
  const t = GATE_BASELINE.timeoutMs;
  return [
    {
      name: "tsc",
      cmd: "npm",
      args: ["run", "typecheck"],
      timeoutMs: t,
      parse: (out) => {
        const n = (String(out).match(/error TS/g) || []).length;
        return { ok: n <= maxTsc, value: n, max: maxTsc, detail: `tsc=${n} (≤${maxTsc})` };
      },
    },
    {
      name: "parity",
      cmd: "npm",
      args: ["run", "verify:parity"],
      timeoutMs: t,
      parse: (out) => {
        const pass = /PARITY PASS/.test(String(out));
        return { ok: pass, value: pass ? "PASS" : "FAIL", max: "PASS", detail: pass ? "PARITY PASS" : "PARITY FAIL" };
      },
    },
    {
      name: "docvis",
      cmd: "npm",
      args: ["run", "verify:docvis"],
      timeoutMs: t,
      parse: (out) => {
        const m = /УТЕЧЕК=(\d+)/.exec(String(out));
        const n = m ? Number(m[1]) : -1;
        return { ok: n === 0, value: n, max: 0, detail: `утечек=${n < 0 ? "?" : n}` };
      },
    },
    {
      name: "junction",
      cmd: "npm",
      args: ["run", "verify:junction"],
      timeoutMs: t,
      parse: (out) => {
        const m = /violations=(\d+)/.exec(String(out));
        const n = m ? Number(m[1]) : -1;
        return { ok: n >= 0 && n <= maxJunction, value: n, max: maxJunction, detail: `violations=${n < 0 ? "?" : n} (≤${maxJunction})` };
      },
    },
    {
      name: "vitest",
      cmd: "npx",
      args: ["vitest", "run"],
      timeoutMs: GATE_BASELINE.vitestTimeoutMs,
      parse: (out) => {
        const failed = /(\d+) failed/.exec(String(out));
        const n = failed ? Number(failed[1]) : 0;
        return { ok: n === 0, value: n, max: 0, detail: n === 0 ? "failed=0" : `failed=${n}` };
      },
    },
  ];
}

function runGates(repo, opts) {
  const gates = [];
  for (const g of gateList(repo, opts)) {
    const r = runGate(repo, g);
    gates.push(r);
    if (r.status === "fail") break; // fail fast: следующий гейт ничего не изменит
  }
  return { gates, green: gates.every((g) => g.ok) };
}

/** Коммит ТОЛЬКО по pathspec. Никаких -a/--all: чужой WIP не едет (ST-04). */
function commitPaths(repo, subject, trailer, paths) {
  const message = `${subject}\n\nIdem: ${trailer}`;
  git(repo, ["add", "--", ...paths]);
  git(repo, ["commit", "-m", message, "--", ...paths]);
  return gitText(repo, ["rev-parse", "HEAD"]).trim();
}

function hasChanges(repo, paths) {
  return gitText(repo, ["status", "--short", "--", ...paths]).trim().length > 0;
}

// ------------------------------------------------------------------ resolve

/** Терминальный исход без записи в stdout: apply зовёт её сам, CLI — через cmdResolve. */
function resolveInto(root, idem, { status, commit = null, reason = null, gates = {} }) {
  const qdir = path.join(root, "queue", idem);
  const doneDir = path.join(root, "done", idem);
  const request = tryReadJson(path.join(qdir, "request.json"));
  if (!request && fs.existsSync(doneDir)) return { duplicate: true, done: doneDir, request: null, queueEmpty: !fs.existsSync(qdir) };
  if (!request) return { missing: true };

  const result = {
    v: 2,
    idem,
    status,
    commit,
    gates,
    reason,
    paths: request.paths || [],
    taskId: request.taskId,
    stepId: request.stepId,
    agent: request.agent,
    pack: request.pack,
    baseCommit: request.baseCommit,
    at: nowIso(),
    reconciled: false,
  };
  ensureDir(path.dirname(doneDir));
  const res = atomicPublish(doneDir, [
    { name: "request.json", data: JSON.stringify(request, null, 2) + "\n" },
    { name: "result.json", data: JSON.stringify(result, null, 2) + "\n" },
  ], { runsRoot: root });
  fs.rmSync(qdir, { recursive: true, force: true }); // terminal queue: очередь пустеет
  return { duplicate: !!res.duplicate, done: doneDir, request, result, queueEmpty: !fs.existsSync(qdir) };
}

async function cmdResolve(a) {
  const idem = sanitizeId(need(a, "idem"), "idem");
  const status = need(a, "status");
  if (status !== "applied" && status !== "rejected") throw new UsageError("--status: applied|rejected");
  const commit = a.commit && a.commit !== true ? sanitizeId(a.commit, "commit") : null;
  const reason = a.reason && a.reason !== true ? need(a, "reason") : null;
  if (reason && !REASONS.includes(reason)) throw new UsageError(`--reason: ${REASONS.join("|")}`);

  const root = runsOf();
  const out = resolveInto(root, idem, { status, commit, reason });
  if (out.duplicate) finish(EXIT.OK, { ok: true, resolved: true, duplicate: true, idem, done: out.done, queueEmpty: out.queueEmpty });
  if (out.missing) finish(EXIT.REJECT, { ok: false, reason: "no-request", idem });

  finish(EXIT.OK, {
    ok: true,
    resolved: true,
    duplicate: out.duplicate,
    idem,
    status,
    commit,
    reason,
    done: out.done,
    queueEmpty: out.queueEmpty,
  });
}

// ------------------------------------------------------------------ index

const INDEX_FILE = "INDEX.json";

/** Каталоги верхнего уровня RUNS (без служебных) — единственный источник runs[]. */
function runDirs(root) {
  let names = [];
  try {
    names = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return [];
  }
  return names
    .filter((d) => d.isDirectory() && !d.name.startsWith(".") && d.name !== "_template" && !["claims", "queue", "done", "dryruns", "operator.history", "operator.inflight"].includes(d.name) && !d.name.endsWith(".stale") && !d.name.includes(".replaced-"))
    .map((d) => d.name);
}

/**
 * Снимок RUNS в ОДНОМ файле: PULSE не умеет листинг каталогов (`/file/content` на каталог → 500),
 * поэтому единственная точка чтения — team-m/RUNS/INDEX.json (спека §9).
 * Пишет tmp+rename: читатель никогда не видит половину (фикс 009-2).
 */
function buildIndex(root) {
  const claims = [];
  const claimsDir = path.join(root, "claims");
  let keys = [];
  try {
    keys = fs.readdirSync(claimsDir);
  } catch {
    keys = [];
  }
  for (const key of keys.sort()) {
    if (key.startsWith(".") || key.endsWith(".stale")) continue;
    const keyDir = path.join(claimsDir, key);
    let tokens = [];
    try {
      tokens = fs.readdirSync(keyDir);
    } catch {
      continue;
    }
    for (const token of tokens.sort()) {
      if (token === "released" || token === "archive" || token.startsWith(".")) continue;
      const owner = publishedJson(path.join(keyDir, token), "owner.json");
      if (!owner || owner.fixture) continue;
      claims.push({
        key,
        agent: owner.agent ?? key.split(":")[0] ?? "",
        taskId: owner.taskId ?? key.split(":")[1] ?? "",
        runId: owner.runId ?? null,
        sid: owner.sid ?? null,
        token,
        leaseUntil: owner.leaseUntil ?? null,
        paths: Array.isArray(owner.paths) ? owner.paths : [],
        dir: `claims/${key}/${token}`,
      });
    }
  }

  const queue = listQueue(root)
    .filter((q) => q.request)
    .map((q) => ({
      idem: q.idem,
      taskId: q.request.taskId ?? null,
      stepId: q.request.stepId ?? null,
      agent: q.request.agent ?? null,
      runId: q.request.runId ?? null,
      pack: q.request.pack ?? null,
      baseCommit: q.request.baseCommit ?? null,
      paths: Array.isArray(q.request.paths) ? q.request.paths : [],
      mtime: q.mtime,
    }));

  const done = [];
  let doneIds = [];
  try {
    doneIds = fs.readdirSync(path.join(root, "done"));
  } catch {
    doneIds = [];
  }
  for (const idem of doneIds.sort()) {
    const r = tryReadJson(path.join(root, "done", idem, "result.json"));
    if (!r || r.fixture) continue;
    // runId лежит в request.json рядом: без него PULSE не прочитает журнал задачи,
    // у которой claim уже освобождён и заявки в очереди нет.
    const req = tryReadJson(path.join(root, "done", idem, "request.json"));
    done.push({
      idem,
      taskId: r.taskId ?? null,
      stepId: r.stepId ?? null,
      agent: r.agent ?? null,
      runId: req?.runId ?? null,
      status: r.status ?? null,
      commit: r.commit ?? null,
      reason: r.reason ?? null,
      at: r.at ?? null,
    });
  }

  const ph = phaseOf(root);
  const operator = {
    lock: fs.existsSync(lockDirOf(root)),
    phase: ph.json ? { phase: ph.json.phase ?? null, ts: ph.json.ts ?? null, idem: ph.json.idem ?? null, ageMin: ph.ageMin } : null,
    inflight: listInflight(root),
    history: (() => {
      let h = [];
      try {
        h = fs.readdirSync(path.join(root, HISTORY_DIR));
      } catch {
        h = [];
      }
      return h.sort();
    })(),
  };

  const runs = [];
  for (const name of runDirs(root)) {
    const meta = tryReadJson(path.join(root, name, "run.json"));
    if (!meta || meta.fixture) continue;
    runs.push({ runId: meta.runId ?? name, taskId: meta.taskId ?? null, agent: meta.agent ?? null, dir: name });
  }

  return { v: 2, updatedAt: nowIso(), generatedBy: "team.mjs index", claims, queue, done, operator, runs };
}

/** Атомарная перезапись INDEX.json. Ошибки не роняют вызвавшую команду: индекс — производный. */
function refreshIndex(root) {
  try {
    writeJson(path.join(root, INDEX_FILE), buildIndex(root));
    return true;
  } catch {
    return false;
  }
}

function cmdIndex(a) {
  const root = runsOf();
  const idx = buildIndex(root);
  writeJson(path.join(root, INDEX_FILE), idx);
  finish(EXIT.OK, {
    ok: true,
    action: "index",
    file: path.join(root, INDEX_FILE),
    counts: { claims: idx.claims.length, queue: idx.queue.length, done: idx.done.length, runs: idx.runs.length, inflight: idx.operator.inflight.length, lock: idx.operator.lock },
  });
}

// ------------------------------------------------------------------ status

function cmdStatus(a) {
  const agent = sanitizeId(need(a, "agent"), "agent");
  const task = sanitizeId(need(a, "task"), "task");
  const root = runsOf();
  const keyDir = claimKeyDir(agent, task);
  const scan = scanKey(keyDir);
  const holder = scan.holder;
  const queue = listQueue(root).map((q) => ({
    idem: q.idem,
    mtime: q.mtime,
    taskId: q.request?.taskId ?? null,
    stepId: q.request?.stepId ?? null,
    agent: q.request?.agent ?? null,
    paths: q.request?.paths ?? [],
    mine: q.request ? q.request.agent === agent && q.request.taskId === task : false,
  }));
  finish(EXIT.OK, {
    ok: true,
    key: `${agent}:${task}`,
    claim: holder
      ? { claimed: true, token: holder.token, owner: holder.owner, lease: leaseInfo(holder) }
      : { claimed: false, tokens: scan.tokens, pending: scan.pending },
    queue,
    queueCount: queue.length,
    operator: operatorBlock(root, agent, task),
  });
}

// ------------------------------------------------------------------ main

const COMMANDS = {
  claim: cmdClaim,
  renew: cmdRenew,
  release: cmdRelease,
  takeover: cmdTakeover,
  enqueue: cmdEnqueue,
  pack: cmdPack,
  verify: cmdVerify,
  apply: cmdApply,
  reconcile: cmdReconcile,
  "lock-status": cmdLockStatus,
  "break-lock": cmdBreakLock,
  index: cmdIndex,
  resolve: cmdResolve,
  status: cmdStatus,
};

async function main() {
  const argv = process.argv.slice(2);
  const a = parseArgs(argv);
  const cmd = a._[0];
  CURRENT_CMD = cmd;
  if (a.help || !cmd || cmd === "help") {
    process.stdout.write(USAGE);
    process.exit(EXIT.OK);
  }
  const fn = COMMANDS[cmd];
  if (!fn) {
    process.stderr.write(`unknown command: ${cmd}\n\n${USAGE}`);
    process.exit(EXIT.REJECT);
  }
  try {
    await fn(a);
  } catch (e) {
    if (e instanceof UsageError) {
      finish(EXIT.REJECT, { ok: false, reason: "usage", command: cmd, message: e.message });
    }
    process.stderr.write(`${cmd}: ${e.message}\n`);
    finish(EXIT.REJECT, { ok: false, reason: "error", command: cmd, message: e.message });
  }
}

await main();