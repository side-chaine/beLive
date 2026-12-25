// Единый источник тональности и настроек слоя «лад и контур» для компакта и Fullscreen.
import { useEffect, useMemo, useState } from 'react'
import { useTrackStore } from '../../stores/track.store'
import { useTrackInfoStore } from '../../stores/trackInfo.store'
import { useScaleLadderStore } from '../../stores/scaleLadder.store'
import { resolveKeyScale, type KeyScale, type ScaleLadderView } from './scale-ladder-layer'

export interface ScaleLadderHook {
  enabled: boolean
  toggle: () => void
  opts: ReturnType<typeof useScaleLadderStore.getState>['opts']
  setOpts: (patch: Partial<ReturnType<typeof useScaleLadderStore.getState>['opts']>) => void
  scale: KeyScale | null
  ladderView: ScaleLadderView | null
}

export function useScaleLadderView(): ScaleLadderHook {
  const enabled = useScaleLadderStore((s) => s.enabled)
  const toggle = useScaleLadderStore((s) => s.toggle)
  const opts = useScaleLadderStore((s) => s.opts)
  const setOpts = useScaleLadderStore((s) => s.setOpts)

  const trackIdStr = useTrackStore((s) => s.currentTrack?.id ?? null)
  const trackIdNum = trackIdStr !== null && trackIdStr !== '' ? Number(trackIdStr) : NaN
  const liveMeta = useTrackInfoStore((s) => (s.trackId !== null && s.trackId === trackIdNum ? s.meta : null))
  const [idbKey, setIdbKey] = useState<{ key: string | null; camelot: string | null } | null>(null)

  useEffect(() => {
    if (!Number.isFinite(trackIdNum)) {
      setIdbKey(null)
      return
    }
    let alive = true
    void import('../../services/idb.service')
      .then(({ getTrack }) => getTrack(trackIdNum))
      .then((rec) => {
        if (alive) {
          setIdbKey(rec?.trackMeta ? { key: rec.trackMeta.key, camelot: rec.trackMeta.camelot } : null)
        }
      })
      .catch(() => {
        if (alive) { setIdbKey(null) }
      })
    return () => { alive = false }
  }, [trackIdNum])

  const keySource = liveMeta ?? idbKey
  const scale = useMemo(() => resolveKeyScale(keySource), [keySource?.key, keySource?.camelot])
  const ladderView = useMemo<ScaleLadderView | null>(
    () => (enabled ? { enabled: true, scale, opts } : null),
    [enabled, scale, opts],
  )
  return {
    enabled,
    toggle,
    opts,
    setOpts,
    scale,
    ladderView,
  }
}
