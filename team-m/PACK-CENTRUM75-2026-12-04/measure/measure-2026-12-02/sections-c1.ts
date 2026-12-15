// 02.12 · Таблица по секциям BTH в каноне C1 (702), для серии MD Гвен_исс_2.
// Каждая реф-нота принадлежит РОВНО одной секции (по t0), без перекрытия окон —
// именно из-за перекрытия в прежнем харнессе 388 рефов превращались в 392.
// Блобы для секции берём с запасом 0.4 с по краям, чтобы не терять пары на границе.
import fs from 'node:fs'
import { matchCanon } from '../measure-2026-12-01/phase1/canon-c1'

const J = JSON.parse(fs.readFileSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/r3-ab.json', 'utf8'))
const refs = JSON.parse(fs.readFileSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-01/phase1/bth-melody.json', 'utf8')).notes as any[]
const SECT: Array<[string, number, number]> = [
  ['Verse 1', 20.05, 38.66], ['Pre-Chorus 1', 38.66, 47.94], ['Chorus 1', 47.94, 77.61],
  ['Verse 2', 77.61, 96.18], ['Pre-Chorus 2', 96.18, 105.5], ['Chorus 2', 105.5, 130.66],
  ['Bridge', 130.66, 148.65], ['Chorus 3', 148.65, 196.0],
]
const OFF = -0.05
const variants = ['both_base', 'both_sub0.02', 'off_base', 'off_sub0.02']

const out: Record<string, any> = {}
for (const v of variants) {
  const blobs = (J.variants[v] as any).blobsList as any[]
  const rows: any[] = []
  const tot = { exact: 0, up: 0, down: 0, other: 0, missed: 0, refs: 0 }
  for (const [name, a, b] of SECT) {
    const R = refs.filter((r) => r.t0 >= a && r.t0 < b)
    const N = blobs.filter((n) => n.t1 >= a - 0.4 && n.t0 < b + 0.4)
    const c = matchCanon(N as any, R as any, OFF)
    rows.push({ name, refs: R.length, ...c.counts })
    tot.exact += c.counts.exact; tot.up += c.counts.up; tot.down += c.counts.down
    tot.other += c.counts.other; tot.missed += c.counts.missed; tot.refs += R.length
  }
  out[v] = { segments: (J.variants[v] as any).segments, blobs: blobs.length, rows, total: tot }
  console.log(`\n=== ${v}  seg=${out[v].segments} blobs=${blobs.length}`)
  for (const r of rows) {
    console.log(`${String(r.name).padEnd(14)} ref ${String(r.refs).padStart(3)} | точн ${String(r.exact).padStart(3)} выше ${String(r.up).padStart(2)} ниже ${String(r.down).padStart(3)} иное ${String(r.other).padStart(2)} мимо ${String(r.missed).padStart(3)}`)
  }
  console.log(`${'ИТОГО'.padEnd(14)} ref ${String(tot.refs).padStart(3)} | точн ${String(tot.exact).padStart(3)} выше ${String(tot.up).padStart(2)} ниже ${String(tot.down).padStart(3)} иное ${String(tot.other).padStart(2)} мимо ${String(tot.missed).padStart(3)}`)
}
fs.writeFileSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/sections-c1.json', JSON.stringify(out, null, 1))
console.log('\nwritten sections-c1.json')
