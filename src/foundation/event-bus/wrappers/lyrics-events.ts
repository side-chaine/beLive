// ============================================================
// src/foundation/event-bus/wrappers/lyrics-events.ts
// CLASS: SIDE-EFFECT
// ORIGINAL: src/bridges/lyrics.bridge.ts (184 строк, ❄️ FROZEN)
//
// EventBus-wrapper с полной parity.
// Detector+writer из bridge.lines 83-159 портированы.
// scheduler ID: lyrics-events-line-detector, lyrics-events-line-writer
// (отличаются от bridge — clean teardown без race)
// ============================================================

import { eventBus } from '../event-bus'
import { EventBusChannel, Subscription } from '../types'
import { useLyricsStore } from '../../../stores/lyrics.store'
import { useMarkersStore } from '../../../stores/markers.store'
import { useWordSyncStore } from '../../../stores/wordSync.store'
import { getPlaybackVisualScheduler } from '../../../playback'
import type { PlaybackVisualFrameDetector, PlaybackVisualFrameWriter } from '../../../playback'

/** Effective line starts for the word-sync ready timebase (monotone, gaps filled). */
export function effectiveLineStarts(markers: any[], lineCount: number): number[] {
  const ws = useWordSyncStore.getState()
  const eff: Array<number | null> = new Array(lineCount).fill(null)
  for (let i = 0; i < lineCount; i++) {
    const t = ws.getLineStartTime(i)
    if (typeof t === 'number' && Number.isFinite(t)) {eff[i] = t}
  }
  // fallback: marker of this line
  for (const m of markers) {
    if (m.markerType === 'M2' || m.lineIndex < 0 || m.lineIndex >= lineCount) {continue}
    if (eff[m.lineIndex] == null && Number.isFinite(m.time)) {eff[m.lineIndex] = m.time}
  }
  // monotonicity + gap fill
  let prev = -Infinity
  for (let i = 0; i < lineCount; i++) {
    if (eff[i] == null) {eff[i] = prev === -Infinity ? 0 : prev}
    if ((eff[i] as number) <= prev) {eff[i] = prev + 1e-3}
    prev = eff[i] as number
  }
  return eff as number[]
}

