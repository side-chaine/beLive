// team-m/tools/team.test.mjs — M1 · node:test + assert, ноль зависимостей.
// Запуск: node --test team-m/tools/team.test.mjs
// Всё живёт в /tmp: временный git-репо и TEAM_RUNS_DIR снаружи beLive.

import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  ensureDir,
  foldEvents,
  git,
  gitText,
  idemKey,
  readJson,
  readJsonl,
  runsRoot,
  sanitizeGlob,
  sanitizeId,
  sanitizeRelPath,
  sha256,
  uuid,
  writeJson,
} from "./lib.mjs";

const TEAM = fileURLToPath(new URL("./team.mjs", import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "team-m1-"));

// ---------------------------------------------------------------- helpers

function makeRepo(name) {
  const dir = path.join(TMP, name);
  ensureDir(path.join(dir, "src/a"));
  ensureDir(path.join(dir, "src/b"));
  ensureDir(path.join(dir, "components"));
  fs.writeFileSync(path.join(dir, "src/a/x.ts"), "export const x = 1;\n");
  fs.writeFileSync(path.join(dir, "src/b/y.ts"), "export const y = 2;\n");
  fs.writeFileSync(path.join(dir, "components/z.ts"), "export const z = 3;\n");
  git(dir, ["init", "-q", "-b", "main", "."]);
  git(dir, ["config", "user.email", "team-m1@test.local"]);
  git(dir, ["config", "user.name", "team-m1"]);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-qm", "base"]);
  return dir;
}

function makeEnv(name) {
  const repo = makeRepo(name);
  const runs = ensureDir(path.join(TMP, `${name}-runs`));
  return { repo, runs, env: { ...process.env, TEAM_RUNS_DIR: runs } };
}

function cli(args, { repo, runs }) {
  const r = spawnSync(process.execPath, [TEAM, ...args], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, TEAM_RUNS_DIR: runs },
  });
  let json = null;
  try {
    json = JSON.parse(r.stdout);
  } catch {
    /* команда без JSON (--help/usage) */
  }
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, json };
}

function cliAsync(args, { repo, runs }) {
  return new Promise((res, rej) => {
    const p = spawn(process.execPath, [TEAM, ...args], {
      cwd: repo,
      env: { ...process.env, TEAM_RUNS_DIR: runs },
    });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", rej);
    p.on("close", (code) => {
      let json = null;
      try {
        json = JSON.parse(out);
      } catch {
        /* не JSON */
      }
      res({ code, stdout: out, stderr: err, json });
    });
  });
}

const commit = (env, files) => {
  const repo = env.repo;
  for (const [rel, data] of Object.entries(files)) {
    const abs = path.join(repo, rel);
    ensureDir(path.dirname(abs));
    fs.writeFileSync(abs, data);
  }
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "next"]);
  return gitText(repo, ["rev-parse", "HEAD"]).trim();
};

/** Claim, чтобы у задачи была зона ответственности (claim ∪ zone). */
function claim(env, over = {}) {
  const args = [
    "claim",
    "--agent", over.agent ?? "001",
    "--task", over.task ?? "AGT-01",
    "--run", over.run ?? "run-1",
    "--sid", over.sid ?? "ses_test",
    "--paths", over.paths ?? "src/a/**,team-m/zones/001/**",
    "--lease-min", String(over.leaseMin ?? 30),
  ];
  if (over.base) args.push("--base", over.base);
  const r = cli(args, env);
  assert.equal(r.code, 0, `claim failed: ${r.stdout}${r.stderr}`);
  return r.json;
}

/** Ручная публикация пакета + заявки в очередь — для невалидных патчей. */
function craftQueue(env, { patch, paths, base, agent = "001", task = "AGT-C", step = "craft", zone = "001" }) {
  const patchSha = sha256(patch);
  const idem = idemKey(task, step, patchSha, base);
  const packRel = `zones/${zone}/packs/${task}-${step}`;
  const packDir = ensureDir(path.join(env.repo, "team-m", packRel));
  fs.writeFileSync(path.join(packDir, "change.patch"), patch);
  writeJson(path.join(packDir, "meta.json"), {
    v: 2,
    taskId: task,
    stepId: step,
    agent,
    zone,
    baseCommit: base,
    paths,
    patchSha,
    idem,
    createdAt: new Date().toISOString(),
  });
  writeJson(path.join(env.runs, "queue", idem, "request.json"), {
    v: 2,
    idem,
    taskId: task,
    stepId: step,
    runId: "run-1",
    agent,
    pack: packRel,
    baseCommit: base,
    paths,
    requestedAt: new Date().toISOString(),
  });
  return idem;
}

const headOf = (env) => gitText(env.repo, ["rev-parse", "HEAD"]).trim();

const diffPatch = (rel, from, to, mode = 100644) =>
  [
    `diff --git a/${rel} b/${rel}`,
    `index 1111111..2222222 ${mode}`,
    `--- a/${rel}`,
    `+++ b/${rel}`,
    "@@ -1 +1 @@",
    `-${from}`,
    `+${to}`,
    "",
  ].join("\n");

// ---------------------------------------------------------------- 1. sanitize

test("sanitize: '..', '/abs', '.git/hooks', пустой → throw", () => {
  assert.throws(() => sanitizeId(".."));
  assert.throws(() => sanitizeId("/abs"));
  assert.throws(() => sanitizeId(".git/hooks"));
  assert.throws(() => sanitizeId(""));
  assert.throws(() => sanitizeId("a".repeat(65)));
  assert.throws(() => sanitizeId("../escape"));
  assert.throws(() => sanitizeId("витя"));

  assert.throws(() => sanitizeRelPath(".."));
  assert.throws(() => sanitizeRelPath("/abs/x.ts"));
  assert.throws(() => sanitizeRelPath(".git/hooks/post-commit"));
  assert.throws(() => sanitizeRelPath(""));
  assert.throws(() => sanitizeRelPath("src//x.ts"));
  assert.throws(() => sanitizeRelPath("src/../x.ts"));
  assert.throws(() => sanitizeGlob("team-m/zones/001/**/../.."));

  assert.equal(sanitizeId("AGT-04"), "AGT-04");
  assert.equal(sanitizeRelPath("src/a/x.ts"), "src/a/x.ts");
  assert.equal(sanitizeGlob("team-m/zones/001/**"), "team-m/zones/001/**");

  // namespace-ключ claim: `..` в идентификаторе не проходит даже под видом id
  assert.throws(() => sanitizeId(`:${sanitizeId("ok")}:..`));
});

