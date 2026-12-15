#!/usr/bin/env node
/**
 * PULSE DOOR · M2 durable door (SPEC v2.1 FIX-2).
 *
 * Одна дверь для чата и диспатча: файловая очередь + журнал + идемпотентность + маркер + reconcile.
 * UI бьёт в дверь и НИКОГДА — прямо в сессию.
 *
 * Правила (нарушение = fail-closed, а не «и так сойдёт»):
 *   · пишем ТОЛЬКО внутри PULSE/ (никаких /mnt/c, никаких «а давайте ещё в tmp»);
 *   · никаких shell-строк: только fs/http через node;
 *   · `PULSE/inbox/<idem>.json` создаётся link() (O_EXCL) ДО любого lookup — создатель владеет
 *     диспатчем, существующий idem = no-op/held;
 *   · журнал append-only под lease-локом, seq монотонен, в строке есть writer;
 *   · 204 = «принято», не «доставлено»: delivered доказывает маркер в /message;
 *   · reconcile не ретраит молча: непроверенное = running/unknown, не «ещё раз пошлём».
 *
 * Команды: enqueue · dispatch · reconcile · serve · list · gc
 */

import { createHash, randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import {
  appendFileSync, closeSync, existsSync, fsyncSync, linkSync, mkdirSync,
  openSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { createServer } from 'node:http'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url)) // team-m/tools
const TEAM_M = resolve(HERE, '..') // team-m
const VERSION = 2
/** Prep-3: если задан PULSE_DOOR_TOKEN — все POST требуют Bearer. Пусто = local-only доверие. */
const DOOR_TOKEN = process.env.PULSE_DOOR_TOKEN ?? ''
const WRITER = process.env.PULSE_WRITER ?? `pulse-door:${process.pid}`
const SERVE = (process.env.PULSE_SERVE_URL ?? 'http://127.0.0.1:4097').replace(/\/+$/, '')
const SERVE_DIR = process.env.PULSE_SERVE_DIR ?? resolve(TEAM_M, '..')
/**
 * OC 2.1.4: API под HTTP Basic (`opencode:<пароль>`), легаси-пути отдают HTML 200.
 * Пароль читается ТОЛЬКО здесь: в браузерном бандле секрета нет, браузер ходит в дверь.
 */
const SERVE_PASSWORD = process.env.PULSE_SERVE_PASSWORD ?? (() => {
  try { return readFileSync(join(homedir(), '.config/opencode/server-password'), 'utf8').trim() } catch { return '' }
})()
const SERVE_AUTH = `Basic ${Buffer.from(`opencode:${SERVE_PASSWORD}`).toString('base64')}`
const GRACE_MS = Number(process.env.PULSE_DOOR_GRACE_MS ?? 60_000)
const LOCK_TIMEOUT_MS = Number(process.env.PULSE_DOOR_LOCK_MS ?? 8_000)
const LEASE_MS = Number(process.env.PULSE_DOOR_LEASE_MS ?? 15_000)
const GC_DAYS = Number(process.env.PULSE_DOOR_GC_DAYS ?? 7)

// ————————————————————————————————— пути: только PULSE, никогда /mnt —————————————————————————————————

/** Fail-closed проверка базы. 1) не /mnt (WSL-мост — не наше хранилище), 2) каталог зовётся PULSE. */
export function pulseDir() {
  const raw = process.env.PULSE_DIR ?? join(TEAM_M, 'PULSE')
  const d = resolve(raw)
  if (d.includes(`\\`) || /^[a-z]:/i.test(d)) throw new Error(`door: windows-путь запрещён — ${d}`)
  if (d.split(sep).includes('mnt')) throw new Error(`door: ${d} — /mnt запрещён (PULSE живёт в WSL)`)
  if (basename(d) !== 'PULSE') throw new Error(`door: база должна называться PULSE, а не «${basename(d)}»`)
  return d
}

function paths() {
  const dir = pulseDir()
  return {
    dir,
    inbox: join(dir, 'inbox'),
    journal: join(dir, 'journal.jsonl'),
    lock: join(dir, 'journal.lock'),
    tmp: join(dir, '.tmp'),
    gc: join(dir, 'gc'),
    assignments: join(dir, 'ASSIGNMENTS.json'),
    assignLock: join(dir, 'assignments.lock'),
    approvals: join(dir, 'APPROVALS'),
    tabs: join(dir, 'TABS.json'),
    reports: join(dir, 'REPORTS.json'),
    contacts: join(dir, '..', 'PULSE-CONTACTS.json'),
    // Карта CEO живёт в team-m/ROADMAP-CEO.json (её читает харнесс), а не в PULSE/.
    roadmap: join(dir, '..', 'ROADMAP-CEO.json'),
  }
}

function ensure() {
  const p = paths()
  for (const d of [p.dir, p.inbox, p.tmp]) mkdirSync(d, { recursive: true })
  return p
}

// ————————————————————————————————— утилиты —————————————————————————————————

export const idemOf = (kind, agent, task, text, scope = '') =>
  // scope пустой → ключ ровно из 4 частей: прежние (dispatch) idem сохраняются байт-в-байт.
  createHash('sha256')
    .update([kind, agent, task, text, ...(scope ? [scope] : [])].join(':'), 'utf8')
    .digest('hex')

const nowIso = () => new Date().toISOString()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Полная запись в tmp + link() — O_EXCL: EEXIST означает «запись уже создана», а не «гонка». */
function writeExclusive(target, record) {
  const p = ensure()
  const tmp = join(p.tmp, `${basename(target)}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`)
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    writeFileSync(fd, `${JSON.stringify(record, null, 2)}\n`)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  try {
    linkSync(tmp, target) // ← O_EXCL
    return { created: true, tmp }
  } catch (e) {
    if (e.code !== 'EEXIST') throw e
    return { created: false, tmp }
  } finally {
    rmSync(tmp, { force: true })
  }
}

/** Замена существующей записи: tmp + rename (атомарно, читатель видит либо старый, либо новый). */
function writeAtomic(target, record) {
  const p = ensure()
  const tmp = join(p.tmp, `${basename(target)}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`)
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    writeFileSync(fd, `${JSON.stringify(record, null, 2)}\n`)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  renameSync(tmp, target)
  rmSync(tmp, { force: true })
}

// ————————————————————————————————— журнал: lease + монотонный seq —————————————————————————————————

function lastSeq() {
  const p = paths()
  if (!existsSync(p.journal)) return 0
  const lines = readFileSync(p.journal, 'utf8').split('\n').filter(Boolean)
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    try {
      const seq = Number(JSON.parse(lines[i]).seq)
      if (Number.isFinite(seq)) return seq
    } catch {
      /* битая строка — берём следующую выше, seq обязан остаться монотонным */
    }
  }
  return 0
}

async function acquireLock(lockDir = paths().lock) {
  mkdirSync(dirname(lockDir), { recursive: true })
  const deadline = Date.now() + LOCK_TIMEOUT_MS
  for (;;) {
    try {
      mkdirSync(lockDir) // эксклюзивно: mkdir падает с EEXIST, если лок уже взят
      const lease = join(lockDir, 'lease.json')
      writeFileSync(lease, JSON.stringify({ pid: process.pid, writer: WRITER, expiresAt: Date.now() + LEASE_MS }))
      return lease
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
      // протухший lease (убитый писатель) — забираем, иначе журнал встал бы навсегда
      try {
        const lease = join(lockDir, 'lease.json')
        if (existsSync(lease) && JSON.parse(readFileSync(lease, 'utf8')).expiresAt < Date.now()) {
          rmSync(lockDir, { recursive: true, force: true })
          continue
        }
      } catch {
        /* читаемый во время чужой записи — просто подождём */
      }
      if (Date.now() > deadline) throw new Error(`door: не дождался ${basename(lockDir)}`)
      await sleep(10 + Math.floor(Math.random() * 25))
    }
  }
}