export function initLyricsEvents(): () => void {
  const subs: Subscription[] = []

  // ── Scheduler integration (портировано из bridge.ts:83-159) ──
  const scheduler = getPlaybackVisualScheduler()
  let frameActiveLineIndex = -1
  let lastPublishedLineIndex = -1
  let rafSyncActive = false

  // TC-10.14 guard state (persistent across frames — parity с bridge.ts:19-20)
  let _guardLogged = false
  let _guardLastCount = 0

  // Detector: вычисляет active line из markers по current time
  const detector: PlaybackVisualFrameDetector = {
    id: 'lyrics-events-line-detector',
    detect(ctx) {
      const time = ctx.currentTime
      if (time === undefined || !rafSyncActive) {
        frameActiveLineIndex = -1
        return
      }
      // Портировано из bridge.ts:90-132
      const markers = useMarkersStore.getState().markers as any[]
      const lines = useLyricsStore.getState().lines
      if (!Array.isArray(markers) || !Array.isArray(lines)) {
        frameActiveLineIndex = -1
        return
      }

      // Word-sync ready: single timebase from effective line starts
      const ws = useWordSyncStore.getState()
      if (ws.status === 'ready' && ws.alignmentData?.lines?.length) {
        const eff = effectiveLineStarts(markers, lines.length)
        let best = -1
        for (let idx = 0; idx < lines.length; idx++) {if (eff[idx] <= time) {best = idx}}
        frameActiveLineIndex = best
        return
      }

      // TC-10.14 guard: игнорируем M2 маркеры и out-of-bounds
      let bestLineIndex = -1
      let bestTime = -Infinity
      let invalidCount = 0

      for (const m of markers) {
        // Skip ALL M2 markers (parity с bridge.ts:106)
        if (m.markerType === 'M2') {continue}
        // Skip out-of-bounds
        if (m.lineIndex < 0 || m.lineIndex >= lines.length) {
          invalidCount++
          continue
        }
        // Bridge parity: без break — проходим все маркеры
        if (m.time <= time && m.time > bestTime) {
          bestTime = m.time
          bestLineIndex = m.lineIndex
        }
      }

      // Throttled guard логирование (parity с bridge.ts:118-128)
      // GUARD-36 (30.08, фикс 007): кадр, где ВСЕ маркеры out-of-bounds — это гонка смены трека
      // (markers старого трека против lines нового, детектор читает сторы раздельно),
      // а НЕ «data migration needed». Лог Босса подтверждает: счёт = lines.length ПРЕДЫДУЩЕГО
      // трека (36/52/55 на каждом переходе). Кричащий CRITICAL на каждый переход — ложная
      // тревога; понижаем до тихого warn и не лочим _guardLogged на race-кадре.
      if (invalidCount > 5 && invalidCount >= markers.length && !_guardLogged) {
        // race-кадр смены трека: 100% маркеров мимо — данные в порядке, ждём track-loaded
        console.warn(`[GUARD] track-change race: ${invalidCount}/${markers.length} markers out of bounds — old markers vs new lines, skipping (no migration needed)`)
        _guardLastCount = invalidCount
      } else if (invalidCount > 5 && !_guardLogged) {
        console.error(`[GUARD] CRITICAL: ${invalidCount} markers out of bounds. Data migration needed.`)
        _guardLogged = true
        _guardLastCount = invalidCount
      } else if (invalidCount > 0 && invalidCount !== _guardLastCount && !_guardLogged) {
        console.warn(`[GUARD] Filtered ${invalidCount} invalid marker(s) — skipping in detection`)
        _guardLastCount = invalidCount
      }

      frameActiveLineIndex = bestLineIndex
    },
  }

  // Writer: публикует line changes в store и legacy
  const writer: PlaybackVisualFrameWriter = {
    id: 'lyrics-events-line-writer',
    write() {
      if (frameActiveLineIndex !== lastPublishedLineIndex && rafSyncActive) {
        lastPublishedLineIndex = frameActiveLineIndex
        useLyricsStore.setState({ activeLineIndex: frameActiveLineIndex })

        // Reverse dispatch к legacy (портировано из bridge.ts:145-153)
        const ld = (window as any).lyricsDisplay
        if (ld) {
          ld.currentLine = frameActiveLineIndex
        }
        document.dispatchEvent(new CustomEvent('active-line-changed', {
          detail: {
            lineIndex: frameActiveLineIndex,
            newLineIndex: frameActiveLineIndex,
          },
        }))
      }
    },
  }

  scheduler.registerDetector(detector)
  scheduler.registerWriter(writer)

  // ── Initial sync с 1000ms retry ──
  const syncLyricsFromLegacy = () => {
    const ld = (window as any).lyricsDisplay
    if (!ld || !Array.isArray(ld.lyrics)) {return}
    useLyricsStore.setState({ lines: [...ld.lyrics] })
  }
  syncLyricsFromLegacy()
  const retryTimer = setTimeout(syncLyricsFromLegacy, 1000)

  // ── EventBus подписки ──

  // active-line-changed (внешние, не от rAF)
  subs.push(eventBus.subscribe(EventBusChannel.Sync, 'active-line-changed', (payload) => {
    if (!rafSyncActive) {
      useLyricsStore.setState({ activeLineIndex: payload.lineIndex })
    }
    if (useLyricsStore.getState().lines.length === 0) {syncLyricsFromLegacy()}
  }))

  // lyrics-rendered
  subs.push(eventBus.subscribe(EventBusChannel.Sync, 'lyrics-rendered', () => {
    syncLyricsFromLegacy()
  }))

  // track-loaded + 50/250ms retry (legacy async population)
  subs.push(eventBus.subscribe(EventBusChannel.Audio, 'track-loaded', () => {
    syncLyricsFromLegacy()
    setTimeout(() => syncLyricsFromLegacy(), 50)
    setTimeout(() => syncLyricsFromLegacy(), 250)
  }))

  // mode-changed
  subs.push(eventBus.subscribe(EventBusChannel.UI, 'mode-changed', () => {
    setTimeout(() => syncLyricsFromLegacy(), 50)
  }))

  // before-track-change
  subs.push(eventBus.subscribe(EventBusChannel.Track, 'before-change', () => {
    rafSyncActive = false
    frameActiveLineIndex = -1
    lastPublishedLineIndex = -1
    useLyricsStore.setState({ lines: [], activeLineIndex: -1 })
    // NOTE: guard state НЕ сбрасывается — markers ещё от старого трека
    // (сброс на track-loaded когда markers уже валидны)
  }))

  // track-loaded + 50/250ms retry (legacy async population)
  subs.push(eventBus.subscribe(EventBusChannel.Audio, 'track-loaded', () => {
    syncLyricsFromLegacy()
    // Reset guard state — markers нового трека уже загружены
    _guardLogged = false
    _guardLastCount = 0
    setTimeout(() => syncLyricsFromLegacy(), 50)
    setTimeout(() => syncLyricsFromLegacy(), 250)
  }))

  // playback-state-changed (parity: обновляет rafSyncActive)
  subs.push(eventBus.subscribe(EventBusChannel.Audio, 'playback-state-changed', (p) => {
    rafSyncActive = p?.isPlaying ?? false
    if (!rafSyncActive) {
      frameActiveLineIndex = -1
      lastPublishedLineIndex = -1
    }
  }))

  // ── Cleanup ──
  return () => {
    clearTimeout(retryTimer)
    scheduler.unregister('lyrics-events-line-detector')
    scheduler.unregister('lyrics-events-line-writer')
    subs.forEach(s => s.unsubscribe())
  }
}
