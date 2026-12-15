/**
 * PULSE DOOR · тесты (node:test, zero-deps).
 *
 * Проверяем не «красиво», а РОВНО то, на чём дверь держится:
 *   · O_EXCL под конкуренцией (в процессе И между процессами) → один idem, один seq;
 *   · journal.seq монотонен и уникален, лок не остаётся висеть;
 *   · 204 = sent, повтор = no-op (второй промпт не уходит);
 *   · reconcile: маркер → delivered, тишина после grace → running (без ретрая), ошибка → failed;
 *   · serve: /health, /chat, CORS;
 *   · пути только внутри PULSE, /mnt/c fail-closed.
 *
 * Запуск: node --test team-m/tools/pulse-door.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import * as door from './pulse-door.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const DOOR = join(HERE, 'pulse-door.mjs')
const pExec = promisify(execFile)

/** Свежая PULSE-база во временном каталоге. Пути проверяются на лету — база обязана зваться PULSE. */
function freshDir() {
  const root = mkdtempSync(join(tmpdir(), 'pulse-door-test-'))
  process.env.PULSE_DIR = join(root, 'PULSE')
  return { root, dir: process.env.PULSE_DIR }
}

const inboxFiles = (dir) => (existsSync(join(dir, 'inbox')) ? readdirSync(join(dir, 'inbox')).filter((f) => f.endsWith('.json')) : [])

/** Мок opencode serve: маршруты повторяют реальные формы (:4097). Никаких shell-строк. */
function mockServe({ sessions = [], messages = [], statusMap = {}, prompt = 204, createId = 'ses_created', createAgent = null, boom = null } = {}) {
  const calls = []
  const f = async (url, init = {}) => {
    const u = String(url)
    const method = init?.method ?? 'GET'
    calls.push({ url: u, method, body: init?.body ? JSON.parse(init.body) : null })
    if (boom) throw new Error(boom)
    const json = (data, status = 200) => ({ ok: status < 400, status, json: async () => data })
    if (u.includes('/prompt_async')) {
      if (prompt >= 400) return json({ error: 'nope' }, prompt)
      return { ok: true, status: prompt, json: async () => null }
    }
    if (u.includes('/message?') || u.includes('/message&')) return json(messages)
    if (u.includes('/session/status')) return json(statusMap)
    if (method === 'POST' && u.includes('/session?')) {
      return json({ id: createId, title: 'created', ...(createAgent ? { agent: createAgent } : {}) })
    }
    if (u.includes('/session?')) return json(sessions)
    const one = u.match(/session\/(ses_[^?/]+)/)
    if (one) {
      // Реальный сервер отдаёт здесь и `agent`: именно его дверь обязана брать, а не MO-id.
      const id = decodeURIComponent(one[1])
      return json(sessions.find((x) => x.id === id) ?? { id, title: 't' })
    }
    return json({}, 404)
  }
  f.calls = calls
  return f
}

const sentTo = (f) => f.calls.filter((c) => c.url.includes('prompt_async'))

const userMsg = (idem, text = 'привет') => ({
  info: { id: 'm1', role: 'user', sessionID: 'ses_x' },
  parts: [{ type: 'text', text: `PULSE_DISPATCH ${JSON.stringify({ v: 2, idem, bundle: '', task: 'chat', step: 'chat', agent: '003_Dock', callerSid: 'pulse-door', planRev: 1 })}\n\n${text}` }],
})
const assistantMsg = () => ({ info: { id: 'm2', role: 'assistant', sessionID: 'ses_x' }, parts: [{ type: 'text', text: 'принял' }] })

// ————————————————————————————————— enqueue / O_EXCL —————————————————————————————————

