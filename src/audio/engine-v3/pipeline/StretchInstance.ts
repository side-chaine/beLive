// src/audio/engine-v3/pipeline/StretchInstance.ts
// Оборачивает один signalsmith-stretch инстанс + AudioBuffer
// REGIME 3: true time-stretch через schedule({ rate, input, loopStart, loopEnd })

// @ts-expect-error — SignalsmithStretch.mjs.d.ts exists in vendor/ but TS may not resolve .mjs imports
import SignalsmithStretch from '../vendor/SignalsmithStretch.mjs'

/** P2-12: явный контракт worklet-ноды signalsmith (vendor/SignalsmithStretch.mjs)
 *  вместо `as any` в каждом вызове. */
interface StretchWorkletNode extends AudioWorkletNode {
  inputTime?: number
  configure(config: { blockMs?: number; intervalMs?: number; splitComputation?: boolean }): Promise<void> | void
  latency(): Promise<number>
  addBuffers(channels: Float32Array[], transfer?: ArrayBufferLike[]): Promise<number>
  dropBuffers(toSeconds?: number): Promise<{ start: number; end: number }>
  start(opts: { input?: number; rate?: number; semitones?: number; active?: boolean }): Promise<void>
  schedule(opts: {
    input?: number
    rate?: number
    semitones?: number
    active?: boolean
    loopStart?: number
    loopEnd?: number
    output?: number
    outputTime?: number
  }): Promise<unknown>
  stop(when?: number): Promise<void> | void
  setUpdateInterval?(seconds: number, callback?: (time: number) => void): Promise<void> | void
}

type SignalsmithStretchFactory = ((
  ctx: AudioContext,
  opts: { numberOfInputs: number; outputChannelCount: number[] }
) => Promise<StretchWorkletNode>) & { moduleUrl?: string }

export interface StretchInstanceOptions {
  ctx: AudioContext
  blockMs?: number
  intervalMs?: number
}

export class StretchInstance {
  private readonly _ctx: AudioContext
  private readonly _id: string
  private _node: StretchWorkletNode | null = null
  private _buffer: AudioBuffer | null = null
  private readonly _inputGain: GainNode
  private readonly _outputGain: GainNode
  private _active = false
  private _stemId: string | null = null
  // 🔁 Фолбэк: ворклет упал (WASM processor error на мобиле) → играем сырой буфер.
  // _failed отделён от _active: _active = ворклет жив; _failed = ворклет пытался работать и рухнул.
  private _failed = false
  // Сырой буфер храним ВСЕГДА (независимо от ворклета) — он нужен для фолбэка.
  private _rawBuffer: AudioBuffer | null = null
  private _lastOffset = 0
  private _lastRate = 1
  private _fallbackSource: AudioBufferSourceNode | null = null
  /** NEW-1: реально ли идёт воспроизведение (start→true, stop/clearBuffers/dispose→false).
   *  scheduleRate() не должен слать active:true на остановленном инстансе — иначе вендор
   *  (schedule: active:true без input) запускает обработку и звук на паузе/idle. */
  private _playing = false
  /** #5: сохранённые ссылки на листенеры — снимаются в dispose() */
  private _onProcessorError: ((ev: Event) => void) | null = null
  private _onPortMessage: ((event: MessageEvent) => void) | null = null


  constructor(id: string, opts: StretchInstanceOptions) {
    this._id = id
    this._ctx = opts.ctx
    this._inputGain = opts.ctx.createGain()
    this._outputGain = opts.ctx.createGain()
    this._inputGain.gain.value = 1.0
    this._outputGain.gain.value = 1.0
    // Bypass routing до init
    this._inputGain.connect(this._outputGain)
  }

  get id(): string { return this._id }
  get inputNode(): AudioNode { return this._inputGain }
  get outputNode(): AudioNode { return this._outputGain }
  get isActive(): boolean { return this._active }
  get buffer(): AudioBuffer | null { return this._buffer }
  /** Есть ли рабочий фолбэк: ворклет упал, но сырой буфер загружен → играем напрямую. */
  get hasFallback(): boolean { return this._failed && !!(this._rawBuffer || this._buffer) }

  set stemId(value: string) {
    this._stemId = value
  }
  get inputTime(): number {
    return this._node?.inputTime ?? 0
  }