// ---------------------------------------------------------------- 2. гонка claim

test("20 параллельных claim одной задачи: ровно 1 победитель, 19 exit 3 с owner", async () => {
  const env = makeEnv("race-claim");
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, i) => cliAsync(
      ["claim", "--agent", "001", "--task", "AGT-R", "--run", "run-1", "--sid", `ses_${i}`, "--paths", "src/a/**", "--lease-min", "30"],
      env,
    )),
  );
  const won = results.filter((r) => r.code === 0);
  const lost = results.filter((r) => r.code === 3);
  assert.equal(won.length, 1, `победителей: ${won.length}`);
  assert.equal(lost.length, 19, `exit 3: ${lost.length}`);
  for (const r of lost) {
    assert.equal(r.json.reason, "held");
    assert.equal(r.json.owner.token, won[0].json.token);
    assert.equal(r.json.owner.sid, won[0].json.owner.sid);
    assert.ok(r.json.lease.leaseUntil);
  }
  const keyDir = path.join(env.runs, "claims", "001:AGT-R");
  const tokens = fs.readdirSync(keyDir).filter((n) => !["released", "archive"].includes(n) && !n.startsWith("."));
  assert.equal(tokens.length, 1, "в каталоге ключа ровно один token-каталог");
  assert.ok(readJson(path.join(keyDir, tokens[0], "owner.json")).token);
});

// ---------------------------------------------------------------- 3. lease

test("renew продлевает; takeover после старого lease забирает; старый token не может renew (exit 4)", async () => {
  const env = makeEnv("lease");
  const c = claim(env, { task: "AGT-L", paths: "src/a/**" });
  const token = c.token;
  const dir = path.join(env.runs, "claims", "001:AGT-L", token);

  const before = fs.statSync(path.join(dir, "renew.1")).mtimeMs;
  const r1 = cli(["renew", "--agent", "001", "--task", "AGT-L", "--token", token], env);
  assert.equal(r1.code, 0, r1.stdout + r1.stderr);
  assert.equal(r1.json.renew, 2);
  assert.ok(fs.existsSync(path.join(dir, "renew.2")));
  assert.ok(fs.statSync(path.join(dir, "renew.2")).mtimeMs >= before);
  assert.ok(new Date(r1.json.lease.leaseUntil).getTime() > before + 60000);

  // живой lease — takeover не проходит
  const live = cli(["takeover", "--agent", "001", "--task", "AGT-L", "--run", "run-2", "--sid", "ses_new", "--paths", "src/a/**"], env);
  assert.equal(live.code, 3, "takeover при живом lease → exit 3");
  assert.equal(live.json.reason, "lease-live");

  // искусственно старый lease: отмотаем mtime renew.* на 3 часа назад
  const old = Date.now() - 3 * 3600 * 1000;
  for (const f of fs.readdirSync(dir).filter((f) => /^renew\.\d+$/.test(f))) {
    fs.utimesSync(path.join(dir, f), old / 1000, old / 1000);
  }

  const tk = cli(["takeover", "--agent", "001", "--task", "AGT-L", "--run", "run-2", "--sid", "ses_new", "--paths", "src/a/**", "--lease-min", "30"], env);
  assert.equal(tk.code, 0, tk.stdout + tk.stderr);
  assert.equal(tk.json.takenOver, true);
  assert.notEqual(tk.json.token, token);
  assert.ok(fs.existsSync(path.join(env.runs, "claims", "001:AGT-L", "archive", token, "owner.json")), "старый токен в archive/");

  // старый token больше не продлевается — fail-closed
  const dead = cli(["renew", "--agent", "001", "--task", "AGT-L", "--token", token], env);
  assert.equal(dead.code, 4);
  assert.equal(dead.json.reason, "token-gone");

  // событие claim.takenover в журнале прогона, fold — по seq
  const { events, skipped } = readJsonl(path.join(env.runs, "run-2", "events.jsonl"));
  assert.equal(skipped, 0);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "claim.takenover");
  assert.equal(events[0].from, token);
  assert.equal(events[0].to, tk.json.token);
  const folded = foldEvents(events, 1);
  assert.equal(folded.orphans, 1, "событие чужого planRev — orphan");
  assert.deepEqual(folded.steps, []);
});

// ---------------------------------------------------------------- 4. гонка enqueue

test("20 параллельных enqueue одного idem: 1 каталог, 19 exit 0 duplicate", async () => {
  const env = makeEnv("race-enqueue");
  const c = claim(env, { task: "AGT-E" });
  const scratch = path.join(env.runs, "scratch.ts");
  fs.writeFileSync(scratch, "export const x = 2;\n");
  const pk = cli(["pack", "--agent", "001", "--zone", "001", "--task", "AGT-E", "--step", "step1", "--path", "src/a/x.ts", "--content-file", scratch, "--base", headOf(env)], env);
  assert.equal(pk.code, 0, pk.stdout + pk.stderr);
  const idem = pk.json.idem;
  assert.ok(c.token);

  const args = ["enqueue", "--agent", "001", "--task", "AGT-E", "--step", "step1", "--run", "run-1", "--pack", "team-m/zones/001/packs/AGT-E-step1", "--paths", "src/a/x.ts", "--base", headOf(env)];
  const results = await Promise.all(Array.from({ length: 20 }, () => cliAsync(args, env)));
  const fresh = results.filter((r) => r.code === 0 && r.json.duplicate !== true);
  const dup = results.filter((r) => r.code === 0 && r.json.duplicate === true);
  assert.equal(fresh.length, 1, `enqueue без duplicate: ${fresh.length}`);
  assert.equal(dup.length, 19, `enqueue duplicate: ${dup.length}`);
  const dirs = fs.readdirSync(path.join(env.runs, "queue")).filter((n) => !n.startsWith("."));
  assert.deepEqual(dirs, [idem]);
  assert.equal(readJson(path.join(env.runs, "queue", idem, "request.json")).idem, idem);
});

