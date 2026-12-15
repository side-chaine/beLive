// 007 · Пич_оп · проверка E0-CSV по инвариантам D1–D4 + N7 (802).
// Использование: node check-e0-csv.mjs <путь к 01-E0-EVENTS-*.csv>
// Только чтение. Возвращает код 1, если хоть один инвариант провален.
import fs from 'node:fs'

const path = process.argv[2]
if (!path) { console.error('usage: node check-e0-csv.mjs <csv>'); process.exit(2) }
const text = fs.readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
const lines = text.split(/\r?\n/).filter((l) => l.length > 0)

// простой CSV-парсер с кавычками
function parseLine(line) {
  const out = []; let cur = ''; let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') q = false
      else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out
}

const header = parseLine(lines[0])
const rows = lines.slice(1).map((l) => {
  const v = parseLine(l)
  const o = {}
  header.forEach((h, i) => { o[h] = (v[i] ?? '').trim() })
  return o
})

const results = []
const check = (id, ok, detail) => results.push({ id, ok, detail })

const need = ['idx', 'type', 'direction', 'midi_before', 'midi_after', 'target_ms',
  'intensity', 'take', 'valid', 'expected_class_after_chain', 'crossing_count',
  'condition', 'source_idx', 'params']
const missing = need.filter((c) => !header.includes(c))
check('H1 колонки', missing.length === 0, missing.length ? `нет: ${missing.join(',')}` : `${header.length} колонок`)

const byType = (t) => rows.filter((r) => r.type === t)
const ms = (rs) => new Set(rs.map((r) => r.target_ms))
const setHas = (set, arr) => arr.filter((x) => !set.has(String(x)))

// D2: граница Lmax (полоса 185.76–208.98 мс при dt 1024/44100)
const boundary = ms(byType('excursion_up').concat(byType('excursion_down')))
const needBoundary = [180, 195, 200, 205, 215, 300]
const missB = setHas(boundary, needBoundary)
check('D2 граница Lmax', missB.length === 0,
  missB.length ? `нет target_ms: ${missB.join(', ')}` : `есть ${needBoundary.join('/')} мс`)

// D2b: у каждой точки полосы — минимум два дубля (фаза подкадров решает runLen)
const thin = [180, 195, 205, 215].filter((x) =>
  byType('excursion_up').concat(byType('excursion_down')).filter((r) => r.target_ms === String(x)).length < 2)
check('D2b дубли на границе', thin.length === 0,
  thin.length ? `меньше 2 дублей: ${thin.join('/')} мс` : '180/195/205/215 — по 2+')

// D4: короткие вдохи
const breaths = byType('control_breath')
const bMs = ms(breaths)
const missBr = setHas(bMs, [50, 90, 150])
check('D4 вдохи', breaths.length >= 3 && missBr.length === 0,
  `строк ${breaths.length}, target_ms [${[...bMs].join(',')}]${missBr.length ? `, нет ${missBr.join('/')}` : ''}`)

// D3: S6 — деградации с источником
const degraded = rows.filter((r) => r.condition && r.condition !== 'clean')
const noSrc = degraded.filter((r) => !r.source_idx)
check('D3 S6', degraded.length >= 12 && noSrc.length === 0,
  `деградированных ${degraded.length}, без source_idx ${noSrc.length}`)

// D1: near-octave негативы — 11/13 полутонов и подпись в st
const near = byType('near_octave_negative')
const nearBad = near.filter((r) => {
  const d = Math.abs(Number(r.midi_after) - Number(r.midi_before))
  return d !== 11 && d !== 13
})
check('D1 near-octave', near.length >= 4 && nearBad.length === 0,
  `строк ${near.length}, вне 11/13 st: ${nearBad.length}`)

// N7: обязательные поля
const noClass = rows.filter((r) => !r.expected_class_after_chain)
check('N7 expected_class', noClass.length === 0, `пустых ${noClass.length}`)

const seesaw = rows.filter((r) => r.type.startsWith('seesaw'))
const noBpm = seesaw.filter((r) => !r.bpm)
check('N7 bpm у качелей', noBpm.length === 0, `строк ${seesaw.length}, без bpm ${noBpm.length}`)

const badCross = seesaw.filter((r) => r.crossing_count !== '8')
check('N7 crossing=8 у качелей', badCross.length === 0, `неверных ${badCross.length}`)

// W2: дыра dry-E0 — две волны качелей на короткой ноте. Нужны строки wave_probe
// с crossing_count=4 (2 волны) И строка-контроль длины (2 волны, 9 кадров = 209–215 мс).
const probes = byType('wave_probe')
const pTwo = probes.filter((r) => r.crossing_count === '4')
const pTwoLong = pTwo.filter((r) => Number(r.target_ms) >= 209)
check('W2 wave_probe 2 волны', pTwo.length >= 2,
  `строк wave_probe ${probes.length}, из них 2 волны ${pTwo.length}`)
check('W2 контроль длины (2 волны ≥209 мс)', pTwoLong.length >= 1,
  pTwoLong.length ? `${pTwoLong.map((r) => r.target_ms).join('/')} мс` : 'нет: без него «2 волны» не отделить от «8 кадров»')

// S1/S4/S5: знаменатели достижимы (Wilson LB при k=n равно n/(n+3.84)).
// Считаем ТОЛЬКО чистые строки (condition=clean): S6-деградации — копии тех же дублей,
// независимыми испытаниями не являются и вердикт S1/S4/S5 не двигают.
const clean = rows.filter((r) => !r.condition || r.condition === 'clean')
const cnt = (c) => clean.filter((r) => r.expected_class_after_chain === c).length
const lbIdeal = (n) => (n > 0 ? n / (n + 3.84) : 0)
const nTrue = cnt('TRUE_MOVE'), nInt = cnt('INTERVAL'), nNone = cnt('NONE')
check('S1 n≥31 (LB≥0.75)', nTrue >= 31, `TRUE_MOVE ${nTrue} (clean), LB идеал ${lbIdeal(nTrue).toFixed(3)}`)
check('S4 n≥14 (LB≥0.70)', nInt >= 14, `INTERVAL ${nInt} (clean), LB идеал ${lbIdeal(nInt).toFixed(3)}`)
check('S5 n≥22 (UB≤0.30)', nNone >= 22, `NONE ${nNone} (clean), UB идеал ${(1 - lbIdeal(nNone)).toFixed(3)}`)

// информационно
const reg = new Set(rows.map((r) => r.register))
const pair = new Set(rows.filter((r) => r.type !== 'control_flat' && r.type !== 'control_breath')
  .map((r) => Math.abs(Number(r.midi_after) - Number(r.midi_before))))

console.log(`\n=== ${path}`)
console.log(`строк ${rows.length} · колонок ${header.length} · регистры: ${[...reg].join(', ')}`)
console.log(`интервалы (полутона): ${[...pair].sort((a, b) => a - b).join(', ')}`)
console.log('')
let fail = 0
for (const r of results) {
  if (!r.ok) fail++
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.id.padEnd(26)} ${r.detail}`)
}
console.log(`\nитог: ${results.length - fail}/${results.length} PASS`)
process.exit(fail === 0 ? 0 : 1)