test('100 параллельных enqueue одного текста → 1 запись, 1 строка журнала', async () => {
  const { dir } = freshDir()
  const res = await Promise.all(Array.from({ length: 100 }, () =>
    door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'один и тот же текст' })))
  assert.equal(res.filter((r) => r.created).length, 1, 'создатель ровно один')
  assert.equal(res.filter((r) => r.held).length, 99, 'остальные — held (no-op)')
  assert.equal(new Set(res.map((r) => r.idem)).size, 1, 'idem у всех один')
  assert.equal(inboxFiles(dir).length, 1)
  const j = door.readJournal()
  assert.equal(j.length, 1, 'журнал не размножается от повторов')
  assert.equal(j[0].seq, 1)
  assert.equal(j[0].event, 'enqueue')
  assert.ok(j[0].writer, 'в строке журнала есть writer')
})

test('разные тексты → 2 записи, 2 seq', async () => {
  const { dir } = freshDir()
  await door.enqueue({ kind: 'chat', agent: 'MO-loop', task: 'chat', text: 'первый' })
  await door.enqueue({ kind: 'chat', agent: 'MO-loop', task: 'chat', text: 'второй' })
  assert.equal(inboxFiles(dir).length, 2)
  const seqs = door.readJournal().map((l) => l.seq)
  assert.deepEqual(seqs, [1, 2])
})

test('O_EXCL держится и МЕЖДУ процессами (16 node-процессов, один текст)', async () => {
  const { dir } = freshDir()
  const runs = await Promise.all(Array.from({ length: 16 }, () => pExec(process.execPath, [
    DOOR, 'enqueue', '--kind', 'chat', '--agent', '003_Dock', '--task', 'chat', '--text', 'гонка',
  ], { env: { ...process.env, PULSE_DIR: dir } })))
  const created = runs.filter((r) => JSON.parse(r.stdout).created === true).length
  assert.equal(created, 1, 'O_EXCL: ровно один создатель')
  assert.equal(inboxFiles(dir).length, 1)
  const j = door.readJournal()
  assert.equal(j.filter((l) => l.event === 'enqueue').length, 1)
  assert.equal(j[0].seq, 1)
})

test('записи целые, seq уникальны, лок не завис', async () => {
  const { dir } = freshDir()
  await Promise.all(Array.from({ length: 20 }, (_, i) => door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: `текст ${i}` })))
  for (const f of inboxFiles(dir)) {
    const rec = JSON.parse(readFileSync(join(dir, 'inbox', f), 'utf8')) // не упадёт = нет частичного JSON
    assert.equal(rec.idem, f.replace('.json', ''))
    assert.equal(rec.status, 'queued')
  }
  const seqs = door.readJournal().map((l) => l.seq)
  assert.equal(new Set(seqs).size, seqs.length, 'seq уникальны')
  assert.deepEqual(seqs, [...seqs].sort((a, b) => a - b), 'seq монотонны')
  assert.ok(!existsSync(join(dir, 'journal.lock')), 'лock-каталог убран')
  assert.equal(readdirSync(join(dir, 'inbox')).filter((f) => f.includes('.tmp')).length, 0, 'tmp не остался в inbox')
})

test('idempotency по kind: chat и dispatch с тем же текстом — разные idem', async () => {
  const { dir } = freshDir()
  const a = await door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'x' })
  const b = await door.enqueue({ kind: 'dispatch', agent: '003_Dock', task: 'chat', text: 'x' })
  assert.notEqual(a.idem, b.idem)
  assert.equal(inboxFiles(dir).length, 2)
})

// ————————————————————————————————— dispatch —————————————————————————————————

test('dispatch с mock 204 → sent, и повтор того же idem = no-op', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: '003_Dock', agent: '003' }] })
  const { idem } = await door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'привет' })
  const d = await door.dispatch(idem, { fetchImpl: f })
  assert.equal(d.status, 'sent', '204 = принято')
  assert.equal(d.session, 'ses_dock', 'сессия найдена по ТОЧНОМУ title 003_Dock')
  const rec = door.readRecord(idem)
  assert.equal(rec.status, 'sent')
  assert.ok(rec.sentAt)
  assert.equal(rec.session, 'ses_dock')

  const again = await door.dispatch(idem, { fetchImpl: f })
  assert.equal(again.noop, true, 'повтор — no-op')
  assert.equal(sentTo(f).length, 1, 'второй промпт не уходит')
  assert.equal(door.readJournal().filter((l) => l.event === 'dispatch').length, 1)
  assert.ok(readFileSync(join(dir, 'inbox', `${idem}.json`), 'utf8').includes('"sent"'))
})