// ---------------------------------------------------------------- 5. pack

test("pack из content-file даёт валидный патч; git apply --check — 0; повтор — тот же idem", () => {
  const env = makeEnv("pack");
  claim(env, { task: "AGT-P" });
  const scratch = path.join(env.runs, "scratch-x.ts");
  fs.writeFileSync(scratch, "export const x = 42;\n");
  const p1 = cli(["pack", "--agent", "001", "--zone", "001", "--task", "AGT-P", "--step", "step1", "--path", "src/a/x.ts", "--content-file", scratch, "--base", headOf(env)], env);
  assert.equal(p1.code, 0, p1.stdout + p1.stderr);
  assert.ok(p1.json.idem);
  const packDir = path.join(env.repo, "team-m/zones/001/packs/AGT-P-step1");
  for (const f of ["meta.json", "change.patch", "accept.md"]) assert.ok(fs.existsSync(path.join(packDir, f)), f);

  const patch = fs.readFileSync(path.join(packDir, "change.patch"), "utf8");
  assert.match(patch, /diff --git a\/src\/a\/x\.ts b\/src\/a\/x\.ts/);
  assert.match(patch, /--- a\/src\/a\/x\.ts/);
  assert.match(patch, /\+\+\+ b\/src\/a\/x\.ts/);

  // патч сам себя проверяет и применим к базе
  const numstat = git(env.repo, ["apply", "--numstat", path.join(packDir, "change.patch")]).toString("utf8");
  assert.match(numstat, /src\/a\/x\.ts/);
  assert.equal(git(env.repo, ["apply", "--check", path.join(packDir, "change.patch")]).toString("utf8"), "");

  // повтор — тот же idem, duplicate
  const p2 = cli(["pack", "--agent", "001", "--zone", "001", "--task", "AGT-P", "--step", "step1", "--path", "src/a/x.ts", "--content-file", scratch, "--base", headOf(env)], env);
  assert.equal(p2.code, 0);
  assert.equal(p2.json.idem, p1.json.idem, "повторный pack даёт тот же idem");
  assert.equal(p2.json.duplicate, true);

  // pack НЕ пишет в продукт
  assert.equal(gitText(env.repo, ["status", "--short", "--", "src"]).trim(), "", "src не тронут");
});

// ---------------------------------------------------------------- 6. verify

test("verify: свой путь — 0; девять видов чужого — 1", () => {
  const env = makeEnv("verify");
  const base = headOf(env);
  claim(env, { task: "AGT-V", paths: "src/a/**,team-m/zones/001/**", base });

  const good = craftQueue(env, { patch: diffPatch("src/a/x.ts", "export const x = 1;", "export const x = 2;"), paths: ["src/a/x.ts"], base, task: "AGT-V", step: "ok" });
  const okRes = cli(["verify", "--idem", good], env);
  assert.equal(okRes.code, 0, okRes.stdout + okRes.stderr);
  assert.equal(okRes.json.verdict, "pass");
  assert.deepEqual([...new Set(okRes.json.paths)], ["src/a/x.ts"]);

  const cases = [
    ["чужой путь", diffPatch("components/z.ts", "export const z = 3;", "export const z = 4;"), "out-of-scope"],
    [
      "rename from чужой зоны",
      ["diff --git a/components/z.ts b/src/a/z.ts", "similarity index 100%", "rename from components/z.ts", "rename to src/a/z.ts", ""].join("\n"),
      "out-of-scope",
    ],
    [
      "delete чужого",
      ["diff --git a/components/z.ts b/components/z.ts", "deleted file mode 100644", "index 1111111..0000000", "--- a/components/z.ts", "+++ /dev/null", "@@ -1 +0,0 @@", "-export const z = 3;", ""].join("\n"),
      "out-of-scope",
    ],
    [
      "create чужого",
      ["diff --git a/components/new.ts b/components/new.ts", "new file mode 100644", "index 0000000..2222222", "--- /dev/null", "+++ b/components/new.ts", "@@ -0,0 +1 @@", "+export const n = 1;", ""].join("\n"),
      "out-of-scope",
    ],
    [
      "mode 120000",
      ["diff --git a/src/a/link.ts b/src/a/link.ts", "new file mode 120000", "index 0000000..2222222", "--- /dev/null", "+++ b/src/a/link.ts", "@@ -0,0 +1 @@", "+export const l = 1;", ""].join("\n"),
      "mode-not-allowed",
    ],
    [".git/hooks/post-commit", binaryOrText("src/a/x.ts"), "git-path"],
    [
      "абсолютный путь",
      ["diff --git a//etc/passwd b//etc/passwd", "index 1111111..2222222 100644", "--- /etc/passwd", "+++ /etc/passwd", "@@ -1 +1 @@", "-a", "+b", ""].join("\n"),
      "absolute-path",
    ],
    [
      ".. в пути",
      ["diff --git a/../evil.ts b/../evil.ts", "index 1111111..2222222 100644", "--- a/../evil.ts", "+++ b/../evil.ts", "@@ -1 +1 @@", "-a", "+b", ""].join("\n"),
      "dot-segment",
    ],
  ];

  let stepNo = 0;
  for (const [name, patch, reason] of cases) {
    stepNo++;
    const idem = craftQueue(env, { patch, paths: ["src/a/**"], base, task: "AGT-V", step: `case${stepNo}` });
    const r = cli(["verify", "--idem", idem], env);
    assert.equal(r.code, 1, `${name}: ожидался exit 1, получен ${r.code} (${r.stdout})`);
    assert.ok(
      (r.json.reasons || []).some((x) => x.includes(reason)),
      `${name}: причина ${reason} не найдена в ${JSON.stringify(r.json.reasons)}`,
    );
  }

  // бинарный патч — отдельный кейс: нужен настоящий GIT binary patch
  const binIdem = craftQueue(env, { patch: realBinaryPatch(env), paths: ["src/a/**"], base, task: "AGT-V", step: "binary" });
  const bin = cli(["verify", "--idem", binIdem], env);
  assert.equal(bin.code, 1, `бинарный патч: ${bin.stdout}`);
  assert.ok((bin.json.reasons || []).some((x) => x.includes("binary")), JSON.stringify(bin.json.reasons));
});

