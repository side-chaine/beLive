// Пич_Визуал · живой фид полотна.
// Берёт питч из того же стора, что и Док (usePitchStore — он питается от вокального тапа стема),
// и накапливает кадры в кольцевой буфер, привязывая их ко времени транспорта.
// На паузе не пишет ничего (время не идёт), в конце трека данных нет — полотно пустое,
// а не «рисует чужую песню».
import { useEffect, useRef, useState } from 'react'
import { usePitchStore } from '../../stores/pitch.store'
import { useAudioStore } from '../../stores/audio.store'
import { useTonStore } from '../../features/tone/ton.store'
import type { Frame, PitchVizData, VoiceFrame } from '../pitchviz/contract'
import { DRAW_DEFAULT } from '../pitchviz/contract'

/** Сколько секунд истории держим в буфере. */
const KEEP_SEC = 120
/** Частота опроса стора: он и так обновляется ~10 Гц. */
const POLL_MS = 100
/** Шаг кадра в «сэмплах» для контракта: 10 Гц → 4410 сэмплов при 44,1 кГц. */
const SR = 44100
const HOP = 4410

/** Шаг кадра эталона: 1024 сэмпла (23,2 мс) — как у движка 902. */
const STEP = 1024

/** Ноты, присланные из TON·LAB, → кадры эталона в окне истории. */
function toneFrames(ref: ReturnType<typeof useTonStore.getState>['ref'], now: number, live: Frame[]): Frame[] {
  if (!ref) { return [] }
  const w0 = now - KEEP_SEC
  const out: Frame[] = []
  for (const n of ref.notes) {
    if (n.t1 < w0 || n.t0 > now) { continue }
    const a = Math.max(n.t0, w0)
    const b = Math.min(n.t1, now)
    for (let t = a; t <= b; t += STEP / SR) {
      out.push({
        tContent: Math.round(t * SR), f0Cents: n.midi * 100, source: 'ref',
        unconfirmed: false, conf: 1, depth: null, rms: 0, octUp: false, kStar: null,
        vetoReason: null, creak: false, residue: false, voiced: true,
      })
    }
  }
  // пустые кадры эталона нужны, чтобы на паузах между нотами были честные швы
  if (out.length > 0 && live.length > 0) {
    const first = out[0].tContent
    const last = out[out.length - 1].tContent
    for (let i = 0; i < live.length; i += 1) {
      const t = live[i].tContent
      if (t < first || t > last) { continue }
      const near = out.some((f) => Math.abs(f.tContent - t) <= STEP)
      if (!near) {
        out.push({ ...out[0], tContent: t, f0Cents: null, source: 'none', conf: 0, voiced: false })
      }
    }
    out.sort((a, b) => a.tContent - b.tContent)
  }
  return out
}

/** Полотно по эталону TON·LAB: эталон целиком + (если есть) живой голос. */
function tonPayload(ref: NonNullable<ReturnType<typeof useTonStore.getState>['ref']>, live: Frame[]): PitchVizData {
  const last = ref.notes.reduce((a, n) => Math.max(a, n.t1), 0)
  return {
    meta: {
      contract: 'v1', stemSha: 'tonlab-reference', analyzerSha: 'pitch.store',
      sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.5,
      unitsSha: 'pitch.store', seamClock: 'tContent', lagFrames: 0,
      draw: { ...DRAW_DEFAULT }, tonRef: true,
    },
    ref: toneFrames(ref, last, live),
    voice: live.length > 0 ? toVoice(live) : [],
    seams: [],
    units: null,
  }
}

/** Живой питч → дорожка голоса. */
function toVoice(live: Frame[]): VoiceFrame[] {
  return live.map((f) => ({
    tContent: f.tContent, f0Cents: f.f0Cents, conf: f.conf, octUp: f.octUp,
    kStar: f.kStar, vetoReason: f.vetoReason, rms: f.rms,
  }))
}

export function useLivePitchFeed(): PitchVizData | null {
  const [data, setData] = useState<PitchVizData | null>(null)
  const framesRef = useRef<Frame[]>([])
  const fpRef = useRef('')

  useEffect(() => {
    const tick = (): void => {
      const p = usePitchStore.getState()
      const now = useAudioStore.getState().currentTime
      const tonRef = useTonStore.getState().ref
      // транспорт стоит — кадры не пишем (иначе на паузе «плывёт»), но эталон
      // из TON·LAB показываем сразу: стенд должен работать до нажатия Play
      if (!Number.isFinite(now) || now <= 0) {
        if (tonRef) {
          const fp = `ton:0:${tonRef.notes.length}`
          if (fp !== fpRef.current) { fpRef.current = fp; setData(tonPayload(tonRef, [])) }
        }
        return
      }

      const voiced = p.isSinging && p.midi !== null && p.confidence >= 0.5
      const cents = voiced && p.midi !== null ? p.midi * 100 + (p.cents || 0) : null

      const buf = framesRef.current
      const tContent = Math.round(now * SR)
      const last = buf[buf.length - 1]
      // на том же тике времени — обновляем кадр, а не плодим дубли
      const frame: Frame = {
        tContent,
        f0Cents: cents,
        source: voiced ? 'ref' : 'none',
        unconfirmed: false,
        conf: p.confidence || 0,
        depth: null,
        rms: 0,
        octUp: false,
        kStar: null,
        vetoReason: voiced ? null : 'no-voice',
        creak: false,
        residue: false,
      }
      if (last && last.tContent === tContent) { buf[buf.length - 1] = frame }
      else { buf.push(frame) }

      // обрезаем историю
      const minT = Math.round((now - KEEP_SEC) * SR)
      while (buf.length > 0 && buf[0].tContent < minT) { buf.shift() }

      const voicedCount = buf.filter((f) => f.f0Cents !== null).length
      // пока движок не отдал ни одного озвученного кадра — честно «данных нет»,
      // а не пустая сетка с бейджем v1
      if (buf.length > 2 && voicedCount >= 3) {
        // Эталон из TON·LAB: сыгранная партия — оранжевая плашка «эталон»,
        // а живой питч уходит в синюю дорожку «твой голос». Так видно, что
        // движок реально услышал, а не что мы ему подсказали.
        const ton = tonRef
        const refFrames: Frame[] = toneFrames(ton, now, buf)
        const fp = ton ? `ton:${ton.notes.length}:${buf.length}:${voicedCount}` : ''
        if (fp && fp === fpRef.current) { return }
        fpRef.current = fp
        setData({
          meta: {
            contract: 'v1', stemSha: ton ? 'tonlab-reference' : 'live-vocal-tap',
            analyzerSha: 'pitch.store',
            sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.5,
            unitsSha: 'pitch.store', seamClock: 'tContent', lagFrames: 0,
            draw: { ...DRAW_DEFAULT },
            ...(ton ? { tonRef: true as const } : {}),
          },
          ref: refFrames.length > 0 ? refFrames : [...buf],
          voice: refFrames.length > 0 ? toVoice(buf) : [],
          seams: [],
          units: null,
        })
      }
    }

    tick()
    const id = window.setInterval(tick, POLL_MS)
    return () => { window.clearInterval(id) }
  }, [])

  return data
}
