import { describe, expect, it } from 'vitest';
import { buildAlignedLines, parseLyricsfile } from '../lrclib-word-alignment.service';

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