// настоящий бинарный патч, который git понимает (numstat: `-  -  path`)
function realBinaryPatch(env) {
  const abs = path.join(env.repo, "src/a/blob.bin");
  fs.writeFileSync(abs, Buffer.from([0, 1, 2, 3, 0, 255, 7, 0, 9]));
  git(env.repo, ["add", "-A"]);
  const patch = gitText(env.repo, ["diff", "--cached", "--binary", "--", "src/a/blob.bin"]);
  git(env.repo, ["reset", "-q", "--hard", "HEAD"]);
  return patch;
}

// .git/** не должен попасть в numstat-прогон как рабочий путь
function binaryOrText(rel) {
  return ["diff --git a/.git/hooks/post-commit b/.git/hooks/post-commit", "new file mode 100755", "index 0000000..2222222", "--- /dev/null", "+++ b/.git/hooks/post-commit", "@@ -0,0 +1 @@", "+#!/bin/sh", ""].join("\n");
}

// ---------------------------------------------------------------- 7. base

test("base path-scoped: чужой коммит — verify 0; тронутый путь — 12 (тело http 412); грязный index — reject", () => {
  const env = makeEnv("base");
  const base = headOf(env);
  claim(env, { task: "AGT-B", paths: "src/a/**", base });
  const idem = craftQueue(env, { patch: diffPatch("src/a/x.ts", "export const x = 1;", "export const x = 2;"), paths: ["src/a/x.ts"], base, task: "AGT-B", step: "s" });

  const pass0 = cli(["verify", "--idem", idem], env);
  assert.equal(pass0.code, 0, pass0.stdout + pass0.stderr);

  // несвязанный коммит — пакет остаётся валидным (ST-08)
  commit(env, { "src/b/y.ts": "export const y = 99;\n" });
  const pass1 = cli(["verify", "--idem", idem], env);
  assert.equal(pass1.code, 0, `несвязанный коммит ⇒ exit 0, получено ${pass1.code}: ${pass1.stdout}`);

  // коммит, тронувший путь пакета — base drift
  const head = commit(env, { "src/a/x.ts": "export const x = 777;\n" });
  const drift = cli(["verify", "--idem", idem], env);
  assert.equal(drift.code, 12, drift.stdout + drift.stderr);
  assert.equal(drift.json.exit, 12);
  assert.equal(drift.json.http, 412, "HTTP-класс отдаётся в теле ответа");
  assert.equal(drift.json.reason, "base-drift");
  assert.ok(head);

  // грязный index по пути пакета ловится --check --index: отдельный пакет с базой = HEAD
  const fresh = headOf(env);
  const freshIdem = craftQueue(env, {
    patch: diffPatch("src/a/x.ts", "export const x = 777;", "export const x = 888;"),
    paths: ["src/a/x.ts"],
    base: fresh,
    task: "AGT-B",
    step: "fresh",
  });
  assert.equal(cli(["verify", "--idem", freshIdem], env).code, 0, "пакет с базой = HEAD проходит");
  fs.writeFileSync(path.join(env.repo, "src/a/x.ts"), "export const x = 'dirty';\n");
  git(env.repo, ["add", "src/a/x.ts"]);
  const dirty = cli(["verify", "--idem", freshIdem], env);
  assert.equal(dirty.code, 1, dirty.stdout + dirty.stderr);
  assert.equal(dirty.json.reason, "apply-check-failed", JSON.stringify(dirty.json));
  git(env.repo, ["reset", "-q", "--hard", "HEAD"]);

  // после отката пути verify снова зелёный
  const clean = cli(["verify", "--idem", freshIdem], env);
  assert.equal(clean.code, 0, clean.stdout + clean.stderr);
});

// ---------------------------------------------------------------- 8. resolve

test("resolve rejected: очередь пуста, done/<idem>/result.json есть", () => {
  const env = makeEnv("resolve");
  const base = headOf(env);
  claim(env, { task: "AGT-R2" });
  const scratch = path.join(env.runs, "scratch.ts");
  fs.writeFileSync(scratch, "export const x = 5;\n");
  const pk = cli(["pack", "--agent", "001", "--zone", "001", "--task", "AGT-R2", "--step", "s", "--path", "src/a/x.ts", "--content-file", scratch, "--base", base], env);
  const enq = cli(["enqueue", "--agent", "001", "--task", "AGT-R2", "--step", "s", "--run", "run-1", "--pack", "team-m/zones/001/packs/AGT-R2-s", "--paths", "src/a/x.ts", "--base", base], env);
  assert.equal(enq.code, 0, enq.stdout + enq.stderr);
  const idem = pk.json.idem;
  assert.ok(fs.existsSync(path.join(env.runs, "queue", idem)));

  const r = cli(["resolve", "--idem", idem, "--status", "rejected", "--reason", "gate"], env);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(r.json.queueEmpty, true);
  assert.ok(!fs.existsSync(path.join(env.runs, "queue", idem)), "idem ушёл из очереди");
  const result = readJson(path.join(env.runs, "done", idem, "result.json"));
  assert.equal(result.status, "rejected");
  assert.equal(result.reason, "gate");
  assert.ok(result.at);
  assert.deepEqual(result.paths, ["src/a/x.ts"]);

  // повтор resolve — no-op, не ошибка
  const again = cli(["resolve", "--idem", idem, "--status", "rejected", "--reason", "gate"], env);
  assert.equal(again.code, 0);
  assert.equal(again.json.duplicate, true);

  // reason — enum, не свободная строка
  const bad = cli(["resolve", "--idem", idem, "--status", "rejected", "--reason", "потому что"], env);
  assert.equal(bad.code, 1);
});

