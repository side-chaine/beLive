import React from 'react'
import { createRoot } from 'react-dom/client'
import { PitchCanvas } from './components/pitchviz/PitchCanvas'
import { makeFixture } from './components/pitchviz/fixtures'
import type { Frame, PitchVizData, VoiceFrame } from './components/pitchviz/contract'

document.documentElement.dataset.s702 = 'on'

const fx = makeFixture()
const toFrame = (s: { t: number; cents: number | null; conf: number; source?: string }): Frame => ({
  tContent: Math.round(s.t * 44100), f0Cents: s.cents,
  source: s.cents === null ? 'none' : 'ref',
  unconfirmed: false, conf: s.conf, depth: null, rms: 0,
  octUp: false, kStar: null, vetoReason: s.cents === null ? 'no-ref' : null,
  creak: false, residue: false,
})
const data: PitchVizData = {
  meta: {
    contract: 'v1', stemSha: 'a8-probe', analyzerSha: 'a8-probe', sr: 44100,
    hopSamples: 1024, frameSamples: 2048, confFloor: 0.5, unitsSha: null,
    seamClock: 'tContent', lagFrames: 0,
    draw: { jumpCents: 300, confirm: 3, nMin: 6, shareMax: 0.2 },
  },
  ref: fx.ref.map(toFrame),
  voice: fx.voice.map((v) => toFrame(v) as unknown as VoiceFrame),
  seams: [],
  units: null,
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <PitchCanvas level="line" data={data} demoClock />
  </React.StrictMode>,
)
