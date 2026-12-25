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
import type { Frame, Meta, PitchVizData, VoiceFrame } from './contract'
import { DRAW_DEFAULT, requireMeta } from './contract'
import { applyReferenceLine, installReferenceLineProbe, lastReferenceLineStats, markReferenceLineFeed } from './reference-line-feed'
import { DEV_DIAGNOSTICS, diagnosticHas } from '../../sandbox702/pitchline/dev-diagnostics'
import { analyzeVocalsFrames, getVocalsUrl } from '../../sandbox702/upcoming-notes'

/** Сколько секунд истории держим в буфере. */
const KEEP_SEC = 120
/** Частота опроса стора: он и так обновляется ~10 Гц. */
const POLL_MS = 100
/** Шаг кадра в «сэмплах» для контракта: 10 Гц → 4410 сэмплов при 44,1 кГц. */
const SR = 44100
const HOP = 4410
/** Шаг кадра эталона TON·LAB: 1024 сэмпла (23,2 мс) — как у движка. */
const STEP = 1024

// Зонд линии ставим на импорт модуля, а не в эффект RehearsalRail:
// слой песка может быть неактивен (режим не rehearsal / чат закрыт), но при
// любом ?s702 консоль обязана видеть __s702RefLine, иначе ловим ReferenceError.
installReferenceLineProbe()

/* ── Эталон вокального стема: один движок на приложение ─────────────────────
   Держим его на уровне модуля: пересборка компонента (HMR, ремоунт рейла) не должна
   поднимать второй DSP-поток и второй tap. */
let _eng: PitchEngineLike | null = null
let _tgt: AudioNode | null = null
const refBuf: Frame[] = []
/** Голос: пассивный анализ на УЖЕ открытом стриме микрофона (нового разрешения не просим). */
const micBuf: Frame[] = []
let _micEng: PitchEngineLike | null = null

/** 702 · 21.11 · полный контур стема (offline), чтобы Пич видел не только 120 с живого потока. */
let _offlineKey = ''
let _offlineFrames: Frame[] = []
let _offlineProgress = 0
let _offlineAbort: AbortController | null = null

function toOfflineFrames(rows: Array<{ timeSec: number; midi: number | null; depth: number; amb: number }>): Frame[] {
  return rows.map((r) => {
    const voiced = r.midi !== null
    return {
      tContent: Math.round(r.timeSec * 1000),
      f0Cents: voiced ? r.midi! * 100 : null,
      source: voiced ? 'ref' : 'none',
      unconfirmed: false,
      conf: voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0,
      depth: r.depth,
      rms: 0,
      octUp: false,
      kStar: null,
      vetoReason: voiced ? null : 'no-ref',
      creak: false,
      residue: false,
      voiced,
    }
  })
}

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

/** T2.4: blind-кадры из ref-буфера относятся к Voice по происхождению, не по строке source.
 *  Bridge Voice уже в voice и не трогается. store.ref не меняется. */
export function toPresentation(ref: Frame[], voice: VoiceFrame[]): { ref: Frame[]; voice: VoiceFrame[] } {
  const blind = ref.filter((f) => f.source === 'blind')
  if (blind.length === 0) return { ref, voice }
  const keptRef = ref.filter((f) => f.source !== 'blind')
  const moved: VoiceFrame[] = blind.map((f) => ({
    tContent: f.tContent, f0Cents: f.f0Cents, conf: f.conf, octUp: f.octUp,
    kStar: f.kStar, vetoReason: f.vetoReason, rms: f.rms,
  }))
  const merged = [...voice, ...moved].sort((a, b) => a.tContent - b.tContent)
  return { ref: keptRef, voice: merged }
}

/** T2.4: payload с presentation-моделью для Canvas; legacy ref/voice не меняются. */
function withPresentation(d: PitchVizData): PitchVizData {
  return { ...d, presentation: toPresentation(d.ref, d.voice) }
}

