// src/audio/engine-v3/pipeline/HybridPipelineService.ts
// "4+3 Hybrid Per-Stem" Pipeline
//
// Bus A (4× stretch):     Vocals, Guitar, Bass, Keys/Drums dynamic
// Bus B (3× varispeed):   Drums, Other, Instrumental
//
// Agent_202 killshots applied:
//  ✅ No setTimeout → AudioParam scheduling (see _crossfadeSource)
//  ✅ Overlapping source swap → smooth crossfade, no dropout
//  ✅ Dynamic assignStem: Keys absent → Drums promoted to Bus A
//  ✅ try/catch защита от WASM processorerror
//  ✅ Bug #3 fix: DelayNode динамический при каждом assignStem

import { StemPlayerV3 } from '../stems/StemPlayerV3'
import { StemChain } from './StemChain'
import { StretchInstancePool, MAX_STRETCH_INSTANCES } from './StretchInstancePool'
import { HybridLoopStrategy } from './HybridLoopStrategy'
import { computeCanonicalLoop } from '../integration/LoopEngineV3'
import type { IPipelineController, BusType } from './IPipelineController'
import { BUILTIN_STEMS } from '../../../stem/stemTypes'
import {
  checkDuplicateAudioRoutes,
  type RouteRecord,
  type RouteCheckReport,
  ROUTE_CHECK_EPSILON,
} from '../diagnostics/DuplicateAudioRouteChecker'

/** В1 п.4: fftSize-матрица по 005-2 — drums → 1024 (бин ≈ 46.9 Гц при 48k: бочка 50-150 Гц = бины 1-3),
 *  остальные → 256 (бин ≈ 187.5 Гц — хватает для VU/волны, меньше CPU).
 *  Hz→bin конверсия живёт в stem-reactive.ts Phase A (кросс-модульный потребитель бинов бочки). */
const METER_FFT_SIZES: Record<string, number> = { drums: 1024 }
const DEFAULT_METER_FFT_SIZE = 256

export class HybridPipelineService implements IPipelineController {
  private readonly _ctx: AudioContext
  private _chainA: StemChain
  private _chainB: StemChain
  private readonly _stretchPool: StretchInstancePool
  private readonly _loopStrategy: HybridLoopStrategy
  private readonly _outputGain: GainNode
  /** 057: master gain для Bus A (Stretch) — 0 когда Direct активен */
  private readonly _busAGain: GainNode
  /** 057: master gain для Bus B (Direct/varispeed) — 0 когда Stretch активен */
  private readonly _busBGain: GainNode
  /** 057: текущий активный backend — 'direct' или 'stretch' */
  private _activeBackend: 'direct' | 'stretch' | 'unknown' = 'unknown'
  /** 061-B2: целевой backend (подтвердится после crossfade).
   *  Нужен чтобы setPlaybackRate() во время crossfade не байлил на stale _activeBackend. */
  private _intendedBackend: 'direct' | 'stretch' = 'direct'
  /** 059: true во время 80ms crossfade — checker допускает оба bus'а */
  private _isCrossfading = false
  /** Per-stem gain для stretch стемов (Bus A) — контролирует громкость stretch output */
  private readonly _stretchGains: Map<string, GainNode> = new Map()
  private _currentOffset = 0
  private _isPlaying = false
  private _seekGeneration = 0
  /** 🚦 SONNET-VERDICT-10: transport lock — сериализация play/pause */
  private _transportLock: Promise<void> = Promise.resolve()
  /** A3-002: epoch остановки — stop() инвалидирует уже идущие/ждущие play/pause/seek */
  private _stopEpoch = 0
  /** 🔧 ОПУС-ДЕНЬ-0: _hasSeparateStems удалён — instrumental всегда идёт в Bus A stretch.
   *  В FULL мастер не грузить — это задача будущего PeaksExtractor + MultichannelStretch. */
  /** 🆕 кэш — защита от duration=0 при reset */
  private _lastKnownDuration = 0;
  /** 🔧 Fix D: wall-clock момент последнего play/seek */
  private _playStartTime = 0
  /** 🔧 Fix D: текущий rate — для refTime (синхронизирован с setPlaybackRate) */
  private _currentRate = 1.0
  /** 053-B1: Map<node, handler> — нет leak при перезаписи */
  private _stretchCrashHandlers = new Map<AudioNode, EventListener>();
  /** Per-stem AnalyserNode для VU-метринга — параллельный тап после _stretchGains,
   *  никогда не в основном сигнальном пути до destination */
  private readonly _stretchMeters: Map<string, AnalyserNode> = new Map()
  /** Raw volume из UI (не трогается solo/mute) — parity V2._stemVolumes */
  private readonly _stemRawVolumes: Record<string, number> = {}
  /** №18-BUS H1.1: bus faders V3 (busId → 0..1) — user-pref, НЕ чистится в reset() (паритет V2 engine-level) */
  private readonly _busVolumes: Record<string, number> = {}
  /** №18-BUS H1.2: stretch-crashed стемы — effective gain 0, play/seek не воскрешают */
  private readonly _crashedStems = new Set<string>()
  /** №18-BUS H1.5: мёртвые стемы (load failed / нет слота) — effective gain 0 до успешного reload */
  private readonly _deadStems = new Set<string>()
  /** Mute-состояние стема — parity V2._stemMutes */
  private readonly _stemMuted: Record<string, boolean> = {}
  /** R1: pre-fader vocal hall send — тап от instance.outputNode (ДО stretchGain), только vocals.
   *  Mute/solo/volume (все идут через stretchGain) НЕ влияют на зал. */
  private readonly _vocalHallSend: GainNode
  /** R1: Analyser-тап на vocal-hall send (pre-fader, только vocals) — параллельный, не в сигнальном пути */
  private _vocalHallMeter: AnalyserNode | null = null
  private _vocalHallTarget: AudioNode | null = null
  private _vocalHallSource: AudioNode | null = null
  /** TASK-015 fix: V-Mix centre (music-минус) питается post-fader пайплайн-стемами */
  private _vmixCenterTarget: AudioNode | null = null
  /** TASK-015 fix: V-Mix vocal-L питается post-fader вокальным стемом */
  private _vmixVocalTarget: AudioNode | null = null
  /** Переиспользуемый scratch-буфер для RMS — ноль аллокаций в горячем пути */
  private readonly _meterScratch = new Float32Array(256)
  /** 061-B1: generation counter для switchBackend — старый callback не убивает новый backend */
  private _switchGeneration = 0;
  /** P-6: граф stretchGains считается «чистым» после loadStem; play() переподключает
   *  гейны только когда граф помечен грязным (reset / смена V-Mix целей), а не каждый play. */
  private _graphDirty = false;