test('сессии нет → дверь СОЗДАЁТ BE:<agent>:<task>:<idem8> и шлёт туда', async () => {
  freshDir()
  const f = mockServe({ sessions: [], createId: 'ses_new' })
  const { idem } = await door.enqueue({ kind: 'chat', agent: 'MO-loop', task: 'sweep', text: 'текст' })
  const d = await door.dispatch(idem, { fetchImpl: f })
  assert.equal(d.status, 'sent')
  assert.equal(d.session, 'ses_new')
  assert.equal(d.source, 'created')
  const create = f.calls.find((c) => c.method === 'POST' && c.url.includes('/session?'))
  assert.equal(create.body.title, `BE:MO-loop:sweep:${idem.slice(0, 8)}`)
  const promptBody = sentTo(f)[0].body
  const head = promptBody.parts[0].text
  assert.ok(head.startsWith('PULSE_DISPATCH '), 'заголовок диспатча первым')
  assert.equal(JSON.parse(head.slice('PULSE_DISPATCH '.length).split('\n')[0]).idem, idem)
  assert.ok(head.endsWith('\n\nтекст'), 'текст после заголовка')
})

test('ошибка prompt_async → failed, запись честно падает', async () => {
  freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: '003_Dock' }], prompt: 500 })
  const { idem } = await door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'привет' })
  const d = await door.dispatch(idem, { fetchImpl: f })
  assert.equal(d.status, 'failed')
  assert.match(d.error, /500/)
  assert.equal(door.readRecord(idem).status, 'failed')
})

// ————————————————————————————————— reconcile —————————————————————————————————

test('reconcile: маркер найден → delivered, сессия idle + ответ → done', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: '003_Dock' }] })
  const { idem } = await door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'привет' })
  await door.dispatch(idem, { fetchImpl: f })

  const seen = mockServe({ messages: [userMsg(idem)], statusMap: { ses_dock: { type: 'idle' } } })
  const out = await door.reconcile({ fetchImpl: seen })
  assert.equal(out[0].status, 'delivered', 'маркер = доставлено')
  assert.match(out[0].note, /маркер найден/)
  assert.equal(door.readRecord(idem).status, 'delivered')

  const busy = mockServe({ messages: [userMsg(idem), assistantMsg()], statusMap: { ses_dock: { type: 'busy' } } })
  await door.reconcile({ fetchImpl: busy })
  assert.equal(door.readRecord(idem).status, 'running', 'сессия busy → running, не done')

  const done = mockServe({ messages: [userMsg(idem), assistantMsg()], statusMap: { ses_dock: { type: 'idle' } } })
  const out3 = await door.reconcile({ fetchImpl: done })
  assert.equal(door.readRecord(idem).status, 'done')
  assert.equal(out3[0].status, 'done')
  assert.ok(dir)
})

test('reconcile: маркера нет, прошёл grace → running и НИКАКОГО повторного prompt', async () => {
  freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: '003_Dock' }] })
  const { idem } = await door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'привет' })
  await door.dispatch(idem, { fetchImpl: f })
  const sent = sentTo(f).length
  assert.equal(sent, 1)

  const quiet = mockServe({ messages: [], statusMap: {} })
  const out = await door.reconcile({ fetchImpl: quiet, graceMs: 0 })
  assert.equal(out[0].status, 'running', 'нет доказательства → running, а не ретрай')
  assert.match(out[0].note, /retry запрещён/)
  assert.equal(door.readRecord(idem).status, 'running')
  assert.equal(sentTo(quiet).length, 0, 'reconcile не пишет в сессию')

  const soon = mockServe({ messages: [] })
  const before = door.readJournal().length
  await door.reconcile({ fetchImpl: soon, graceMs: 3_600_000 })
  const quietEvents = door.readJournal().slice(before).map((l) => l.event)
  assert.ok(!quietEvents.includes('reconcile.running'), 'внутри grace не объявляем running')
  assert.equal(door.readRecord(idem).status, 'running', 'но и обратно в sent не откатываем')
})

