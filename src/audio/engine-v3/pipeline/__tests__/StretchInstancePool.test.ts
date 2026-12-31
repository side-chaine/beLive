import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StretchInstancePool, MAX_STRETCH_INSTANCES } from '../StretchInstancePool';

vi.mock('../StretchInstance', () => {
  const makeGain = () => ({
    gain: { value: 1, setValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), linearRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });
  return {
    StretchInstance: class {
      isActive = true
      stemId: string | null = null
      start = vi.fn(async () => {})
      seek = vi.fn(async () => {})
      stop = vi.fn()
      init = vi.fn(async () => {})
      scheduleRate = vi.fn(async () => {})
      scheduleLoop = vi.fn(async () => {})
      scheduleLoopNone = vi.fn(async () => {})
      loadBuffer = vi.fn(async () => {})
      chunkedLoad = vi.fn(async () => {})
      clearBuffers = vi.fn(async () => {})
      dispose = vi.fn()
      outputNode = makeGain()
    },
  };
});

function makeCtx(): AudioContext {
  return { createGain: vi.fn() } as unknown as AudioContext;
}

describe('StretchInstancePool · C-0001 lock + eviction', () => {
  let pool: StretchInstancePool;

  beforeEach(async () => {
    pool = new StretchInstancePool(makeCtx());
    await pool.initAll();
  });

  it('fills 7 slots, evicts lowest priority for higher priority stem', async () => {
    const low = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    for (const id of low) {
      const inst = await pool.ensureSlot(id);
      expect(inst).not.toBeNull();
    }
    expect(pool.assignedStems).toHaveLength(MAX_STRETCH_INSTANCES);
    const vocals = await pool.ensureSlot('vocals');
    expect(vocals).not.toBeNull();
    expect(pool.assignedStems).toContain('vocals');
    expect(pool.assignedStems.filter((id) => low.includes(id))).toHaveLength(MAX_STRETCH_INSTANCES - 1);
  });

  it('concurrent ensureSlot during clearing does not double-assign the same slot (C-0001)', async () => {
    const low = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    for (const id of low) {await pool.ensureSlot(id);}

    // Первый clearBuffers «зависает» — окно гонки clearing
    let releaseFirst!: () => void;
    const gate = new Promise<void>((r) => { releaseFirst = r; });
    let firstClearing = true;
    for (let slot = 0; slot < MAX_STRETCH_INSTANCES; slot++) {
      const inst = (pool as unknown as Record<string, any>)._instances.get(slot);
      const orig = inst.clearBuffers;
      inst.clearBuffers = vi.fn(async () => {
        if (firstClearing) {
          firstClearing = false;
          await gate;
        }
        return orig();
      });
    }

    const p1 = pool.ensureSlot('vocals');
    const p2 = pool.ensureSlot('bass');
    await Promise.resolve();
    await Promise.resolve();
    releaseFirst();
    const [i1, i2] = await Promise.all([p1, p2]);
    expect(i1).not.toBeNull();
    expect(i2).not.toBeNull();
    expect(i1).not.toBe(i2);
    expect(pool.assignedStems).toContain('vocals');
    expect(pool.assignedStems).toContain('bass');
    expect(pool.assignedStems).toHaveLength(MAX_STRETCH_INSTANCES);
  });

  it('eviction candidate never picks a slot in clearing state', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {pool.assign(id);}
    (pool as unknown as Record<string, any>)._slotStates.set(0, 'clearing');
    const candidate = (pool as unknown as Record<string, any>)._findEvictionCandidate('vocals');
    expect(candidate).not.toBe(0);
  });
});
