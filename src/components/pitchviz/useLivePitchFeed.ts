// Пич_Визуал · живой фид полотна.
// Две дорожки из двух источников:
//   эталон  — движок питча на `__belive.pipeline.vocalReferenceTap` (вокальный стем), либо
//             партия, присланная из TON·LAB (`beLive.noteEvents@1`);
//   голос   — микрофонный питч из `usePitchStore`.
// Раньше здесь был только микрофон: трек играет, вокал звучит, а полотно пишет
// «данные не подключены» — эталон стема никто не считал (PitchTab не смонтирован).
// На паузе кадры не пишутся: время стоит, значит и контур стоит. В конце трека — пусто,
// а не «чужая песня».
import { useEffect, useRef, useState } from 'react'
import { usePitchStore } from '../../stores/pitch.store'
import { useAudioStore } from '../../stores/audio.store'
import { useTonStore } from '../../features/tone/ton.store'
import { createPitchEngine } from '../../sandbox702/pitch/createPitchEngine'
import { usePitchVizStore } from '../../stores/pitchViz.store'
import type { PitchEngineLike, PitchV2Context } from '../../sandbox702/pitch/types'
import type { WorkletMessage } from '../../audio/pitch/types'
import type { Frame, PitchVizData, VoiceFrame } from './contract'
import { DRAW_DEFAULT, requireMeta } from './contract'

/** Сколько секунд истории держим в буфере. */
const KEEP_SEC = 120
/** Частота опроса стора: он и так обновляется ~10 Гц. */
const POLL_MS = 100
/** Шаг кадра в «сэмплах» для контракта: 10 Гц → 4410 сэмплов при 44,1 кГц. */
const SR = 44100
const HOP = 4410
/** Шаг кадра эталона TON·LAB: 1024 сэмпла (23,2 мс) — как у движка. */
const STEP = 1024

/* ── Эталон вокального стема: один движок на приложение ─────────────────────
   Держим его на уровне модуля: пересборка компонента (HMR, ремоунт рейла) не должна
   поднимать второй DSP-поток и второй tap. */
let _eng: PitchEngineLike | null = null
let _tgt: AudioNode | null = null
const refBuf: Frame[] = []
/** Голос: пассивный анализ на УЖЕ открытом стриме микрофона (нового разрешения не просим). */
const micBuf: Frame[] = []
let _micEng: PitchEngineLike | null = null

/** Слышимое время → сэмплы контента. Отрицательное и NaN не пускаем. */
function contentOf(t: number): number {
  return Number.isFinite(t) && t > 0 ? Math.round(t * SR) : 0
}

/** Частота → центы (MIDI-абсолют, 69 = A4 = 6900 ¢). Не целые полутоны: нужен вибрато. */
function hzToCents(hz: number): number {
  return 6900 + 1200 * Math.log2(hz / 440)
}

/** Медиана confidence по озвученным кадрам — чтобы шкала движка была видна числом. */
function medConf(buf: Frame[]): number {
  const c = buf.filter((f) => f.f0Cents !== null).map((f) => f.conf).sort((a, b) => a - b)
  return c.length > 0 ? +c[c.length >> 1].toFixed(2) : 0
}

function pushRef(frame: Frame): void {
  const last = refBuf[refBuf.length - 1]
  if (last && last.tContent === frame.tContent) { refBuf[refBuf.length - 1] = frame; return }
  if (last && frame.tContent < last.tContent) { return }
  refBuf.push(frame)
  const now = useAudioStore.getState().currentTime
  const minT = Math.round((now - KEEP_SEC) * SR)
  while (refBuf.length > 0 && refBuf[0].tContent < minT) { refBuf.shift() }
}

function onRefMessage(m: WorkletMessage): void {
  // КЛОК. `m.tAudible` у движка — это время AudioContext (`getOutputTimestamp().contextTime`
  // минус задержка выхода), а не транспорт. Транспорт стартует с нуля на каждом треке, ctx
  // живёт с открытия страницы — на живом треке кадры улетали на сотни секунд мимо окна
  // (бейдж при этом честно писал «эталон стема», а плашек не было). Живому потоку нужен
  // транспортный клок, тот же, что у курсора.
  const t = contentOf(useAudioStore.getState().currentTime)
  if (t <= 0) { return }
  if (m.type === 'pitch') {
    const voiced = m.confidence >= 0.3 && m.frequency > 0
    pushRef({
      tContent: t,
      f0Cents: voiced ? hzToCents(m.frequency) : null,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: m.confidence,
      depth: null,
      rms: m.rms,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'low-conf',
      creak: false,
      residue: false,
      voiced,
    })
    return
  }
  // silence / no_pitch — это НЕ пустое место в контуре, а честный шов
  pushRef({
    tContent: t, f0Cents: null, source: 'none', unconfirmed: false, conf: 0,
    depth: null, rms: 'rms' in m && typeof m.rms === 'number' ? m.rms : 0,
    octUp: false, kStar: null, vetoReason: m.type, creak: false, residue: false, voiced: false,
  })
}