  constructor(ctx: AudioContext) {
    this._ctx = ctx
    this._chainA = new StemChain(ctx, 'A')
    this._chainB = new StemChain(ctx, 'B')
    this._stretchPool = new StretchInstancePool(ctx)
    this._loopStrategy = new HybridLoopStrategy(this._stretchPool)
    this._outputGain = ctx.createGain()
    this._outputGain.gain.value = 1.0
    this._vocalHallSend = ctx.createGain()
    this._vocalHallSend.gain.value = 1.0
    this._vocalHallMeter = ctx.createAnalyser()
    this._vocalHallMeter.fftSize = 256
    this._vocalHallSend.connect(this._vocalHallMeter)

    // 067-D: single path — только Bus A (stretch)
    this._busAGain = ctx.createGain()
    this._busAGain.gain.value = 1.0     // Stretch always active
    this._busBGain = ctx.createGain()
    this._busBGain.gain.value = 0.0     // Bus B dead — будет удалён в 067-D full cleanup

    // 067-D: только A → master gain → output. B не подключён.
    this._chainA.outputNode.connect(this._busAGain)
    this._busAGain.connect(this._outputGain)
    // _chainB.outputNode НЕ подключаем — Bus B не играет

    // 058: Global diagnostics API
    const w = typeof window !== 'undefined' ? window as any : null
    if (w) {
      if (!w.__belive) {w.__belive = {}}
      w.__belive.routeCheck = () => {
        if (!this.getRouteCheckReport) {return { ok: false, error: 'pipeline not ready' }}
        const report = this.getRouteCheckReport()
        console.table(report.audibleRoutes)
        if (!report.ok) {console.error(report.issues)}
        return report
      }
    }
  }

  // ── Public getters ──────────────────────────────────────

  get outputNode(): AudioNode { return this._outputGain }
  get inputNode(): AudioNode { return this._chainA.mergeGain }
  /** F-1 (431): публичный AudioContext пайплайна (analyser-тапы мик-стрима; F-2 монитор-маршрут) */
  get ctx(): AudioContext { return this._ctx; }
  get chainA(): StemChain { return this._chainA }
  get chainB(): StemChain { return this._chainB }
  /** В1 п.1: живые стемы = загруженные в цепь A минус мёртвые (load failed / нет слота).
   *  crashed стемы отдаём — crashed ≠ dead-провод (has()-семантика не врёт). */
  get liveStems(): string[] {
    return [...this._chainA.stems.keys()].filter(id => !this._deadStems.has(id))
  }
  get stretchPool(): StretchInstancePool { return this._stretchPool }
  /** ARC-2e: фейдеронезависимый vocal-тап (pre-stretch, до volume/mute/solo) для питч-референса.
   *  null ⇔ вокал-стем не загружен (сам сигнал живости). Тап ДО stretchGain — mute/solo/volume не влияют. */
  get vocalReferenceTap(): AudioNode | null { return this._vocalHallSource }

  get currentTime(): number {
    if (!this._isPlaying) {return this._currentOffset}
    return Math.max(0, this._currentOffset +
      (this._ctx.currentTime - this._playStartTime) * this._currentRate)
  }

  get duration(): number {
    if (this._chainA.stems.size === 0 && this._chainB.stems.size === 0) {
      return this._lastKnownDuration  // — не даём UI дёргаться на 0 между треками
    }
    let maxDur = 0
    for (const stem of this._chainA.stems.values()) {
      if (stem.duration > maxDur) {maxDur = stem.duration}
    }
    for (const stem of this._chainB.stems.values()) {
      if (stem.duration > maxDur) {maxDur = stem.duration}
    }
    if (maxDur > 0) {this._lastKnownDuration = maxDur}
    return maxDur
  }

  // ── Lifecycle ───────────────────────────────────────────

  async init(): Promise<void> {
    await this._stretchPool.initAll()
    const stretchActive = this._stretchPool.activeCount

    // 🟢 E.2: pure-varispeed fallback — нет STFT latency → delay = 0
    if (stretchActive === 0) {
      this._chainB.setBusBDelay(0)
      console.warn(`[HybridPipeline] ⚠️ Pure varispeed fallback — Bus B delay = 0`)
    } else {
      console.log(`[HybridPipeline] ✅ Init. Stretch: ${stretchActive}/${MAX_STRETCH_INSTANCES}`)
    }
  }

