// ============================================================
// src/audio/engine-v3/monitor/MonitorEngine.ts
// Permanent Facade — window.monitorMix replacement (TC-2C-2)
//
// Permanent Facade (НЕ per-track swap): window.monitorMix = MonitorEngine
// один раз на boot, навсегда. V2/V3 — внутренний режим, не объекты.
//
// Legacy: window.MonitorMix класс (monitor-mix.js:1214) — если он загрузился
// до нас, усыновляем как V2-делегат. Если после — его guard
// (!window.monitorMix) не даст перезатереть нас.
// ============================================================

import { MonitorRouter } from './MonitorRouter'
import { PulseCalibrator } from './PulseCalibrator'
import { AutoMixController, type BlockType } from './AutoMixController'
import { DeviceManager } from './DeviceManager'

export type BackendMode = 'v2' | 'v3'

export interface MonitorEngineState {
  enabled: boolean; delayMs: number; includeMusic: boolean
  musicLevel: number; outputDeviceId: string; mainDeviceId: string
  routeMainEnabled: boolean; compensateOn: 'monitor' | 'main'
  vocalToMain: boolean; vocalHallLevel: number; devices: MediaDeviceInfo[]
}

export class MonitorEngine {
  private _mode: BackendMode = 'v2'
  private _legacy: any = null
  private _router: MonitorRouter | null = null
  private _calibrator: PulseCalibrator | null = null
  private _autoMix: AutoMixController | null = null
  private _deviceManager: DeviceManager | null = null
  private _ctx: AudioContext | null = null
  private _state: MonitorEngineState = {
    enabled: false, delayMs: 120, includeMusic: false,
    musicLevel: 0.15, outputDeviceId: '', mainDeviceId: '',
    routeMainEnabled: false, compensateOn: 'monitor',
    vocalToMain: false, vocalHallLevel: 0.2, devices: [],
  }

  constructor() {
    // Усыновляем/замещаем window.monitorMix
    const existing = (window as any).monitorMix
    if (existing && existing.constructor?.name !== 'MonitorEngine') {
      this._legacy = existing
    }
    (window as any).monitorMix = this
    if ((window as any).app) (window as any).app.monitorMix = this

    // Перенос state из legacy
    if (this._legacy) {
      this._state.enabled = this._legacy.enabled ?? false
      this._state.delayMs = this._legacy.delayMs ?? 120
      this._state.musicLevel = this._legacy.musicLevel ?? 0.15
      // ... при необходимости больше полей
    }
  }

  /** Подключить Router + контроллеры (вызывается из bootAether после создания Router) */
  setBackend(router: MonitorRouter, ctx: AudioContext, deviceManager?: DeviceManager): void {
    // #7: идемпотентность — снимаем прежние AutoMix-подписку и таймер PulseCalibrator
    this._teardownControllers()
    if (this._deviceManager && this._deviceManager !== deviceManager) {
      this._deviceManager.onLocalRouteChange = undefined
    }
    this._ctx = ctx
    this._router = router
    this._deviceManager = deviceManager ?? null
    if (deviceManager) {
      deviceManager.onLocalRouteChange = (live: boolean) => { try { router.setLocalTapEnabled(!live) } catch {} }
    }
    this._calibrator = new PulseCalibrator(router, ctx)
    this._autoMix = new AutoMixController(router)
    this._autoMix.start()
  }

  /** #7: остановить контроллеры (EventBus-подписка AutoMix, lookahead-таймер калибратора) */
  private _teardownControllers(): void {
    try { this._autoMix?.stop() } catch { /* ignore */ }
    try { this._calibrator?.endPulseCalibration() } catch { /* ignore */ }
    this._autoMix = null
    this._calibrator = null
  }

  /** #7: полный teardown фасада (повторный boot/тесты/HMR) */
  dispose(): void {
    this._teardownControllers()
    if (this._deviceManager) {
      this._deviceManager.onLocalRouteChange = undefined
    }
    this._deviceManager = null
    this._router = null
    this._ctx = null
    this._state.enabled = false
    this._dispatch('monitor-state-changed')
  }

  setBackendMode(mode: BackendMode): void {
    this._mode = mode
  }

  // ── 11 property getters (контракт monitor-events.ts) ──
  get enabled(): boolean { return this._state.enabled }
  get delayMs(): number { return this._state.delayMs }
  get includeMusic(): boolean { return this._state.includeMusic }
  get musicLevel(): number { return this._state.musicLevel }
  get outputDeviceId(): string { return this._state.outputDeviceId }
  get mainDeviceId(): string { return this._state.mainDeviceId }
  get routeMainEnabled(): boolean { return this._state.routeMainEnabled }
  get compensateOn(): 'monitor' | 'main' { return this._state.compensateOn }
  get vocalToMain(): boolean { return this._state.vocalToMain }
  get vocalHallLevel(): number { return this._state.vocalHallLevel }
  get devices(): MediaDeviceInfo[] { return this._state.devices }

