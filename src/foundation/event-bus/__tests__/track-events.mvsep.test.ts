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

  it('P8: toTrackMeta заполняет hasVocals/hasLead/hasBacking/backSplitStatus', async () => {
    getAllTracks.mockResolvedValue([{
      id: 1, title: 'T',
      vocalsData: new ArrayBuffer(4),
      leadData: new ArrayBuffer(2),
      stemsData: { backing: { data: new ArrayBuffer(2), type: 'audio/mpeg' } },
      backSplit: { status: 'done', rmsBack: 0.01, createdAt: 'x', updatedAt: 'y' },
    }]);
    const off = initTrackEvents();
    await new Promise((r) => setTimeout(r, 0));

    expect(useTrackStore.getState().tracksMeta[0]).toMatchObject({
      hasVocals: true, hasLead: true, hasBacking: true, backSplitStatus: 'done',
    });
    off();
  });

  it('P8: без вокала/бэка поля false/null', async () => {
    getAllTracks.mockResolvedValue([{ id: 2, title: 'U' }]);
    const off = initTrackEvents();
    await new Promise((r) => setTimeout(r, 0));

    expect(useTrackStore.getState().tracksMeta[0]).toMatchObject({
      hasVocals: false, hasLead: false, hasBacking: false, backSplitStatus: null,
    });
    off();
  });

  it('C2.1: blockIds маппятся из blocksData (и [] без них)', async () => {
    getAllTracks.mockResolvedValue([
      { id: 1, title: 'T', blocksData: [{ id: 'b1' }, { id: 2 }, { id: 'b2' }] },
      { id: 2, title: 'U' },
    ]);
    const off = initTrackEvents();
    await new Promise((r) => setTimeout(r, 0));

    expect(useTrackStore.getState().tracksMeta[0]?.blockIds).toEqual(['b1', 'b2']);
    expect(useTrackStore.getState().tracksMeta[1]?.blockIds).toEqual([]);
    off();
  });
});
