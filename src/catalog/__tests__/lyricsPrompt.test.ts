import { describe, it, expect, beforeEach, vi } from 'vitest';
import { wasLyricsPrompted, markLyricsPrompted } from '../lyricsPrompt';

describe('lyricsPrompt guard (P2)', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('wasLyricsPrompted до mark → false, после markLyricsPrompted → true', () => {
    expect(wasLyricsPrompted(91001)).toBe(false);
    markLyricsPrompted(91001);
    expect(wasLyricsPrompted(91001)).toBe(true);
  });

  it('изоляция: mark одного трека не отмечает другой', () => {
    markLyricsPrompted(91002);
    expect(wasLyricsPrompted(91003)).toBe(false);
  });

  it('живучесть в sessionStorage после resetModules', async () => {
    markLyricsPrompted(91004);
    vi.resetModules();
    const m = await import('../lyricsPrompt');
    expect(m.wasLyricsPrompted(91004)).toBe(true);
  });
});
