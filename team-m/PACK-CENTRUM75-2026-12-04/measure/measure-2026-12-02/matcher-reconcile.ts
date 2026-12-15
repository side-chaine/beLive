// Сверка матчеров: один и тот же набор блобов (наш r3-ab.json) через канон C1 (702).
// Цель — доказать, что расхождение 51 против 74 целиком в матчере, а не в данных.
import fs from 'node:fs'
import { matchCanon } from '../measure-2026-12-01/phase1/canon-c1'

const ours = JSON.parse(fs.readFileSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/r3-ab.json', 'utf8'))
const theirs = JSON.parse(fs.readFileSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-02/r3-ab-702-c1.json', 'utf8'))
const allRefs = JSON.parse(fs.readFileSync('/home/nikit/projects/beLive/team-m/zones/pitch/measure-2026-12-01/phase1/bth-melody.json', 'utf8')).notes as any[]

// 702 берёт 388 нот из 392. Пробуем понять фильтр: длина > 0? внутри диапазона?
const variantsOfRefs: Record<string, any[]> = {
  'all392': allRefs,
  'len>0': allRefs.filter((r) => r.t1 > r.t0),
  'len>=0.05': allRefs.filter((r) => r.t1 - r.t0 >= 0.05),
  'midi>=36': allRefs.filter((r) => r.midi >= 36),
}
for (const [name, refs] of Object.entries(variantsOfRefs)) { console.log(`refs ${name}: ${refs.length}`) }

const refs = variantsOfRefs['all392']
const pad = (v: any, n: number) => String(v ?? '-').padStart(n)
console.log('\nвариант | seg | C1: exact/up/down/other/missed | 702: exact/up/down/other/missed | вердикт')
for (const [key, v] of Object.entries(ours.variants as Record<string, any>)) {
  const c = matchCanon(v.blobsList as any, refs as any, -0.05)
  const t: any = (theirs.summary as any)[key] ?? {}
  const same = t.down === c.counts.down && t.exact === c.counts.exact && t.up === c.counts.up && t.other === c.counts.other
  console.log(`${key.padEnd(16)} | ${pad(v.segments,3)} | ${pad(c.counts.exact,3)}/${pad(c.counts.up,2)}/${pad(c.counts.down,3)}/${pad(c.counts.other,2)}/${pad(c.counts.missed,3)} | ${pad(t.exact,3)}/${pad(t.up,2)}/${pad(t.down,3)}/${pad(t.other,2)}/${pad(t.missed,3)} | ${same ? 'MATCH' : 'DIFF'}`)
}
