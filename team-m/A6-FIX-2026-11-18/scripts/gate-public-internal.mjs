#!/usr/bin/env node
/**
 * A6 gate · внутренние пути не должны попадать в публикуемые ассеты.
 *
 * Зачем: инцидент A6 — public/team-m/INBOX.md попал в публикуемый набор и отдавался
 * с домена как text/markdown со сроком 7 дней. Ни один гейт этого не ловил: все
 * смотрели код и сборку, а не состав публикуемых файлов.
 *
 * Использование:  node gate-public-internal.mjs [корень]      (по умолчанию cwd)
 * Выход: 0 — чисто, 1 — найдено (печатает список), 2 — нечего проверять.
 * Границы: смотрит только public/ и dist/; src/**, team-m/** и FROZEN не трогает.
 */
import { readdirSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.argv[2] || process.cwd()
const ROOTS = ['public', 'dist']
const PATTERNS = [
  /(^|\/)team-m(\/|$)/i,
  /(^|\/)inbox/i,
  /(^|\/)registry/i,
  /(^|\/)decisions/i,
  /(^|\/)handoff/i,
  /^agent-.*\.md$/i,
  /(^|\/)summary.*\.md$/i,
]

const hits = []
const checked = []

function walk(dir, root, rel = '') {
  let entries
  try { entries = readdirSync(dir) } catch { return }
  for (const name of entries) {
    const abs = join(dir, name)
    const r = rel ? `${rel}/${name}` : name
    let st
    try { st = statSync(abs) } catch { continue }
    if (st.isDirectory()) { walk(abs, root, r); continue }
    if (PATTERNS.some(p => p.test(r))) hits.push(`${root}/${r}`)
  }
}

for (const root of ROOTS) {
  const abs = join(ROOT, root)
  if (!existsSync(abs)) continue
  checked.push(root)
  walk(abs, root)
}

if (hits.length) {
  console.error(`❌ A6 GATE: внутренние пути в публикуемых ассетах — ${hits.length}`)
  for (const h of hits.slice(0, 50)) console.error(`   ${h}`)
  if (hits.length > 50) console.error(`   … ещё ${hits.length - 50}`)
  console.error('   Фикс: убрать файл из public/ (и из шага сборки, который его копирует) либо закрыть путь в _redirects.')
  process.exit(1)
}

if (!checked.length) {
  console.error('⚠️  A6 GATE: нечего проверять — нет ни public, ни dist в ' + ROOT)
  process.exit(2)
}

console.log(`✅ A6 GATE: чисто (проверено: ${checked.join(', ')})`)
process.exit(0)
