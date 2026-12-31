import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AutoMixController } from '../AutoMixController';

function makeRouter() {
  const gain = {
    value: 1,
    cancelScheduledValues: vi.fn(),
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  };
  return { programInput: { context: { currentTime: 5 } }, vocalHallInput: { gain } } as unknown as Record<string, any>;
}

describe('AutoMixController · preChorus legacy fallback + strict zero', () => {
  let controller: AutoMixController;
  let router: any;

  beforeEach(() => {
    router = makeRouter();
    controller = new AutoMixController(router);
    (window as unknown as Record<string, any>).lyricsDisplay = { textBlocks: [{ lineIndices: [0, 1, 2], type: 'prechorus' }] };
  });
  afterEach(() => {
    delete (window as unknown as Record<string, any>).lyricsDisplay;
    vi.restoreAllMocks();
  });

  it('legacy "prechorus" матчит конфиг preChorus и рамит к его уровню (было: промах → 0)', () => {
    controller.setConfig('preChorus', true, 0.42);
    controller.applyForLine(1);
    expect(router.vocalHallInput.gain.setTargetAtTime).toHaveBeenCalledWith(0.42, 5, 0.015);
  });

  it('legacy "pre-chorus" тоже маппится в preChorus', () => {
    (window as unknown as Record<string, any>).lyricsDisplay = { textBlocks: [{ lineIndices: [0], type: 'pre-chorus' }] };
    controller.setConfig('preChorus', true, 0.33);
    controller.applyForLine(0);
    expect(router.vocalHallInput.gain.setTargetAtTime).toHaveBeenCalledWith(0.33, 5, 0.015);
  });

  it('resolver приоритетнее legacy; "verse 1" не матчится exact-match → strict zero', () => {
    controller.setBlockResolver((li) => (li === 0 ? 'preChorus' : li === 1 ? 'verse 1' : null));
    controller.setConfig('preChorus', true, 0.5);
    controller.applyForLine(0);
    expect(router.vocalHallInput.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.5, 5, 0.015);
    controller.applyForLine(1);
    expect(router.vocalHallInput.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 5, 0.015);
  });

  it('ни один блок не включён → vocal gain не трогаем', () => {
    controller.applyForLine(1);
    expect(router.vocalHallInput.gain.setTargetAtTime).not.toHaveBeenCalled();
  });
});
