// Пич_Визуал · живой фид полотна.
// Берёт питч из того же стора, что и Док (usePitchStore — он питается от вокального тапа стема),
// и накапливает кадры в кольцевой буфер, привязывая их ко времени транспорта.
// На паузе не пишет ничего (время не идёт), в конце трека данных нет — полотно пустое,
// а не «рисует чужую песню».
import { useEffect, useRef, useState } from 'react'
import { usePitchStore } from '../../stores/pitch.store'
import { useAudioStore } from '../../stores/audio.store'
import type { Frame, PitchVizData } from '../pitchviz/contract'
import { DRAW_DEFAULT } from '../pitchviz/contract'

/** Сколько секунд истории держим в буфере. */
const KEEP_SEC = 120
/** Частота опроса стора: он и так обновляется ~10 Гц. */
const POLL_MS = 100
/** Шаг кадра в «сэмплах» для контракта: 10 Гц → 4410 сэмплов при 44,1 кГц. */
const SR = 44100
const HOP = 4410

export function useLivePitchFeed(): PitchVizData | null {
  const [data, setData] = useState<PitchVizData | null>(null)
  const framesRef = useRef<Frame[]>([])

  useEffect(() => {
    const tick = (): void => {
      const p = usePitchStore.getState()
      const now = useAudioStore.getState().currentTime
      // транспорт стоит — не пишем (иначе на паузе «плывёт»)
      if (!Number.isFinite(now) || now <= 0) { return }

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
        setData({
          meta: {
            contract: 'v1', stemSha: 'live-vocal-tap', analyzerSha: 'pitch.store',
            sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.5,
            unitsSha: 'pitch.store', seamClock: 'tContent', lagFrames: 0,
            draw: { ...DRAW_DEFAULT },
          },
          ref: [...buf],
          voice: [],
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
