#!/usr/bin/env node
// team-m/tools/api-contract.mjs — контракт-тест двери PULSE (read-only)
//
// Запуск:  node team-m/tools/api-contract.mjs
//          node team-m/tools/api-contract.mjs --write   (разрушающий: создаёт сессию и шлёт промт)
// Код выхода: 0 — все проверки зелёные, 1 — есть падения.
//
// База:   PULSE_DOOR_URL      ?? http://127.0.0.1:4100
// Пароль: PULSE_SERVE_PASSWORD ?? ~/.config/opencode/server-password
// Авторизация: Basic opencode:<pw> (как у двери, см. pulse-door.mjs:45).
// Zero-deps, Node >= 20 (global fetch).

import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

// ---------------------------------------------------------------- конфиг

const DOOR = (process.env.PULSE_DOOR_URL ?? 'http://127.0.0.1:4100').replace(/\/+$/, '')
const DIR = '/home/nikit/projects/beLive'

function loadPassword() {
  if (process.env.PULSE_SERVE_PASSWORD && process.env.PULSE_SERVE_PASSWORD.trim()) {
    return process.env.PULSE_SERVE_PASSWORD.trim()
  }
  try {
    const pw = readFileSync(join(homedir(), '.config/opencode/server-password'), 'utf8').trim()
    if (pw) return pw
  } catch { /* файла нет — падаем ниже */ }
  throw new Error('пароль не найден: нет PULSE_SERVE_PASSWORD и ~/.config/opencode/server-password')
}

const PASSWORD = loadPassword()
const AUTH = 'Basic ' + Buffer.from(`opencode:${PASSWORD}`, 'utf8').toString('base64')
const WITH_DIR = `location%5Bdirectory%5D=${encodeURIComponent(DIR)}`
const TIMEOUT_MS = 8000

// ---------------------------------------------------------------- отчёт

const results = []
let current = 0

function report(n, name, ok, detail) {
  results.push({ n, name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${name} — ${detail}`)
}

async function check(n, name, fn) {
  current = n
  try {
    const { ok, detail } = await fn()
    report(n, name, !!ok, detail)
    return ok
  } catch (err) {
    report(n, name, false, `исключение: ${err?.message ?? err}`)
    return false
  }
}

function txt(s, max = 160) {
  const one = String(s ?? '').replace(/\s+/g, ' ').trim()
  return one.length > max ? one.slice(0, max) + '…' : one
}

// ---------------------------------------------------------------- http

async function get(path, { timeout = TIMEOUT_MS, signal } = {}) {
  const res = await fetch(`${DOOR}${path}`, {
    method: 'GET',
    headers: { Authorization: AUTH, Accept: 'application/json, text/event-stream, text/plain, */*' },
    signal: signal ?? AbortSignal.timeout(timeout),
  })
  const text = await res.text()
  return { status: res.status, ct: res.headers.get('content-type') ?? '', text }
}

function parseJson(r) {
  try { return JSON.parse(r.text) } catch { return null }
}

function asArray(data) {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') return [data]
  return null
}

// ---------------------------------------------------------------- проверки

async function checkHealth() {
  const r = await get('/health')
  const j = parseJson(r)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}` }
  if (!j || j.ok !== true) return { ok: false, detail: `ok !== true: ${txt(r.text)}` }
  return { ok: true, detail: `200 json.ok=true door=${j.door ?? '?'} v=${j.v ?? '?'}` }
}

async function checkStatus() {
  const r = await get('/status')
  const j = parseJson(r)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}` }
  if (!j) return { ok: false, detail: `не JSON: ${txt(r.text)}` }
  const missing = ['counts', 'queue', 'inflight'].filter((k) => j[k] === undefined)
  if (missing.length) return { ok: false, detail: `нет полей: ${missing.join(',')}` }
  if (typeof j.counts !== 'object' || j.counts === null) return { ok: false, detail: 'counts не объект' }
  return { ok: true, detail: `200 counts=${JSON.stringify(j.counts)} queue=${j.queue} inflight=${j.inflight}` }
}

async function checkSessions(ctx) {
  const r = await get(`/oc/api/session?limit=5&${WITH_DIR}`)
  const j = parseJson(r)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}` }
  if (!j || !Array.isArray(j.data)) return { ok: false, detail: `data не массив: ${txt(r.text)}` }
  if (!j.data.length) return { ok: false, detail: 'data пустой — нечего брать в п.4' }
  const first = j.data[0]
  const missing = ['id', 'agent', 'time'].filter((k) => first?.[k] === undefined || first?.[k] === null)
  if (missing.length) return { ok: false, detail: `у элемента нет: ${missing.join(',')}` }
  ctx.sessionId = String(first.id)
  return { ok: true, detail: `200 data=${j.data.length} id=${ctx.sessionId} agent=${first.agent}` }
}