  /** R1: задать цель vocal-hall (router.vocalHallInput). Вызывается из bootAether. */
  setVocalHallTarget(target: AudioNode | null): void {
    this._vocalHallTarget = target
    if (this._vocalHallSend && target) {
      try { this._vocalHallSend.disconnect() } catch {}
      this._vocalHallSend.connect(target)
      // 428: после полного disconnect пере-подключаем R1-метр (иначе тап разорван)
      if (this._vocalHallMeter) {this._vocalHallSend.connect(this._vocalHallMeter)}
    }
  }

  /** TASK-015 fix: задать цель V-Mix centre (router.vmixCenterIn) — post-fader music-стемы */
  setVMixCenterTarget(target: AudioNode | null): void {
    this._vmixCenterTarget = target
    this._graphDirty = true   // P-6: цель изменилась — существующие гейны нужно переподключить
  }

  /** TASK-015 fix: задать цель V-Mix vocal-L (router.vmixVocalIn) — post-fader вокал */
  setVMixVocalTarget(target: AudioNode | null): void {
    this._vmixVocalTarget = target
    this._graphDirty = true   // P-6: цель изменилась — существующие гейны нужно переподключить
  }

  async loadStem(stemId: string, buffer: AudioBuffer): Promise<void> {
    // 067-D: single path — только stretch. Bus B не создаём.
    const busAStem = new StemPlayerV3({ id: stemId, ctx: this._ctx })
    busAStem.setBuffer(buffer)
    this._chainA.addStem(busAStem)

    const poolBefore = new Set(this._stretchPool.assignedStems)
    const instance = await this._stretchPool.ensureSlot(stemId)
    if (instance) {
      try {
        // @Gate-R F1/F2: загрузка (первая попытка + retry) — в отдельном try.
        // Обвязка ниже выполняется РОВНО ОДИН раз и только после успешной загрузки,
        // поэтому retry больше не может «прогрузить буфер и не подключить его».
        try {
          await instance.chunkedLoad(buffer)
        } catch (e) {
          console.warn(`[HybridPipeline] ❌ Stretch load failed for ${stemId} (первая попытка):`, e)
          // @PR-2: retry чанками+transfer — OOM-путь уже другой (фикс Y), даём второй шанс
          try {
            // @Gate-R F1: перед повтором ОБЯЗАТЕЛЬНО чистим накопленное. Worklet копит
            // чанки (SignalsmithStretch.mjs:258-263 — audioBuffers.push + audioBuffersEnd += length),
            // поэтому повтор после падения на чанке N дал бы chunk1..N-1 + chunk1..M:
            // дубли в начале и неверная длина буфера. dropBuffers() без аргумента
            // обнуляет буферы и audioBuffersStart/End (SignalsmithStretch.mjs:229-237).
            await instance.clearBuffers()
            await new Promise<void>((r) => setTimeout(r, 250))
            await instance.chunkedLoad(buffer)
            console.log(`[HybridPipeline] 🔥 "${stemId}" → retry OK (Single: Stretch only)`)
          } catch (e2) {
            console.error(`[HybridPipeline] ❌ Stretch load failed for ${stemId} (retry тоже):`, e2)
            this._deadStems.add(stemId)   // №18-BUS H1.5: мёртвый стем — gain 0
            // @PR-2: видимая деградация вместо STEM SILENT — UI слушает и показывает
            // «вокал недоступен — играет инструментал». Не глушим трек целиком.
            try {
              window.dispatchEvent(new CustomEvent('belive:stem-degraded', {
                detail: { stemId, error: String((e2 as Error)?.message ?? e2) }
              }))
            } catch {}
            return
          }
        }

        // #4/C-0001: вытесненные пулом стемы — рвём их старый маршрут (gain/meter/vocal-tap),
        // иначе новый стем на переиспользованном инстансе звучит ещё и через чужой gain.
        const evictedIds = [...poolBefore].filter(
          (id) => id !== stemId && !this._stretchPool.assignedStems.includes(id)
        )
        for (const evictedId of evictedIds) {
          const oldGain = this._stretchGains.get(evictedId)
          if (oldGain) {
            try { instance.outputNode.disconnect(oldGain) } catch {}
            try { oldGain.disconnect() } catch {}
            this._stretchGains.delete(evictedId)
          }
          const oldMeter = this._stretchMeters.get(evictedId)
          if (oldMeter) {
            try { oldMeter.disconnect() } catch {}
            this._stretchMeters.delete(evictedId)
          }
          if (evictedId === 'vocals' && this._vocalHallSource === instance.outputNode) {
            try { instance.outputNode.disconnect(this._vocalHallSend) } catch {}
            this._vocalHallSource = null
          }
          // вытесненный стем больше не звучит — убираем из chainA (liveStems/duration/route-check)
          this._chainA.removeStem(evictedId)
        }

        // 053-B2: снести дубликат stretch gain
        const staleGain = this._stretchGains.get(stemId)
        if (staleGain) {
          try { instance.outputNode.disconnect(staleGain) } catch {}
          try { staleGain.disconnect() } catch {}
          this._stretchGains.delete(stemId)
        }
        const staleMeter = this._stretchMeters.get(stemId)
        if (staleMeter) { try { staleMeter.disconnect() } catch {}; this._stretchMeters.delete(stemId) }

        // stretch output → per-stem gain → chainA.mergeGain
        const stretchGain = this._ctx.createGain()
        stretchGain.gain.value = 1.0
        instance.outputNode.connect(stretchGain)
        // R1: pre-fader vocal hall tap (только vocals) — от instance.outputNode ДО stretchGain.
        // ARC-2e (002 У-1): присвоение БЕЗУСЛОВНО (тап жив и без MonitorRouter), connect — только при живом зале.
        if (stemId === 'vocals') {
          if (this._vocalHallSource !== instance.outputNode) {
            if (this._vocalHallSource) { try { this._vocalHallSource.disconnect(this._vocalHallSend) } catch {} }
            this._vocalHallSource = instance.outputNode
            if (this._vocalHallTarget) {
              try { instance.outputNode.connect(this._vocalHallSend) } catch {}
            }
          }
        }
        stretchGain.connect(this._chainA.mergeGain)
        this._stretchGains.set(stemId, stretchGain)
        // TASK-015 fix: V-Mix centre = post-fader non-vocal стемы; vocal = post-fader вокал
        if (this._vmixCenterTarget && stemId !== 'vocals') {
          try { stretchGain.connect(this._vmixCenterTarget) } catch {}
        }
        if (this._vmixVocalTarget && stemId === 'vocals') {
          try { stretchGain.connect(this._vmixVocalTarget) } catch {}
        }

        const meter = this._ctx.createAnalyser()
        // В1 п.4: fftSize-матрица по 005-2 — drums → 1024 (бочка 50-150 Гц в бинах 1-3), остальные → 256
        meter.fftSize = METER_FFT_SIZES[stemId] ?? DEFAULT_METER_FFT_SIZE
        stretchGain.connect(meter)
        this._stretchMeters.set(stemId, meter)

        // 053-B3: per-node crash handler (без изменений)
        const node = instance.outputNode
        const stale = this._stretchCrashHandlers.get(node)
        if (stale) { try { node.removeEventListener('stretch-crash', stale) } catch {} }
        const handler = ((e: Event) => {
          const stemId = (e as CustomEvent).detail.id
          const inst = stemId ? this._stretchPool.get(stemId) : null
          // 🔁 Фолбэк доступен (ворклет упал, но сырой буфер есть) — играем напрямую,
          // НЕ глушим (иначе фолбэк тоже был бы в тишине).
          if (inst?.hasFallback) {
            console.warn(`[HybridPipeline] ⚠️ Stretch "${stemId}" crashed — fallback to raw playback (per-stem)`)
            this._crashedStems.delete(stemId)
            this._applyEffectiveGain(stemId)
            return
          }
          console.warn(`[HybridPipeline] ⚠️ Stretch "${stemId}" crashed — silent (no fallback)`)
          // №18-BUS H1.2: двусторонний crash — effective gain 0, play/seek не воскрешают
          this._crashedStems.add(stemId)
          if (!stemId) {return}
          // Per-stem mute: mute только stretch gain, Direct (Bus B) остаётся
          const sg = this._stretchGains.get(stemId)
          if (sg) {
            this._rampGain(sg, 0)
          }
        }) as EventListener
        node.addEventListener('stretch-crash', handler)
        this._stretchCrashHandlers.set(node, handler)

        // P-6: loadStem сам подключает gain → mergeGain/meter/V-Mix, граф чист
        this._graphDirty = false
        console.log(`[HybridPipeline] 🔥 "${stemId}" → Single: Stretch only (067-D)`)
        // №18-BUS H1.5: повторный успешный loadStem снимает dead/crash и применяет effective gain
        this._deadStems.delete(stemId)
        this._crashedStems.delete(stemId)
        this._applyEffectiveGain(stemId)
      } catch (e) {
        // @Gate-R F2: сюда попадаем только если упала ОБВЯЗКА (createGain/connect/
        // createAnalyser на мёртвом ctx). Повторная загрузка буфера тут не поможет —
        // раньше этот catch делал retry, грузил буфер, но НЕ подключал его: стем молчал,
        // лог говорил «retry OK», баннер не показывался. Тихо — то есть ровно тот
        // STEM SILENT, который PR-2 должен был убрать.
        console.error(`[HybridPipeline] ❌ Stretch wiring failed for ${stemId}:`, e)
        this._deadStems.add(stemId)   // №18-BUS H1.5: мёртвый стем — gain 0
        try {
          window.dispatchEvent(new CustomEvent('belive:stem-degraded', {
            detail: { stemId, error: String((e as Error)?.message ?? e) }
          }))
        } catch {}
      }
    } else {
      console.error(`[HybridPipeline] ❌ "${stemId}": нет stretch-слота. Стем НЕ звучит (single-path: varispeed fallback запрещён).`)
      this._deadStems.add(stemId)     // №18-BUS H1.5: мёртвый стем — gain 0
    }
  }