function releaseLock(lease, lockDir = paths().lock) {
  try { rmSync(lease, { force: true }) } catch { /* уже снят */ }
  try { rmSync(lockDir, { recursive: true, force: true }) } catch { /* уже снят */ }
}

/** Append-only строка журнала. seq монотонен и уникален (считается под тем же локом). */
async function journalAppend(event) {
  const p = ensure()
  const lease = await acquireLock(p.lock)
  try {
    const seq = lastSeq() + 1
    const line = JSON.stringify({ seq, ts: nowIso(), writer: WRITER, ...event })
    appendFileSync(p.journal, `${line}\n`) // один appendFileSync = один write под O_APPEND
    return seq
  } finally {
    releaseLock(lease, p.lock)
  }
}

export function readJournal() {
  const p = paths()
  if (!existsSync(p.journal)) return []
  return readFileSync(p.journal, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => { try { return JSON.parse(l) } catch { return null } })
    .filter(Boolean)
}

// ————————————————————————————————— записи очереди —————————————————————————————————

export function readRecord(idem) {
  const p = paths()
  const f = join(p.inbox, `${idem}.json`)
  if (!existsSync(f)) return null
  try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null }
}

export function listRecords() {
  const p = paths()
  if (!existsSync(p.inbox)) return []
  return readdirSync(p.inbox)
    .filter((f) => f.endsWith('.json'))
    .map((f) => { try { return JSON.parse(readFileSync(join(p.inbox, f), 'utf8')) } catch { return null } })
    .filter(Boolean)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
}

function saveRecord(rec) {
  writeAtomic(join(paths().inbox, `${rec.idem}.json`), rec)
  return rec
}

/**
 * ENQUEUE · идемпотентная постановка.
 * O_EXCL ДО lookup: 99 параллельных одинаковых текстов дают 1 запись и 1 строку журнала.
 * Повтор — no-op/held: возвращаем состояние чужой записи и НЕ пишем в журнал заново.
 */
export async function enqueue({ kind = 'chat', agent, task, text, session = null }) {
  if (!agent || !task || !text) throw new Error('door: enqueue требует --agent, --task и --text')
  const k = kind === 'dispatch' ? 'dispatch' : 'chat'
  // ЧАТ: ключ включает сессию и минутное окно — иначе один и тот же текст («GO») навсегда
  // считался бы повтором и не доставлялся. Окно в минуту гасит двойной клик, но не блокирует повтор.
  const scope = k === 'chat' ? `${session ?? ''}:${Math.floor(Date.now() / 60_000)}` : ''
  const idem = idemOf(k, agent, task, text, scope)
  const record = {
    v: VERSION,
    idem,
    kind: k,
    agent,
    task,
    session: session ?? null,
    text,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    status: 'queued',
    attempts: 0,
    sentAt: null,
    deliveredAt: null,
    lastError: null,
  }
  const { created } = writeExclusive(join(paths().inbox, `${idem}.json`), record)
  if (!created) {
    const held = readRecord(idem)
    return { idem, created: false, status: held?.status ?? 'queued', held: true }
  }
  await journalAppend({ event: 'enqueue', idem, kind: k, agent, task, session: record.session })
  return { idem, created: true, status: 'queued', held: false }
}

// ————————————————————————————————— opencode serve —————————————————————————————————

/** Единственная точка креда: браузер ходит в дверь, дверь — в serve с Basic. */
function authHeaders(extra = {}) {
  return { Accept: 'application/json', Authorization: SERVE_AUTH, ...extra }
}

const withDir = (p) => `${p}${p.includes('?') ? '&' : '?'}directory=${encodeURIComponent(SERVE_DIR)}`

const isHtml = (res) => String(res?.headers?.get?.('content-type') ?? '').toLowerCase().includes('text/html')
const htmlError = (path) => new Error(`serve вернул HTML (неверный путь или авторизация): ${path}`)

async function serveFetch(path, init = {}, fetchImpl = globalThis.fetch) {
  const res = await fetchImpl(`${SERVE}${path}`, { ...init, headers: authHeaders(init.headers) })
  // SPA-fallback отвечает 200 с HTML: это НЕ «пусто» и НЕ «сессии нет» — путь/авторизация неверны.
  if (isHtml(res)) throw htmlError(path)
  if (!res.ok) {
    const err = new Error(`door: serve ${path} → HTTP ${res.status}`)
    err.status = res.status // 409 в dispatch различается по коду, а не по тексту
    throw err
  }
  return res
}

/** v2 заворачивает тело в `{data: …}` (список, сообщения, карта активных). Разворачиваем в одном месте. */
async function serveJson(path, init, fetchImpl) {
  const res = await serveFetch(path, init, fetchImpl)
  if (res.status === 204) return null
  const body = await res.json()
  return body && typeof body === 'object' && !Array.isArray(body) && 'data' in body ? body.data : body
}

function readContacts() {
  const f = join(TEAM_M, 'PULSE-CONTACTS.json')
  if (!existsSync(f)) return []
  try { return JSON.parse(readFileSync(f, 'utf8')).contacts ?? [] } catch { return [] }
}

/**
 * ПОИСК сессии — та же лестница, что у PULSE UI (contacts.ts: pin → agent → title-псевдоним),
 * иначе дверь сказала бы «pendingSession» контакту, у которого центр уже читает ленту:
 * два источника об одном факте — это ровно тот класс лжи, который SPEC запрещает.
 * Ничего не создаёт: назначение не должно будить агента только затем, чтобы отметиться.
 *
 * ⚠️ Возвращаемый `agent` — ЭТО AGENT САМОЙ СЕССИИ (у MO-станций это `007`, а не `MO-dock`).
 * В v2 тело prompt — `{text}` без agent: подставлять `rec.agent` (MO-id) в запрос нельзя,
 * сервер ответит «принято», а сообщение не положит — и потом днями висит «маркера нет».
 */
export async function findSession(agent, task, fetchImpl = globalThis.fetch) {
  // v2: /api/session отдаёт {data:[...], cursor}; корневые станции фильтруем локально
  // (легаси-параметр roots=true в 2.1.4 не работает — вернул бы детей прогонов).
  const sessions = (await serveJson(withDir('/api/session?limit=300'), {}, fetchImpl)) ?? []
  const roots = (Array.isArray(sessions) ? sessions : []).filter((s) => !s.parentID)
  // agent ответа — единственный, кого opencode действительно разбудит.
  const hit = (s, source) => ({ id: s.id, agent: s.agent ?? agent, source })
  const byTitle = (t) => roots.find((s) => (s.title ?? '').trim() === t) // ← ТОЧНО. «содержит» здесь = баг
  const dock = byTitle('003_Dock')
  if (agent === '003_Dock' && dock) return hit(dock, 'title')
  const be = byTitle(`BE:${agent}:${task}`)
  if (be) return hit(be, 'title')
  const own = byTitle(agent)
  if (own) return hit(own, 'title')
  const contact = readContacts().find((c) => c.id === agent || (c.match ?? []).includes(agent))
  if (contact) {
    if (contact.session) {
      const p = roots.find((s) => s.id === contact.session)
      if (p) return hit(p, 'contact-pin')
    }
    const cands = roots.filter((s) => s.agent === contact.id)
    if (cands.length) {
      const fresh = cands.reduce((a, b) => ((b.time?.updated ?? 0) > (a.time?.updated ?? 0) ? b : a))
      return hit(fresh, 'contact-agent')
    }
    const low = (contact.match ?? []).map((m) => m.toLowerCase())
    const t = roots.find((s) => low.some((m) => (s.title ?? '').toLowerCase().includes(m)))
    if (t) return hit(t, 'contact-title')
  }
  const byAgent = roots.find((s) => s.agent === agent)
  if (byAgent) return hit(byAgent, 'agent')
  return null
}