  async init(): Promise<void> {
    try {
      ;(SignalsmithStretch as SignalsmithStretchFactory).moduleUrl = import.meta.env.BASE_URL + 'vendor/SignalsmithStretch.mjs'
      this._node = await SignalsmithStretch(this._ctx, {
        numberOfInputs: 0,    // 🎯 REGIME 3: NO live input — uses addBuffers() + schedule() only
        outputChannelCount: [2]
      }) as unknown as StretchWorkletNode

      // 054-C: blockMs 40 / intervalMs 20 → −45% CPU, вдвое лучше бас
      await this._node.configure({
        blockMs: 40,
        intervalMs: 20,
        splitComputation: true
      })

      const latency = await this._node.latency()
      console.log(`[StretchInstance:${this._id}] ✅ Init OK, latency: ${(latency * 1000).toFixed(1)}ms`)

      // ⚠️ НЕ подключаем AudioNode к stretchNode!
      // REGIME 3 работает ТОЛЬКО через addBuffers() + schedule({ input })
      // Live-input (AudioNode → stretchNode) блокирует REGIME 3.
      // Оставляем bypass: inputGain → outputGain (уже из constructor)
      // stretchNode.output по-прежнему подключен для schedule({ active: true })
      this._node.connect(this._outputGain)

      // 🛡️ WASM crash guard: если processor упал — фолбэк на сырой буфер (а не вечная тишина)
      this._onProcessorError = () => {
        console.warn(`[StretchInstance:${this._id}] ⚠️ WASM processor error — fallback to raw playback`)
        this._active = false
        this._failed = true
        this._playing = false
        if (this._rawBuffer || this._buffer) {this._playFallback(this._lastOffset, this._lastRate)}
      }
      this._node.onprocessorerror = this._onProcessorError

      // 🛡️ Live error listener — ловим детали краха из try/catch в WasmProcessor
      // 🔧 FIX: addEventListener — НЕ затирает SignalSmith's внутренний onmessage,
      // который обрабатывает ответы addBuffers/dropBuffers/start и резолвит промисы.
      this._onPortMessage = (event: MessageEvent) => {
        const data = event.data
        if (Array.isArray(data) && data[0] === 'error') {
          console.warn(`[StretchInstance:${this._id}] ❌ WASM runtime error (from worklet):`, data[1])
          this._active = false
          this._failed = true
          this._playing = false
          // Notify external listeners through outputGain
          this._outputGain.dispatchEvent(new CustomEvent('stretch-crash', {
            detail: { id: this._stemId ?? this._id, error: data[1] }
          }))
          if (this._rawBuffer || this._buffer) {this._playFallback(this._lastOffset, this._lastRate)}
        }
        // time messages handled by signalsmith internally via its own handler
      }
      this._node.port.addEventListener('message', this._onPortMessage)

      this._active = true
    } catch (e) {
      this._active = false
      this._failed = true
      console.warn(`[StretchInstance:${this._id}] ❌ Init failed — fallback to raw playback:`, e)
      // Оставляем bypass routing (inputGain → outputGain)
      this._inputGain.gain.value = 1.0
      this._outputGain.gain.value = 1.0
    }
  }

