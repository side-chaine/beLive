import { describe, expect, it, vi } from 'vitest';
import {
  buildAlignedLines,
  fetchLrclibWordAlignment,
  parseLyricsfile,
} from '../lrclib-word-alignment.service';

describe('parseLyricsfile', () => {
  it('maps start_ms/end_ms onto start/end for lines and words', () => {
    const yaml = [
      '- text: Memories consume',
      '  start_ms: 20680',
      '  end_ms: 22016',
      '  words:',
      "  - text: 'Memories '",
      '    start_ms: 20680',
      '  - text: consume',
      '    start_ms: 21291',
    ].join('\n');

    const [parsed] = parseLyricsfile(yaml);
    expect(parsed.start).toBe(20.68);
    expect(parsed.end).toBe(22.016);
    expect(parsed.words.map((w) => w.start)).toEqual([20.68, 21.291]);
    expect(parsed.words[0].end).toBe(21.291);
    expect(parsed.words[1].end).toBe(22.016);
  });

  it('returns nothing when lrclib has no word timings', () => {
    const yaml = [
      '  - text: I am tired',
      '    words: []',
      '    start_ms: 1000',
      '    end_ms: 2000',
    ].join('\n');

    expect(parseLyricsfile(yaml)).toEqual([]);
  });
});

describe('buildAlignedLines', () => {
  it('maps merged lrclib lines onto split display lines by text', () => {
    const yamlLine = (text: string, start: number, count: number) => {
      const rows = [`- text: ${text}`, `  start_ms: ${start}`, `  end_ms: ${start + count * 100}`, '  words:'];
      for (let w = 0; w < count; w += 1) {
        rows.push(`  - text: 'w${w}'`, `    start_ms: ${start + w * 100}`);
      }
      return rows.join('\n');
    };
    const parsed = parseLyricsfile([
      yamlLine('A face that laughs every time I fall (and watches everything)', 39860, 11),
      yamlLine("So I know that when it's time to sink or swim", 42610, 11),
    ].join('\n'));
    const display = [
      'A face that laughs every time I fall',
      '(And watches everything)',
      "So I know that when it's time to sink or swim",
    ].join('\n');

    const lines = buildAlignedLines(parsed, display, (t) => t);

    expect(lines.map((l) => l.rawLineIndex)).toEqual([0, 1, 2]);
    expect(lines.map((l) => l.text)).toEqual(display.split('\n'));
    expect(lines.map((l) => l.words.length)).toEqual([8, 3, 11]);
    expect(lines[0].words[0].start).toBeCloseTo(39.86, 3);
    expect(lines[1].words[0].start).toBeCloseTo(40.66, 3);
    expect(lines[2].words[0].start).toBeCloseTo(42.61, 3);
    expect(new Set(lines.flatMap((l) => l.words.map((w) => w.id))).size).toBe(22);
  });
});

// HF 1.2.2 — Unicode (Cyrillic) support + fallback guard
describe('SyncWord 1.2.2 — Unicode textTokens', () => {
  const cyrYaml = [
    '- text: Я искала тебя годами долгими',
    '  start_ms: 20100',
    '  end_ms: 22500',
    '  words:',
    "  - text: 'Я'",
    '    start_ms: 20100',
    "  - text: 'искала'",
    '    start_ms: 20300',
    "  - text: 'тебя'",
    '    start_ms: 20800',
    "  - text: 'годами'",
    '    start_ms: 21400',
    "  - text: 'долгими'",
    '    start_ms: 21900',
    '- text: В лабиринте снов моих',
    '  start_ms: 23000',
    '  end_ms: 24800',
    '  words:',
    "  - text: 'В'",
    '    start_ms: 23000',
    "  - text: 'лабиринте'",
    '    start_ms: 23100',
    "  - text: 'снов'",
    '    start_ms: 23900',
    "  - text: 'моих'",
    '    start_ms: 24300',
  ].join('\n');
  const cyrDisplay = 'Я искала тебя годами долгими\nВ лабиринте снов моих';

  it('1. Cyrillic identical lines: DP maps every pair, words carry timings', () => {
    const parsed = parseLyricsfile(cyrYaml);
    expect(parsed.length).toBe(2);

    const lines = buildAlignedLines(parsed, cyrDisplay, (t) => t);
    expect(lines.map((l) => l.rawLineIndex)).toEqual([0, 1]);
    expect(lines.map((l) => l.text)).toEqual(cyrDisplay.split('\n'));
    expect(lines.map((l) => l.words.length)).toEqual([5, 4]);
    expect(lines[0].words[0].text).toBe('Я');
    expect(lines[0].words[0].start).toBeCloseTo(20.1, 3);
    expect(lines[1].words[0].start).toBeCloseTo(23.0, 3);
  });

  it('2. fetchLrclibWordAlignment with Cyrillic lyricsfile + displayLyrics -> non-empty lines', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 2751693,
        hasWordSync: true,
        language: 'ru',
        plainLyrics: cyrDisplay,
        lyricsfile: cyrYaml,
      }),
    } as unknown as Response);
    try {
      const artifact = await fetchLrclibWordAlignment({
        artist: 'Земфира',
        title: 'ИСКАЛА',
        hashSourceLyrics: cyrDisplay,
        displayLyrics: cyrDisplay,
        audioSource: 'instrumental',
      });
      expect(artifact).not.toBeNull();
      expect(artifact!.lines.length).toBe(2);
      expect(artifact!.lines[0].words[0].start).toBeCloseTo(20.1, 3);
      expect(artifact!.lines[0].words[0].text).toBe('Я');
      expect(artifact!.providerVersion).toBe('lrclib-id:2751693');
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('3. full displayLyrics mismatch -> display lines stay line-only, never empty', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 2751693,
        hasWordSync: true,
        language: 'ru',
        plainLyrics: cyrDisplay,
        lyricsfile: cyrYaml,
      }),
    } as unknown as Response);
    try {
      const artifact = await fetchLrclibWordAlignment({
        artist: 'Земфира',
        title: 'ИСКАЛА',
        hashSourceLyrics: cyrDisplay,
        displayLyrics: 'Полностью другой текст без совпадений xyzzy',
        audioSource: 'instrumental',
      });
      expect(artifact).not.toBeNull();
      // P0: no DP pair for the display line -> honest line-only entry, no invented words.
      expect(artifact!.lines.length).toBe(1);
      expect(artifact!.lines[0].text).toBe('Полностью другой текст без совпадений xyzzy');
      expect(artifact!.lines[0].origin).toBe('line-only');
      expect(artifact!.lines[0].words).toEqual([]);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});