function pushMic(frame: Frame): void {
  const last = micBuf[micBuf.length - 1]
  if (last && last.tContent === frame.tContent) { micBuf[micBuf.length - 1] = frame; return }
  if (last && frame.tContent < last.tContent) { return }
  micBuf.push(frame)
  const now = useAudioStore.getState().currentTime
  const minT = Math.round((now - KEEP_SEC) * SR)
  while (micBuf.length > 0 && micBuf[0].tContent < minT) { micBuf.shift() }
}

function onMicMessage(m: WorkletMessage): void {
  const t = contentOf(useAudioStore.getState().currentTime)   // транспортный клок, см. onRefMessage
  if (t <= 0) { return }
  if (m.type === 'pitch') {
    const voiced = m.confidence >= 0.5 && m.frequency > 0
    pushMic({
      tContent: t, f0Cents: voiced ? hzToCents(m.frequency) : null, source: voiced ? 'blind' : 'none',
      unconfirmed: false, conf: m.confidence, depth: null, rms: m.rms, octUp: false, kStar: null,
      vetoReason: voiced ? null : 'low-conf', creak: false, residue: false, voiced,
    })
    return
  }
  pushMic({
    tContent: t, f0Cents: null, source: 'none', unconfirmed: false, conf: 0, depth: null,
    rms: 'rms' in m && typeof m.rms === 'number' ? m.rms : 0, octUp: false, kStar: null,
    vetoReason: m.type, creak: false, residue: false, voiced: false,
  })
}

/** Кто писатель. 902 ставит window.__pitchOwner='bridge' до старта своего движка. */
function bridgeOwns(): boolean {
  const w = window as unknown as { __pitchOwner?: string }
  if (w.__pitchOwner === 'bridge') { return true }
  const meta = usePitchVizStore.getState().meta
  return meta?.writer === 'bridge'
}

/** Голос: движок на общем мик-стриме. Стрим уже открыт монитором 902 — разрешение не спрашиваем. */
function ensureMicEngine(): boolean {
  if (bridgeOwns()) { _micEng?.pause(); return false }
  if (_micEng) { return true }
  const src = (window as unknown as {
    __belive?: { micSource?: { acquire?: () => Promise<MediaStream>; release?: () => Promise<void> | void } }
  }).__belive?.micSource
  const ctx = (window as unknown as { __belive?: { pipeline?: { ctx?: AudioContext } } })
    .__belive?.pipeline?.ctx
  if (!src?.acquire || !ctx) { return false }
  void src.acquire().then((stream: MediaStream) => {
    if (_micEng) { return }
    const node = ctx.createMediaStreamSource(stream)
    const eng = createPitchEngine(false, null as unknown as PitchV2Context, 'mic')
    _micEng = eng
    eng.subscribe(onMicMessage)
    void eng.initFromNode(node).catch((err: unknown) => {
      console.warn('[pviz] голос не поднялся:', err)
    })
  }).catch((err: unknown) => {
    console.warn('[pviz] мик-стрим недоступен:', err)
  })
  return true
}

/** Поднять (или перецепить) движок эталона на актуальный tap. */
function ensureRefEngine(): boolean {
  // Чужой писатель: свой движок эталона глушим, данные придят из pitchViz.store.
  if (bridgeOwns()) { _eng?.pause(); return false }
  const tap = ((window as unknown as { __belive?: { pipeline?: { vocalReferenceTap?: AudioNode | null } } })
    .__belive?.pipeline?.vocalReferenceTap) ?? null
  if (!tap) {
    _eng?.pause()
    return false
  }
  if (_eng && _tgt === tap) { return true }
  if (_eng) {
    _tgt = tap
    void _eng.retarget(tap)
    return true
  }
  const eng = createPitchEngine(false, null as unknown as PitchV2Context, 'vocal')
  _eng = eng
  _tgt = tap
  eng.subscribe(onRefMessage)
  void eng.initFromNode(tap).catch((err: unknown) => {
    console.warn('[pviz] эталон стема не поднялся:', err)
  })
  return true
}

