/**
 * A1d — автовыбор версии LRC не уезжает на другой монтаж.
 *
 * «The Unforgiven II»: двадцать версий, девятнадцать начинаются на 0:37,
 * одна — на 0:42. Приложение выбрало именно её, и весь текст встал на 4–5 с
 * позже вокала. Штраф за отрыв от общего первого таймкода возвращает выбор
 * к тому монтажу, который совпадает с большинством.
 */

import { describe, expect, it, vi, afterEach } from 'vitest';
import { fetchLrcVersions } from '../auto-lyrics.service';

const lrc = (firstSec: number, lines = 20) =>
  Array.from({ length: lines }, (_, i) => {
    const t = firstSec + i * 3;
    const mm = String(Math.floor(t / 60)).padStart(2, '0');
    const ss = String(Math.floor(t % 60)).padStart(2, '0');
    return `[${mm}:${ss}.00] строка ${i + 1}`;
  }).join('\n');

const version = (id: number, firstSec: number) => ({
  id,
  artistName: 'Metallica',
  trackName: 'The Unforgiven II',
  duration: 396,
  instrumental: false,
  syncedLyrics: lrc(firstSec),
});

const stub = (results: unknown[]) =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => results })));

afterEach(() => vi.unstubAllGlobals());

describe('fetchLrcVersions · согласие версий', () => {
  it('версия с другим интро не выбирается первой', async () => {
    stub([version(552432, 42.29), version(7981358, 37.45), version(3926501, 37.64)]);

    const versions = await fetchLrcVersions('Metallica', 'The Unforgiven II', 396);

    expect(versions.length).toBe(3);
    expect(versions[0].id).not.toBe(552432);
    expect(versions[0].id).toBe(7981358);
  });

  it('единственная версия не штрафуется — сравнивать не с чем', async () => {
    stub([version(552432, 42.29)]);

    const versions = await fetchLrcVersions('Metallica', 'The Unforgiven II', 396);

    expect(versions).toHaveLength(1);
    expect(versions[0].id).toBe(552432);
  });

  it('две версии рядом друг с другом — обе годятся, порядок по длительности', async () => {
    stub([version(2, 37.64), version(1, 37.45)]);

    const versions = await fetchLrcVersions('Metallica', 'The Unforgiven II', 396);

    expect(versions).toHaveLength(2);
    expect(versions[0].id).toBe(2);
  });
});