// ---------------------------------------------------------------- 9. порядок очереди

test("порядок очереди — по mtime каталога (старше — первым), не по ISO", () => {
  const env = makeEnv("order");
  const base = headOf(env);
  claim(env, { task: "AGT-Q" });
  const mk = (step, body) => {
    const scratch = path.join(env.runs, `s-${step}.ts`);
    fs.writeFileSync(scratch, body);
    assert.equal(cli(["pack", "--agent", "001", "--zone", "001", "--task", "AGT-Q", "--step", step, "--path", "src/a/x.ts", "--content-file", scratch, "--base", base], env).code, 0);
    const r = cli(["enqueue", "--agent", "001", "--task", "AGT-Q", "--step", step, "--run", "run-1", "--pack", `team-m/zones/001/packs/AGT-Q-${step}`, "--paths", "src/a/x.ts", "--base", base], env);
    assert.equal(r.code, 0, r.stdout + r.stderr);
    return r.json.idem;
  };
  const first = mk("s1", "export const x = 11;\n");
  const second = mk("s2", "export const x = 22;\n");

  // отмотаем mtime: s1 должен стать старше s2
  const qd = path.join(env.runs, "queue");
  const old = Date.now() - 3600 * 1000;
  fs.utimesSync(path.join(qd, first), old / 1000, old / 1000);
  const st = cli(["status", "--agent", "001", "--task", "AGT-Q"], env);
  assert.equal(st.code, 0, st.stdout + st.stderr);
  assert.equal(st.json.queueCount, 2);
  assert.deepEqual(st.json.queue.map((q) => q.idem), [first, second], "каталог старше — первым");
  assert.equal(st.json.claim.claimed, true);
  assert.ok(st.json.claim.lease.leaseUntil);
  assert.ok(st.json.queue.every((q) => q.mine === true));
});

// ---------------------------------------------------------------- 10. границы

test("CLI: /mnt/c запрещён, apply|reconcile — P2 (exit 2), renew по чужому токену — exit 4", () => {
  const env = makeEnv("bounds");

  const p2 = cli(["apply", "--idem", "x", "--apply"], env);
  assert.equal(p2.code, 2);
  assert.equal(p2.json.reason, "confirm-required");
  assert.equal(cli(["reconcile", "--check"], env).code, 0);

  // внешний TEAM_RUNS_DIR на /mnt/c отвергается
  const old = process.env.TEAM_RUNS_DIR;
  process.env.TEAM_RUNS_DIR = "/mnt/c/Users/nikit/opencode-bridge/RUNS";
  try {
    assert.throws(() => runsRoot(), /\/mnt\/c/);
  } finally {
    process.env.TEAM_RUNS_DIR = old;
  }

  const c = claim(env, { task: "AGT-Z" });
  const alien = cli(["renew", "--agent", "001", "--task", "AGT-Z", "--token", "00000000-0000-4000-8000-000000000000"], env);
  assert.equal(alien.code, 4);

  // release освобождает задачу
  const rel = cli(["release", "--agent", "001", "--task", "AGT-Z", "--token", c.token], env);
  assert.equal(rel.code, 0, rel.stdout + rel.stderr);
  assert.ok(fs.existsSync(path.join(env.runs, "claims", "001:AGT-Z", "released", c.token, "owner.json")));
  assert.equal(cli(["claim", "--agent", "001", "--task", "AGT-Z", "--run", "run-9", "--sid", "ses_after", "--paths", "src/a/**"], env).code, 0);

  // help
  const help = cli(["--help"], env);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /EXIT CODES/);
});

// ================================================================ P2 · лейн Оператора (dry-run)

/** claim (идемпотентно) → pack → enqueue. Возвращает idem и базу. */
function queuePack(env, { task, step, content, run = "run-1", base = null, paths = "src/a/x.ts" }) {
  const b = base || headOf(env);
  const st = cli(["status", "--agent", "001", "--task", task], env);
  if (!st.json.claim.claimed) claim(env, { task, paths: "src/a/**", base: b });
  const scratch = path.join(env.runs, `scratch-${task}-${step}.ts`);
  fs.writeFileSync(scratch, content);
  const pk = cli(["pack", "--agent", "001", "--zone", "001", "--task", task, "--step", step, "--path", paths, "--content-file", scratch, "--base", b], env);
  assert.equal(pk.code, 0, pk.stdout + pk.stderr);
  const en = cli(["enqueue", "--agent", "001", "--task", task, "--step", step, "--run", run, "--pack", `team-m/zones/001/packs/${task}-${step}`, "--paths", paths, "--base", b], env);
  assert.equal(en.code, 0, en.stdout + en.stderr);
  return { idem: pk.json.idem, base: b, pack: `team-m/zones/001/packs/${task}-${step}` };
}

const srcClean = (env) => assert.equal(gitText(env.repo, ["status", "--short", "--", "src"]).trim(), "", "src не тронут");