/**
 * Поиск сессии для ДИСПАТЧА: строго, без fuzzy: точное совпадение id/заголовка.
 * Порядок: явная сессия в записи → `findSession` → создаём `BE:<agent>:<task>:<idem8>`.
 */
export async function resolveSession(rec, fetchImpl = globalThis.fetch) {
  if (rec.session) {
    const alive = await serveJson(withDir(`/api/session/${encodeURIComponent(rec.session)}`), {}, fetchImpl).catch(() => null)
    // agent — только из ответа сервера. Подстановка `rec.agent` (MO-id) здесь означала бы ровно
    // тот баг, который чиним: 204 без сообщения и «маркер не найден» спустя сутки.
    if (alive) return { id: rec.session, agent: alive.agent ?? null, source: 'record' }
    // сессия исчезла — молча писать в никуда нельзя, ищем по имени заново
  }
  const found = await findSession(rec.agent, rec.task, fetchImpl)
  if (found) return found
  const title = `BE:${rec.agent}:${rec.task}:${rec.idem.slice(0, 8)}`
  // Новая сессия: v2 требует location; agent — станционный `mo` (не MO-id из rec.agent:
  // выдуманный MO-id — это запрос, который сервер примет и не выполнит).
  const created = await serveJson(withDir('/api/session'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, agent: 'mo', location: { directory: SERVE_DIR } }),
  }, fetchImpl)
  return { id: created.id, agent: created.agent ?? null, title, source: 'created' }
}

/**
 * Первая строка промпта = заголовок диспатча. Именно он потом ищется в /message как маркер.
 * `agent` здесь — КОНТЕКТСТ (какой MO назначен), а не opencode-agent: путать их нельзя,
 * но и подменять нельзя — по заголовку потом ищем, чему именно назначение.
 */
export function dispatchPrompt(rec) {
  const header = JSON.stringify({
    v: VERSION, idem: rec.idem, bundle: '', task: rec.task, step: 'chat',
    agent: rec.agent, callerSid: 'pulse-door', planRev: 1,
  })
  return `PULSE_DISPATCH ${header}\n\n${rec.text}`
}

export function hasMarker(text, idem) {
  if (typeof text !== 'string' || !text.includes('PULSE_DISPATCH ')) return false
  if (text.includes(`PULSE_DISPATCH ${idem}`)) return true
  const rest = text.slice(text.indexOf('PULSE_DISPATCH ') + 'PULSE_DISPATCH '.length)
  const nl = rest.indexOf('\n')
  try { return JSON.parse(nl < 0 ? rest : rest.slice(0, nl)).idem === idem } catch { return false }
}

/**
 * DISPATCH · один idem = одна сессия. v2 `POST /prompt` → 200 = принято ⇒ status:sent.
 * 409 = сессия занята: ОДИН interrupt + ОДИН повтор, затем failed:busy (без бесконечных ретраев).
 * Повтор по уже отправленному idem — no-op (никакого второго prompt в ту же/новую сессию).
 */
export async function dispatch(idem, { fetchImpl = globalThis.fetch } = {}) {
  const rec = readRecord(idem)
  if (!rec) throw new Error(`door: нет записи ${idem}`)
  if (rec.status !== 'queued' && rec.status !== 'failed') {
    return { idem, status: rec.status, noop: true, session: rec.session }
  }
  try {
    const sess = await resolveSession(rec, fetchImpl)
    const prompt = dispatchPrompt(rec)
    // v2: POST /api/session/:id/prompt {text} → 200 {data:{…}}. agent в теле не передаём:
    // сервер берёт агента станции сам (несуществующий agent = «принято» без реплики).
    const sendPrompt = () => serveFetch(withDir(`/api/session/${encodeURIComponent(sess.id)}/prompt`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: prompt }),
    }, fetchImpl)
    let res
    try {
      res = await sendPrompt()
    } catch (e) {
      // 409 = сессия занята. Один interrupt, один повтор; второй 409 — честный failed:busy.
      if (e?.status !== 409) throw e
      await serveFetch(withDir(`/api/session/${encodeURIComponent(sess.id)}/interrupt`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }, fetchImpl)
      try {
        res = await sendPrompt()
      } catch (e2) {
        if (e2?.status === 409) {
          const busy = new Error('busy: сессия занята (409 после interrupt)')
          busy.reason = 'busy'
          throw busy
        }
        throw e2
      }
    }
    if (res.status !== 200) throw new Error(`door: prompt → HTTP ${res.status} (ждём 200)`)
    rec.status = 'sent'
    rec.session = sess.id
    rec.sessionAgent = sess.agent ?? null
    rec.sentAt = nowIso()
    rec.updatedAt = nowIso()
    rec.attempts = (rec.attempts ?? 0) + 1
    rec.lastError = null
    saveRecord(rec)
    await journalAppend({ event: 'dispatch', idem, session: sess.id, sessionAgent: sess.agent ?? null, source: sess.source, attempts: rec.attempts })
    return { idem, status: 'sent', session: sess.id, sessionAgent: sess.agent ?? null, source: sess.source }
  } catch (e) {
    rec.status = 'failed'
    rec.updatedAt = nowIso()
    rec.lastError = String(e?.message ?? e)
    if (e?.reason) rec.reason = e.reason // busy — причина, а не догадка
    saveRecord(rec)
    await journalAppend({ event: 'dispatch.failed', idem, error: rec.lastError, ...(e?.reason ? { reason: e.reason } : {}) })
    return { idem, status: 'failed', ...(e?.reason ? { reason: e.reason } : {}), error: rec.lastError }
  }
}

/**
 * Текст сообщения во всех живых формах:
 *   v1 — `parts[{type:'text',text}]`;
 *   v2 assistant — `content[{type:'text',text}]`;
 *   v2 user — плоский `text` (проверено curl 23.10: `{id,time,text,type:'user'}`).
 * Без ветки `m.text` маркер диспатча в v2 не находится НИКОГДА (delivered=0 навсегда).
 */
const messageTexts = (m) => {
  const parts = Array.isArray(m?.parts) ? m.parts : (Array.isArray(m?.content) ? m.content : [])
  return [
    ...parts.filter((p) => p?.type === 'text').map((p) => p.text),
    typeof m?.text === 'string' ? m.text : '',
    typeof m?.content === 'string' ? m.content : '',
  ]
}

/**
 * RECONCILE · доказательство доставки, а не optimism.
 *   маркер найден            → delivered (далее running/done по статусу сессии);
 *   маркера нет, прошёл grace → running (НЕ ретраим: ретрай без доказательства = дубль);
 *   ошибка чтения             → failed;
 *   непонятно                 → unknown в отчёте (запись не врёт своим статусом).
 */
