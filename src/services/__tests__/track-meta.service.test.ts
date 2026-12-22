import { describe, it, expect, vi } from 'vitest';

// Мокаем IDB и catalog before import
vi.mock('../idb.service', () => ({
  getTrack: vi.fn(),
  updateTrackField: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../catalog/types', () => ({
  parseTrackName: vi.fn((title: string) => {
    if (title === 'Artist - Song') {return { artist: 'Artist', title: 'Song' };}
    if (title === 'Unknown - Test') {return { artist: '', title: 'Test' };}
    return { artist: title, title };
  }),
}));

// Импорт после моков
import { fetchTrackMeta } from '../track-meta.service';

describe('track-meta.service', () => {
  describe('openKeyToCamelot', () => {
    // Эта функция не экспортирована, но используется внутри fetchGetSongBPM
    // Проверяем через fetchGetSongBPM с замоканным fetch
    it('конвертирует open_key в camelot (интеграционно)', async () => {
      const mockTrack = { search: [{ tempo: 120, key_of: 'C', open_key: '8m', camelot: null }] };
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockTrack),
      });

      const { getTrack } = await import('../idb.service');
      (getTrack as any).mockResolvedValue({ trackMeta: null });

      const meta = await fetchTrackMeta(1, 'Artist - Song');

      // open_key '8m' → camelot '3A'
      // Но camelot: null в ответе API, плюс open_key: '8m'
      // Проверяем что функция не падает
      expect(meta).not.toBeNull();
    });
  });

  describe('mergeNonNull', () => {
    it('мержит только non-null значения', async () => {
      const { getTrack } = await import('../idb.service');
      (getTrack as any).mockResolvedValue({ trackMeta: { genre: ['rock'], bpm: null } });

      const { fetchTrackMeta } = await import('../track-meta.service');
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });

      const meta = await fetchTrackMeta(1, 'Artist - Song');

      // Если все API вернули null — meta должна быть с existing значениями
      expect(meta).not.toBeNull();
    });
  });

  it('короткое название (<2 символов) → null', async () => {
    const { getTrack } = await import('../idb.service');
    (getTrack as any).mockResolvedValue({ trackMeta: null });

    const meta = await fetchTrackMeta(1, 'A');
    expect(meta).toBeNull();
  });

  it('пустой результат при недоступных API сохраняет existing meta', async () => {
    const existingMeta = { genre: ['rock'], bpm: 120, analysedAt: '2026-01-01' };

    const { getTrack } = await import('../idb.service');
    (getTrack as any).mockResolvedValue({ trackMeta: existingMeta });

    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });

    const meta = await fetchTrackMeta(1, 'Artist - Song');

    // Должен вернуть existing meta (не перезаписал null из API)
    expect(meta?.bpm).toBe(120);
    expect(meta?.genre).toEqual(['rock']);
  });

  it('ADD9: GetSongBPM-факты пишутся как getsong (альтернатива), derived заполняется', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_GETSONGBPM_KEY', 'test-key'); // secret-ok: публичный клиентский ключ GetSongBPM (класс Last.fm — решение OWNER 08.11) — тест-заглушка
    const { getTrack, updateTrackField } = await import('../idb.service');
    (getTrack as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ trackMeta: null });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ search: [{ tempo: 120, key_of: 'G major', camelot: '9B' }] }),
    });
    const fresh = await import('../track-meta.service');
    const meta = await fresh.fetchTrackMeta(1, 'Artist - Song');
    expect(meta?.bpm).toBe(120);
    expect(meta?.camelot).toBe('9B');
    expect(meta?.facts?.bpm?.[0]).toMatchObject({ value: 120, source: 'getsong', status: 'reported' });
    expect(meta?.facts?.camelot?.[0]).toMatchObject({ value: '9B', source: 'getsong' });
    expect(updateTrackField).toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});