test("P2 · apply (dry-run) валидного пакета: exit 0, dryruns checked, очередь на месте, продукт цел, operator.dryrun в журнале", () => {
  const env = makeEnv("p2-ok");
  const { idem } = queuePack(env, { task: "AGT-O", step: "s", content: "export const x = 2;\n" });

  const r = cli(["apply"], env);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(r.json.mode, "dry-run");
  assert.equal(r.json.idem, idem);
  assert.equal(r.json.verdict, "checked");

  const dry = readJson(path.join(env.runs, "dryruns", `${idem}.json`));
  assert.equal(dry.status, "checked");
  assert.equal(dry.exit, 0);
  assert.deepEqual(dry.paths, ["src/a/x.ts"]);

  // очередь не тронута (dry-run не терминальный исход)
  assert.ok(fs.existsSync(path.join(env.runs, "queue", idem, "request.json")), "заявка осталась в очереди");
  assert.equal(r.json.queueUntouched, true);

  // продукт не тронут
  srcClean(env);

  // журнал Оператора — свой файл, тип operator.dryrun
  const { events } = readJsonl(path.join(env.runs, "run-1", "operator.jsonl"));
  const line = events.find((e) => e.type === "operator.dryrun");
  assert.ok(line, "operator.dryrun в operator.jsonl");
  assert.equal(line.idem, idem);
  assert.equal(line.exit, 0);
  assert.equal(line.seq, 1);

  // лейн снят, инфлайт убран, инфлайт-улика сохранена в dryruns/
  assert.ok(!fs.existsSync(path.join(env.runs, "operator.lock")), "lock снят");
  assert.deepEqual(fs.readdirSync(path.join(env.runs, "operator.inflight")), [], "inflight пуст");
  assert.ok(fs.existsSync(path.join(env.runs, "dryruns", `${idem}.inflight.json`)), "инфлайт-улика в dryruns/");
  const history = fs.readdirSync(path.join(env.runs, "operator.history"));
  assert.equal(history.length, 1);
  assert.match(history[0], new RegExp(idem));
  assert.ok(fs.existsSync(path.join(env.runs, "operator.history", history[0], "phase.json")), "phase.json ушёл в историю");
});

test("P2 · apply при base-drift: exit 12 (http 412), dryrun rejected/base, инфлайт и lock сняты", () => {
  const env = makeEnv("p2-drift");
  const { idem } = queuePack(env, { task: "AGT-D", step: "s", content: "export const x = 3;\n" });
  commit(env, { "src/a/x.ts": "export const x = 4;\n" }); // путь пакета тронут

  const r = cli(["apply"], env);
  assert.equal(r.code, 12, r.stdout + r.stderr);
  assert.equal(r.json.http, 412);
  assert.equal(r.json.reason, "base-drift");
  assert.equal(r.json.verdict, "rejected");

  const dry = readJson(path.join(env.runs, "dryruns", `${idem}.json`));
  assert.equal(dry.status, "rejected");
  assert.equal(dry.exit, 12);
  assert.equal(dry.reason, "base-drift");
  assert.equal(dry.operatorReason, "base", "reason в enum Оператора");

  assert.ok(!fs.existsSync(path.join(env.runs, "operator.lock")), "lock снят");
  assert.deepEqual(fs.readdirSync(path.join(env.runs, "operator.inflight")), [], "inflight убран");
  srcClean(env);

  const { events } = readJsonl(path.join(env.runs, "run-1", "operator.jsonl"));
  assert.ok(events.some((e) => e.type === "operator.dryrun" && e.exit === 12 && e.reason === "base"));
});

test("P2 · занятый lock: второй apply → exit 3, lock-status показывает владельца", () => {
  const env = makeEnv("p2-lock");
  queuePack(env, { task: "AGT-K", step: "s", content: "export const x = 5;\n" });
  const lock = ensureDir(path.join(env.runs, "operator.lock"));
  writeJson(path.join(lock, "phase.json"), { phase: "check", ts: new Date().toISOString(), idem: "other-idem" });

  const r = cli(["apply"], env);
  assert.equal(r.code, 3, r.stdout + r.stderr);
  assert.equal(r.json.reason, "lock-busy");
  assert.equal(r.json.lock.idem, "other-idem");
  assert.equal(r.json.lock.phase, "check");

  const st = cli(["lock-status"], env);
  assert.equal(st.code, 0);
  assert.equal(st.json.locked, true);
  assert.equal(st.json.lock.idem, "other-idem");
  assert.equal(st.json.lock.phase, "check");
  assert.ok(st.json.lock.ageMin !== null);
  assert.equal(st.json.queue.length, 1);
  assert.deepEqual(st.json.inflight, []);
  assert.ok(!fs.existsSync(path.join(env.runs, "dryruns")), "сухой прогон не дошёл до проверки");
});

test("P2 · break-lock: без --force exit 3; со stale-lock + --force lock уходит в history с записью operator.breaklock", () => {
  const env = makeEnv("p2-break");
  const lock = ensureDir(path.join(env.runs, "operator.lock"));
  const phase = path.join(lock, "phase.json");
  writeJson(phase, { phase: "check", ts: new Date().toISOString(), idem: "stale-idem" });
  const old = Date.now() - 30 * 60 * 1000;
  fs.utimesSync(phase, old / 1000, old / 1000);

  const noForce = cli(["break-lock"], env);
  assert.equal(noForce.code, 3, noForce.stdout + noForce.stderr);
  assert.equal(noForce.json.reason, "force-required");
  assert.ok(fs.existsSync(lock), "lock на месте");

  const r = cli(["break-lock", "--force"], env);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(r.json.broken, true);
  assert.equal(r.json.ageMin >= 10, true);
  assert.ok(!fs.existsSync(lock), "lock снят");
  const hist = r.json.lockHistory;
  assert.ok(fs.existsSync(path.join(hist, "operator.breaklock.json")), "запись operator.breaklock");
  const rec = readJson(path.join(hist, "operator.breaklock.json"));
  assert.equal(rec.type, "operator.breaklock");
  assert.equal(rec.idem, "stale-idem");

  // свежий lock + --force → всё равно 3
  const lock2 = ensureDir(path.join(env.runs, "operator.lock"));
  writeJson(path.join(lock2, "phase.json"), { phase: "check", ts: new Date().toISOString(), idem: "fresh" });
  const fresh = cli(["break-lock", "--force"], env);
  assert.equal(fresh.code, 3);
  assert.equal(fresh.json.reason, "lock-too-fresh");
});