export async function reconcile({ graceMs = GRACE_MS, now = Date.now(), fetchImpl = globalThis.fetch } = {}) {
  const out = []
  for (const rec of listRecords()) {
    if (!['sent', 'delivered', 'running'].includes(rec.status)) { out.push({ idem: rec.idem, status: rec.status, note: 'не трогаем' }); continue }
    if (!rec.session) { out.push({ idem: rec.idem, status: rec.status, note: 'нет сессии — ждём dispatch' }); continue }
    try {
      const raw = await serveJson(withDir(`/api/session/${encodeURIComponent(rec.session)}/message?limit=50`), {}, fetchImpl)
      const msgs = Array.isArray(raw) ? raw : (raw?.data ?? [])
      const markerAt = msgs.findIndex((m) => messageTexts(m).some((t) => hasMarker(t, rec.idem)))
      if (markerAt < 0) {
        const age = now - Date.parse(rec.sentAt ?? rec.updatedAt ?? rec.createdAt)
        if (age >= graceMs) {
          rec.status = 'running' // принято, но не доказано; повторно НЕ шлём
          rec.updatedAt = nowIso()
          saveRecord(rec)
          await journalAppend({ event: 'reconcile.running', idem: rec.idem, session: rec.session, ageMs: age })
          out.push({ idem: rec.idem, status: 'running', note: `маркера нет ${Math.round(age / 1000)}с — retry запрещён` })
        } else {
          out.push({ idem: rec.idem, status: rec.status, note: `grace ${Math.round((graceMs - age) / 1000)}с` })
        }
        continue
      }
      if (rec.status !== 'delivered' || !rec.deliveredAt) {
        rec.status = 'delivered'
        rec.deliveredAt = nowIso()
        rec.updatedAt = nowIso()
        saveRecord(rec)
        await journalAppend({ event: 'delivered', idem: rec.idem, session: rec.session })
      }
      // v2: GET /api/session/active → {data:{sid:{type}}} только по АКТИВНЫМ (тип 'running').
      const map = (await serveJson(withDir('/api/session/active'), {}, fetchImpl)) ?? {}
      const bucket = map[rec.session]?.type ?? 'idle'
      const active = bucket !== 'idle' // отсутствие записи = idle; любая запись = сессия занята
      const answered = msgs.slice(markerAt + 1).some((m) => (m?.info?.role ?? m?.type) === 'assistant')
      const next = active ? 'running' : answered ? 'done' : 'unknown'
      if (next !== 'unknown' && rec.status !== next) {
        rec.status = next
        rec.updatedAt = nowIso()
        saveRecord(rec)
        await journalAppend({ event: `reconcile.${next}`, idem: rec.idem, session: rec.session, bucket })
      }
      out.push({ idem: rec.idem, status: rec.status, note: `маркер найден · сессия ${bucket}` })
    } catch (e) {
      rec.status = 'failed'
      rec.updatedAt = nowIso()
      rec.lastError = String(e?.message ?? e)
      saveRecord(rec)
      await journalAppend({ event: 'reconcile.failed', idem: rec.idem, error: rec.lastError })
      out.push({ idem: rec.idem, status: 'failed', error: rec.lastError })
    }
  }
  return out
}

/**
 * REDISPATCH — явная переотправка ПОСЛЕ ЧЕСТНОГО «не дошло».
 * Отличие от ретрая: nonce попадает в текст → idem другой → это НОВАЯ запись, а старый record
 * честно помечается `superseded`. Тот же idem не трогаем: повтор того же idem — это no-op,
 * и без nonce «redispatch» был бы ретраем вслепую ровно тем способом, который запрещён.
 * Порядок: сначала создаём новую запись, потом гасим старую — краш не должен оставить брифинг
 * без следа (потерянный брифинг страшнее двух записей).
 */
export async function redispatch(idem, { nonce, fetchImpl = globalThis.fetch } = {}) {
  if (nonce === undefined || nonce === null || nonce === '') throw new Error('door: redispatch требует --nonce (без него это ретрай вслепую)')
  const old = readRecord(idem)
  if (!old) throw new Error(`door: нет записи ${idem}`)
  if (old.status === 'superseded') throw new Error(`door: ${idem} уже помечена superseded — берите новую`)
  const text = `${old.text}\n\n[door redispatch #${nonce}]`
  const enq = await enqueue({ kind: old.kind, agent: old.agent, task: old.task, text, session: old.session })
  if (!enq.created) throw new Error(`door: redispatch #${nonce} для ${idem} уже существует (${enq.idem}) — повтор не создаём`)
  old.status = 'superseded'
  old.supersededBy = enq.idem
  old.updatedAt = nowIso()
  saveRecord(old)
  await journalAppend({ event: 'redispatch', idem: old.idem, next: enq.idem, nonce })
  const d = await dispatch(enq.idem, { fetchImpl })
  return { previous: old.idem, idem: enq.idem, nonce, status: d.status, session: d.session ?? null, sessionAgent: d.sessionAgent ?? null }
}

// ————————————————————————————————— назначения (M2.5 · светофор) —————————————————————————————————

/** ASSIGNMENTS.json — единственный источник «кто в задаче». Отсутствие = «назначений нет». */
export function readAssignments() {
  const p = paths()
  if (!existsSync(p.assignments)) return { v: 1, updatedAt: null, assignments: [] }
  try {
    const doc = JSON.parse(readFileSync(p.assignments, 'utf8'))
    return { v: doc.v ?? 1, updatedAt: doc.updatedAt ?? null, assignments: Array.isArray(doc.assignments) ? doc.assignments : [] }
  } catch {
    return { v: 1, updatedAt: null, assignments: [], error: 'ASSIGNMENTS.json не читается' }
  }
}

function writeAssignments(doc) {
  const p = ensure()
  const tmp = join(p.tmp, `ASSIGNMENTS.${process.pid}.${randomBytes(4).toString('hex')}.tmp`)
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    writeFileSync(fd, `${JSON.stringify(doc, null, 2)}\n`)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  renameSync(tmp, p.assignments) // атомарно: читатель видит либо старый, либо новый файл
  rmSync(tmp, { force: true })
}

const listAgents = (v) => (Array.isArray(v) ? v : String(v ?? '').split(',')).map((s) => String(s).trim()).filter(Boolean)

/**
 * TABS.json — персистентный дедуп автовкладок: { v:1, updatedAt, tabs: { sessionId: iso } }.
 * Вкладка открывается ОДИН РАЗ на сессию за всю жизнь двери (решение BRO 23.10: агент
 * появляется в опенкоде сам, но без дублей при повторных assign). Файл, а не память —
 * рестарт двери не должен порождать вторую вкладку той же сессии.
 */
function readTabs() {
  const p = paths()
  if (!existsSync(p.tabs)) return {}
  try {
    const doc = JSON.parse(readFileSync(p.tabs, 'utf8'))
    return doc && typeof doc.tabs === 'object' && doc.tabs ? doc.tabs : {}
  } catch {
    return {}
  }
}

function writeTabs(tabs) {
  const p = ensure()
  const doc = { v: 1, updatedAt: nowIso(), tabs }
  const tmp = join(p.tmp, `TABS.${process.pid}.${randomBytes(4).toString('hex')}.tmp`)
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    writeFileSync(fd, `${JSON.stringify(doc, null, 2)}\n`)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  renameSync(tmp, p.tabs)
  rmSync(tmp, { force: true })
}

/** Открыть вкладку, если эта сессия ещё не получала её. true = открыли сейчас. */
function openAgentTabOnce(agent, sessionId) {
  const tabs = readTabs()
  if (tabs[sessionId]) return false
  if (!openAgentTab(agent, sessionId)) return false
  tabs[sessionId] = nowIso()
  try { writeTabs(tabs) } catch { /* журнал уже записал tab-failed при неудаче */ }
  return true
}

// ————————————————————————————————— доклад в двери (REPORTS.json → CEO) —————————————————————————————————

/**
 * REPORTS.json — дедуп докладов: { v:1, updatedAt, relayed: { "<assignment>:<agent>:<messageId>": iso } }.
 * Файл, а не память: рестарт двери не должен доложить один и тот же отчёт второй раз.
 */
function readReports() {
  const p = paths()
  if (!existsSync(p.reports)) return {}
  try {
    const doc = JSON.parse(readFileSync(p.reports, 'utf8'))
    return doc && typeof doc.relayed === 'object' && doc.relayed ? doc.relayed : {}
  } catch {
    return {}
  }
}