describe('SyncWord 1.2.2 — Latin regression (57 -> 61 DP-remap)', () => {
  it('4. split 4 of 57 parsed lines into 61 display lines without losing words', () => {
    const yamlLine = (text: string, start: number) => {
      const words = text.split(' ');
      const rows = [`- text: ${text}`, `  start_ms: ${start}`, `  end_ms: ${start + words.length * 100}`, '  words:'];
      words.forEach((w, i) => rows.push(`  - text: '${w}'`, `    start_ms: ${start + i * 100}`));
      return rows.join('\n');
    };
    const parsedTexts: string[] = [];
    const yamlRows: string[] = [];
    const splitAt = new Set([5, 15, 25, 35]);
    for (let i = 0; i < 57; i += 1) {
      const text = `Line number ${i} alpha beta`;
      parsedTexts.push(text);
      yamlRows.push(yamlLine(text, (i + 1) * 1000));
    }
    const parsed = parseLyricsfile(yamlRows.join('\n'));
    expect(parsed.length).toBe(57);

    const display: string[] = [];
    parsedTexts.forEach((text, i) => {
      if (splitAt.has(i)) {
        display.push('Line number ' + i, 'alpha beta');
      } else {
        display.push(text);
      }
    });
    expect(display.length).toBe(61);

    const lines = buildAlignedLines(parsed, display.join('\n'), (t) => t);
    expect(lines.length).toBe(61);
    expect(lines.map((l) => l.rawLineIndex)).toEqual(Array.from({ length: 61 }, (_, i) => i));
    expect(lines.every((l) => l.words.length > 0)).toBe(true);
    expect(new Set(lines.flatMap((l) => l.words.map((w) => w.id))).size).toBe(
      lines.reduce((n, l) => n + l.words.length, 0),
    );
    expect(lines[0].words[0].start).toBeCloseTo(1.0, 3);
    expect(lines[60].words[0].start).toBeCloseTo(57.0, 3);
  });
});


// P0 (1.2.3) — anti-collapse без интерполяции, origin/quality, confidence
describe('SyncWord 1.2.3 — P0 anti-collapse & quality axes', () => {
  const yaml = [
    '- text: one two three four',
    '  start_ms: 10000',
    '  end_ms: 12000',
    '  words:',
    "  - text: 'one'",
    '    start_ms: 10000',
    "  - text: 'two'",
    '    start_ms: 10500',
    "  - text: 'three'",
    '    start_ms: 11000',
    "  - text: 'four'",
    '    start_ms: 11500',
  ].join('\n');

  it('no collapsed words: tokens > slice -> line-only with empty words', () => {
    const parsed = parseLyricsfile(yaml);
    const lines = buildAlignedLines(parsed, 'one two three four (one two three four)', (t) => t);
    expect(lines.length).toBe(1);
    expect(lines[0].origin).toBe('line-only');
    expect(lines[0].words).toEqual([]);
  });

  it('exact line keeps timings and reports separate quality axes', () => {
    const parsed = parseLyricsfile(yaml);
    const lines = buildAlignedLines(parsed, 'one two three four', (t) => t);
    expect(lines.length).toBe(1);
    expect(lines[0].origin).toBe('exact');
    expect(lines[0].words.length).toBe(4);
    expect(lines[0].words[0].start).toBeCloseTo(10, 3);
    expect(lines[0].words[3].start).toBeCloseTo(11.5, 3);
    expect(lines[0].acousticConfidence).toBeNull();
    expect(typeof lines[0].alignmentQuality).toBe('number');
    expect(typeof lines[0].timingConfidence).toBe('number');
    expect(lines[0].confidence).toBe(lines[0].timingConfidence);
  });

  it('no constant confidence=1 on words; every word has origin', () => {
    const parsed = parseLyricsfile(yaml);
    const lines = buildAlignedLines(parsed, 'one two three four', (t) => t);
    for (const w of lines[0].words) {
      expect(w.origin).toBe('exact');
      expect(w.acousticConfidence).toBeNull();
      expect(w.confidence).toBe(w.timingConfidence);
    }
  });

  it('line-only entries never invent words and keep line timings from source', () => {
    const parsed = parseLyricsfile(yaml);
    const lines = buildAlignedLines(parsed, 'completely different text zzz', (t) => t);
    expect(lines.length).toBe(1);
    expect(lines[0].origin).toBe('line-only');
    expect(lines[0].words).toEqual([]);
  });
});