  async play(offset: number, rate: number): Promise<void> {
    const myEpoch = this._stopEpoch
    // 🚦 Transport lock: ждём, пока предыдущая операция не закончится
    const prev = this._transportLock
    let release!: () => void
    this._transportLock = new Promise<void>(r => { release = r })
    await prev

    try {
      // A3-002: stop() случился, пока ждали lock — этот play отменён
      if (myEpoch !== this._stopEpoch) {return}
      this._currentOffset = offset
      this._playStartTime = this._ctx.currentTime
      this._currentRate = rate

      // 067-D: single path — всегда stretch, Direct не существует
      this._busAGain.gain.value = 1.0
      this._busBGain.gain.value = 0.0
      this._activeBackend = 'stretch'

      // P-6: stretch gains → chainA.mergeGain + parallel meter taps. loadStem уже подключил
      // граф; переподключаем ТОЛЬКО когда граф помечен грязным (reset / смена V-Mix целей),
      // а не на каждом play (было disconnect+connect ×N на каждый запуск).
      if (this._graphDirty) {
        for (const [stemId, g] of this._stretchGains.entries()) {
          try { g.disconnect() } catch {}
          g.connect(this._chainA.mergeGain)
          const meter = this._stretchMeters.get(stemId)
          if (meter) {g.connect(meter)}
          // TASK-015 fix: вернуть V-Mix тапы (g.disconnect() выше снёс все исходящие рёбра)
          if (this._vmixCenterTarget && stemId !== 'vocals') {
            try { g.connect(this._vmixCenterTarget) } catch {}
          }
          if (this._vmixVocalTarget && stemId === 'vocals') {
            try { g.connect(this._vmixVocalTarget) } catch {}
          }
        }
        this._graphDirty = false
      }

      // Bus A: REGIME 3 — параллельный старт stretch (включая фолбэк-инстансы)
      await Promise.all([...this._chainA.stems].map(async ([stemId, stem]) => {
        const instance = this._stretchPool.get(stemId)
        const stretchGain = this._stretchGains.get(stemId)
        // NEW-2: короткий стем (offset за его длительностью) не стартуем — иначе
        // StretchInstance клэмпит offset к duration-0.1 и играет хвост не в такт.
        if (stem.duration > 0 && offset >= stem.duration) {return}
        // 🔁 hasFallback — ворклет упал, но сырой буфер играет через фолбэк
        if ((instance?.isActive || instance?.hasFallback) && stretchGain) {
          try {
            await instance.start(offset, rate)
            // №18-BUS H1.2: resurrection-гвард — crashed stem не получает gain обратно
            if (!this._crashedStems.has(stemId)) {
              stretchGain.gain.value = stem.volume ?? 1.0
            }
            if (import.meta.env.DEV) {console.log(`[RECON-1] Pipeline:${stemId} | ...`)}
          } catch (e) {
            console.warn(`[HybridPipeline] Stretch start error for ${stemId}:`, e)
          }
        } else {
          console.warn(`[HybridPipeline] ⚠️ ${stemId} no stretch — STEM SILENT (single-path)`)
        }
      }))

      // ❌ Bus B playAll удалён

      if (myEpoch !== this._stopEpoch) {
        // stop() во время await старта стемов — глушим то, что успели запустить, и не ставим playing
        this._chainA.pauseAll()
        this._stretchPool.stopAll()
        this._isPlaying = false
        return
      }
      this._isPlaying = true
      if (import.meta.env.DEV) {this.assertRouteIntegrity()}
      console.log(`[HybridPipeline] ▶️ Play at ${offset.toFixed(2)}s × ${rate.toFixed(3)} (067-D)`)
    } finally {
      release()
    }
  }

