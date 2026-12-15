import { create } from 'zustand';
import { PitchEngine } from '../audio/pitch/pitch-engine';
import { activatePitchBridge } from '../audio/pitch/pitch-visual-bridge';
import { midiToNote, midiToCents } from '../audio/pitch/types';
import type { WorkletMessage } from '../audio/pitch/types';
import type { PitchStatus } from '../audio/pitch/pitch-engine';
import { TruthPipeline } from '../audio/pitch/truth-frame';
import type { PitchTruthFrame, ScoreMode } from '../audio/pitch/truth-frame';
import { TruthAccumulator } from '../audio/pitch/truth-metrics';
import type { TruthSummary } from '../audio/pitch/truth-metrics';
import type { ReferenceContourData } from '../audio/pitch/reference-service';

interface PitchState {
  /* Status */
  status: PitchStatus;
  error: string | null;

  /* Current pitch (updated ~10Hz) */
  frequency: number | null;
  note: string | null;
  midi: number | null;
  cents: number;
  confidence: number;
  isSinging: boolean;

  /* TASK A · truth metrics. Legacy `cents` выше — chance-метрика, осталась для UI. */
  truth: PitchTruthFrame | null;
  truthStats: TruthSummary | null;
  scoreMode: ScoreMode;

  /* Actions */
  startPitch: () => Promise<void>;
  stopPitch: () => void;
  /** Офлайн-контур стема. null → source='blind' с явной меткой «нет эталона». */
  attachReference: (data: ReferenceContourData | null) => void;
  /** Только явное действие пользователя/профиля включает k в зачёт. */
  setAdaptiveScore: (on: boolean) => void;
}

let _unsub: (() => void) | null = null;
let _bridgeCleanup: (() => void) | null = null;
let _lastUpdate = 0;
const THROTTLE_MS = 100; /* 10Hz UI */
/* Метрики живут ДО троттлинга: UI режет кадры, счётчики — нет. */
const _pipeline = new TruthPipeline();
const _acc = new TruthAccumulator();

export const usePitchStore = create<PitchState>((set, get) => ({
  status: 'idle',
  error: null,
  frequency: null,
  note: null,
  midi: null,
  cents: 0,
  confidence: 0,
  isSinging: false,
  truth: null,
  truthStats: null,
  scoreMode: 'strict',

  startPitch: async () => {
    const s = get();
    if (s.status === 'running' || s.status === 'starting') {return;}

    const engine = PitchEngine.get();
    _pipeline.reset();
    _acc.reset();
    _lastUpdate = 0;

    /* AudibleClock: L_s из outputLatency, если браузер его отдаёт. */
    try {
      const ctx = (window as any).audioEngine?.audioContext as AudioContext | undefined;
      const out = (ctx as unknown as { outputLatency?: number } | undefined)?.outputLatency ?? 0;
      engine.setOutputLatency?.(out);
    } catch {
      engine.setOutputLatency?.(0);
    }

    set({ status: 'starting', error: null });

    try {
      await engine.initFromMic(); /* ARC-2e: initFromMic через MicSourceV3.acquire */

      _unsub = engine.subscribe((msg: WorkletMessage) => {
        const frame = _pipeline.push(msg);
        _acc.push(frame);

        const now = performance.now();
        if (now - _lastUpdate < THROTTLE_MS) {return;}
        _lastUpdate = now;

        if (msg.type === 'pitch') {
          set({
            frequency: msg.frequency,
            note: midiToNote(msg.midi),
            midi: Math.round(msg.midi),
            cents: midiToCents(msg.midi),
            confidence: msg.confidence,
            isSinging: true,
            truth: frame,
            truthStats: _acc.summary(),
          });
        } else if (msg.type === 'silence' || msg.type === 'no_pitch') {
          set({
            isSinging: false,
            truth: frame,
            truthStats: _acc.summary(),
          });
        }
      });

      _bridgeCleanup = activatePitchBridge();
      set({ status: 'running' });
    } catch (err) {
      set({
        status: 'error',
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  },

  stopPitch: () => {
    _unsub?.();
    _unsub = null;
    _bridgeCleanup?.();
    _bridgeCleanup = null;
    PitchEngine.get().destroy();
    _pipeline.reset();
    _acc.reset();
    set({
      status: 'idle',
      error: null,
      frequency: null,
      note: null,
      midi: null,
      cents: 0,
      confidence: 0,
      isSinging: false,
      truth: null,
      truthStats: null,
    });
  },

  attachReference: (data) => {
    _pipeline.setContour(data);
    _acc.reset();
    set({ truth: null, truthStats: null });
  },

  setAdaptiveScore: (on) => {
    _pipeline.setAdaptive(on);
    _acc.reset();
    set({
      scoreMode: on ? 'adaptive' : 'strict',
      truth: null,
      truthStats: null,
    });
  },
}));