function writeReports(relayed) {
  const p = ensure()
  const doc = { v: 1, updatedAt: nowIso(), relayed }
  const tmp = join(p.tmp, `REPORTS.${process.pid}.${randomBytes(4).toString('hex')}.tmp`)
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    writeFileSync(fd, `${JSON.stringify(doc, null, 2)}\n`)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  renameSync(tmp, p.reports)
  rmSync(tmp, { force: true })
}

/** Сессия CEO: pin из PULSE-CONTACTS.json → staff 'CEO' из BUNDLES/INDEX.json → null. */
function ceoSession() {
  try {
    const f = paths().contacts
    if (existsSync(f)) {
      const doc = JSON.parse(readFileSync(f, 'utf8'))
      const list = Array.isArray(doc?.contacts) ? doc.contacts : []
      const sid = list.find((c) => c.id === 'CEO')?.session
      if (sid) return sid
    }
  } catch { /* ниже — BUNDLES/INDEX.json */ }
  try {
    const idx = JSON.parse(readFileSync(join(TEAM_M, 'BUNDLES', 'INDEX.json'), 'utf8'))
    const staff = Array.isArray(idx?.staff) ? idx.staff : []
    return staff.find((s) => s.id === 'CEO')?.session ?? null
  } catch {
    return null
  }
}

/** Тексты assistant-сообщений сессии (только content[].type === 'text'), по времени. */
async function sessionTexts(sid, fetchImpl = globalThis.fetch) {
  const raw = await serveJson(withDir(`/api/session/${encodeURIComponent(sid)}/message?limit=40&order=desc`), {}, fetchImpl)
  const msgs = Array.isArray(raw) ? raw : (raw?.data ?? [])
  const out = []
  for (const m of msgs) {
    const role = m?.info?.role ?? m?.type
    if (role !== 'assistant') continue
    const parts = Array.isArray(m?.content) ? m.content : (Array.isArray(m?.parts) ? m.parts : [])
    const text = parts.filter((pt) => pt?.type === 'text' && typeof pt.text === 'string').map((pt) => pt.text).join('\n')
    out.push({ id: m?.id, text, created: m?.time?.created ?? null })
  }
  return out.sort((a, b) => (a.created ?? 0) - (b.created ?? 0))
}

const REPORT_MARK = 'ОТЧЁТ:'
let reportErrorAt = 0

/**
 * WATCH REPORTS · агент доложил → дверь несёт отчёт CEO. Задача MO при этом НЕ закрывается:
 * unassign — только человек/CEO после приёмки. Ошибки глотаем и журналируем не чаще раза в минуту.
 */
export function watchReports({ intervalMs = 5000, fetchImpl = globalThis.fetch } = {}) {
  let busy = false
  const tick = async () => {
    if (busy) return
    busy = true
    try {
      const doc = readAssignments()
      const active = (doc.assignments || []).filter((a) => a.status === 'active')
      const relayed = readReports()
      for (const a of active) {
        for (const [agent, st] of Object.entries(a.agentState ?? {})) {
          const sid = st?.session
          if (!sid) continue
          const texts = await sessionTexts(sid, fetchImpl)
          const fresh = texts
            .filter((m) => m?.id && typeof m.text === 'string' && m.text.includes(REPORT_MARK))
            .filter((m) => !relayed[`${a.id}:${agent}:${m.id}`])
          if (!fresh.length) continue
          // Несем ТОЛЬКО самый свежий новый отчёт; старые новые помечаем seen, иначе дверь
          // каждые 5с догоняла бы историю сессии и заваливала CEO вчерашними докладами.
          const hit = fresh[fresh.length - 1]
          const body = hit.text.slice(0, 7000)
          const text = `Отчёт MO по ${a.id} (${agent}) готов:\n\n${body}\n\nСинтезируй для BRO: коротко, evidence, вердикт, что дальше. Агента НЕ ЗАКРЫВАЙ — закрытие только после приёмки BRO.`
          const enq = await enqueue({ kind: 'chat', agent: 'CEO', task: 'report', text, session: ceoSession() })
          if (!enq.held) await dispatch(enq.idem, { fetchImpl })
          for (const m of fresh) relayed[`${a.id}:${agent}:${m.id}`] = nowIso()
          writeReports(relayed)
          await journalAppend({ event: 'report.relayed', assignment: a.id, agent, messageId: hit.id })
        }
      }
    } catch (e) {
      if (Date.now() - reportErrorAt >= 60_000) {
        reportErrorAt = Date.now()
        await journalAppend({ event: 'report.error', error: String(e?.message ?? e).slice(0, 200) }).catch(() => {})
      }
    } finally {
      busy = false
    }
  }
  const timer = setInterval(() => { tick().catch(() => {}) }, intervalMs)
  timer.unref() // фон не держит процесс: выход по сигналу не ждёт таймера
  tick().catch(() => {})
  return () => clearInterval(timer)
}

/** APPROVE · человек разрешает реальный apply конкретного idem. Без файла apply запрещён. */
export function approveImpl({ idem, by } = {}) {
  const id = String(idem ?? '')
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error('approve: idem должен быть sha256 (64 hex)')
  const who = String(by ?? 'BRO').trim() || 'BRO'
  const p = ensure()
  mkdirSync(p.approvals, { recursive: true })
  const target = join(p.approvals, `${id}.json`)
  const tmp = join(p.tmp, `approve.${process.pid}.${randomBytes(4).toString('hex')}.tmp`)
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    writeFileSync(fd, `${JSON.stringify({ idem: id, by: who, at: nowIso() }, null, 2)}\n`)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
  renameSync(tmp, target)
  rmSync(tmp, { force: true })
  return { ok: true, idem: id, by: who, file: target }
}

/**
 * ASSIGN · CEO назначает агентов на задачу.
 * 1) запись в ASSIGNMENTS.json под локом (upsert по id → 100 одинаковых назначений = одна запись);
 * 2) брифинг уходит ТОЛЬКО тем, у кого есть сессия, и тем же путём, что весь чат:
 *    enqueue(kind:dispatch) → dispatch → journal + маркер. Нет сессии → `pendingSession:true`,
 *    а не «мы ему как-нибудь потом сообщим».
 */