export function useLivePitchFeed(): PitchVizData | null {
  const [data, setData] = useState<PitchVizData | null>(null)
  const framesRef = useRef<Frame[]>([])
  const fpRef = useRef('')

  // Читаем ТОЛЬКО стор 902 (read-only), когда писатель — их бридж.
  useEffect(() => {
    let lastSig = ''
    let lineBase: readonly Frame[] | null = null
    let lineSr = -1
    let lineSig = ''
    let lineFrames: Frame[] = []
    // Содержательный отпечаток кадров: длина + равномерная выборка + хвост.
    // publishedAt в сторе меняется при каждой публикации моста (60 мс, в т.ч. на паузе),
    // поэтому ключ по publishedAt заставлял пересчитывать фильтр и рендерить впустую.
    const framesSig = (arr: readonly Frame[]): string => {
      const n = arr.length
      if (n === 0) { return '0' }
      let h = 2166136261 >>> 0
      const step = n <= 512 ? 1 : Math.ceil(n / 512)
      for (let i = 0; i < n; i += step) {
        const c = arr[i].f0Cents
        const v = c === null ? -999999 : Math.round(c * 10)
        h = Math.imul(h ^ (arr[i].tContent + v * 31), 16777619) >>> 0
      }
      const lastC = arr[n - 1].f0Cents
      const lv = lastC === null ? -999999 : Math.round(lastC * 10)
      h = Math.imul(h ^ (n * 7 + lv), 16777619) >>> 0
      return `${n}:${step}:${h.toString(36)}`
    }
    const pull = (): void => {
      const st = usePitchVizStore.getState()
      if (st.meta?.writer !== 'bridge' && !st.bridge) { return }
      const meta = requireMeta(st.meta)
      const base = _offlineFrames.length > 0 ? _offlineFrames : (st.ref as Frame[])
      const baseSr = base === _offlineFrames ? 1000 : meta.sr
      const baseSig = framesSig(base)
      const mProg = (meta as Meta & { progress?: number }).progress
      const metaSig = [
        meta.contract, meta.sr, baseSr, meta.draw?.jumpCents, meta.tonRef === true, meta.stemRef === true, mProg,
      ].join('|')
      const bridgeSig = st.bridge ? `${st.bridge.status}|${st.bridge.message ?? ''}|${st.bridge.generation ?? ''}` : ''
      const sig = [
        base === _offlineFrames ? 'off' : 'live', _offlineKey, metaSig, baseSig, framesSig(st.voice as Frame[]),
        st.seams.length, st.units === null, bridgeSig, st.meta === null,
      ].join('#')
      if (sig === lastSig) { return }
      lastSig = sig
      if (st.ref.length === 0 && _offlineFrames.length === 0) {
        // Честный ноль: зонд показывает «кадров эталона нет», а не null.
        applyReferenceLine([], meta.sr)
        // C-02: пустой Reference не обнуляет Voice — дорожки независимы.
        setData(withPresentation({
          meta: { ...meta, live: true }, ref: [], voice: st.voice, seams: [], units: null,
          bridge: st.bridge ?? null,
        }))
        return
      }
      const t0 = performance.now()
      // Пересчёт med7nc только если сами базовые кадры изменились (новый массив того же содержимого — без пересчёта).
      if (lineBase === null || lineSr !== baseSr || lineSig !== baseSig) {
        const line = applyReferenceLine(base, baseSr)
        lineFrames = line.frames
        lineBase = base
        lineSr = baseSr
        lineSig = baseSig
      }
      setData(withPresentation({
        // meta от бриджа: это ЖИВОЙ поток, даже если флага live в ней нет.
        // Без флага «конец данных» скачет вместе с последним кадром и окно дёргается.
        meta: {
          ...meta,
          sr: baseSr,
          live: true,
          // fullscreen рисует контур кадрами: порог сегментации должен совпадать
          // с каноном med7nc (600 ¢), иначе линия рвётся на каждом полутоне.
          draw: { ...meta.draw, jumpCents: _offlineFrames.length > 0 ? 600 : meta.draw.jumpCents },
        },
        ref: lineFrames,
        voice: st.voice,
        seams: st.seams,
        units: st.units,
        bridge: st.bridge ?? null,
      }))
      markReferenceLineFeed('bridge', t0)
    }
    pull()
    const unsub = usePitchVizStore.subscribe(pull)
    return () => { unsub() }
  }, [])

  // 702 · 21.11 · фоновый предрасчёт полного контура стема.
  // Живой бридж держит только 120 с и начинает с нуля после смены трека —
  // поэтому «весь трек» раньше показывал только первые секунды. Здесь мы
  // один раз на трек считаем тот же f0, что использует Dock, и отдаём его
  // как эталонную линию. Работа кусочная и отменяемая.
  useEffect(() => {
    const start = (): void => {
      const url = getVocalsUrl()
      if (!url) { return }
      const trackId = String((useAudioStore.getState() as { trackId?: string | number }).trackId ?? 'none')
      const key = `${trackId}|${url}`
      if (key === _offlineKey) { return }
      _offlineAbort?.abort()
      _offlineKey = key
      _offlineFrames = []
      _offlineProgress = 0
      const ac = new AbortController()
      _offlineAbort = ac
      void analyzeVocalsFrames(url, { chunkSec: 0.25 }, (pct) => {
        _offlineProgress = pct
      }, ac.signal).then((rows) => {
        if (ac.signal.aborted || key !== _offlineKey) { return }
        _offlineFrames = toOfflineFrames(rows)
        _offlineProgress = 100
      }).catch((e: unknown) => {
        if (ac.signal.aborted) { return }
        console.warn('[pviz] offline contour:', String(e).slice(0, 120))
      })
    }
    start()
    const id = window.setInterval(start, 500)
    return () => { window.clearInterval(id); _offlineAbort?.abort() }
  }, [])

  // движок эталона: поднимаем сразу и перепроверяем, пока стем не отдал tap
  useEffect(() => {
    ensureRefEngine()
    // диагностика для приёмки: видно, поднялся ли движок на стеме и сколько кадров он дал
    if (diagnosticHas(DEV_DIAGNOSTICS, new URLSearchParams(window.location.search), 's702')) {
      ;(window as unknown as Record<string, unknown>).__pvizStore = usePitchVizStore
      const summarize = (buf: readonly Frame[]): { frames: number; voiced: number; confMed: number } => ({
        frames: buf.length,
        voiced: buf.filter((f) => f.f0Cents !== null).length,
        confMed: medConf(buf as Frame[]),
      })
      const summarizeTimes = (buf: readonly Frame[], sr: number) => {
        const rows = buf.filter((f) => f.f0Cents !== null).map((f) => f.tContent / sr)
        if (rows.length === 0) { return { minSec: null, maxSec: null, buckets: {} as Record<string, number> } }
        const buckets: Record<string, number> = {}
        for (const t of rows) {
          const k = `${Math.floor(t / 10) * 10}-${Math.floor(t / 10) * 10 + 10}`
          buckets[k] = (buckets[k] ?? 0) + 1
        }
        return {
          minSec: +Math.min(...rows).toFixed(2),
          maxSec: +Math.max(...rows).toFixed(2),
          buckets,
        }
      }
      ;(window as unknown as Record<string, unknown>).__pvizFeed = {
        owner: () => (bridgeOwns() ? 'bridge' : 'visual'),
        tap: () => _tgt !== null,
        engine: () => _eng !== null,
        mic: () => _micEng !== null,
        // Бридж владеет — локальный движок на паузе, поэтому refBuf честно пуст.
        // Приёмка смотрит СТОР, а не локальный буфер (иначе «frames: 0» вводит в заблуждение).
        ref: () => (bridgeOwns()
          ? summarize(usePitchVizStore.getState().ref)
          : summarize(refBuf)),
        localRef: () => summarize(refBuf),
        voice: () => summarize(micBuf),
        // Одна команда вместо трёх: DevTools при multifile-paste показывает только последний результат.
        probe: () => {
          const st = usePitchVizStore.getState()
          return {
            owner: bridgeOwns() ? 'bridge' : 'visual',
            tap: _tgt !== null,
            engine: _eng !== null,
            mic: _micEng !== null,
            bridge: st.bridge ?? null,
            storeRef: summarize(st.ref),
            shownRef: summarize(_offlineFrames.length > 0 ? _offlineFrames : st.ref),
            offline: { frames: _offlineFrames.length, voiced: _offlineFrames.filter((f) => f.f0Cents !== null).length, progress: _offlineProgress, key: _offlineKey },
            time: summarizeTimes(st.ref, requireMeta(st.meta).sr),
            shownTime: summarizeTimes(_offlineFrames.length > 0 ? _offlineFrames : st.ref, requireMeta(st.meta).sr),
            localRef: summarize(refBuf),
            voice: summarize(micBuf),
            line: lastReferenceLineStats(),
          }
        },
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
        const t0 = performance.now()
        const base = _offlineFrames.length > 0 ? _offlineFrames : refBuf
        const baseSr = base === _offlineFrames ? 1000 : SR
        const line = applyReferenceLine(base, baseSr)
        setData(withPresentation({
          meta: {
            contract: 'v1', stemSha: 'vocal-stem-tap', analyzerSha: 'pitch-engine/YIN/med7nc',
            sr: baseSr, hopSamples: HOP, frameSamples: HOP * 2, confFloor: 0.3,
            unitsSha: null, seamClock: 'tContent', lagFrames: 0,
            draw: { ...DRAW_DEFAULT }, stemRef: true, live: true,
          },
          ref: line.frames,
          // пустая мик-дорожка не выдаётся за голос: иначе бейдж обещает «+ голос»,
          // которого нет (микрофон молчит, а кадры-заглушки есть)
          voice: voiceVoiced > 0 ? toVoice(buf) : [],
          seams: [],
          units: null,
        }))
        markReferenceLineFeed('stem', t0)
        return
      }

      // 3) без эталона: то, что слышит микрофон, — единственная дорожка (честный blind)
      if (buf.length > 2 && voiceVoiced >= 3) {
        const fp = `mic:${voiceVoiced}`
        if (fp === fpRef.current) { return }
        fpRef.current = fp
        setData(withPresentation({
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
        }))
      }
    }

    tick()
    const id = window.setInterval(tick, POLL_MS)
    return () => { window.clearInterval(id) }
  }, [])

  return data
}