async function checkMessages(ctx) {
  if (!ctx.sessionId) return { ok: false, detail: 'нет id из п.3' }
  const r = await get(`/oc/api/session/${encodeURIComponent(ctx.sessionId)}/message?limit=5&${WITH_DIR}`)
  const j = parseJson(r)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status} (${ctx.sessionId})` }
  if (!j || !Array.isArray(j.data)) return { ok: false, detail: `data не массив: ${txt(r.text)}` }
  return { ok: true, detail: `200 data=${j.data.length} session=${ctx.sessionId}` }
}

async function checkProviders() {
  const r = await get(`/oc/api/provider?${WITH_DIR}`)
  const j = parseJson(r)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}` }
  if (!j) return { ok: false, detail: `не JSON: ${txt(r.text)}` }
  const list = asArray(j.data)
  if (!list) return { ok: false, detail: `data отсутствует: ${txt(r.text)}` }
  return { ok: true, detail: `200 data=${list.length} (${list.slice(0, 3).map((p) => p?.id ?? '?').join(',')})` }
}

async function checkPermissionRequests() {
  const r = await get(`/oc/api/permission/request?${WITH_DIR}`)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}` }
  if (/text\/html/i.test(r.ct)) return { ok: false, detail: `HTML вместо JSON (${r.ct})` }
  const j = parseJson(r)
  if (!j) return { ok: false, detail: `не JSON: ${txt(r.text)}` }
  return { ok: true, detail: `200 pending=${Array.isArray(j.data) ? j.data.length : 'n/a'}` }
}

async function checkAgents() {
  const r = await get(`/oc/api/agent?${WITH_DIR}`)
  const j = parseJson(r)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}` }
  if (!j || !Array.isArray(j.data)) return { ok: false, detail: `data не массив: ${txt(r.text)}` }
  const ids = j.data.map((a) => a?.id ?? a?.name)
  const missing = ['operator', 'ceo'].filter((x) => !ids.includes(x))
  if (missing.length) return { ok: false, detail: `нет агентов: ${missing.join(',')} (есть ${ids.length})` }
  return { ok: true, detail: `200 агентов=${ids.length}, operator+ceo есть` }
}