  async pause(): Promise<void> {
    const myEpoch = this._stopEpoch
    // 🚦 Transport lock: ждём, пока предыдущая операция не закончится
    const prev = this._transportLock
    let release!: () => void
    this._transportLock = new Promise<void>(r => { release = r })
    await prev

    try {
      if (myEpoch !== this._stopEpoch) {return}
      // 🔧 Fix D: input position, не wall-clock — иначе memory monitor дропнет всё во время паузы (FM-N2)
      this._currentOffset = this._currentOffset +
        (this._ctx.currentTime - this._playStartTime) * this._currentRate
      this._isPlaying = false
      this._chainA.pauseAll()
      this._stretchPool.stopAll()
    } finally {
      release()
    }
  }

  stop(): void {
    // A3-002: epoch инвалидирует ждущие/идущие play/pause/seek (lock не блокирует sync-stop)
    this._stopEpoch++
    this._currentOffset = 0
    this._isPlaying = false

    this._chainA.pauseAll()
    this._stretchPool.stopAll()
  }

  async seek(time: number, rate: number): Promise<void> {
    const myGen = ++this._seekGeneration        // 🔧 свежий seek побеждает ждущий
    const myEpoch = this._stopEpoch
    const prev = this._transportLock             // 🚦 transport lock
    let release!: () => void
    this._transportLock = new Promise<void>(r => { release = r })
    await prev

    try {
      if (myGen !== this._seekGeneration) {return}   // 🔧 нас обогнали, пока ждали lock
      if (myEpoch !== this._stopEpoch) {return}

      if (import.meta.env.DEV) {console.log(`[RECON-SEEK] seek(time=${time.toFixed(2)}, rate=${rate.toFixed(3)}) gen=${myGen} isPlaying=${this._isPlaying} | ${(new Error().stack ?? '').split('\n').slice(1, 6).join(' << ')}`)}
      this._currentOffset = time
      this._playStartTime = this._ctx.currentTime
      this._currentRate = rate

      if (!this._isPlaying) {return}

      // Bus A: REGIME 3 — параллельный seek для всех stretch (varispeed fallback удалён)
      const seekPromises: Promise<void>[] = []
      for (const [stemId, stem] of this._chainA.stems) {
        const instance = this._stretchPool.get(stemId)
        const stretchGain = this._stretchGains.get(stemId)
        // NEW-2: короткий стем за своей длительностью не перепозиционируем
        if (stem.duration > 0 && time >= stem.duration) {continue}
        // 🔁 hasFallback — ворклет упал, сырой фолбэк должен перепозиционироваться, иначе клик по TrackMap двигает только UI
        if ((instance?.isActive || instance?.hasFallback) && stretchGain) {
          seekPromises.push(
            instance.seek(time, rate)
              .then(() => {
                // 🔧 Fix D (FM-N5): читаем this._currentRate, не замыкаем параметр — защита от race с setPlaybackRate
                const currentRate = this._currentRate
                return instance.scheduleRate(currentRate, 0)
              })
              .then(() => {
                // №18-BUS H1.2: resurrection-гвард — crashed stem не получает gain обратно
                if (!this._crashedStems.has(stemId)) {stretchGain.gain.value = stem.volume ?? 1.0}
              })
              .catch(e => console.warn(`[HybridPipeline] Stretch seek error for ${stemId}:`, e))
          )
        }
      }

      // Ждём все параллельные stretch seek
      if (seekPromises.length > 0) {
        await Promise.allSettled(seekPromises)
      }

      // Guard: если новый seek пришёл — старый не применяем
      if (myGen !== this._seekGeneration) {return}
      if (import.meta.env.DEV) {this.assertRouteIntegrity()}
    } finally {
      release()   // 🔧 всегда отпускаем lock
    }
  }