  getState(): MonitorEngineState { return { ...this._state } }

  // ── 34+ методов (делегация V2/V3) ──

  private _dispatch(event: string): void {
    document.dispatchEvent(new CustomEvent(event, { detail: this.getState() }))
  }

  async enable(opts?: any): Promise<void> {
    if (this._mode === 'v3' && this._router) {
      if (this._ctx && this._ctx.state === 'closed') {
        console.warn('[MonitorEngine] ctx closed — abort enable')
        this._dispatch('monitor-state-changed')
        return
      }
      try { this._legacy?.disable?.() } catch {}
      this._router.setRouteMain(true)
      if (this._ctx && this._ctx.state !== 'running') {
        void this._ctx.resume().catch((e) => console.warn('[MonitorEngine] ctx.resume() failed', e))
      }
      try {
        const mainSink = await this._deviceManager?.ensureMainPlaying()
        if (mainSink) this._state.mainDeviceId = mainSink
      } catch (e) { console.warn('[MonitorEngine] ensureMainPlaying failed', e) }
      try {
        const monSink = await this._deviceManager?.ensureMonitorPlaying()
        if (monSink) this._state.outputDeviceId = monSink
      } catch (e) { console.warn('[MonitorEngine] ensureMonitorPlaying failed', e) }
      this._state.enabled = true
    } else if (this._legacy) {
      await this._legacy.enable?.(opts)
      this._state.enabled = true
    }
    this._dispatch('monitor-state-changed')
  }

  disable(): void {
    if (this._mode === 'v3' && this._router) {
      this._router.setRouteMain(false)
      this._state.enabled = false
    } else if (this._legacy) {
      this._legacy.disable?.()
      this._state.enabled = false
    }
    this._dispatch('monitor-state-changed')
  }

  setRouteMain(on: boolean): void {
    if (this._mode === 'v3' && this._router) this._router.setRouteMain(on)
    else this._legacy?.setRouteMain?.(on)
    this._state.routeMainEnabled = on
    this._dispatch('monitor-route-changed')
  }

  setDelayMs(ms: number): void {
    if (this._mode === 'v3' && this._router) this._router.setDelayMs(ms)
    else this._legacy?.setDelayMs?.(ms)
    this._state.delayMs = ms
    this._dispatch('monitor-state-changed')
  }

  setCompensateTarget(t: 'monitor' | 'main'): void {
    if (this._mode === 'v3' && this._router) this._router.setCompensateTarget(t)
    else this._legacy?.setCompensateTarget?.(t)
    this._state.compensateOn = t
    this._dispatch('monitor-route-changed')
  }

  setIncludeMusic(on: boolean): void {
    if (this._mode === 'v3' && this._router) this._router.setMusicLevel(on ? this._state.musicLevel : 0)
    else this._legacy?.setIncludeMusic?.(on)
    this._state.includeMusic = on
    this._dispatch('monitor-state-changed')
  }

  setMusicLevel(v: number): void {
    if (this._mode === 'v3' && this._router) this._router.setMusicLevel(v)
    else this._legacy?.setMusicLevel?.(v)
    this._state.musicLevel = v
    if (this._state.includeMusic) this._dispatch('monitor-state-changed')
  }

  setVocalToMain(on: boolean): void {
    if (this._mode === 'v3' && this._router) this._router.setVocalToMain(on)
    else this._legacy?.setVocalToMain?.(on)
    this._state.vocalToMain = on
    this._dispatch('monitor-route-changed')
  }

  setVocalHallLevel(v: number): void {
    if (this._mode === 'v3' && this._router) this._router.setVocalHallLevel(v)
    else this._legacy?.setVocalHallLevel?.(v)
    this._state.vocalHallLevel = v
  }

  /** V3: обновить AutoMix-конфиг блока без потери on/level (R10: конфиг живёт в контроллере) */
  private _setAutoMixConfig(block: BlockType, on?: boolean, level?: number): void {
    if (this._mode !== 'v3' || !this._autoMix) return
    const cur = this._autoMix.getConfig(block)
    this._autoMix.setConfig(block, on ?? cur?.on ?? false, level ?? cur?.level ?? 0.3)
  }

  async setOutputDevice(deviceId: string): Promise<boolean> {
    if (this._mode === 'v3' && this._deviceManager) {
      const ok = await this._deviceManager.setOutputDevice(deviceId, 'monitor')
      if (ok) { this._state.outputDeviceId = deviceId; this._dispatch('monitor-state-changed') }
      return ok
    }
    return (await this._legacy?.setOutputDevice?.(deviceId)) ?? false
  }

