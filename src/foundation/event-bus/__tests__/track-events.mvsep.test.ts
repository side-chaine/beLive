/**
 * §7.4 P3: mvsepStatus доезжает из IDB в tracksMeta (индикатор «обработка…»).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const getAllTracks = vi.fn();
vi.mock('../../../services/idb.service', () => ({
  getAllTracks: () => getAllTracks(),
}));

import { initTrackEvents } from '../wrappers/track-events';
import { useTrackStore } from '../../../stores/track.store';

describe('track-events · mvsepStatus в tracksMeta (P3)', () => {
  beforeEach(() => {
    getAllTracks.mockReset();
    useTrackStore.setState({ tracksMeta: [], currentTrack: null, currentTrackIndex: -1 });
  });

  it('mvsepStatus трека попадает в tracksMeta', async () => {
    getAllTracks.mockResolvedValue([{ id: 1, title: 'T', mvsepStatus: 'processing' }]);
    const off = initTrackEvents();
    await new Promise((r) => setTimeout(r, 0));

    expect(useTrackStore.getState().tracksMeta[0]?.mvsepStatus).toBe('processing');
    off();
  });
});
