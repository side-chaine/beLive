/**
 * lrclib word-timed alignment service.
 *
 * Extends the existing LRC-only integration: lrclib now returns `lyricsfile`,
 * a YAML block with per-line and per-word `start_ms`. This service converts it
 * into the app's AlignmentResult so a freshly uploaded track gets word-level
 * highlighting without running MMS.
 *
 * Install to: src/services/lrclib-word-alignment.service.ts
 */
import { computeLyricsHash } from '../sync/word-sync/hash';
import type { AlignmentResult, AudioSource, LineTiming, WordOrigin, WordTiming } from '../sync/word-sync/types';

export interface LrclibWordAlignmentOptions {
  artist: string;
  title: string;
  duration?: number;
  /** Exact text the loader hashes: track.lyricsOriginalContent || track.lyrics. */
  hashSourceLyrics?: string;
  /** Lyrics text used for the cache key when hashSourceLyrics is absent. */
  lyrics?: string;
  /** Must match the loader's vocalsData-derived audio source. */
  audioSource?: AudioSource;
  /** Clean display lines; enables text-based remapping of lrclib lines to the UI. */
  displayLyrics?: string;
  /** Constant shift applied to every timestamp. Positive = lrclib runs late. */
  offsetSec?: number;
  timeoutMs?: number;
}

type ParsedLine = {
  text: string;
  start: number;
  end: number;
  words: Array<{ text: string; start: number; end?: number }>;
};