test('reconcile: ошибка чтения → failed', async () => {
  freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: '003_Dock' }] })
  const { idem } = await door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'привет' })
  await door.dispatch(idem, { fetchImpl: f })
  const broken = mockServe({ boom: 'ECONNREFUSED' })
  const out = await door.reconcile({ fetchImpl: broken })
  assert.equal(out[0].status, 'failed')
  assert.match(out[0].error, /ECONNREFUSED/)
  assert.equal(door.readRecord(idem).status, 'failed')
})

test('reconcile не трогает queued и честно отвечает «нет сессии»', async () => {
  freshDir()
  await door.enqueue({ kind: 'chat', agent: 'MO-loop', task: 'chat', text: 'ждёт' })
  const out = await door.reconcile({ fetchImpl: mockServe({}) })
  assert.equal(out[0].status, 'queued')
  assert.match(out[0].note, /не трогаем/)
})

// ————————————————————————————————— serve —————————————————————————————————

test('serve: /health, /status и /chat (CORS только от 5173)', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: '003_Dock', agent: '003' }] })
  const server = door.createDoorServer({ fetchImpl: f })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const health = await fetch(`${base}/health`, { headers: { Origin: 'http://localhost:5173' } })
    assert.equal(health.status, 200)
    const hj = await health.json()
    assert.equal(hj.ok, true)
    assert.equal(hj.door, 'pulse-door')
    assert.equal(typeof hj.queue, 'number')
    assert.equal(typeof hj.inflight, 'number')
    assert.equal(health.headers.get('access-control-allow-origin'), 'http://localhost:5173')

    const evil = await fetch(`${base}/health`, { headers: { Origin: 'http://evil.example' } })
    assert.equal(evil.headers.get('access-control-allow-origin'), null, 'чужим origin CORS не выдаём')

    const pre = await fetch(`${base}/chat`, { method: 'OPTIONS', headers: { Origin: 'http://127.0.0.1:5173' } })
    assert.equal(pre.status, 204)

    const chat = await fetch(`${base}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({ agent: '003_Dock', task: 'chat', text: 'через дверь' }),
    })
    assert.equal(chat.status, 200)
    const cj = await chat.json()
    assert.equal(cj.status, 'sent')
    assert.equal(cj.created, true)
    assert.ok(cj.idem)
    assert.equal(inboxFiles(dir).length, 1, 'запись легла в PULSE/inbox')
    assert.equal(door.readJournal().filter((l) => l.event === 'enqueue').length, 1)

    const again = await fetch(`${base}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent: '003_Dock', task: 'chat', text: 'через дверь' }),
    })
    const aj = await again.json()
    assert.equal(aj.created, false, 'повтор по HTTP = тот же idem, без второго prompt')
    assert.equal(sentTo(f).length, 1)

    const st = await (await fetch(`${base}/status`)).json()
    assert.equal(st.counts.sent, 1)
    assert.equal(st.total, 1)

    const nf = await fetch(`${base}/nope`)
    assert.equal(nf.status, 404)
  } finally {
    await new Promise((r) => server.close(r))
  }
})

