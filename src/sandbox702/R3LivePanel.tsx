/**
 * 702 · 03.12.2026 · R3 · живой просмотр канона в песке.
 *
 * Без ?r3=1 не рендерится. Без ?r3demo=1 микро остаётся `blind/unconfirmed` —
 * hit-signal честно отвергает его как `not-ref`. Это НЕ баг, а зафиксированный P0
 * (TimeAligner). ?r3demo=1 — явно помеченный демо-мост: кадры микро временно
 * представляются как `ref`, чтобы увидеть зоны/вердикты и реакцию Билли.
 * ?r3demo=2 — жёстче: дополнительно снимает live-veto и conf=0, чтобы показать
 * зоны на всех кадрах с f0. Оба демо-режима явно помечены, не канон.
 * Канон R2/R3 и продакшн-контур от этого не меняются.
 */
import { useMemo } from 'react';
import { usePitchVizStore } from '../stores/pitchViz.store';
import { cardInput } from './pitch/card-source';
import { rulers, timeInZone, amplitude } from './pitch/card-params';
import type { HitSample } from './pitch/hit-signal';
import type { Frame, Meta } from '../components/pitchviz/contract';
import { verdictOf } from './pitch/verdict-adapter';
import { R3_LIVE_CADENCE } from './pitch/r3-live-cadence';

const MAX_VOICE = 600;
const MAX_REF = 2000;
const MATCH_MS = 120;
const GAP_MS = 50;

interface RefLike { tContent: number; f0Cents: number | null }

/** Ближайший кадр эталона по tContent; транспортный клок здесь миллисекунды. */
function nearestRef(rows: readonly RefLike[], t: number): RefLike | null {
  let lo = 0;
  let hi = rows.length - 1;
  let best: RefLike | null = null;
  let bestD = Infinity;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const row = rows[mid] as RefLike;
    const d = Math.abs(row.tContent - t);
    if (d < bestD) {bestD = d; best = row;}
    if (row.tContent < t) {lo = mid + 1;}
    else {hi = mid - 1;}
  }
  return bestD <= MATCH_MS ? best : null;
}

export function R3LivePanel() {
  const ref = usePitchVizStore(s => s.ref);
  const voice = usePitchVizStore(s => s.voice);
  const publishedAt = usePitchVizStore(s => s.publishedAt);
  const liveMeta = usePitchVizStore(s => s.meta);
  const demoMode = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('r3demo')
    : null;
  const demo = demoMode === '1';
  const force = demoMode === '2';

  const view = useMemo(() => {
    const refs = ref.slice(-MAX_REF);
    const last = voice.slice(-MAX_VOICE);
    const meta: Meta = {
      contract: 'v1',
      stemSha: 'r3-live',
      analyzerSha: 'r3-live',
      sr: liveMeta?.deviceSr && liveMeta.deviceSr > 0
        ? liveMeta.deviceSr
        : R3_LIVE_CADENCE.sampleRateHz,
      hopSamples: R3_LIVE_CADENCE.hopSamples,
      frameSamples: R3_LIVE_CADENCE.frameSamples,
      confFloor: liveMeta?.quant?.confFloor ?? 0.12,
      unitsSha: null,
      seamClock: 'tContent',
      lagFrames: R3_LIVE_CADENCE.lagFrames,
      draw: { jumpCents: 50, confirm: 2, nMin: 30, shareMax: 1 },
    };
    const promoted = demo || force;
    const source: Frame['source'] = promoted ? 'ref' : 'blind';
    const samples: HitSample[] = last.map((v) => {
      const target = nearestRef(refs, v.tContent);
      const frame: Frame = {
        tContent: v.tContent,
        f0Cents: v.f0Cents,
        source,
        unconfirmed: !promoted,
        conf: force && v.f0Cents !== null ? 1 : v.conf,
        depth: null,
        rms: v.rms,
        octUp: v.octUp,
        kStar: v.kStar,
        vetoReason: force ? null : v.vetoReason,
        creak: false,
        residue: false,
        voiced: force ? v.f0Cents !== null : v.f0Cents !== null || v.rms > 0.005,
      };
      return { frame, targetCents: target?.f0Cents ?? null };
    });
    const inp = cardInput(samples, meta, { gapBreakMs: GAP_MS });
    const r = rulers(inp);
    const tz = timeInZone(inp);
    const amp = amplitude(inp);
    const verdict = inp.verdicts[inp.verdicts.length - 1] ?? null;
    const notRef = inp.verdicts.filter((x) => x.reason === 'not-ref').length;
    const tally = new Map<string, number>();
    for (const x of inp.verdicts) tally.set(x.reason, (tally.get(x.reason) ?? 0) + 1);
    const reasons = [...tally.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([k, n]) => `${k}:${n}`)
      .join(' · ');
    const cue = promoted
      ? verdict === null
        ? 'Кадров нет — спой.'
        : verdict.reason === 'ok'
          ? verdict.zone === 'in'
            ? 'Попадание — держи линию.'
            : verdict.zone === 'above'
              ? 'Выше эталона — опустись к цели.'
              : 'Ниже эталона — тяни вверх.'
          : verdict.reason === 'gap'
            ? 'Держу цвет, вердикта нет.'
            : verdict.reason === 'octave'
              ? 'Октава: проверь измерение, не ошибка.'
              : `Отказ: ${verdict.reason}.`
      : `Канон: микро source=blind → not-ref ${notRef}/${inp.verdicts.length}. Просмотр: ?r3demo=1 или =2.`;
    return {
      frames: inp.verdicts.length,
      judged: r.judged,
      share: tz?.share ?? null,
      above: amp.above?.p50Cents ?? null,
      below: amp.below?.p50Cents ?? null,
      zone: verdict?.zone ?? '—',
      reason: verdict?.reason ?? '—',
      verdict: verdictOf(verdict),
      notRef,
      reasons,
      cue,
    };
  }, [ref, voice, liveMeta, demo, force, publishedAt]);

  const pct = view.share === null ? '—' : `${(view.share * 100).toFixed(1)}%`;
  const num = (v: number | null): string => (v === null ? '—' : v.toFixed(1));
  return (
    <div
      data-r3-panel="1"
      data-demo={demo ? '1' : undefined}
      data-verdict={view.verdict}
      style={{
        position: 'fixed',
        left: 8,
        bottom: 'calc(var(--bl-deck-height, 76px) + 8px)',
        zIndex: 60,
        maxWidth: 420,
        padding: '8px 10px',
        background: 'rgba(10,10,16,0.88)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 6,
        color: '#e8e8ef',
        font: '12px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace',
        pointerEvents: 'none',
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 3 }}>
        R3 · {force
          ? 'FORCE demo (veto сняты, не канон)'
          : demo
            ? 'DEMO mic→ref (не канон)'
            : 'CANON mic=blind'}
      </div>
      <div>
        judged {view.judged}/{view.frames} · in {pct} · above p50 {num(view.above)} · below p50 {num(view.below)}
      </div>
      <div>
        вердикт {view.verdict} · zone {view.zone}/{view.reason} · not-ref {view.notRef}/{view.frames}
      </div>
      <div style={{ color: '#9fb3c8' }}>reasons {view.reasons}</div>
      <div style={{ marginTop: 4, color: '#f0c987' }}>Билли: {view.cue}</div>
    </div>
  );
}
