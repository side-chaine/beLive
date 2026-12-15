#!/usr/bin/env node
// Prep-1 · сверка .opencode/agent/*.md с team-m/AGENT-PERMISSIONS.json.
// Дрейф прав = exit 1. Исключения из manifest печатаются как SKIP (не PASS).
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const manifestPath = path.join(root, 'team-m/AGENT-PERMISSIONS.json')
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))

function parsePermission(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!m) return null
  const lines = m[1].split(/\r?\n/)
  let inPerm = false
  const out = {}
  for (const line of lines) {
    if (/^permission:\s*$/.test(line)) { inPerm = true; continue }
    if (!inPerm) continue
    if (/^\S/.test(line)) { inPerm = false; continue }
    const mm = line.match(/^\s+([A-Za-z_]+):\s*(.*)$/)
    if (mm) out[mm[1]] = (mm[2] || '').trim()
  }
  return out
}

let fail = 0
const rows = []
for (const [agent, expected] of Object.entries(manifest.agents || {})) {
  const file = path.join(root, '.opencode/agent', `${agent}.md`)
  if (!fs.existsSync(file)) { rows.push(`${agent}: FAIL missing file`); fail++; continue }
  const perm = parsePermission(fs.readFileSync(file, 'utf8'))
  if (!perm) { rows.push(`${agent}: FAIL no permission block`); fail++; continue }
  const bad = []
  for (const [key, value] of Object.entries(expected || {})) {
    if (!(key in perm)) bad.push(`${key} missing`)
    else if (perm[key] !== value) bad.push(`${key}=${perm[key] || '∅'} (want ${value})`)
  }
  if (bad.length) { rows.push(`${agent}: FAIL ${bad.join(' · ')}`); fail++ }
  else rows.push(`${agent}: PASS`)
}
for (const [agent, reason] of Object.entries(manifest.exceptions || {})) {
  rows.push(`${agent}: SKIP — ${reason}`)
}

console.log(rows.join('\n'))
console.log(`\nverify-permissions: ${fail === 0 ? 'PASS' : `FAIL (${fail})`} · checked=${Object.keys(manifest.agents || {}).length} · exceptions=${Object.keys(manifest.exceptions || {}).length}`)
process.exit(fail === 0 ? 0 : 1)