test('serve: дверь жива и без opencode (:4097 мёртв) — /health 200, /chat = failed в теле', async () => {
  freshDir()
  const dead = mockServe({ boom: 'ECONNREFUSED' })
  const server = door.createDoorServer({ fetchImpl: dead })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    assert.equal((await fetch(`${base}/health`)).status, 200)
    const chat = await fetch(`${base}/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent: '003_Dock', task: 'chat', text: 'упавшая дверь' }),
    })
    assert.equal(chat.status, 200) // запись легла, диспатч упал — статус в теле
    assert.equal((await chat.json()).status, 'failed')
  } finally {
    await new Promise((r) => server.close(r))
  }
})

// ————————————————————————————— redispatch · срочный фикс агента —————————————————————————————

test('резолв берёт agent ИЗ СЕССИИ: body.agent = 007, а в заголовке остаётся MO-dock', async () => {
  freshDir()
  // Станция MO называется «ДОК», но её opencode-agent — 007. Отправлять `agent:"MO-dock"`
  // бессмысленно: сервер отвечает 204 и не кладёт сообщение (реальный баг 19.10).
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: 'ДОК', agent: '007' }] })
  const { idem } = await door.enqueue({ kind: 'dispatch', agent: 'MO-dock', task: 'M2.5', text: 'бриф' })
  const d = await door.dispatch(idem, { fetchImpl: f })
  assert.equal(d.status, 'sent')
  assert.equal(d.sessionAgent, '007')
  const body = sentTo(f)[0].body
  assert.equal(body.agent, '007', 'в prompt_async идёт агент станции, а не MO-id')
  const header = JSON.parse(body.parts[0].text.slice('PULSE_DISPATCH '.length).split('\n')[0])
  assert.equal(header.agent, 'MO-dock', 'в заголовке — контекст назначения, он же маркер')
  assert.equal(header.idem, idem)
})

test('станция MO с агентом 007: маркер находится → delivered', async () => {
  freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: 'ДОК', agent: '007' }] })
  const { idem } = await door.enqueue({ kind: 'dispatch', agent: 'MO-dock', task: 'M2.5', text: 'бриф' })
  await door.dispatch(idem, { fetchImpl: f })
  const seen = mockServe({
    sessions: [{ id: 'ses_dock', title: 'ДОК', agent: '007' }],
    messages: [userMsg(idem, 'бриф')],
    statusMap: { ses_dock: { type: 'idle' } },
  })
  const out = await door.reconcile({ fetchImpl: seen })
  assert.equal(out[0].status, 'delivered', 'маркер в /session/:id/message = доставлено')
  assert.equal(door.readRecord(idem).status, 'delivered')
})

test('redispatch: новый idem с nonce, старый superseded, тот же nonce второй раз — отказ', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: 'ДОК', agent: '007' }] })
  const { idem } = await door.enqueue({ kind: 'dispatch', agent: 'MO-dock', task: 'M2.5', text: 'бриф' })
  await door.dispatch(idem, { fetchImpl: f })

  const r = await door.redispatch(idem, { nonce: 2, fetchImpl: f })
  assert.notEqual(r.idem, idem, 'nonce в тексте → другой idem, это не ретрай того же')
  assert.equal(r.status, 'sent')
  assert.equal(r.sessionAgent, '007')
  const old = door.readRecord(idem)
  assert.equal(old.status, 'superseded', 'старая запись гаснет честно, а не удаляется')
  assert.equal(old.supersededBy, r.idem)
  const fresh = door.readRecord(r.idem)
  assert.match(fresh.text, /\[door redispatch #2\]/)
  assert.equal(fresh.status, 'sent')
  assert.equal(inboxFiles(dir).length, 2, 'обе записи на месте: старый след и новый')
  assert.equal(sentTo(f).length, 2, 'новый prompt_async ушёл ровно один')

  await assert.rejects(() => door.redispatch(idem, { nonce: 2, fetchImpl: f }), /superseded/)
  await assert.rejects(() => door.redispatch(idem, { fetchImpl: f }), /nonce/)
  assert.equal(sentTo(f).length, 2, 'отказы не породили ни одного лишнего prompt')

  // Цепочка продолжения: переотправлять можно САМУ новую запись (она ещё не superseded).
  const next = await door.redispatch(r.idem, { nonce: 3, fetchImpl: f })
  assert.equal(door.readRecord(r.idem).status, 'superseded')
  assert.equal(next.status, 'sent')
  assert.equal(sentTo(f).length, 3)
})

test('созданная сессия не получает выдуманный agent', async () => {
  freshDir()
  const f = mockServe({ sessions: [], createId: 'ses_new' })
  const { idem } = await door.enqueue({ kind: 'chat', agent: 'MO-loop', task: 'sweep', text: 'текст' })
  await door.dispatch(idem, { fetchImpl: f })
  const create = f.calls.find((c) => c.method === 'POST' && c.url.includes('/session?'))
  assert.equal(create.body.agent, undefined, 'нет станции → нет агента: выдумывать MO-id нельзя')
  assert.equal(sentTo(f)[0].body.agent, undefined, 'и в prompt_async agent не подставляем')
})

// ————————————————————————————— назначения · M2.5 —————————————————————————————

test('assign пишет ASSIGNMENTS.json (валидный JSON, все поля) и брифинг — только тем, у кого есть сессия', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: 'МО-станция', agent: 'MO-dock' }] })
  const rec = await door.assign({
    id: 'A-1', title: 'Светофор', task: 'M2.5', agents: 'MO-dock, MO-practice',
    briefing: 'Проверь узел.', stage: 'БРИФИНГ',
  }, { fetchImpl: f })

  const raw = readFileSync(join(dir, 'ASSIGNMENTS.json'), 'utf8') // не упадёт = JSON валиден
  const doc = JSON.parse(raw)
  assert.equal(doc.v, 1)
  assert.equal(doc.assignments.length, 1)
  const a = doc.assignments[0]
  assert.equal(a.id, 'A-1')
  assert.equal(a.title, 'Светофор')
  assert.equal(a.task, 'M2.5')
  assert.equal(a.stage, 'БРИФИНГ')
  assert.deepEqual(a.agents, ['MO-dock', 'MO-practice'])
  assert.equal(a.status, 'active')
  assert.equal(a.briefing, 'Проверь узел.')
  assert.ok(a.createdAt && a.updatedAt)

  // MO-dock — сессия есть (поле agent) → брифинг ушёл; MO-practice — сессии нет → pendingSession.
  assert.equal(a.agentState['MO-dock'].session, 'ses_dock')
  assert.equal(a.agentState['MO-dock'].status, 'sent')
  assert.equal(a.agentState['MO-practice'].pendingSession, true)
  assert.equal(sentTo(f).length, 1, 'ровно один промпт — без сессии брифинг не летит в пустоту')
  assert.equal(rec.dispatched.join(','), 'MO-dock')
  assert.match(sentTo(f)[0].body.parts[0].text, /Проверь узел\./)
  assert.match(sentTo(f)[0].body.parts[0].text, /^PULSE_DISPATCH /)

  // брифинг — тот же путь: inbox-запись и строка журнала, никакого «прямого prompt».
  assert.equal(inboxFiles(dir).length, 1)
  assert.equal(door.readJournal().filter((l) => l.event === 'dispatch').length, 1)
  assert.ok(door.readJournal().some((l) => l.event === 'assign'))
})

test('100 одинаковых assign → одна запись и один брифинг', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: 'МО-станция', agent: 'MO-dock' }] })
  await Promise.all(Array.from({ length: 100 }, () => door.assign({
    id: 'A-1', title: 'Светофор', task: 'M2.5', agents: ['MO-dock'], briefing: 'один брифинг',
  }, { fetchImpl: f })))
  const doc = JSON.parse(readFileSync(join(dir, 'ASSIGNMENTS.json'), 'utf8'))
  assert.equal(doc.assignments.length, 1, 'upsert по id: не 100 копий')
  assert.equal(sentTo(f).length, 1, 'идемпотентность брифинга: один prompt_async')
  assert.equal(inboxFiles(dir).length, 1)
  const seqs = door.readJournal().map((l) => l.seq)
  assert.equal(new Set(seqs).size, seqs.length, 'seq по-прежнему уникальны под нагрузкой')
})

test('unassign гасит лампы: status done, история остаётся', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: 'МО-станция', agent: 'MO-dock' }] })
  await door.assign({ id: 'A-1', title: 'Светофор', task: 'M2.5', agents: ['MO-dock'], briefing: 'бриф' }, { fetchImpl: f })
  const done = await door.unassign({ id: 'A-1' })
  assert.equal(done.status, 'done')
  const doc = JSON.parse(readFileSync(join(dir, 'ASSIGNMENTS.json'), 'utf8'))
  assert.equal(doc.assignments.length, 1, 'запись не выбрасываем — аудит')
  assert.equal(doc.assignments[0].status, 'done')
  assert.equal(door.readAssignments().assignments.filter((a) => a.status === 'active').length, 0)
  assert.ok(door.readJournal().some((l) => l.event === 'unassign'))
})

test('assign без агентов/без id — отказ, а не пустое назначение', async () => {
  freshDir()
  await assert.rejects(() => door.assign({ title: 'x', agents: [] }), /--agents|--id/)
  await assert.rejects(() => door.assign({ agents: ['MO-dock'] }), /--id/)
  assert.ok(!existsSync(join(process.env.PULSE_DIR, 'ASSIGNMENTS.json')))
})

test('serve: GET /assignments, POST /assign и /unassign', async () => {
  const { dir } = freshDir()
  const f = mockServe({ sessions: [{ id: 'ses_dock', title: 'МО-станция', agent: 'MO-dock' }] })
  const server = door.createDoorServer({ fetchImpl: f })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const json = { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' }
  try {
    const post = await (await fetch(`${base}/assign`, {
      method: 'POST', headers: json,
      body: JSON.stringify({ id: 'A-9', title: 'Через HTTP', task: 'M2.5', agents: ['MO-dock'], briefing: 'бриф' }),
    })).json()
    assert.equal(post.ok, true)
    assert.equal(post.assignment.status, 'active')
    assert.equal(post.assignment.agentState['MO-dock'].status, 'sent')

    const list = await (await fetch(`${base}/assignments`, { headers: { Origin: 'http://localhost:5173' } })).json()
    assert.equal(list.total, 1)
    assert.equal(list.assignments[0].id, 'A-9')
    assert.equal(list.headers ?? null, null)

    const un = await (await fetch(`${base}/unassign`, { method: 'POST', headers: json, body: JSON.stringify({ id: 'A-9' }) })).json()
    assert.equal(un.assignment.status, 'done')
    assert.equal(JSON.parse(readFileSync(join(dir, 'ASSIGNMENTS.json'), 'utf8')).assignments[0].status, 'done')
  } finally {
    await new Promise((r) => server.close(r))
  }
})

// ————————————————————————————————— границы —————————————————————————————————

test('fail-closed: /mnt/c и не-PULSE база запрещены, записи не создаётся', async () => {
  const saved = process.env.PULSE_DIR
  try {
    process.env.PULSE_DIR = '/mnt/c/Users/nikit/PULSE'
    await assert.rejects(() => door.enqueue({ kind: 'chat', agent: 'a', task: 't', text: 'x' }), /mnt/)
    process.env.PULSE_DIR = '/mnt/wsl/PULSE'
    await assert.rejects(() => door.enqueue({ kind: 'chat', agent: 'a', task: 't', text: 'x' }), /mnt/)
    process.env.PULSE_DIR = '/tmp/opencode/ne-pulse'
    await assert.rejects(() => door.enqueue({ kind: 'chat', agent: 'a', task: 't', text: 'x' }), /PULSE/)
    assert.ok(!existsSync('/tmp/opencode/ne-pulse'), 'каталог мимо PULSE не создан')
  } finally {
    process.env.PULSE_DIR = saved
  }
})

test('всё, что записала дверь, лежит внутри PULSE', async () => {
  const { root, dir } = freshDir()
  await door.enqueue({ kind: 'chat', agent: '003_Dock', task: 'chat', text: 'внутрь' })
  const stray = readdirSync(root).filter((f) => f !== 'PULSE')
  assert.deepEqual(stray, [], 'рядом с PULSE ничего не создаётся')
  for (const f of readdirSync(dir)) assert.ok(['inbox', 'journal.jsonl', '.tmp'].includes(f), `неожиданный файл ${f}`)
  rmSync(root, { recursive: true, force: true })
})