  setPlaybackRate(rate: number): void {
    if (!Number.isFinite(rate) || rate <= 0) {return}
    // A3-004: сначала фиксируем offset по СТАРОМУ rate, затем меняем rate
    if (this._isPlaying) {
      this._currentOffset = this.currentTime
      this._playStartTime = this._ctx.currentTime
    }
    this._currentRate = rate
    // NEW-1: на паузе/idle только запоминаем rate — worklet не трогаем
    // (следующий play(offset, rate) получит актуальный clock.playbackRate).
    if (!this._isPlaying) {return}
    // 067-D: single path — один rate на все стемы, всегда через stretch.
    // Никакого switchBackend, никакой границы режимов.
    void this._stretchPool.scheduleRateAll(rate, 0)
  }

  /**
   * Preload-only rate setter. Unlike setPlaybackRate(), this never dispatches
   * v3-pipeline-mode-change. Must be called after reset() and before loadStem().
   */
  setRate(rate: number): void {
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error(`[HybridPipeline] Invalid preload rate: ${rate}`)
    }
    this._currentRate = rate
  }

  /** 067-D: single path — switchBackend не используется */
  switchBackend(_target: 'direct' | 'stretch', _offset: number, _rate: number): void {
    console.warn('[HybridPipeline] switchBackend() отключён (067-D: single path).')
  }

  // 067-D: _scheduleCrossfadeEnd удалён — single path не использует crossfade

  /** NEW-3: канонические границы петли по мастер-буферу (instrumental) — stretch-петля
   *  заворачивается в тех же zero-crossing точках, что и clock/playhead. */
  canonicalLoop(start: number, end: number): { start: number; end: number } | null {
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {return null}
    const master = this._chainA.stems.get('instrumental')
      ?? [...this._chainA.stems.values()].find(s => s.getBuffer() !== null)
    const buf = master?.getBuffer()
    if (!buf || typeof buf.getChannelData !== 'function' || !(buf.sampleRate > 0)) {return null}
    const channels: Float32Array[] = []
    for (let c = 0; c < buf.numberOfChannels; c++) {channels.push(buf.getChannelData(c))}
    const canonical = computeCanonicalLoop(channels, start, end, buf.sampleRate)
    return { start: canonical.start, end: canonical.end }
  }

  setLoop(start: number, end: number): void {
    // M2/HybridLoopStrategy: scheduleLoopAll внутри стратегии — без дубля и без floating rejection
    void this._loopStrategy.setLoop(start, end).catch((e) =>
      console.warn('[HybridPipeline] setLoop failed:', e))
    this._chainA.setLoopOnAll(start, end)
  }

  clearLoop(): void {
    this._loopStrategy.clearLoop()
    this._chainA.clearLoopOnAll()
  }

  // ── 058: Duplicate Route Diagnostics ──────────────────────────

  getRouteCheckReport(): RouteCheckReport {
    const records: RouteRecord[] = []
    const busAGain = this._busAGain.gain.value

    const addChain = (
      chain: 'A' | 'B',
      stems: Iterable<[string, StemPlayerV3]>,
      masterGain: number,
    ): void => {
      for (const [stemId, stem] of stems) {
        records.push({
          stemId,
          bus: chain,
          audible: Math.abs(masterGain) > ROUTE_CHECK_EPSILON && this._effectiveGainOf(stemId) > ROUTE_CHECK_EPSILON,
          hasStretchInstance: this._stretchPool.get(stemId)?.isActive === true,
          hasBuffer: stem.getBuffer() !== null,
          gain: stem.volume ?? 1,
          masterGain,
          sourceTag: chain === 'A' ? 'stretch' : 'direct',
        })
      }
    }

    addChain('A', this._chainA.stems, busAGain)
    // 067-D: Bus B не добавляем — single path

    const activeBackend = this._activeBackend === 'stretch'
      ? 'stretch'
      : this._activeBackend === 'direct'
        ? 'direct'
        : 'unknown'

    return checkDuplicateAudioRoutes(records, activeBackend)
  }

  assertRouteIntegrity(): void {
    if (!import.meta.env.DEV) {return}
    // 067-D: route checker — только лог, никогда throw/rollback
    const report = this.getRouteCheckReport()
    if (!report.ok) {
        console.warn('[RouteCheck] ⚠️ Route issues (non-fatal in single-path):', report.issues)
    } else {
        console.log(`[RouteCheck] ✅ ${report.audibleRoutes.length} routes, active=stretch`)
    }
  }

  /** 062: DEV-only диагностика — полное состояние backend для тестов гонок. */
  getBackendState(): Record<string, unknown> | null {
    if (!import.meta.env.DEV) {return null}
    const EPSILON = 0.0005
    const busAGain = this._busAGain.gain.value
    const busBGain = this._busBGain.gain.value
    return {
      rate: this._currentRate,
      position: this.currentTime,
      activeBackend: this._activeBackend,
      intendedBackend: this._intendedBackend,
      isCrossfading: this._isCrossfading,
      audibleBusCount: (Math.abs(busAGain) > EPSILON ? 1 : 0) + (Math.abs(busBGain) > EPSILON ? 1 : 0),
      busA: { audible: Math.abs(busAGain) > EPSILON },
      busB: { audible: Math.abs(busBGain) > EPSILON },
      stemCountA: this._chainA.stems.size,
      stemCountB: this._chainB.stems.size,
      switchGeneration: this._switchGeneration,
    }
  }

  // 067-D: _forceMuteOneBackend удалён — single path не требует force-mute

  muteStem(stemId: string, muted: boolean): void {
    this._stemMuted[stemId] = muted
    this._applyEffectiveGain(stemId)
  }

  /** Плавная регулировка громкости стема (для UI fader). raw сохраняется; solo/mute применятся автоматически */
  setStemVolume(stemId: string, volume: number): void {
    if (!Number.isFinite(volume)) {return} // №18-BUS H2.5: NaN-гард — первая строка
    this._stemRawVolumes[stemId] = Math.max(0, Math.min(1, volume))
    this._applyEffectiveGain(stemId)
  }

  /** №18-BUS H1.3: bus fader V3 — clamp 0..1, пересчёт всех стемов этой шины */
  setBusVolume(busId: string, volume: number): void {
    if (!Number.isFinite(volume)) {return}
    this._busVolumes[busId] = Math.max(0, Math.min(1, volume))
    for (const id of this._chainA.stems.keys()) {
      if (this.busOf(id) === busId) {this._applyEffectiveGain(id)}
    }
  }
  getBusVolume(busId: string): number { return this._busVolumes[busId] ?? 1 }

  /** Плавный фейд шины (TakesControlStrip pre-roll): bookkeeping сразу, гейн — рампой */
  fadeBusVolume(busId: string, target: number, rampMs: number): void {
    const c = Number.isFinite(target) ? Math.max(0, Math.min(1, target)) : 1
    this._busVolumes[busId] = c
    for (const id of this._chainA.stems.keys()) {
      if (this.busOf(id) !== busId) {continue}
      const sg = this._stretchGains.get(id)
      if (sg) {this._rampGain(sg, this._effectiveGainOf(id), Math.max(0, rampMs))}
    }
  }

  /** Mute/unmute стема для pipeline */
  setStemMuted(stemId: string, muted: boolean): void {
    this.muteStem(stemId, muted)
  }

  /** soloStem: only chainA (pre _chainB.outputNode) — Bus B not connected in 067-D */
  soloStem(stemId: string, soloed: boolean): void {
    this._chainA.soloStem(stemId, soloed)
    // Single-writer: пересчитываем ВСЕ гейны по маске
    for (const id of this._chainA.stems.keys()) {this._applyEffectiveGain(id)}
  }

  /** RMS-уровень (0-1) стема, читается с AnalyserNode-тапа ПОСЛЕ volume+mute+solo (366) */
  getStemMeterLevel(stemId: string): number {
    const meter = this._stretchMeters.get(stemId)
    if (!meter) {return 0}
    try {
      meter.getFloatTimeDomainData(this._meterScratch)
      let sumSq = 0
      for (let i = 0; i < this._meterScratch.length; i++) {sumSq += this._meterScratch[i] * this._meterScratch[i]}
      return Math.sqrt(sumSq / this._meterScratch.length)
    } catch {
      return 0
    }
  }

  /** R1: RMS-уровень vocal-hall цепи (pre-fader от instance.outputNode, до stretchGain).
   *  Mute/solo/volume vocals НЕ влияют на зал — метр доказывает это числами (CDP R1-proof). */
  getVocalHallLevel(): number {
    const meter = this._vocalHallMeter
    if (!meter) {return 0}
    try {
      meter.getFloatTimeDomainData(this._meterScratch)
      let sumSq = 0
      for (let i = 0; i < this._meterScratch.length; i++) {sumSq += this._meterScratch[i] * this._meterScratch[i]}
      return Math.sqrt(sumSq / this._meterScratch.length)
    } catch {
      return 0
    }
  }

  /** AnalyserNode стема (для waveform/kick) — тап после volume+mute+solo (366) */
  getStemAnalyser(stemId: string): AnalyserNode | null {
    return this._stretchMeters.get(stemId) ?? null
  }

  /** 053-F: assignStem отключён — терял буфер стема (создавал StemPlayerV3 без setBuffer) */
  assignStem(_stemId: string, _bus: BusType): void {
    console.warn('[HybridPipeline] assignStem() отключён (053): терял буфер стема. Требует loadStem заново.')
  }

  // ── Private ────────────────────────────────────────────

  // 067-D: _startStemOverlap удалён — Bus B не используется
  // 067-D: _nextQuantumTime удалён — не нужен без switchBackend

  /** 053-D1: ramp gain с cancelScheduledValues + linearRamp */
  private _rampGain(g: GainNode, target: number, ms = 15): void {
    const now = this._ctx.currentTime
    const v = Math.max(0, Math.min(1, target))
    g.gain.cancelScheduledValues(now)
    g.gain.setValueAtTime(g.gain.value, now)
    g.gain.linearRampToValueAtTime(v, now + ms / 1000)
  }

  /** Эффективный гейн стема: 0 при mute или вне solo-маски, иначе raw × busFactor (parity V2._applyEffectiveGain) */
  private _effectiveGainOf(stemId: string): number {
    // №18-BUS H1.2: crashed/dead стемы всегда тише — двусторонний crash
    if (this._crashedStems.has(stemId) || this._deadStems.has(stemId)) {return 0}
    const raw = this._stemRawVolumes[stemId] ?? 1
    const muted = this._stemMuted[stemId] === true
    const audible = this._chainA.isStemAudible(stemId)
    const bus = this.busOf(stemId)
    return muted || !audible ? 0 : Math.max(0, Math.min(1, raw)) * (bus ? Math.max(0, Math.min(1, this._busVolumes[bus] ?? 1)) : 1)
  }

  /** №18-BUS H1.4: роль стема → шина. instrumental вне шин, effect/fx вне скоупа (фактор 1.0) */
  private busOf(stemId: string): string | null {
    if (stemId === 'instrumental') {return null}            // master clock-tap инвариант A2.25
    const role = BUILTIN_STEMS[stemId as keyof typeof BUILTIN_STEMS]?.role
    if (!role) {return 'music-bus'}                          // паритет V2 :1152 unknown→music-bus (009-fix A1)
    return role === 'vocal' || role === 'backing' ? 'vocal-bus'
         : role === 'music' ? 'music-bus' : null           // effect/fx → вне скоупа (фактор 1.0)
  }

  /** ЕДИНСТВЕННЫЙ writer гейна: stretchGain + stem.volume из _effectiveGainOf */
  private _applyEffectiveGain(stemId: string): void {
    const target = this._effectiveGainOf(stemId)
    const sg = this._stretchGains.get(stemId)
    if (sg) {this._rampGain(sg, target)}
    const stem = this._chainA.stems.get(stemId)
    if (stem) {stem.volume = target}
  }

  /** 🧹 Полный сброс pipeline при смене трека — очистка цепей и WASM */
  async reset(): Promise<void> {
    console.log('[HybridPipeline] 🧹 Full reset...')
    
    // Останавливаем всё
    this.stop()
    // 🧹 Fix E0·4: loop не должен переживать смену трека (parity V2 loadTrack)
    this._loopStrategy.clearLoop()
    
    // Очищаем stretch gains
    for (const gain of this._stretchGains.values()) {
      try { gain.disconnect() } catch {}
    }
    this._stretchGains.clear()
    for (const meter of this._stretchMeters.values()) {
      try { meter.disconnect() } catch {}
    }
    this._stretchMeters.clear()
    
    // 🧹 053-B4: чистим все listener через Map
    for (const [node, h] of this._stretchCrashHandlers) {
      try { node.removeEventListener('stretch-crash', h) } catch {}
    }
    this._stretchCrashHandlers.clear()
    
    // Очищаем chains
    this._chainA.dispose()
    this._chainB.dispose()
    
    // Пересоздаём chains (они лёгкие, без WASM)
    this._chainA = new StemChain(this._ctx, 'A')
    // A3-003: сохраняем топологию Bus A — chainA → _busAGain → _outputGain (не мимо _busAGain)
    this._chainA.outputNode.connect(this._busAGain)
    // _chainB не пересоздаём — не используется
    
    // Сброс state
    this._currentOffset = 0
    this._isPlaying = false
    this._seekGeneration = 0
    this._graphDirty = true   // P-6: после reset граф соберётся заново на следующем play/load
    this._playStartTime = 0       // 🔧 Fix D (FM-N3)
    this._currentRate = 1.0       // 🔧 Fix D (FM-N3)

    // №18-BUS H1.1: crash/dead-марки не переживают смену трека;
    // _busVolumes НЕ чистим — user-pref переживает reset (паритет V2 engine-level)
    this._crashedStems.clear()
    this._deadStems.clear()

    // ARC-2e (002 У-2): рвём vocal-tap ДО переиспользования WASM-слотов пулом —
    // иначе зомби-ребро outputNode→_vocalHallSend несёт чужой стем в зал (monitor-truth breach)
    if (this._vocalHallSource) {
      try { this._vocalHallSource.disconnect(this._vocalHallSend) } catch {}
      this._vocalHallSource = null
    }

    // StretchPool остаётся — переиспользуем WASM инстансы
    this._stretchPool.stopAll()
    
    // 🧹 Sonnet: очищаем WASM буферы — addBuffers() использует push(), не replace
    // Без очистки буферы прошлых треков копятся навсегда
    await this._stretchPool.clearAllBuffers().catch(e => {
      console.warn('[HybridPipeline] clearAllBuffers failed:', e)
    })
    console.log('[HybridPipeline] ✅ Reset complete — ready for new track')
  }

  dispose(): void {
    // Clean up stretch gains
    for (const [_, gain] of this._stretchGains) {
      try { gain.disconnect() } catch {}
    }
    this._stretchGains.clear()
    for (const meter of this._stretchMeters.values()) {
      try { meter.disconnect() } catch {}
    }
    this._stretchMeters.clear()
    this._chainA.dispose()
    // NEW-7: _chainB мог быть уже disposed в reset() — StemChain.dispose идемпотентен (try/catch)
    try { this._chainB.dispose() } catch { /* already disposed */ }
    // 🧹 053-B4: чистим все listener через Map
    for (const [node, h] of this._stretchCrashHandlers) {
      try { node.removeEventListener('stretch-crash', h) } catch {}
    }
    this._stretchCrashHandlers.clear()
    this._stretchPool.dispose()
    if (this._vocalHallSend) { try { this._vocalHallSend.disconnect() } catch {} }
    this._vocalHallTarget = null
    this._vocalHallSource = null
    this._loopStrategy.dispose()
    try { this._outputGain.disconnect() } catch {}
  }
}