test("P2 · reconcile --check: inflight → exit 5 waitingOwner; без inflight → exit 0 clean, ничего не удаляя", () => {
  const env = makeEnv("p2-recon");
  const { idem } = queuePack(env, { task: "AGT-C2", step: "s", content: "export const x = 6;\n" });

  const clean = cli(["reconcile", "--check"], env);
  assert.equal(clean.code, 0, clean.stdout + clean.stderr);
  assert.equal(clean.json.clean, true);

  writeJson(path.join(env.runs, "operator.inflight", `${idem}.json`), {
    idem,
    taskId: "AGT-C2",
    stepId: "s",
    agent: "001",
    baseCommit: headOf(env),
    paths: ["src/a/x.ts"],
    phase: "check",
    ts: new Date().toISOString(),
  });
  const busy = cli(["reconcile", "--check"], env);
  assert.equal(busy.code, 5, busy.stdout + busy.stderr);
  assert.equal(busy.json.waitingOwner, true);
  assert.equal(busy.json.idem, idem);
  assert.equal(busy.json.phase, "check");
  assert.ok(busy.json.ageMin !== null);

  // ничего не применилось и не удалилось
  assert.ok(fs.existsSync(path.join(env.runs, "operator.inflight", `${idem}.json`)), "infllight на месте");
  assert.ok(fs.existsSync(path.join(env.runs, "queue", idem, "request.json")), "заявка на месте");
  srcClean(env);

  // ломать lock при inflight нельзя даже с --force
  const lock = ensureDir(path.join(env.runs, "operator.lock"));
  const phase = path.join(lock, "phase.json");
  writeJson(phase, { phase: "check", ts: new Date().toISOString(), idem });
  const old = Date.now() - 60 * 60 * 1000;
  fs.utimesSync(phase, old / 1000, old / 1000);
  const blocked = cli(["break-lock", "--force"], env);
  assert.equal(blocked.code, 3);
  assert.equal(blocked.json.reason, "inflight-present");
});

test("P2 · apply --apply без --confirm → exit 2, продукт и очередь не тронуты", () => {
  const env = makeEnv("p2-gate");
  const { idem } = queuePack(env, { task: "AGT-G", step: "s", content: "export const x = 7;\n" });

  const r = cli(["apply", "--idem", idem, "--apply"], env);
  assert.equal(r.code, 2, r.stdout + r.stderr);
  assert.equal(r.json.reason, "confirm-required");
  assert.match(r.json.hint, /--confirm/);
  srcClean(env);
  assert.ok(fs.existsSync(path.join(env.runs, "queue", idem, "request.json")));
  assert.ok(!fs.existsSync(path.join(env.runs, "operator.lock")));
  assert.ok(!fs.existsSync(path.join(env.runs, "operator.inflight", `${idem}.json`)));
  assert.ok(!fs.existsSync(path.join(env.runs, "dryruns", `${idem}.json`)), "до GO сухого прогона не было");
});

test("P2 · apply берёт старейший по mtime idem; после dry-run очередь не очищается", () => {
  const env = makeEnv("p2-order");
  const first = queuePack(env, { task: "AGT-W", step: "s1", content: "export const x = 11;\n" });
  const second = queuePack(env, { task: "AGT-W", step: "s2", content: "export const x = 22;\n" });
  const qd = path.join(env.runs, "queue");
  const old = Date.now() - 3600 * 1000;
  fs.utimesSync(path.join(qd, first.idem), old / 1000, old / 1000);

  const r = cli(["apply"], env);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(r.json.idem, first.idem, "взят старейший каталог очереди");
  assert.equal(r.json.selected.order, 0);

  // второй проход берёт того же старейшего: очередь не очищена
  const r2 = cli(["apply"], env);
  assert.equal(r2.code, 0, r2.stdout + r2.stderr);
  assert.equal(r2.json.idem, first.idem, "очередь не очищена — старейший снова первый");
  assert.notEqual(r2.json.idem, second.idem);
  assert.deepEqual(fs.readdirSync(qd).sort(), [first.idem, second.idem].sort(), "dry-run не чистит очередь");
  const dry = fs.readdirSync(path.join(env.runs, "dryruns")).sort();
  assert.deepEqual(dry, [`${first.idem}.inflight.json`, `${first.idem}.json`].sort(), "артефакты сухого прогона по взятому idem");
  srcClean(env);
});

test("P2 · status отдаёт блок operator {lock, inflight, dryrun}", () => {
  const env = makeEnv("p2-status");
  const { idem } = queuePack(env, { task: "AGT-S", step: "s", content: "export const x = 8;\n" });
  const before = cli(["status", "--agent", "001", "--task", "AGT-S"], env);
  assert.equal(before.code, 0);
  assert.equal(before.json.operator.lock.locked, false);
  assert.deepEqual(before.json.operator.inflight, []);
  assert.equal(before.json.operator.dryrun, null);

  assert.equal(cli(["apply"], env).code, 0);
  const after = cli(["status", "--agent", "001", "--task", "AGT-S"], env);
  assert.equal(after.json.operator.dryrun.idem, idem);
  assert.equal(after.json.operator.dryrun.status, "checked");
  assert.equal(after.json.operator.inflight.length, 0);
});
// ================================================================ P2 · регресс: точный путь в claim (без глоба)