  async setMainOutputDevice(deviceId: string): Promise<boolean> {
    if (this._mode === 'v3' && this._deviceManager) {
      const ok = await this._deviceManager.setOutputDevice(deviceId, 'main')
      if (ok) { this._state.mainDeviceId = deviceId; this._dispatch('monitor-state-changed') }
      return ok
    }
    return (await this._legacy?.setMainOutputDevice?.(deviceId)) ?? false
  }

  // AutoMix config
  setAutoVerse(on: boolean): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('verse', on); return }
    this._legacy?.setAutoVerse?.(on)
  }
  setAutoVerseLevel(v: number): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('verse', undefined, v); return }
    this._legacy?.setAutoVerseLevel?.(v)
  }
  setAutoChorus(on: boolean): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('chorus', on); return }
    this._legacy?.setAutoChorus?.(on)
  }
  setAutoChorusLevel(v: number): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('chorus', undefined, v); return }
    this._legacy?.setAutoChorusLevel?.(v)
  }
  setAutoBridge(on: boolean): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('bridge', on); return }
    this._legacy?.setAutoBridge?.(on)
  }
  setAutoBridgeLevel(v: number): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('bridge', undefined, v); return }
    this._legacy?.setAutoBridgeLevel?.(v)
  }
  setAutoIntro(on: boolean): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('intro', on); return }
    this._legacy?.setAutoIntro?.(on)
  }
  setAutoIntroLevel(v: number): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('intro', undefined, v); return }
    this._legacy?.setAutoIntroLevel?.(v)
  }
  setAutoPreChorus(on: boolean): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('preChorus', on); return }
    this._legacy?.setAutoPreChorus?.(on)
  }
  setAutoPreChorusLevel(v: number): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('preChorus', undefined, v); return }
    this._legacy?.setAutoPreChorusLevel?.(v)
  }
  setAutoOutro(on: boolean): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('outro', on); return }
    this._legacy?.setAutoOutro?.(on)
  }
  setAutoOutroLevel(v: number): void {
    if (this._mode === 'v3' && this._autoMix) { this._setAutoMixConfig('outro', undefined, v); return }
    this._legacy?.setAutoOutroLevel?.(v)
  }

  setLineUpSource(s: 'pulse' | 'voc'): void { this._legacy?.setLineUpSource?.(s) }
  setHallVolume(v: number): void { if (this._router) this._router.setHallVolume(v) }
  setMonitorVolume(v: number): void { if (this._router) this._router.setMonitorVolume(v) }

  previewDelayMs(ms: number): void {
    if (this._mode === 'v3' && this._calibrator) { this._calibrator.previewDelayMs(ms); return }
    this._legacy?.previewDelayMs?.(ms)
  }
  beginPulseCalibration(d: number, i: number): void {
    if (this._mode === 'v3' && this._calibrator) { this._calibrator.beginPulseCalibration(d, i); return }
    this._legacy?.beginPulseCalibration?.(d, i)
  }
  endPulseCalibration(): void {
    if (this._mode === 'v3' && this._calibrator) { this._calibrator.endPulseCalibration(); return }
    this._legacy?.endPulseCalibration?.()
  }
  stopSyncSequence(): void {
    if (this._mode === 'v3' && this._calibrator) { this._calibrator.stopSyncSequence(); return }
    this._legacy?.stopSyncSequence?.()
  }
  async testPulse(): Promise<void> {
    if (this._mode === 'v3' && this._calibrator) return this._calibrator.testPulse()
    return this._legacy?.testPulse?.()
  }
  async listOutputs(): Promise<MediaDeviceInfo[]> {
    if (this._mode === 'v3' && this._deviceManager) {
      const devices = await this._deviceManager.listOutputs()
      this._state.devices = devices
      return devices
    }
    return this._legacy?.listOutputs?.() ?? []
  }

  /** Принять состояние от legacy-микшера (зарезервировано: единственный вызывающий удалён в W3, кандидат W4/W5). */
  adoptState(legacy: any): void {
    if (!legacy) return
    this._state.enabled = legacy.enabled ?? false
    this._state.delayMs = legacy.delayMs ?? 120
    this._state.includeMusic = legacy.includeMusic ?? false
    this._state.musicLevel = legacy.musicLevel ?? 0.15
    this._state.outputDeviceId = legacy.outputDeviceId ?? ''
    this._state.mainDeviceId = legacy.mainDeviceId ?? ''
    this._state.routeMainEnabled = legacy.routeMainEnabled ?? false
    this._state.compensateOn = legacy.compensateOn ?? 'monitor'
    this._state.vocalToMain = legacy.vocalToMain ?? false
    this._state.vocalHallLevel = legacy.vocalHallLevel ?? 0.2
  }
}