export async function assign({ id, title, task, agents, briefing = '', stage = 'БРИФИНГ', bundleId = null, ensureSessions = false }, { fetchImpl = globalThis.fetch } = {}) {
  if (!id) throw new Error('door: assign требует --id')
  if (!title) throw new Error('door: assign требует --title')
  const roster = listAgents(agents)
  if (!roster.length) throw new Error('door: assign требует --agents (через запятую)')
  const p = paths()
  const lock = await acquireLock(p.assignLock)
  let prev
  try {
    const doc = readAssignments()
    prev = doc.assignments.find((a) => a.id === id)
    const overlap = (doc.assignments || []).find(
      (a) => a.status === 'active' && a.id !== id && (a.agents || []).some((x) => roster.includes(x)),
    )
    if (overlap) {
      const busy = (overlap.agents || []).filter((x) => roster.includes(x)).join(',')
      throw new Error(`door: ${busy} уже active в ${overlap.id}; используй ${overlap.id} или unassign сначала`)
    }
    const rec = {
      id,
      title,
      task: task ?? id,
      stage,
      agents: roster,
      bundleId,
      status: 'active',
      briefing,
      createdAt: prev?.createdAt ?? nowIso(),
      updatedAt: nowIso(),
      agentState: {},
    }
    doc.v = 1
    doc.updatedAt = nowIso()
    doc.assignments = [...doc.assignments.filter((a) => a.id !== id), rec]
    writeAssignments(doc)
  } finally {
    releaseLock(lock, p.assignLock)
  }
  const rec = readAssignments().assignments.find((a) => a.id === id)
  const dispatched = []
  // Служебная задача (OPS) — без вкладки в opencode: там нет кода, вкладка только мешает.
  const isOps = /^ops$/i.test(String(rec.stage ?? '').trim())
  for (const agent of rec.agents) {
    let sess = await findSession(agent, rec.task, fetchImpl).catch(() => null)
    // CEO сам активирует агента: если сессии нет, создаём её с agent=mo и title=MO-<id>.
    let tabOpened = false
    if (!sess && ensureSessions) {
      try {
        const title2 = agent.startsWith('MO-') ? agent : `MO-${agent}`
        const created = await serveJson(withDir('/api/session'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: title2, agent: 'mo', location: { directory: SERVE_DIR } }),
        }, fetchImpl)
        if (created?.id) sess = { id: created.id, source: 'created', agent: 'mo' }
      } catch { /* ниже pendingSession, честно */ }
    }
    if (sess && !isOps) {
      // Автовкладка (BRO 23.10): агент появляется и в харнессе, и в опенкоде — сам.
      // И для созданной, и для найденной сессии; дедуп по TABS.json — один раз на сессию.
      // Служебные задачи (stage OPS) вкладку НЕ поднимают: они не работают с кодом.
      tabOpened = openAgentTabOnce(agent, sess.id)
    }
    if (!sess) { rec.agentState[agent] = { pendingSession: true }; continue }
    const enq = await enqueue({ kind: 'dispatch', agent, task: rec.task, text: rec.briefing, session: sess.id })
    const d = enq.held
      ? { status: readRecord(enq.idem)?.status ?? 'queued', noop: true, session: sess.id }
      : await dispatch(enq.idem, { fetchImpl })
    rec.agentState[agent] = {
      session: sess.id, source: sess.source, idem: enq.idem, status: d.status,
      ...(tabOpened ? { tabOpened: true } : {}),
    }
    if (d.status === 'sent' || d.status === 'delivered') dispatched.push(agent)
  }
  const lock2 = await acquireLock(p.assignLock)
  try {
    const doc = readAssignments()
    const cur = doc.assignments.find((a) => a.id === id)
    if (cur) { cur.agentState = rec.agentState; cur.updatedAt = nowIso() }
    doc.updatedAt = nowIso()
    writeAssignments(doc)
  } finally {
    releaseLock(lock2, p.assignLock)
  }
  await journalAppend({
    event: 'assign', id, agents: rec.agents, dispatched,
    tabs: Object.entries(rec.agentState).filter(([, v]) => v.tabOpened).map(([k]) => k),
    pending: Object.entries(rec.agentState).filter(([, v]) => v.pendingSession).map(([k]) => k),
  })
  return { ...rec, dispatched }
}

/**
 * АВТОВКЛАДКА (решение BRO 23.10: «агент появляется и в харнессе, и в опенкоде — само»).
 * При назначении агента дверь открывает вкладку Windows Terminal (профиль Ubuntu) с TUI,
 * прицепленным к сессии. Дедуп — в openAgentTabOnce (TABS.json). Не фатально: нет wt.exe/
 * interop — пишем в журнал tab-failed и живём.
 */
function openAgentTab(agent, sessionId) {
  const title = agent.startsWith('MO-') ? agent : `MO-${agent}`
  try {
    const child = spawn('wt.exe', [
      '-w', '0', 'new-tab', '--profile', 'Ubuntu', '--title', title,
      'wsl.exe', '-d', 'Ubuntu', '-e', '/home/nikit/.local/bin/open-mo-tab', sessionId,
    ], { detached: true, stdio: 'ignore' })
    child.unref()
    return true
  } catch (e) {
    journalAppend({ event: 'tab-failed', agent, session: sessionId, error: String(e?.message ?? e).slice(0, 120) }).catch(() => {})
    return false
  }
}

/**
 * ЗАКРЫТИЕ ВКЛАДОК при закрытии назначения (решение BRO 23.10: цикл закрывается сам).
 * Убиваем процесс вкладки по sessionId в командной строке (там `open-mo-tab <sid>`);
 * Terminal закрывает вкладку, когда её процесс завершился. Трогаем ТОЛЬКО те сессии,
 * что открывали мы сами (есть в TABS.json) — чужие вкладки не наше дело.
 */
function closeAgentTabs(rec) {
  const state = rec?.agentState ?? {}
  const tabs = readTabs()
  const closed = []
  let changed = false
  for (const [agent, st] of Object.entries(state)) {
    const sid = st?.session
    if (!sid || !tabs[sid]) continue
    try {
      const child = spawn('powershell.exe', [
        '-NoProfile', '-Command',
        `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*open-mo-tab*' -and $_.CommandLine -like '*${sid}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`,
      ], { detached: true, stdio: 'ignore' })
      child.unref()
      closed.push(agent)
    } catch { /* interop нет — вкладку закроет человек; не фатально */ }
    delete tabs[sid]
    changed = true
  }
  if (changed) { try { writeTabs(tabs) } catch { /* дедуп просто переживёт рестарт */ } }
  return closed
}

/** UNASSIGN · задача закрыта: лампы гаснут (в UI активны только status:'active'). Запись остаётся. */
export async function unassign({ id }) {
  const p = paths()
  const lock = await acquireLock(p.assignLock)
  let rec = null
  try {
    const doc = readAssignments()
    const cur = doc.assignments.find((a) => a.id === id)
    if (cur) { cur.status = 'done'; cur.updatedAt = nowIso() }
    doc.updatedAt = nowIso()
    writeAssignments(doc)
    rec = cur ?? null
  } finally {
    releaseLock(lock, p.assignLock)
  }
  const closedTabs = closeAgentTabs(rec)
  await journalAppend({ event: 'unassign', id, found: !!rec, tabsClosed: closedTabs })
  return rec ? { ...rec, tabsClosed: closedTabs } : { id, status: 'not-found' }
}

// ————————————————————————————————— карта CEO (ROADMAP-CEO.json) —————————————————————————————————

/** Карту пишет ТОЛЬКО дверь (single-writer), как и назначения: один файл — один источник. */
function roadmapPath() {
  return paths().roadmap
}

const emptyRoadmap = () => ({ id: 'roadmap-ceo', rev: 0, status: 'active', updatedAt: null, phases: [], progress: 0 })

export function readRoadmap() {
  const f = roadmapPath()
  if (!existsSync(f)) return emptyRoadmap()
  try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return emptyRoadmap() }
}

const mustStr = (v, name) => {
  if (typeof v !== 'string') throw new Error(`roadmap: ${name} должен быть строкой`)
  return v
}

