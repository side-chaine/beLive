import { describe, expect, it } from "vitest"
import { applyOctaveDownGuard, detectHarmonicLock } from "../octave-down-guard"

const SR = 48000
const N = 2048

function frameOf(partials: Array<[number, number]>, noiseAmp = 0.0002): Float32Array {
  const out = new Float32Array(N)
  let seed = 1234567
  for (let i = 0; i < N; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    const noise = (seed / 0x7fffffff - 0.5) * 2 * noiseAmp
    let v = noise
    for (const [hz, amp] of partials) {
      v += amp * Math.sin((2 * Math.PI * hz * i) / SR + 0.3)
    }
    out[i] = v
  }
  return out
}

describe("octave-down-guard · спектральное доказательство захвата H2/H3", () => {
  it("опускает A5→A4, когда H1 подавлен, H2 доминирует, а H3 нижней октавы слышна", () => {
    // Профиль Бриджа BTH: 440 Гц почти нет, 880 Гц доминирует, 1320 Гц (H3 от 440) = -21 дБ
    const frame = frameOf([[440, 0.003], [880, 1.0], [1320, 0.09], [1760, 0.2]])
    const ev = detectHarmonicLock(frame, SR, 880)
    expect(ev.fold).toBe(2)
    expect(ev.pr15).toBeGreaterThan(50)
    expect(ev.r15).toBeGreaterThan(0.002)
  })

  it("не трогает настоящую высокую A5 (есть только 880/1760/2640, нижних гармоник нет)", () => {
    const frame = frameOf([[880, 1.0], [1760, 0.25], [2640, 0.08]])
    expect(detectHarmonicLock(frame, SR, 880).fold).toBe(0)
  })

  it("опускает захват третьей гармоники: 882 (A5) → 294 (D4)", () => {
    // 294 Гц (D4): H1 слабая, H2 слабая, H3=882 доминирует, H4=1176 и H5=1470 слышны
    const frame = frameOf([[294, 0.02], [588, 0.05], [882, 1.0], [1176, 0.15], [1470, 0.1]])
    const ev = detectHarmonicLock(frame, SR, 882)
    expect(ev.fold).toBe(3)
    expect(ev.pr43).toBeGreaterThan(20)
    expect(ev.pr53).toBeGreaterThan(10)
  })

  it("не трогает истинную G4 с сильной H2: у кандидата G3 нет H3 (588 Гц)", () => {
    const frame = frameOf([[392, 0.1], [784, 1.0], [1176, 0.15]])
    expect(detectHarmonicLock(frame, SR, 392).fold).toBe(0)
  })

  it("applyOctaveDownGuard опускает кадр, не мутирует вход и не трогает null", () => {
    const frame = frameOf([[440, 0.003], [880, 1.0], [1320, 0.09], [1760, 0.2]])
    const pcm = new Float32Array(N * 2)
    pcm.set(frame, 0)
    pcm.set(frame, N)
    const rows = [
      { timeSec: N / 2 / SR, midi: 82, midiF: 81.5 },
      { timeSec: N * 1.5 / SR, midi: null },
    ]
    const res = applyOctaveDownGuard(rows, pcm, SR, N)
    expect(res.folded).toBe(1)
    expect(res.foldedK2).toBe(1)
    expect(res.foldedK3).toBe(0)
    expect(res.rows[0]?.midiF).toBeCloseTo(69.5, 5)
    expect(res.rows[0]?.midi).toBe(70)
    expect(res.rows[1]?.midi).toBeNull()
    expect(rows[0]?.midiF).toBe(81.5)
  })
})