/** Minimal parser for the `lyricsfile` YAML subset returned by lrclib. No dependency. */
export function parseLyricsfile(yamlText: string): ParsedLine[] {
  const lines: ParsedLine[] = [];
  let line: ParsedLine | null = null;
  let word: ParsedLine['words'][number] | null = null;

  for (const raw of yamlText.split(/\r?\n/)) {
    if (/^- text:/.test(raw)) {
      line = {
        text: raw.slice(raw.indexOf(':') + 1).trim().replace(/^['"]|['"]$/g, '').replace(/''/g, "'"),
        start: 0,
        end: 0,
        words: [],
      };
      lines.push(line);
      word = null;
      continue;
    }
    if (!line) {continue;}
    if (/^\s+- text:/.test(raw)) {
      word = {
        text: raw.slice(raw.indexOf(':') + 1).trim().replace(/^['"]|['"]$/g, '').replace(/''/g, "'"),
        start: 0,
      };
      line.words.push(word);
      continue;
    }
    const m = raw.match(/^\s+(start_ms|end_ms):\s*(\d+)/);
    if (!m) {continue;}
    const target: any = word ?? line;
    target[m[1] === 'start_ms' ? 'start' : 'end'] = Number(m[2]) / 1000;
  }

  for (const l of lines) {
    l.words.forEach((w, i) => {
      if (w.end === undefined) {
        w.end = l.words[i + 1]?.start ?? l.end;
      }
    });
  }
  return lines.filter((l) => l.words.length > 0 && Number.isFinite(l.start));
}

function textTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function lineSimilarity(a: string, b: string): number {
  const ta = textTokens(a);
  const tb = textTokens(b);
  if (!ta.length || !tb.length) {return 0;}
  const counts = new Map<string, number>();
  ta.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
  let common = 0;
  tb.forEach((t) => {
    const left = counts.get(t) ?? 0;
    if (left > 0) { common += 1; counts.set(t, left - 1); }
  });
  const overlap = common / Math.max(ta.length, tb.length);
  const containment = (common / Math.min(ta.length, tb.length)) * 0.7;
  return Math.max(overlap, containment);
}

type IntervalFeatures = {
  monotonicity: number;
  uniqueness: number;
  windowFit: number;
  positiveDuration: number;
};

function round3(v: number): number {
  return Number(v.toFixed(3));
}

/** Measurable properties of a candidate word-timing slice, relative to its line window. */
function intervalFeatures(
  words: ParsedLine['words'],
  shift: (t: number) => number,
  lineStart: number,
  lineEnd: number,
): IntervalFeatures {
  const n = words.length;
  if (!n) {
    return { monotonicity: 0, uniqueness: 0, windowFit: 0, positiveDuration: 0 };
  }
  const starts = words.map((w) => shift(w.start));
  const ends = words.map((w) => shift(w.end ?? w.start));
  let positive = 0;
  let mono = 0;
  let inWindow = 0;
  const seen = new Set<string>();
  const tol = 0.05;
  const windowOk = Number.isFinite(lineStart) && Number.isFinite(lineEnd) && lineEnd > lineStart;
  for (let i = 0; i < n; i += 1) {
    if (ends[i] > starts[i]) { positive += 1; }
    if (i > 0 && starts[i] >= starts[i - 1] && ends[i] >= ends[i - 1]) { mono += 1; }
    if (windowOk && starts[i] >= lineStart - tol && ends[i] <= lineEnd + tol) { inWindow += 1; }
    seen.add(`${starts[i]}:${ends[i]}`);
  }
  const pairs = n - 1;
  return {
    monotonicity: pairs > 0 ? mono / pairs : (starts[0] <= ends[0] ? 1 : 0),
    uniqueness: seen.size / n,
    windowFit: inWindow / n,
    positiveDuration: positive / n,
  };
}

function axisScores(
  features: IntervalFeatures,
  sim: number,
  lenRatio: number,
  origin: WordOrigin,
): { alignmentQuality: number | null; timingConfidence: number | null } {
  if (origin === 'line-only' || origin === 'absent') {
    return {
      alignmentQuality: sim > 0 ? round3(sim * lenRatio) : null,
      timingConfidence: null,
    };
  }
  const evidence = Math.min(
    features.monotonicity,
    features.uniqueness,
    features.windowFit,
    features.positiveDuration,
  );
  const cap = origin === 'exact' ? 1 : 0.85;
  return {
    alignmentQuality: round3(sim * lenRatio),
    timingConfidence: round3(Math.min(evidence * lenRatio, cap)),
  };
}

/**
 * Map lrclib lines onto the lines the UI actually renders.
 * lrclib and the selected LRC version often split/merge lines differently
 * (Papercut: 57 lrclib lines vs 61 display lines). Index-based mapping shifts
 * every later line and leaves the tail unhighlighted, so align by text instead.
 * Words are re-tokenised from the display line and inherit the closest lrclib
 * timings, so the renderer never replaces visible text with a different version.
 */
export function buildAlignedLines(
  parsed: ParsedLine[],
  displayLyrics: string,
  shift: (t: number) => number,
): LineTiming[] {
  const display = displayLyrics.split(/\r?\n/);
  const n = display.length;
  const m = parsed.length;
  if (!n || !m) {return [];}

  const GAP = -0.35;
  const REUSE = 0.12;
  const ANCHOR_SIM = 0.9;
  const MIN_BLOCK_RATIO = 0.5;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i += 1) {dp[i][0] = i * GAP;}
  for (let j = 1; j <= m; j += 1) {dp[0][j] = j * GAP;}

  const score = (i: number, j: number) => {
    const sim = lineSimilarity(display[i - 1], parsed[j - 1].text);
    return sim >= 0.34 ? sim : -0.8;
  };
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const s = score(i, j);
      dp[i][j] = Math.max(
        dp[i - 1][j - 1] + s,
        dp[i - 1][j] + s - REUSE,
        dp[i - 1][j] + GAP,
        dp[i][j - 1] + GAP,
      );
    }
  }

  const pairs: Array<[number, number]> = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const s = score(i, j);
    if (Math.abs(dp[i][j] - (dp[i - 1][j - 1] + s)) < 1e-9) {
      pairs.push([i - 1, j - 1]);
      i -= 1; j -= 1;
    } else if (Math.abs(dp[i][j] - (dp[i - 1][j] + s - REUSE)) < 1e-9) {
      pairs.push([i - 1, j - 1]);
      i -= 1;
    } else if (Math.abs(dp[i][j] - (dp[i - 1][j] + GAP)) < 1e-9) {
      i -= 1;
    } else {
      j -= 1;
    }
  }
  pairs.reverse();

  // 1. Blocks: high-similarity pairs are anchors, everything between them is a block.
  const blocks: Array<Array<[number, number]>> = [];
  let cur: Array<[number, number]> = [];
  for (const [di, lj] of pairs) {
    const sim = lineSimilarity(display[di], parsed[lj].text);
    if (sim >= ANCHOR_SIM) {
      if (cur.length) { blocks.push(cur); cur = []; }
      blocks.push([[di, lj]]);
    } else {
      cur.push([di, lj]);
    }
  }
  if (cur.length) { blocks.push(cur); }

  const normToken = (t: string) => t.replace(/'+/g, "'");
  const range = (a: number, b: number) => {
    const out: number[] = [];
    for (let k = a; k < b; k += 1) { out.push(k); }
    return out;
  };

  const lines: LineTiming[] = [];
  const covered = new Set<number>();
  const pushLineOnly = (di: number) => {
    covered.add(di);
    lines.push({
      rawLineIndex: di,
      contentLineIndex: di,
      text: display[di],
      start: null,
      end: null,
      origin: 'line-only',
      confidence: undefined,
      alignmentQuality: null,
      timingConfidence: null,
      acousticConfidence: null,
      words: [],
    });
  };

  // 2. Per block.
  for (const blk of blocks) {
    let ds = Array.from(new Set(blk.map(([di]) => di))).sort((a, b) => a - b);
    let ps = Array.from(new Set(blk.map(([, lj]) => lj))).sort((a, b) => a - b);
    if (blk.length > 1) {
      // E1: contiguous span.
      ds = range(ds[0], ds[ds.length - 1] + 1);
      ps = range(ps[0], ps[ps.length - 1] + 1);
    }
    // F-4: zero-duration source words cannot participate in the subsequence.
    const src: Array<{ text: string; start: number; end: number }> = [];
    for (const pIdx of ps) {
      for (const w of parsed[pIdx].words) {
        if (w.end !== undefined && w.end > w.start) {
          src.push({ text: w.text, start: w.start, end: w.end });
        }
      }
    }
    const toks: string[] = [];
    const tokLine: number[] = [];
    for (const d of ds) {
      for (const t of textTokens(display[d])) {
        toks.push(t);
        tokLine.push(d);
      }
    }
    const normSrc = src.map((w) => normToken(textTokens(w.text)[0] ?? ''));
    const normTok = toks.map((t) => normToken(t));

    // 3. Greedy monotone subsequence.
    let cursor = 0;
    const assign = new Map<number, number>();
    for (let qi = 0; qi < toks.length; qi += 1) {
      for (let sj = cursor; sj < src.length; sj += 1) {
        if (normSrc[sj] === normTok[qi]) {
          assign.set(qi, sj);
          cursor = sj + 1;
          break;
        }
      }
    }

    if (toks.length === 0 || assign.size / toks.length < MIN_BLOCK_RATIO) {
      for (const d of ds) { pushLineOnly(d); }
      continue;
    }

    // 4. Per line.
    const groups = new Map<number, number[]>();
    for (let qi = 0; qi < toks.length; qi += 1) {
      const d = tokLine[qi];
      const group = groups.get(d) ?? [];
      group.push(qi);
      groups.set(d, group);
    }

    for (const d of ds) {
      const qis = groups.get(d) ?? [];
      if (!qis.length || qis.some((qi) => !assign.has(qi))) {
        pushLineOnly(d);
        continue;
      }
      const sliceWords = qis.map((qi) => src[assign.get(qi) as number]);
      let sim = 0;
      for (const pIdx of ps) {
        sim = Math.max(sim, lineSimilarity(display[d], parsed[pIdx].text));
      }
      const lenRatio = qis.length && sliceWords.length
        ? Math.min(qis.length, sliceWords.length) / Math.max(qis.length, sliceWords.length)
        : 0;
      const origin: WordOrigin = (sim === 1 && qis.length === src.length)
        ? 'exact'
        : 'dp-remapped';
      const features = intervalFeatures(
        sliceWords,
        shift,
        shift(parsed[ps[0]].start),
        shift(parsed[ps[ps.length - 1]].end),
      );
      const axes = axisScores(features, sim, lenRatio, origin);
      const words = qis.map<WordTiming>((qi, wi) => {
        const sj = assign.get(qi) as number;
        return {
          id: `lrclib-${d}-${wi}`,
          text: toks[qi],
          start: shift(src[sj].start),
          end: shift(src[sj].end),
          rawLineIndex: d,
          contentLineIndex: d,
          wordIndex: wi,
          origin,
          srcIndex: sj,
          confidence: axes.timingConfidence ?? undefined,
          alignmentQuality: axes.alignmentQuality,
          timingConfidence: axes.timingConfidence,
          acousticConfidence: null,
        };
      });
      covered.add(d);
      lines.push({
        rawLineIndex: d,
        contentLineIndex: d,
        text: display[d],
        start: words[0].start,
        end: words[words.length - 1].end,
        origin,
        confidence: axes.timingConfidence ?? undefined,
        alignmentQuality: axes.alignmentQuality,
        timingConfidence: axes.timingConfidence,
        acousticConfidence: null,
        words,
      });
    }
  }

  // 5. Display lines without a record stay as honest line-only entries.
  for (let di = 0; di < n; di += 1) {
    if (!covered.has(di)) { pushLineOnly(di); }
  }
  // 6.
  return lines.sort((a, b) => a.rawLineIndex - b.rawLineIndex);
}

/** Repair an old index-mapped lrclib artifact using its own stored timings. No network needed. */
export function remapLrclibArtifact(
  alignment: AlignmentResult,
  displayLyrics: string,
): AlignmentResult | null {
  const parsed = (alignment.lines ?? []).map((l) => ({
    text: String(l.text ?? ''),
    start: typeof l.start === 'number' ? l.start : 0,
    end: typeof l.end === 'number' ? l.end : 0,
    words: (l.words ?? []).map((w) => ({
      text: String(w.text ?? ''),
      start: Number(w.start ?? 0),
      end: Number(w.end ?? w.start ?? 0),
    })),
  }));
  if (!parsed.length) {return null;}
  const lines = buildAlignedLines(parsed, displayLyrics, (t) => t);
  if (!lines.length) {return null;}
  return {
    ...alignment,
    lines,
    providerVersion: `${alignment.providerVersion ?? 'lrclib'}+remap2`,
    mappingVersion: 2,
  };
}

/**
 * Fetch word timings and build an alignment artifact.
 * Returns null on any failure — upload must never break because lrclib is down.
 */
export async function fetchLrclibWordAlignment(
  opts: LrclibWordAlignmentOptions,
): Promise<AlignmentResult | null> {
  if (!opts.artist || !opts.title) {return null;}

  const params = new URLSearchParams({
    artist_name: opts.artist,
    track_name: opts.title,
    ...(opts.duration ? { duration: String(Math.round(opts.duration)) } : {}),
  });

  try {
    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
    });
    if (!res.ok) {return null;}
    const data: any = await res.json();
    if (!data?.hasWordSync || typeof data.lyricsfile !== 'string') {return null;}

    const parsed = parseLyricsfile(data.lyricsfile);
    if (!parsed.length) {return null;}

    const envOffset = Number((import.meta as any).env?.VITE_LRCLIB_OFFSET_SEC);
    const offset = opts.offsetSec ?? (Number.isFinite(envOffset) ? envOffset : 0);
    const hashSource = opts.hashSourceLyrics || opts.lyrics || data.plainLyrics
      || parsed.map((l) => l.text).join('\n');
    const shift = (t: number) => Math.max(0, Number((t - offset).toFixed(3)));

    // HF 1.2.2: a full text mismatch can make buildAlignedLines return [].
    // Never persist an empty lines array — fall back to the parsed.map branch
    // so the word-sync cache stays usable instead of poisoning IDB.
    const aligned = opts.displayLyrics
      ? buildAlignedLines(parsed, opts.displayLyrics, shift)
      : [];
    const lines: LineTiming[] = aligned.length
      ? aligned
      : parsed.map((l, i) => {
        const lineEnd = shift(l.end || l.words[l.words.length - 1]?.end || l.start);
        const features = intervalFeatures(l.words, shift, shift(l.start), lineEnd);
        const timingConfidence = round3(Math.min(
          features.monotonicity,
          features.uniqueness,
          features.windowFit,
          features.positiveDuration,
        ));
        return {
          rawLineIndex: i,
          contentLineIndex: i,
          text: l.text,
          start: shift(l.start),
          end: lineEnd,
          origin: 'exact' as WordOrigin,
          confidence: timingConfidence ?? undefined,
          alignmentQuality: null,
          timingConfidence,
          acousticConfidence: null,
          words: l.words.map<WordTiming>((w, j) => ({
            id: `lrclib-${i}-${j}`,
            text: w.text,
            start: shift(w.start),
            end: shift(w.end ?? w.start),
            rawLineIndex: i,
            contentLineIndex: i,
            wordIndex: j,
            origin: 'exact',
            confidence: timingConfidence ?? undefined,
            alignmentQuality: null,
            timingConfidence,
            acousticConfidence: null,
          })),
        };
      });

    if ((import.meta as any).env?.DEV) {
      const wordCount = lines.reduce((n, l) => n + l.words.length, 0);
      console.log(
        `[LrclibWordSync] id=${data.id ?? '?'} artist=${opts.artist} title=${opts.title} `
        + `hashSource=${hashSource.length} lines=${lines.length} words=${wordCount} `
        + `audioSource=${opts.audioSource ?? 'vocal-stem'}`,
      );
    }

    return {
      source: 'lrclib',
      version: 1,
      language: data.language || 'en',
      lyricsHash: computeLyricsHash(hashSource),
      audioSource: opts.audioSource ?? 'vocal-stem',
      provider: 'lrclib-word-timed',
      providerVersion: `lrclib-id:${data.id ?? 'unknown'}`,
      mode: 'word-timed',
      lines,
      mappingVersion: 2,
    };
  } catch (err) {
    console.warn('[LrclibWordSync] fetch failed:', (err as Error)?.message);
    return null;
  }
}

export interface EnsureLrclibWordSyncOptions extends LrclibWordAlignmentOptions {
  /** Existing alignment artifact on the track; a valid ai-aligner artifact wins. */
  existingAlignment?: AlignmentResult | null;
}

/**
 * Shared entry point for upload hooks and loadTrack backfill.
 * Priority: our own ai-aligner artifact is never overwritten by LRCLIB.
 * Returns null quietly when LRCLIB has no word-sync or the network fails.
 */
export async function ensureLrclibWordSync(
  opts: EnsureLrclibWordSyncOptions,
): Promise<AlignmentResult | null> {
  const existing = opts.existingAlignment;
  if (
    existing?.source === 'ai-aligner'
    && Array.isArray(existing.lines)
    && existing.lines.length > 0
  ) {
    return null;
  }
  return fetchLrclibWordAlignment(opts);
}
