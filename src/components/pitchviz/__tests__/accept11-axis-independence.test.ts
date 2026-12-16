// B-STEP-1 · доказательство независимости accept11-scales от оси Y.
//
// Вопрос владельца: расширение оси (union с F1-нотами) не сломает ли accept11-scales?
// Утверждение: selfTest считает диапазон сам из d.ref и не получает view вообще.
//
// Тест фальсифицируем в обе стороны:
//   1. accept11-scales присутствует, не n/a и проходит на реальных данных;
//   2. любой переданный «view» не меняет ни одного чека (оси нет на входе selfTest);
//   3. выравнивание высот d.ref роняет accept11-scales (диапазон берётся из d.ref).
import { describe, expect, it } from 'vitest'
import { adaptPayload, type PitchVizData } from '../contract'
import { selfTest } from '../PitchCanvas'
import raw from '../../../../public/Json/bth-pitchviz-v1.json'

const base = adaptPayload(raw)
if (!base) throw new Error('adaptPayload вернул null на реальном экспорте')

const sr = base.data.meta.sr

// В этом экспорте units лежат в секундах, а windowFor ждёт сэмплы.
// Приводим к тому же тактовому домену, что и живой путь: иначе все три окна
// схлопываются к t≈0 и проверка шкал уходит в n/a — это артефакт фикстуры,
// а не поведение продукта. Кадры не трогаем.
const units = base.data.units
const fixedUnits = units
  ? {
      ...units,
      words: units.words.map((u) => [u[0] * sr, u[1] * sr] as [number, number]),
      phrases: units.phrases.map((u) => [u[0] * sr, u[1] * sr] as [number, number]),
      lines: units.lines.map((u) => [u[0] * sr, u[1] * sr] as [number, number]),
      blocks: units.blocks.map((u) => [u[0] * sr, u[1] * sr] as [number, number]),
    }
  : null

const payload = { data: { ...base.data, units: fixedUnits } }

const emptyDrawn = { edges: [], runs: [], voiceC: [] as [number, number][], cols: [] }
const NOW = 60

const pick = (data: { data: PitchVizData }, id: string) =>
  selfTest(data, emptyDrawn, NOW, null).checks.find((c) => c.id === id)

// Оси нет в сигнатуре selfTest. Чтобы это проверить, а не предположить,
// зовём через ослабленный тип и передаём лишний аргумент: если бы selfTest
// читал ось, результат изменился бы.
type LooseSelfTest = (...args: unknown[]) => { checks: unknown[] }
const loose = selfTest as unknown as LooseSelfTest

describe('accept11-scales не зависит от оси Y', () => {
  it('1. присутствует, не n/a и проходит на реальных данных', () => {
    const c = pick(payload, 'accept11-scales')
    expect(c).toBeDefined()
    expect(c?.nA).not.toBe(true)
    expect(c?.ok).toBe(true)
  })

  it('2. любой переданный «view» не меняет ни одного чека', () => {
    const without = selfTest(payload, emptyDrawn, NOW, null)
    const wide = loose(payload, emptyDrawn, NOW, null, [], false,
      { w0: 0, w1: 999, lo: -100000, hi: 100000 })
    const narrow = loose(payload, emptyDrawn, NOW, null, [], false,
      { w0: -5, w1: 5, lo: 5000, hi: 7000 })
    expect(wide.checks).toEqual(without.checks)
    expect(narrow.checks).toEqual(without.checks)
  })

  it('3. выравнивание высот d.ref роняет accept11-scales — диапазон берётся из d.ref', () => {
    // Все кадры на одной высоте: шкалы трёх окон обязаны совпасть.
    const flat = {
      data: {
        ...payload.data,
        ref: payload.data.ref.map((f) => ({ ...f, f0Cents: 6000, source: 'ref' as const })),
      },
    }
    const c = pick(flat, 'accept11-scales')
    expect(c).toBeDefined()
    expect(c?.nA).not.toBe(true)
    expect(c?.ok).toBe(false)
  })
})