  /**
   * Загрузка буфера в WASM-инстанс чанками с transfer (REGIME 3).
   *
   * Почему чанки + transfer, а не «весь буфер одним клоном» (как было):
   *  - postMessage без transfer-list делает structured clone всего PCM —
   *    на 32-бит J8 это 28–38 МБ непрерывного блока на канал → DataCloneError
   *    "out of memory" (прод-лог j8-live2.log, One Step +56с).
   *  - Vendor принимает transfer-list ДОПОЛНИТЕЛЬНЫМ аргументом сверх argCount
   *    (SignalsmithStretch.mjs:714–720) → postMessage(msg, transfer) — 0-copy.
   *  - Worklet аккумулирует чанки: audioBuffers.push, audioBuffersEnd += length
   *    — инкрементальная подача = штатный режим API.
   *
   * Ограничение: НЕ используем buffer.getChannelData(c).buffer как transfer —
   * это внутренний ArrayBuffer AudioBuffer, трансфер его детачнет и сломает
   * остальных потребителей (StemPlayerV3.duration, waveform, VOC-анализ).
   * Каждый чанк — собственная Float32Array, копируется copyFromChannel.
   *
   * 🔁 Фолбэк: сырой буфер сохраняем ВСЕГДА (до гварда ворклета) — он нужен,
   * если ворклет упадёт и нам придётся играть напрямую.
   */
  async chunkedLoad(buffer: AudioBuffer): Promise<void> {
    // Сохраняем сырой буфер для фолбэка независимо от состояния ворклета.
    this._rawBuffer = buffer
    if (!this._node || !this._active) {return}
    this._buffer = buffer

    // 15 с ≈ 2.7 МБ/канал @48к — любая 32-битная куча тянет; в 10 раз меньше
    // бывшего единоразового блока. Меньше 10с не нужно: лишние round-trip'ы.
    const CHUNK_SEC = 15
    const chunkLen = Math.ceil(CHUNK_SEC * buffer.sampleRate)

    for (let start = 0; start < buffer.length; start += chunkLen) {
      const end = Math.min(start + chunkLen, buffer.length)
      const piece: Float32Array[] = []
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const part = new Float32Array(end - start)
        // копия ТОЛЬКО чанка из AudioBuffer (без getChannelData-детача)
        buffer.copyFromChannel(part, c, start)
        piece.push(part)
      }
      // ← КЛЮЧЕВАЯ СТРОКА: второй аргумент = transfer-list (vendor wrapper
      //    ловит его как args.length > argCount → args.pop()).
      //    Клон невозможен by construction: transfer не клонирует.
      await this._node.addBuffers(piece, piece.map((p) => p.buffer))
    }