/** Валидация → rev+1 → progress по кирпичам → атомарная запись. Ошибка валидации = исключение (HTTP 400). */
export function writeRoadmap(body = {}) {
  if (!Array.isArray(body?.phases)) throw new Error('roadmap: phases должен быть массивом')
  const phases = body.phases.map((ph, pi) => {
    if (!ph || typeof ph !== 'object' || Array.isArray(ph)) throw new Error(`roadmap: phases[${pi}] должен быть объектом`)
    const id = mustStr(ph.id, `phases[${pi}].id`)
    const title = mustStr(ph.title, `phases[${pi}].title`)
    if (!Array.isArray(ph.bricks)) throw new Error(`roadmap: phases[${pi}].bricks должен быть массивом`)
    const bricks = ph.bricks.map((b, bi) => {
      if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Error(`roadmap: phases[${pi}].bricks[${bi}] должен быть объектом`)
      const bid = mustStr(b.id, `phases[${pi}].bricks[${bi}].id`)
      const btitle = mustStr(b.title, `phases[${pi}].bricks[${bi}].title`)
      const owner = mustStr(b.owner, `phases[${pi}].bricks[${bi}].owner`)
      const status = mustStr(b.status, `phases[${pi}].bricks[${bi}].status`)
      const desc = mustStr(b.desc, `phases[${pi}].bricks[${bi}].desc`)
      let shots
      if (b.shots !== undefined) {
        if (!Array.isArray(b.shots) || b.shots.some((x) => typeof x !== 'string')) {
          throw new Error(`roadmap: phases[${pi}].bricks[${bi}].shots должен быть массивом строк`)
        }
        shots = b.shots
      }
      return { id: bid, title: btitle, owner, status, desc, ...(shots ? { shots } : {}) }
    })
    return { id, title, bricks }
  })
  const prev = readRoadmap()
  const all = phases.flatMap((ph) => ph.bricks)
  const done = all.filter((b) => b.status === 'done').length
  const doc = {
    id: 'roadmap-ceo',
    rev: (prev.rev ?? 0) + 1,
    status: body.status ?? 'active',
    updatedAt: nowIso(),
    phases,
    progress: all.length ? Math.round((done / all.length) * 100) : 0,
  }
  writeAtomic(roadmapPath(), doc)
  return doc
}

// ————————————————————————————————— HTTP-сервер двери —————————————————————————————————

const ORIGINS = new Set(['http://localhost:5173', 'http://127.0.0.1:5173'])

export function counts() {
  const by = { queued: 0, sent: 0, delivered: 0, running: 0, done: 0, failed: 0 }
  for (const r of listRecords()) by[r.status] = (by[r.status] ?? 0) + 1
  const total = Object.values(by).reduce((a, b) => a + b, 0)
  return { counts: by, total, queue: by.queued, inflight: by.sent + by.delivered + by.running, seq: lastSeq() }
}

/** Сырое тело для прокси: JSON/что угодно — не разбираем, отдаём как есть. */
const readRawBody = (req) =>
  new Promise((res, rej) => {
    const chunks = []
    req.on('data', (c) => {
      chunks.push(c)
      if (chunks.reduce((n, b) => n + b.length, 0) > 5_000_000) rej(new Error('door: тело больше 5MB'))
    })
    req.on('end', () => res(Buffer.concat(chunks)))
    req.on('error', rej)
  })

const readBody = (req) =>
  new Promise((res, rej) => {
    let raw = ''
    req.on('data', (c) => {
      raw += c
      if (raw.length > 1_000_000) rej(new Error('door: тело больше 1MB'))
    })
    req.on('end', () => {
      if (!raw.trim()) return res({})
      try { res(JSON.parse(raw)) } catch (e) { rej(new Error(`door: не JSON — ${e.message}`)) }
    })
    req.on('error', rej)
  })

/**
 * М2.6 · РЕДАКЦИЯ СЕКРЕТОВ. Serve отдаёт `/api/provider` с живыми apiKey — браузеру это нельзя.
 * Режем по имени поля, на любой глубине; `models`/`id`/`name` не трогаем. Циклы — WeakSet.
 */
const SECRET_FIELD = /^(api_?key|apikey|key|token|access_?token|refresh_?token|secret|password|authorization|cookie|headers|credentials?|options)$/i
/** Только эти ответы чистим: сообщения и сессии не ломаем. */
const SECRET_PATH = /^\/(?:api\/provider|api\/config|api\/credential|api\/integration)(?:[/?]|$)/

export function redactSecrets(value) {
  const seen = new WeakSet()
  const walk = (v) => {
    if (Array.isArray(v)) {
      if (seen.has(v)) return '[circular]'
      seen.add(v)
      return v.map(walk)
    }
    if (v && typeof v === 'object') {
      if (seen.has(v)) return '[circular]'
      seen.add(v)
      const out = {}
      for (const [k, val] of Object.entries(v)) out[k] = SECRET_FIELD.test(k) ? '***' : walk(val)
      return out
    }
    return v
  }
  return walk(value)
}

/**
 * ПРОКСИ `/oc/*` — единственное место, где браузер встречает serve, и единственное, где есть кред.
 *   · `/oc/api/session` → `${SERVE}/api/session` + `Authorization: Basic …`;
 *   · SSE (`/oc/api/event`) не буферизуем: чанки идут как есть, таймаут снят;
 *   · HTML от serve = явная 502 «serve вернул HTML», а не молчаливый JSON-парс.
 * Пробрасываем метод, тело, статус и content-type. Остальные маршруты двери не трогаем.
 */
async function proxyOc(req, res, url, cors) {
  const path = url.pathname.slice('/oc'.length) + url.search
  const target = `${SERVE}${path}`
  const isSse = /^\/api\/event(?:\?|$)/.test(path)
  const headers = { Authorization: SERVE_AUTH, Accept: req.headers.accept ?? '*/*' }
  if (req.headers['content-type']) headers['Content-Type'] = req.headers['content-type']
  let body
  if (req.method !== 'GET' && req.method !== 'HEAD') body = await readRawBody(req)
  const upstream = await fetch(target, { method: req.method, headers, body })
  if (isHtml(upstream)) {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8', ...cors })
    return res.end(JSON.stringify({ ok: false, error: `serve вернул HTML (неверный путь или авторизация): ${path}` }))
  }
  if (isSse) {
    res.writeHead(upstream.status, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      ...cors,
    })
    res.setTimeout(0)
    req.socket?.setTimeout(0)
    if (!upstream.body) return res.end()
    const stream = Readable.fromWeb(upstream.body)
    stream.on('error', () => { try { res.end() } catch { /* уже закрыт */ } })
    req.on('close', () => { try { stream.destroy() } catch { /* уже закрыт */ } })
    return stream.pipe(res)
  }
  const ct = upstream.headers.get('content-type')
  const raw = Buffer.from(await upstream.arrayBuffer())
  // Секреты — только на «конфигурационных» путях. Не JSON → отдаём оригинал (прокси не падает).
  if (SECRET_PATH.test(path) && ct && /json/i.test(ct)) {
    try {
      const redacted = JSON.stringify(redactSecrets(JSON.parse(raw.toString('utf8'))))
      res.writeHead(upstream.status, { 'Content-Type': 'application/json; charset=utf-8', ...cors })
      return res.end(redacted)
    } catch { /* не парсится — ниже отдадим как есть */ }
  }
  res.writeHead(upstream.status, { ...(ct ? { 'Content-Type': ct } : {}), ...cors })
  return res.end(raw)
}