/** Ноты, присланные из TON·LAB, → кадры эталона в окне истории. */
function toneFrames(ref: NonNullable<ReturnType<typeof useTonStore.getState>['ref']>, now: number, live: Frame[]): Frame[] {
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

  // Читаем ТОЛЬКО стор 902 (read-only), когда писатель — их бридж.
  useEffect(() => {
    let lastAt = -1
    const pull = (): void => {
      const st = usePitchVizStore.getState()
      if (st.meta?.writer !== 'bridge') { return }
      // Бридж владеет, но кадров ещё нет: показываем это честно, а не «макет».
      if (st.ref.length === 0) {
        if (lastAt !== -1) { return }
        lastAt = -1
        setData({
          meta: { ...requireMeta(st.meta), live: true }, ref: [], voice: [], seams: [], units: null,
        })
        return
      }
      if (st.publishedAt === lastAt) { return }
      lastAt = st.publishedAt
      setData({
        // meta от бриджа: это ЖИВОЙ поток, даже если флага live в ней нет.
        // Без флага «конец данных» скачет вместе с последним кадром и окно дёргается.
        meta: { ...requireMeta(st.meta), live: true },
        ref: st.ref as Frame[],
        voice: st.voice,
        seams: st.seams,
        units: st.units,
      })
    }
    pull()
    const unsub = usePitchVizStore.subscribe(pull)
    return () => { unsub() }
  }, [])

  // движок эталона: поднимаем сразу и перепроверяем, пока стем не отдал tap
  useEffect(() => {
    ensureRefEngine()
    // диагностика для приёмки: видно, поднялся ли движок на стеме и сколько кадров он дал
    if (new URLSearchParams(window.location.search).has('s702')) {
      ;(window as unknown as Record<string, unknown>).__pvizStore = usePitchVizStore
      ;(window as unknown as Record<string, unknown>).__pvizFeed = {
        owner: () => (bridgeOwns() ? 'bridge' : 'visual'),
        tap: () => _tgt !== null,
        engine: () => _eng !== null,
        mic: () => _micEng !== null,
        ref: () => ({
          frames: refBuf.length,
          voiced: refBuf.filter((f) => f.f0Cents !== null).length,
          confMed: medConf(refBuf),
        }),
        voice: () => ({
          frames: micBuf.length,
          voiced: micBuf.filter((f) => f.f0Cents !== null).length,
          confMed: medConf(micBuf),
        }),
      }
    }
    ensureMicEngine()
    let tries = 0
    const id = window.setInterval(() => {
      tries += 1
      const refOk = ensureRefEngine()
      const micOk = ensureMicEngine()
      if ((refOk && micOk) || tries > 40) { window.clearInterval(id) }
    }, 500)
    const onState = (e: Event): void => {
      const d = (e as CustomEvent<{ isPlaying?: boolean }>).detail
      if (d?.isPlaying) { _eng?.resume(); _micEng?.resume() } else { _eng?.pause(); _micEng?.pause() }
    }
    window.addEventListener('playback-state-changed', onState)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('playback-state-changed', onState)
      // движок не глушим: он общий на приложение (см. комментарий выше)
    }
  }, [])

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

      const buf = micBuf.length >= 3 ? micBuf : framesRef.current
      const tContent = Math.round(now * SR)
      const last = buf[buf.length - 1]
      // на том же тике времени — обновляем кадр, а не плодим дубли
      const frame: Frame = {
        tContent,
        f0Cents: cents,
        source: voiced ? 'blind' : 'none',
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

      const voiceVoiced = buf.filter((f) => f.f0Cents !== null).length
      const refVoiced = refBuf.filter((f) => f.f0Cents !== null).length

      // 1) эталон TON·LAB — его выбрал человек, он и главный
      if (tonRef) {
        const refFrames = toneFrames(tonRef, now, buf)
        const fp = `ton:${tonRef.notes.length}:${voiceVoiced}`
        if (fp === fpRef.current) { return }
        fpRef.current = fp
        setData(tonPayload(tonRef, buf))
        void refFrames
        return
      }

      // 2) эталон вокального стема: трек играет → контур есть, даже если не поёшь
      if (refVoiced >= 3) {
        const fp = `stem:${refBuf.length}:${refVoiced}:${voiceVoiced}`
        if (fp === fpRef.current) { return }
        fpRef.current = fp
        setData({
          meta: {
            contract: 'v1', stemSha: 'vocal-stem-tap', analyzerSha: 'pitch-engine/YIN',
            sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.3,
            unitsSha: null, seamClock: 'tContent', lagFrames: 0,
            draw: { ...DRAW_DEFAULT }, stemRef: true, live: true,
          },
          ref: [...refBuf],
          // пустая мик-дорожка не выдаётся за голос: иначе бейдж обещает «+ голос»,
          // которого нет (микрофон молчит, а кадры-заглушки есть)
          voice: voiceVoiced > 0 ? toVoice(buf) : [],
          seams: [],
          units: null,
        })
        return
      }

      // 3) без эталона: то, что слышит микрофон, — единственная дорожка (честный blind)
      if (buf.length > 2 && voiceVoiced >= 3) {
        const fp = `mic:${voiceVoiced}`
        if (fp === fpRef.current) { return }
        fpRef.current = fp
        setData({
          meta: {
            contract: 'v1', stemSha: 'live-vocal-tap', analyzerSha: 'pitch.store',
            sr: SR, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.5,
            unitsSha: 'pitch.store', seamClock: 'tContent', lagFrames: 0,
            draw: { ...DRAW_DEFAULT }, live: true,
          },
          ref: buf.map((f) => ({ ...f, source: f.f0Cents === null ? 'none' : 'blind' })),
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
