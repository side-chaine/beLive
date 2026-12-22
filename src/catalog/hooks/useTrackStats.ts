/**
 * C2 P2: статистика выбранного трека для Track Card (owner-scoped).
 * Ошибки IDB → пустая статистика, карточка не падает.
 */
import { useCallback, useEffect, useState } from 'react';
import { getAllForOwner } from '../../services/practice-journal/queries';
import { trackStats } from '../../services/practice-journal/aggregate';
import type { TrackStats } from '../../services/practice-journal/aggregate';
import type { PassRecord, SessionRecord } from '../../services/practice-journal/types';
import { useUserProfileStore } from '../../stores/user-profile.store';
import { useBlocksStore } from '../../stores/blocks.store';

const EMPTY: TrackStats = { minutes: 0, runs: 0, lastAt: null, lastDay: null, blocksDone: null, blocksTotal: 0 };

/** События, после которых журнал уже дописан (или закрыт) — перечитываем в микротаске. */
const EVENTS = ['practice:ended', 'practice:completed-kept', 'practice:cancelled', 'rehearsal:recorded'];

export function useTrackStats(trackId: string | null): TrackStats | null {
  const ownerId = useUserProfileStore((s) => s.currentUser?.id ?? 'guest');
  const blocks = useBlocksStore((s) => s.blocks);
  const [stats, setStats] = useState<TrackStats | null>(null);

  const load = useCallback(async () => {
    if (trackId === null) {setStats(null); return;}
    try {
      const rows = await getAllForOwner(ownerId);
      const sessions = rows.filter((r): r is SessionRecord => r.kind === 'session');
      const passes = rows.filter((r): r is PassRecord => r.kind === 'pass');
      setStats(trackStats(sessions, passes, trackId, blocks));
    } catch {
      setStats(EMPTY);
    }
  }, [ownerId, trackId, blocks]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handler = () => {
      if (timer !== null) {clearTimeout(timer);}
      timer = setTimeout(() => { timer = null; void load(); }, 0);
    };
    for (const event of EVENTS) {document.addEventListener(event, handler);}
    return () => {
      for (const event of EVENTS) {document.removeEventListener(event, handler);}
      if (timer !== null) {clearTimeout(timer);}
    };
  }, [load]);

  return stats;
}
