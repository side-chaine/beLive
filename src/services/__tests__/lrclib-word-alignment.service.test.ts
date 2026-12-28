import { describe, expect, it, vi } from 'vitest';
import {
  buildAlignedLines,
  fetchLrclibWordAlignment,
  parseLyricsfile,
  remapLrclibArtifact,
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
    const yamlLine = (text: string, start: number) => {
      const words = text.split(' ');
      const rows = [`- text: ${text}`, `  start_ms: ${start}`, `  end_ms: ${start + words.length * 100}`, '  words:'];
      words.forEach((w, i) => rows.push(`  - text: '${w}'`, `    start_ms: ${start + i * 100}`));
      return rows.join('\n');
    };
    const parsed = parseLyricsfile([
      yamlLine('A face that laughs every time I fall (and watches everything)', 39860),
      yamlLine("So I know that when it's time to sink or swim", 42610),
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
    expect(lines[0].words[0].text).toBe('я');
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
      expect(artifact!.lines[0].words[0].text).toBe('я');
      expect(artifact!.providerVersion).toBe('lrclib-id:2751693');
      expect(artifact!.mappingVersion).toBe(2);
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
      expect(artifact!.lines[0].start).toBeNull();
      expect(artifact!.lines[0].end).toBeNull();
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

  it('line-only entries never invent words and keep start/end null', () => {
    const parsed = parseLyricsfile(yaml);
    const lines = buildAlignedLines(parsed, 'completely different text zzz', (t) => t);
    expect(lines.length).toBe(1);
    expect(lines[0].origin).toBe('line-only');
    expect(lines[0].start).toBeNull();
    expect(lines[0].end).toBeNull();
    expect(lines[0].words).toEqual([]);
  });
});

// 1.2.4 — P0.1 mapping (anchors + monotone subsequence + E1), F-1, F-4
describe('SyncWord 1.2.4 — P0.1 mapping & fixes', () => {
  it('bridge: one lrclib line "You! You! You!" -> 3 display lines with exact timings', () => {
    const yaml = [
      '- text: You! You! You!',
      '  start_ms: 123083',
      '  end_ms: 127000',
      '  words:',
      "  - text: 'You! '",
      '    start_ms: 123083',
      "  - text: 'You! '",
      '    start_ms: 124968',
      "  - text: 'You!'",
      '    start_ms: 126500',
    ].join('\n');
    const parsed = parseLyricsfile(yaml);
    expect(parsed.length).toBe(1);

    const lines = buildAlignedLines(parsed, 'You\nYou\nYou', (t) => t);
    expect(lines.length).toBe(3);
    expect(lines.map((l) => l.words.length)).toEqual([1, 1, 1]);
    expect(lines[0].words[0].start).toBeCloseTo(123.083, 3);
    expect(lines[1].words[0].start).toBeCloseTo(124.968, 3);
    expect(lines[2].words[0].start).toBeCloseTo(126.5, 3);
    expect(lines.map((l) => l.words[0].text)).toEqual(['you', 'you', 'you']);
    expect(lines[0].origin).toBe('dp-remapped');
  });

  it('(ah)/(I): 7 tokens vs 8 source words -> 7 words, end not stretched', () => {
    const yaml = [
      '- text: I love this song so much yeah (ah)',
      '  start_ms: 10000',
      '  end_ms: 18000',
      '  words:',
      "  - text: 'I '",
      '    start_ms: 10000',
      "  - text: 'love '",
      '    start_ms: 11000',
      "  - text: 'this '",
      '    start_ms: 12000',
      "  - text: 'song '",
      '    start_ms: 13000',
      "  - text: 'so '",
      '    start_ms: 14000',
      "  - text: 'much '",
      '    start_ms: 15000',
      "  - text: 'yeah '",
      '    start_ms: 16000',
      "  - text: '(ah)'",
      '    start_ms: 17000',
    ].join('\n');
    const parsed = parseLyricsfile(yaml);
    expect(parsed[0].words.length).toBe(8);

    const lines = buildAlignedLines(parsed, '(I) love this song so much yeah', (t) => t);
    expect(lines.length).toBe(1);
    expect(lines[0].words.length).toBe(7);
    expect(lines[0].words[0].text).toBe('i');
    const last = lines[0].words[6];
    expect(last.start).toBeCloseTo(16, 3);
    expect(last.end).toBeCloseTo(17, 3); // end of 'yeah' = start of '(ah)', not line end 18
    expect(last.end).toBeLessThan(18);
  });

  it("apostrophes: won''t unescapes and maps to won't", () => {
    const yaml = [
      "- text: 'I won''t go'",
      '  start_ms: 10000',
      '  end_ms: 12000',
      '  words:',
      "  - text: 'I '",
      '    start_ms: 10000',
      "  - text: 'won''t '",
      '    start_ms: 10500',
      "  - text: 'go'",
      '    start_ms: 11000',
    ].join('\n');
    const parsed = parseLyricsfile(yaml);
    expect(parsed[0].text).toBe("I won't go");
    expect(parsed[0].words[1].text.trim()).toBe("won't");

    const lines = buildAlignedLines(parsed, "I won't go", (t) => t);
    expect(lines.length).toBe(1);
    expect(lines[0].origin).toBe('exact');
    expect(lines[0].words.map((w) => w.text)).toEqual(['i', "won't", 'go']);
    expect(lines[0].words[0].start).toBeCloseTo(10, 3);
    expect(lines[0].words[2].start).toBeCloseTo(11, 3);
  });

  it('zero-duration source word (start===end) is filtered -> collapse 0', () => {
    const yaml = [
      '- text: one ghost two',
      '  start_ms: 10000',
      '  end_ms: 12000',
      '  words:',
      "  - text: 'one '",
      '    start_ms: 10000',
      "  - text: 'ghost '",
      '    start_ms: 10500',
      '    end_ms: 10500',
      "  - text: 'two'",
      '    start_ms: 11000',
    ].join('\n');
    const parsed = parseLyricsfile(yaml);
    expect(parsed[0].words[1].start).toBe(10.5);
    expect(parsed[0].words[1].end).toBe(10.5);

    // Display without the zero-duration word: remaining tokens map, no collapse.
    const lines = buildAlignedLines(parsed, 'one two', (t) => t);
    expect(lines.length).toBe(1);
    expect(lines[0].words.length).toBe(2);
    expect(lines[0].words.map((w) => w.start)).toEqual([10, 11]);
    expect(lines[0].words.every((w) => w.end > w.start)).toBe(true);
    expect(lines[0].words.map((w) => w.srcIndex)).toEqual([0, 1]);

    // Display keeps the ghost token: it cannot map -> honest line-only.
    const withGhost = buildAlignedLines(parsed, 'one ghost two', (t) => t);
    expect(withGhost.length).toBe(1);
    expect(withGhost[0].origin).toBe('line-only');
    expect(withGhost[0].start).toBeNull();
    expect(withGhost[0].words).toEqual([]);
  });

  it('line-only: start === null, end === null, words: []', () => {
    const yaml = [
      '- text: alpha beta gamma',
      '  start_ms: 1000',
      '  end_ms: 2000',
      '  words:',
      "  - text: 'alpha '",
      '    start_ms: 1000',
      "  - text: 'beta '",
      '    start_ms: 1300',
      "  - text: 'gamma'",
      '    start_ms: 1600',
    ].join('\n');
    const parsed = parseLyricsfile(yaml);
    const lines = buildAlignedLines(parsed, 'alpha beta gamma\nzzz yyy', (t) => t);
    expect(lines.length).toBe(2);
    expect(lines[0].origin).toBe('exact');
    expect(lines[1].origin).toBe('line-only');
    expect(lines[1].start).toBeNull();
    expect(lines[1].end).toBeNull();
    expect(lines[1].words).toEqual([]);
  });

  it('mappingVersion: fetch and remap artifacts carry mappingVersion 2', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 1,
        hasWordSync: true,
        language: 'en',
        plainLyrics: 'one two',
        lyricsfile: [
          '- text: one two',
          '  start_ms: 1000',
          '  end_ms: 2000',
          '  words:',
          "  - text: 'one '",
          '    start_ms: 1000',
          "  - text: 'two'",
          '    start_ms: 1500',
        ].join('\n'),
      }),
    } as unknown as Response);
    try {
      const artifact = await fetchLrclibWordAlignment({
        artist: 'A',
        title: 'T',
        hashSourceLyrics: 'one two',
        displayLyrics: 'one two',
        audioSource: 'instrumental',
      });
      expect(artifact?.mappingVersion).toBe(2);
      const remapped = remapLrclibArtifact(artifact!, 'one two');
      expect(remapped?.mappingVersion).toBe(2);
      expect(remapped?.providerVersion).toBe('lrclib-id:1+remap2');
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