export function createDoorServer({
  fetchImpl = globalThis.fetch,
  enqueueImpl = enqueue,
  dispatchImpl = dispatch,
  assignImpl = assign,
  unassignImpl = unassign,
} = {}) {
  return createServer(async (req, res) => {
    const origin = req.headers.origin
    const cors = ORIGINS.has(origin)
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' }
      : {}
    const send = (code, body) => {
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', ...cors })
      res.end(JSON.stringify(body))
    }
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end() }
    if (DOOR_TOKEN && req.method === 'POST') {
      const auth = req.headers.authorization || ''
      if (auth !== `Bearer ${DOOR_TOKEN}`) {
        return send(401, { ok: false, error: 'unauthorized: нужен Bearer PULSE_DOOR_TOKEN' })
      }
    }
    try {
      const url = new URL(req.url, 'http://door.local')
      // ДИАГНОСТИКА (трассировка пути кнопки): сырой лог запросов, только интересные префиксы.
      // Не фатально: любая ошибка записи молча глотается, дверь работает как обычно.
      if (['/chat', '/dispatch', '/assign', '/unassign', '/oc', '/roadmap'].some((pre) => url.pathname.startsWith(pre))) {
        try {
          const hhmmss = new Date().toTimeString().slice(0, 8)
          appendFileSync('/tmp/pulse-door.log', `[req] ${hhmmss} ${req.method} ${url.pathname} origin=${req.headers.origin ?? '-'} len=${req.headers['content-length'] ?? '-'}\n`)
        } catch { /* журнал запроса не фатален */ }
      }
      if (url.pathname === '/oc' || url.pathname.startsWith('/oc/')) {
        return await proxyOc(req, res, url, cors)
      }
      if (req.method === 'GET' && url.pathname === '/health') {
        const c = counts()
        return send(200, { ok: true, door: 'pulse-door', v: VERSION, queue: c.queue, inflight: c.inflight })
      }
      if (req.method === 'GET' && url.pathname === '/status') return send(200, { ok: true, ...counts() })
      // Карта CEO: читает кто угодно, пишет только дверь (single-writer).
      if (req.method === 'GET' && url.pathname === '/roadmap') {
        return send(200, { ok: true, roadmap: readRoadmap() })
      }
      if (req.method === 'POST' && url.pathname === '/roadmap') {
        const body = await readBody(req)
        try {
          const doc = writeRoadmap(body)
          return send(200, { ok: true, rev: doc.rev, progress: doc.progress, updatedAt: doc.updatedAt })
        } catch (e) {
          return send(400, { ok: false, error: String(e?.message ?? e) })
        }
      }
      // M2.5 · назначения. Тот же файл ASSIGNMENTS.json, что читает UI: один источник, а не
      // «у двери своя копия, у панели своя».
      if (req.method === 'GET' && url.pathname === '/assignments') {
        const doc = readAssignments()
        return send(200, { ok: true, v: doc.v, updatedAt: doc.updatedAt, total: doc.assignments.length, assignments: doc.assignments })
      }
      if (req.method === 'POST' && url.pathname === '/assign') {
        const body = await readBody(req)
        const rec = await assignImpl({ ...body, agents: listAgents(body.agents), ensureSessions: body.ensureSessions === true }, { fetchImpl })
        return send(200, { ok: true, assignment: rec })
      }
      if (req.method === 'POST' && url.pathname === '/unassign') {
        const body = await readBody(req)
        return send(200, { ok: true, assignment: await unassignImpl({ id: body.id }) })
      }
      if (req.method === 'POST' && url.pathname === '/approve') {
        const body = await readBody(req)
        return send(200, approveImpl({ idem: body.idem, by: body.by }))
      }
      if (req.method === 'POST' && (url.pathname === '/chat' || url.pathname === '/dispatch')) {
        const body = await readBody(req)
        const kind = url.pathname === '/chat' ? 'chat' : (body.kind === 'chat' ? 'chat' : 'dispatch')
        const rec = await enqueueImpl({ kind, agent: body.agent, task: body.task, text: body.text, session: body.session ?? null })
        // Идемпотентность на уровне HTTP: повтор того же текста = тот же idem, второй prompt не уходит.
        if (rec.held) return send(200, { ok: true, idem: rec.idem, status: rec.status, created: false })
        const d = await dispatchImpl(rec.idem, { fetchImpl })
        return send(200, { ok: d.status !== 'failed', idem: rec.idem, status: d.status, created: rec.created, session: d.session ?? null })
      }
      return send(404, { ok: false, error: 'нет такого маршрута' })
    } catch (e) {
      return send(500, { ok: false, error: String(e?.message ?? e) })
    }
  })
}

// ————————————————————————————————— CLI —————————————————————————————————

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const key = a.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) out[key] = true
    else { out[key] = next; i += 1 }
  }
  return out
}

const USAGE = `pulse-door · M2/M2.5
  enqueue     --kind chat|dispatch --agent A --task T --text "…" [--session S]
  dispatch    --idem ID
  reconcile   [--graceMs N]
  serve       [--port 4098]
  list        [--status queued]
  gc          [--days 7]
  assign      --id A-1 --title "…" --task T --agents MO-dock,MO-loop --briefing "…" [--stage БРИФИНГ]
  unassign    --id A-1
  approve     --idem ID [--by BRO]   (человеческий approve реального apply)
  assignments [--active]
  redispatch  --idem ID --nonce N   (явная переотправка: новый idem, старый → superseded)`

export async function main(argv = process.argv.slice(2)) {
  const [cmd, ...rest] = argv
  const a = parseArgs(rest)
  switch (cmd) {
    case 'enqueue':
      return enqueue({ kind: a.kind, agent: a.agent, task: a.task, text: a.text, session: a.session === true ? null : a.session })
    case 'dispatch':
      return dispatch(a.idem)
    case 'reconcile':
      return reconcile({ graceMs: a.graceMs ? Number(a.graceMs) : undefined })
    case 'list': {
      const rows = listRecords().filter((r) => !a.status || r.status === a.status)
      return { total: rows.length, records: rows }
    }
    case 'gc': {
      const days = a.days ? Number(a.days) : GC_DAYS
      const p = ensure()
      const cutoff = Date.now() - days * 86_400_000
      const moved = []
      for (const r of listRecords()) {
        if (Date.parse(r.updatedAt ?? r.createdAt) >= cutoff) continue
        mkdirSync(p.gc, { recursive: true })
        renameSync(join(p.inbox, `${r.idem}.json`), join(p.gc, `${r.idem}.json`)) // журнал остаётся навсегда
        moved.push(r.idem)
        await journalAppend({ event: 'gc', idem: r.idem, days })
      }
      return { days, moved }
    }
    case 'assign':
      return assign({
        id: a.id, title: a.title, task: a.task, agents: listAgents(a.agents),
        briefing: a.briefing === true ? '' : (a.briefing ?? ''),
        stage: a.stage === true ? 'БРИФИНГ' : (a.stage ?? 'БРИФИНГ'),
        bundleId: a.bundleId === true ? null : (a.bundleId ?? null),
        ensureSessions: a.ensureSessions === true || a['ensure-sessions'] === true,
      })
    case 'unassign':
      return unassign({ id: a.id })
    case 'approve':
      return approveImpl({ idem: a.idem, by: a.by })
    case 'redispatch':
      return redispatch(a.idem, { nonce: a.nonce })
    case 'assignments': {
      const doc = readAssignments()
      const rows = a.active ? doc.assignments.filter((r) => r.status === 'active') : doc.assignments
      return { total: rows.length, updatedAt: doc.updatedAt, assignments: rows }
    }
    case 'serve': {      const port = Number(a.port ?? process.env.PULSE_DOOR_PORT ?? 4098)
      const server = createDoorServer()
      await new Promise((r) => server.listen(port, '127.0.0.1', r))
      process.stdout.write(`door · слушаю 127.0.0.1:${port} · PULSE=${pulseDir()}\n`)
      // Доклады агентов идут в дверь, а не в TG: фон раз в 5с, интервал unref.
      const stopReports = watchReports()
      const shutdown = () => {
        stopReports()
        try { server.close() } catch { /* уже закрыт */ }
        process.exit(0)
      }
      process.once('SIGTERM', shutdown)
      process.once('SIGINT', shutdown)
      return { serving: port }
    }
    default:
      process.stdout.write(`${USAGE}\n`)
      return { usage: true }
  }
}

const invokedDirectly = process.argv[1] && realpathSafe(process.argv[1]) === realpathSafe(fileURLToPath(import.meta.url))
function realpathSafe(p) { try { return realpathSync(p) } catch { return p } }

if (invokedDirectly) {
  main()
    .then((r) => { process.stdout.write(`${JSON.stringify(r ?? {}, null, 2)}\n`); if (!r?.serving) process.exit(0) })
    .catch((e) => { process.stderr.write(`door: ${e?.message ?? e}\n`); process.exit(1) })
}
