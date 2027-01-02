import { describe, it, expect } from 'vitest';
import { decideLoopClick, decideLoopSeek, type LoopClickContext } from '../loopClickPolicy';

const base: LoopClickContext = {
  isLooping: true,
  loopBlockIds: ['chorus1'],
  loopSubBlockKeys: ['chorus1:0'],
  loopStartTime: 40,
  loopEndTime: 60,
};

describe('decideLoopClick · клик по блокам при активной петле', () => {
  it('петля не активна → обычный seek', () => {
    const r = decideLoopClick({ ...base, isLooping: false }, { blockId: 'verse1', time: 10 });
    expect(r).toEqual({ action: 'seek', time: 10 });
  });

  it('клик по блоку ВНЕ петли → blink (петля не меняется, плейхед не двигается)', () => {
    const r = decideLoopClick(base, { blockId: 'verse1', time: 10 });
    expect(r).toEqual({ action: 'blink' });
  });

  it('клик по блоку В петле → seek к его старту (петля остаётся прежней)', () => {
    const r = decideLoopClick(base, { blockId: 'chorus1', time: 45 });
    expect(r).toEqual({ action: 'seek', time: 45 });
  });

  it('мультиблочная петля: клик по любому блоку внутри → seek, без сужения петли', () => {
    const multi: LoopClickContext = {
      isLooping: true,
      loopBlockIds: ['chorus1', 'verse2'],
      loopSubBlockKeys: ['chorus1:0', 'verse2:0'],
      loopStartTime: 40,
      loopEndTime: 90,
    };
    expect(decideLoopClick(multi, { blockId: 'verse2', time: 70 })).toEqual({ action: 'seek', time: 70 });
    expect(decideLoopClick(multi, { blockId: 'bridge', time: 120 })).toEqual({ action: 'blink' });
  });

  it('частичный блок: время старта блока раньше loopStartTime → seek зажимается к loopStartTime', () => {
    const r = decideLoopClick(base, { blockId: 'chorus1', time: 35 });
    expect(r).toEqual({ action: 'seek', time: 40 });
  });

  it('суб-блоки: клик по суб-блоку в петле → seek; по суб-блоку вне петли → blink', () => {
    const ctx: LoopClickContext = {
      isLooping: true,
      loopBlockIds: ['chorus1'],
      loopSubBlockKeys: ['chorus1:1'],
      loopStartTime: 45,
      loopEndTime: 60,
    };
    expect(decideLoopClick(ctx, { blockId: 'chorus1', subIndex: 1, time: 48 })).toEqual({ action: 'seek', time: 48 });
    expect(decideLoopClick(ctx, { blockId: 'chorus1', subIndex: 0, time: 41 })).toEqual({ action: 'blink' });
  });

  it('raw-loop с canvas (ключи пустые) — внутри по времени → seek, вне → blink', () => {
    const raw: LoopClickContext = {
      isLooping: true,
      loopBlockIds: [],
      loopSubBlockKeys: [],
      loopStartTime: 40,
      loopEndTime: 60,
    };
    expect(decideLoopClick(raw, { blockId: 'x', time: 50 })).toEqual({ action: 'seek', time: 50 });
    expect(decideLoopClick(raw, { blockId: 'y', time: 70 })).toEqual({ action: 'blink' });
  });
});


describe('decideLoopSeek · полоса прогресс-бара при активной петле', () => {
  it('петля не активна → обычный seek в любую точку', () => {
    expect(decideLoopSeek({ ...base, isLooping: false }, 10)).toEqual({ action: 'seek', time: 10 });
  });

  it('клик ВНЕ [loopStart, loopEnd) → blink (плейхед не двигаем, блок не разбиваем)', () => {
    expect(decideLoopSeek(base, 10)).toEqual({ action: 'blink' });
    expect(decideLoopSeek(base, 95)).toEqual({ action: 'blink' });
    expect(decideLoopSeek(base, 60)).toEqual({ action: 'blink' }); // right-exclusive
  });

  it('клик ВНУТРИ лупа → seek ровно в эту точку', () => {
    expect(decideLoopSeek(base, 40)).toEqual({ action: 'seek', time: 40 });
    expect(decideLoopSeek(base, 50)).toEqual({ action: 'seek', time: 50 });
    expect(decideLoopSeek(base, 59.9)).toEqual({ action: 'seek', time: 59.9 });
  });

  it('нет границ времени (raw без тайминга) → обычный seek', () => {
    expect(decideLoopSeek({ ...base, loopStartTime: null, loopEndTime: null }, 10)).toEqual({ action: 'seek', time: 10 });
  });
});

  it("клик у самой правой кромки лупа → clamp на end-0.05 (не мгновенный wrap)", () => {
    expect(decideLoopSeek(base, 59.99)).toEqual({ action: "seek", time: 59.95 });
  });