async function checkFsRead() {
  const r = await get(`/oc/api/fs/read/team-m/PULSE/CONTRACTS.md?${WITH_DIR}`)
  if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}` }
  if (/text\/html/i.test(r.ct)) return { ok: false, detail: `HTML вместо файла (${r.ct})` }
  const head = r.text.slice(0, 40)
  if (/^\s*<!doctype html|^\s*<html/i.test(head)) return { ok: false, detail: `тело HTML: ${txt(head)}` }
  if (!r.text.length) return { ok: false, detail: 'пустое тело' }
  return { ok: true, detail: `200 ct=${r.ct || '?'} ${r.text.length}B «${txt(head, 40)}»` }
}

async function checkSse() {
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), 4000)
  let status = 0
  let ct = ''
  let html = false
  let payload = null
  let raw = ''
  try {
    const res = await fetch(`${DOOR}/oc/api/event?${WITH_DIR}`, {
      headers: { Authorization: AUTH, Accept: 'text/event-stream' },
      signal: ac.signal,
    })
    status = res.status
    ct = res.headers.get('content-type') ?? ''
    html = /text\/html/i.test(ct)
    if (!res.body) return { ok: false, detail: `нет тела (HTTP ${status})` }
    const reader = res.body.getReader()
    const dec = new TextDecoder()
    while (!payload) {
      const { value, done } = await reader.read()
      if (done) break
      raw += dec.decode(value, { stream: true })
      if (/^\s*<(!doctype|html)/i.test(raw)) { html = true; break }
      const line = raw.split('\n').find((l) => l.startsWith('data:'))
      if (line) payload = line.slice(5).trim()
    }
  } catch (err) {
    // таймаут/обрыв — это ожидаемо: поток читаем «до 4с»
    if (err?.name !== 'AbortError' && err?.name !== 'TimeoutError' && !payload) {
      return { ok: false, detail: `исключение: ${err?.message ?? err}` }
    }
  } finally {
    clearTimeout(timer)
    ac.abort()
  }
  if (html) return { ok: false, detail: `поток HTML (${ct})` }
  if (status !== 200) return { ok: false, detail: `HTTP ${status}` }
  if (!payload) return { ok: false, detail: 'за 4с не пришло ни одного data:' }
  let kind = txt(payload, 60)
  try { kind = JSON.parse(payload)?.type ?? kind } catch { /* не JSON — уже плохо */ }
  if (kind === txt(payload, 60)) return { ok: false, detail: `data: не JSON: ${txt(payload)}` }
  return { ok: true, detail: `200 ct=${ct || '?'} data.type=${kind}` }
}

async function checkLegacyTrap() {
  const r = await get(`/oc/session?limit=1`)
  const isHtml = /text\/html/i.test(r.ct) || /^\s*<(!doctype|html)/i.test(r.text)
  const named = r.text.includes('serve вернул HTML')
  if (r.status === 200) {
    return { ok: false, detail: `вернулся 200${isHtml ? ' HTML' : ''} — дверь снова проксирует мусор: ${txt(r.text, 80)}` }
  }
  if (!named) return { ok: false, detail: `HTTP ${r.status}, но нет текста «serve вернул HTML»: ${txt(r.text, 80)}` }
  return { ok: true, detail: `HTTP ${r.status} error=«serve вернул HTML»` }
}

// ---------------------------------------------------------------- --write

async function writeProbe() {
  const name = 'write-echo (разрушающий)'
  const n = results.length + 1
  const headers = { Authorization: AUTH, 'Content-Type': 'application/json' }
  let sessionId = null
  try {
    const created = await fetch(`${DOOR}/oc/api/session`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'API-CONTRACT write probe', agent: 'mo', location: { directory: DIR } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const cj = await created.json().catch(() => null)
    sessionId = cj?.id ?? cj?.data?.id ?? null
    if (!sessionId) return report(n, name, false, `сессия не создана: HTTP ${created.status} ${txt(JSON.stringify(cj))}`)

    const sent = await fetch(`${DOOR}/oc/api/session/${encodeURIComponent(sessionId)}/prompt`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'Ответь одним словом: ЖИВ' }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((e) => ({ status: 0, err: e }))
    if (sent.status !== 200) return report(n, name, false, `промт не отправлен: HTTP ${sent.status}`)

    const deadline = Date.now() + 25000
    let answer = ''
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2000))
      const r = await get(`/oc/api/session/${encodeURIComponent(sessionId)}/message?limit=20&${WITH_DIR}`).catch(() => null)
      const j = r && parseJson(r)
      const msgs = Array.isArray(j?.data) ? j.data : []
      const asst = msgs.filter((m) => m?.type === 'assistant').pop()
      answer = collectText(asst)
      if (/жив/i.test(answer)) break
    }
    const ok = /жив/i.test(answer)
    report(n, name, ok, `${ok ? 'ответ получен' : 'ответа нет за 25с'} session=${sessionId} «${txt(answer, 60)}»`)
  } catch (err) {
    report(n, name, false, `исключение: ${err?.message ?? err}`)
  } finally {
    if (sessionId) {
      await fetch(`${DOOR}/oc/api/session/${encodeURIComponent(sessionId)}/interrupt`, {
        method: 'POST', headers, signal: AbortSignal.timeout(TIMEOUT_MS),
      }).catch(() => {})
    }
  }
}

function collectText(msg) {
  if (!msg) return ''
  if (typeof msg.text === 'string') return msg.text
  const parts = Array.isArray(msg.content) ? msg.content : []
  return parts.filter((p) => p?.type === 'text').map((p) => p.text ?? '').join(' ').trim()
}

// ---------------------------------------------------------------- main

async function main() {
  const ctx = {}
  console.log(`# door=${DOOR} dir=${DIR}`)
  await check(1, 'GET /health → 200 json.ok=true', checkHealth)
  await check(2, 'GET /status → 200 counts/queue/inflight', checkStatus)
  await check(3, 'GET /oc/api/session?limit=5 → 200 data[]', () => checkSessions(ctx))
  await check(4, 'GET /oc/api/session/{id}/message?limit=5 → 200 data[]', () => checkMessages(ctx))
  await check(5, 'GET /oc/api/provider → 200 data', checkProviders)
  await check(6, 'GET /oc/api/permission/request → 200', checkPermissionRequests)
  await check(7, 'GET /oc/api/agent → 200 operator+ceo', checkAgents)
  await check(8, 'GET /oc/api/fs/read/.../CONTRACTS.md → 200 не HTML', checkFsRead)
  await check(9, 'GET /oc/api/event (SSE, 4с) → data: JSON', checkSse)
  await check(10, 'GET /oc/session?limit=1 → 502 «serve вернул HTML»', checkLegacyTrap)

  if (process.argv.includes('--write')) await writeProbe()

  const passed = results.filter((r) => r.ok).length
  const failed = results.length - passed
  console.log(`\n${passed} passed, ${failed} failed`)
  process.exit(failed === 0 ? 0 : 1)
}

main().catch((err) => {
  console.log(`FAIL ${current || 0} инфраструктура — ${err?.message ?? err}`)
  console.log('\n0 passed, 1 failed')
  process.exit(1)
})