test("P2 · регресс: claim с ТОЧНЫМ путём → dry-run checked; точный путь чужого агента → reject", () => {
  const env = makeEnv("p2-exact");
  commit(env, {
    "team-m/M1-P2-ACCEPTANCE.md": "# acceptance\n\nv1\n",
    "team-m/OTHER-ACCEPTANCE.md": "# other\n\nv1\n",
  });
  const base = headOf(env);

  // claim 001:AGT-19 — ТОЧНЫЙ путь, ни одного `*`
  const mine = claim(env, { task: "AGT-19", paths: "team-m/M1-P2-ACCEPTANCE.md", base });
  assert.deepEqual(mine.owner.paths, ["team-m/M1-P2-ACCEPTANCE.md"]);
  assert.ok(!mine.owner.paths.some((p) => /[*?]/.test(p)), "в claim только точный путь");
  // чужой агент держит свой точный путь
  claim(env, { agent: "002", task: "AGT-20", paths: "team-m/OTHER-ACCEPTANCE.md", base });

  // 1) пакет по своему точному пути → checked
  const scratch = path.join(env.runs, "acc.md");
  fs.writeFileSync(scratch, "# acceptance\n\nv2\n");
  const pk = cli(["pack", "--agent", "001", "--zone", "001", "--task", "AGT-19", "--step", "docs", "--path", "team-m/M1-P2-ACCEPTANCE.md", "--content-file", scratch, "--base", base], env);
  assert.equal(pk.code, 0, pk.stdout + pk.stderr);
  const en = cli(["enqueue", "--agent", "001", "--task", "AGT-19", "--step", "docs", "--run", "run-2", "--pack", "team-m/zones/001/packs/AGT-19-docs", "--paths", "team-m/M1-P2-ACCEPTANCE.md", "--base", base], env);
  assert.equal(en.code, 0, en.stdout + en.stderr);
  assert.equal(en.json.idem, pk.json.idem);

  const ap = cli(["apply"], env);
  assert.equal(ap.code, 0, ap.stdout + ap.stderr);
  assert.equal(ap.json.verdict, "checked");
  assert.deepEqual(ap.json.paths, ["team-m/M1-P2-ACCEPTANCE.md"]);
  assert.equal(readJson(path.join(env.runs, "dryruns", `${pk.json.idem}.json`)).status, "checked");
  assert.ok(fs.existsSync(path.join(env.runs, "queue", pk.json.idem, "request.json")), "заявка осталась в очереди");
  assert.equal(gitText(env.repo, ["status", "--short", "--", "src", "js"]).trim(), "", "продукт не тронут");
  assert.equal(fs.readFileSync(path.join(env.repo, "team-m/M1-P2-ACCEPTANCE.md"), "utf8"), "# acceptance\n\nv1\n", "файл на диске не переписан");

  // 2) тот же claim, но патч по точному пути ЧУЖОГО агента → reject
  const scratch2 = path.join(env.runs, "other.md");
  fs.writeFileSync(scratch2, "# other\n\nv2\n");
  const pk2 = cli(["pack", "--agent", "001", "--zone", "001", "--task", "AGT-19", "--step", "docs2", "--path", "team-m/OTHER-ACCEPTANCE.md", "--content-file", scratch2, "--base", base], env);
  assert.equal(pk2.code, 0, pk2.stdout + pk2.stderr);
  const en2 = cli(["enqueue", "--agent", "001", "--task", "AGT-19", "--step", "docs2", "--run", "run-2", "--pack", "team-m/zones/001/packs/AGT-19-docs2", "--paths", "team-m/OTHER-ACCEPTANCE.md", "--base", base], env);
  assert.equal(en2.code, 0, en2.stdout + en2.stderr);

  const bad = cli(["apply", "--idem", pk2.json.idem], env);
  assert.equal(bad.code, 1, bad.stdout + bad.stderr);
  assert.equal(bad.json.verdict, "rejected");
  assert.ok((bad.json.verify.reasons || []).some((x) => x.includes("out-of-scope") && x.includes("OTHER-ACCEPTANCE.md")), JSON.stringify(bad.json.verify));
  const dryBad = readJson(path.join(env.runs, "dryruns", `${pk2.json.idem}.json`));
  assert.equal(dryBad.status, "rejected");
  assert.equal(dryBad.operatorReason, "conflict");
  assert.ok(!fs.existsSync(path.join(env.runs, "operator.lock")));
  assert.deepEqual(fs.readdirSync(path.join(env.runs, "operator.inflight")), []);
  srcClean(env);
});

test("verify: пути claim без глоба дают warn об невалидных, но не ослабляют запреты", () => {
  const env = makeEnv("exact-warn");
  const base = headOf(env);
  claim(env, { task: "AGT-W2", paths: "src/a/**" });
  // портим owner.paths: добавляем невалидный путь и прозу
  const keyDir = path.join(env.runs, "claims", "001:AGT-W2");
  const token = fs.readdirSync(keyDir).find((n) => !["released", "archive"].includes(n) && !n.startsWith("."));
  const ownerFile = path.join(keyDir, token, "owner.json");
  const owner = readJson(ownerFile);
  owner.paths = ["src/a/**", "../escape", "", "team-m/notes.md — проза"];
  writeJson(ownerFile, owner);

  const okIdem = craftQueue(env, { patch: diffPatch("src/a/x.ts", "export const x = 1;", "export const x = 2;"), paths: ["src/a/x.ts"], base, task: "AGT-W2", step: "ok" });
  const pass = cli(["verify", "--idem", okIdem], env);
  assert.equal(pass.code, 0, pass.stdout + pass.stderr);
  assert.ok(pass.json.claim.warnings.some((w) => w.includes("dot-segment") || w.includes("empty-path")), JSON.stringify(pass.json.claim));

  // запреты на месте: чужой путь, .git, .., mode, binary — всё тот же отказ
  const foreign = craftQueue(env, { patch: diffPatch("src/b/y.ts", "export const y = 2;", "export const y = 3;"), paths: ["src/a/**"], base, task: "AGT-W2", step: "foreign" });
  const r = cli(["verify", "--idem", foreign], env);
  assert.equal(r.code, 1);
  assert.ok(r.json.reasons.some((x) => x.includes("out-of-scope")));

  const gitPath = craftQueue(env, {
    patch: ["diff --git a/.git/hooks/post-commit b/.git/hooks/post-commit", "new file mode 100755", "index 0000000..2222222", "--- /dev/null", "+++ b/.git/hooks/post-commit", "@@ -0,0 +1 @@", "+#!/bin/sh", ""].join("\n"),
    paths: ["src/a/**"],
    base,
    task: "AGT-W2",
    step: "git",
  });
  const g = cli(["verify", "--idem", gitPath], env);
  assert.equal(g.code, 1);
  assert.ok(g.json.reasons.some((x) => x.includes("git-path")));
});