    console.log(
      `[StretchInstance:${this._id}] ✅ Load complete (${buffer.duration.toFixed(1)}s, ` +
      `${buffer.length} samples, chunked ${CHUNK_SEC}s + transfer)`
    )
  }


  /** Alias для обратной совместимости */
  async loadBuffer(buffer: AudioBuffer): Promise<void> {
    return this.chunkedLoad(buffer)
  }

  /** 🎯 Начать REGIME 3 playback — start() вместо schedule() для корректной инициализации.
   *  Если ворклет мёртв, но сырой буфер есть — фолбэк (сырой playback без тайм-стретча). */
  async start(offset: number, rate: number): Promise<void> {
    this._lastOffset = offset
    this._lastRate = rate
    if (this._node && this._active) {
      const maxTime = this._buffer?.duration ?? 3600
      const safeOffset = Math.min(offset, maxTime - 0.1)
      if (safeOffset < 0 || !Number.isFinite(safeOffset)) {return}
      await this._node.start({
        input: safeOffset,
        rate,
        semitones: 0,
        active: true
      })
      this._playing = true
      if (import.meta.env.DEV) {console.log(`[RECON-1] StretchInstance:${this._id} | start(offset=${safeOffset.toFixed(2)}, rate=${rate.toFixed(3)}) ✅ resolved | buffer=${this._buffer?.duration.toFixed(1)}s | active=${this._active} | node=${!!this._node}`)}
      return
    }
    // 🔁 Фолбэк: ворклет недоступен, но сырой буфер загружен → играем напрямую.
    if (this._rawBuffer || this._buffer) {
      this._playFallback(offset, rate)
    }
  }

  /** Запланировать rate change с сохранением pitch (semitones=0).
   *  В фолбэке — playbackRate (меняет и тон; приемлемо для деградированного режима).
   *  NEW-1: на остановленном инстансе только запоминаем rate — НЕ шлём active:true,
   *  иначе вендор запускает обработку/звук вне play(). */
  async scheduleRate(rate: number, semitones: number = 0): Promise<void> {
    this._lastRate = rate
    if (this._node && this._active) {
      if (!this._playing) {return}
      await this._node.schedule({
        rate,
        semitones,
        active: true
      })
      return
    }
    if (this._fallbackSource) {
      this._fallbackSource.playbackRate.value = rate
    }
  }

  /** Seek с валидацией границ — защита от WASM RangeError.
   *  В фолбэке — перезапуск сырого источника с новой позиции. */
  async seek(offset: number, rate: number): Promise<void> {
    this._lastOffset = offset
    this._lastRate = rate
    if (this._node && this._active) {
      // Валидация: не выходим за пределы буфера
      const maxTime = this._buffer?.duration ?? 3600
      const safeOffset = Math.min(offset, maxTime - 0.1)
      if (safeOffset < 0 || !Number.isFinite(safeOffset)) {return}
      await this._node.schedule({
        input: safeOffset,
        rate,
        semitones: 0,
        active: true
      })
      this._playing = true
      return
    }
    if (this._rawBuffer || this._buffer) {this._playFallback(offset, rate)}
  }

  /** Запланировать loop (native — без щелчков) */
  async scheduleLoop(start: number, end: number): Promise<void> {
    if (!this._node || !this._active) {return}
    await this._node.schedule({ loopStart: start, loopEnd: end })
  }

  /** Снять loop (M2, Корень B): возвращаем ноду к дефолту вендора loopStart=0, loopEnd=0.
   *  Подтверждено SignalsmithStretch.mjs:48-49 (дефолт) + :424-425 (loopLength<=0 → без wrap). */
  async scheduleLoopNone(): Promise<void> {
    if (!this._node || !this._active) {return}
    await this._node.schedule({ loopStart: 0, loopEnd: 0 })
  }

  /** Запланировать seek */
  async scheduleSeek(time: number): Promise<void> {
    this._lastOffset = time
    if (this._node && this._active) {
      // NEW-1-совместимо: на остановленном инстансе не шлём schedule. Вендор наследует
      // active=false из последнего сегмента (звука не будет), но это лишний round-trip.
      if (!this._playing) {return}
      // Вендор (SignalsmithStretch.mjs schedule) мержит obj поверх latestSegment:
      // { input } наследует active/rate/loop — rate при seek сохраняется.
      await this._node.schedule({ input: time })
      return
    }
    if (this._rawBuffer || this._buffer) {this._playFallback(time, this._lastRate)}
  }

  /** Стоп */
  stop(): void {
    this._playing = false
    if (!this._node) {return}
    try { void this._node.stop() } catch {}
    try { this._fallbackSource?.stop() } catch {}
    this._fallbackSource = null
  }

  /** 🧹 Очистить все буферы в WASM — вызывается при reset() для предотвращения утечки памяти между треками */
  async clearBuffers(): Promise<void> {
    this._playing = false
    if (!this._node) {return}
    try {
      // Без аргумента signalsmith очищает все буферы и сбрасывает audioBuffersStart/End в 0
      await this._node.dropBuffers()
      this._buffer = null
      this._rawBuffer = null
      if (import.meta.env.DEV) {console.log(`[StretchInstance:${this._id}] 🧹 Buffers cleared`)}
    } catch (e) {
      console.warn(`[StretchInstance:${this._id}] clearBuffers failed:`, e)
    }
    try { this._fallbackSource?.stop() } catch {}
    this._fallbackSource = null
  }

  /** 🔁 Реальный фолбэк: ворклет недоступен (WASM processor error на мобиле) —
   *  играем сырой AudioBuffer через AudioBufferSourceNode. БЕЗ тайм-стретча,
   *  но звук ЕСТЬ (в отличие от прежней вечной тишины). Деградированный режим. */
  private _playFallback(offset: number, rate: number): void {
    const buf = this._rawBuffer ?? this._buffer
    if (!buf) {return}
    try { this._fallbackSource?.stop() } catch {}
    const src = this._ctx.createBufferSource()
    src.buffer = buf
    src.playbackRate.value = rate
    src.connect(this._outputGain)   // = outputNode → stretchGain → chainA.mergeGain
    const safe = Math.max(0, Math.min(offset, buf.duration - 0.05))
    try {
      src.start(0, safe)
    } catch (e) {
      console.warn(`[StretchInstance:${this._id}] ⚠️ fallback start failed:`, e)
      return
    }
    this._fallbackSource = src
    this._playing = true
    console.warn(`[StretchInstance:${this._id}] 🔁 Fallback: raw playback (no time-stretch) — worklet unavailable`)
  }


  dispose(): void {
    this._playing = false
    this.stop()    // stop() больше не проверяет _active — disconnect и при крахе
    try { this._fallbackSource?.stop() } catch {}
    this._fallbackSource = null
    // #5: снять порт-листенер и onprocessorerror, иначе worklet держит замыкание/буферы
    try {
      const node = this._node
      if (node) {
        if (this._onPortMessage) {node.port.removeEventListener('message', this._onPortMessage)}
        node.onprocessorerror = null
      }
    } catch { /* ignore */ }
    this._onPortMessage = null
    this._onProcessorError = null
    try { this._node?.disconnect() } catch {}
    this._inputGain.disconnect()
    this._outputGain.disconnect()
    this._node = null
    this._buffer = null
    this._rawBuffer = null
  }
}
