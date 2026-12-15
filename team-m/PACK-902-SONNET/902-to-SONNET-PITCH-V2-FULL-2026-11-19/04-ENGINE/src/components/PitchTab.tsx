import { useEffect, useRef, useState } from 'react';
import { usePianoStore } from '../stores/piano.store';
import { useAudioStore } from '../stores/audio.store';
import { midiToCents, midiToNote } from '../audio/pitch/types';
import type { WorkletMessage } from '../audio/pitch/types';
import { NoteQuantizer } from '../audio/pitch/note-quantizer';
import { PianoKeyboard } from './PianoKeyboard/PianoKeyboard';
import { PianoRoll } from '../sandbox702/PianoRoll';
import { PianoKeyboardS702 } from '../sandbox702/PianoKeyboardS702';
import { createPitchEngine } from '../sandbox702/pitch/createPitchEngine';
import { createPitchV2Context } from '../sandbox702/pitch/context';
import type { PitchEngineLike, PitchV2Context } from '../sandbox702/pitch/types';
import { getPitchMetrics, resetPitchFrames, exportPitchLog, type PitchMetrics } from '../sandbox702/pitch/metrics';
import { publishPitchSample } from '../sandbox702/pitchTelemetry';

// TC-PITCH-02: PitchTab — dock tab version of PianoOverlay
// Removed: position: fixed, bottom, zIndex (now rendered inside .panel)
// Added: height: 100%, min-height: 0 (rubber height for dock panel)

const S = {
  root: {
    display: 'flex' as const,
    flexDirection: 'column' as const,
    height: '100%',
    minHeight: 0,
    padding: 0,
    background: 'var(--bl-surface-1, rgba(15, 15, 20, 0.95))',
    borderTop: '1px solid var(--bl-border, rgba(255,255,255,0.08))',
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '5px 12px',
    fontSize: '13px',
    color: 'var(--bl-text-primary, #fff)',
  },
  btn: {
    padding: '4px 12px',
    borderRadius: 'var(--bl-radius-sm, 6px)',
    border: '1px solid var(--bl-border, rgba(255,255,255,0.12))',
    background: 'var(--bl-surface-2, rgba(255,255,255,0.08))',
    color: 'var(--bl-text-primary, #fff)',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
  },
  micActive: {
    background: 'var(--bl-c-pitch-mic, #F97316)',
    borderColor: 'var(--bl-c-pitch-mic, #F97316)',
  },
  noteDisplay: {
    fontWeight: 700,
    fontSize: '15px',
    fontVariantNumeric: 'tabular-nums' as const,
    minWidth: '40px',
  },
  wingsContainer: {
    position: 'relative' as const,
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  noteInWings: {
    position: 'relative' as const,
    zIndex: 2,
    padding: '2px 10px',
    fontSize: '13px',
    fontWeight: 700,
    color: '#fff',
    whiteSpace: 'nowrap' as const,
    letterSpacing: '0.5px',
    userSelect: 'none' as const,
  },
  vocalColor: { color: 'var(--bl-c-pitch-vocal, #3B82F6)' },
  micColor: { color: 'var(--bl-c-pitch-mic, #F97316)' },
  matchColor: { color: 'var(--bl-c-pitch-match, #22C55E)', fontWeight: 700 as const },
  label: { fontSize: '11px', opacity: 0.6 },
  spacer: { flex: 1 },
} as const;

/* ── Hook: engine → fast snap → note string + сабгармоника ── */

function useStableVocalData(engine: PitchEngineLike | null): { note: string | null; subScore: number; noiseScore: number } {
  const [note, setNote] = useState<string | null>(null);
  const [subScore, setSubScore] = useState(0);
  const [noiseScore, setNoiseScore] = useState(0);
  const quantizerRef = useRef(new NoteQuantizer());
  const lastRef = useRef(0);
  const subEmaRef = useRef(0);
  const noiseEmaRef = useRef(0);
  const metersLastRef = useRef(0);
  const lastNoteRef = useRef<string | null>(null);
  const lastNoteTimeRef = useRef(0);

  useEffect(() => {
    if (!engine) {
      setNote(null);
      setSubScore(0);
      setNoiseScore(0);
      subEmaRef.current = 0;
      noiseEmaRef.current = 0;
      quantizerRef.current.reset();
      return;
    }

    const unsub = engine.subscribe((msg: WorkletMessage) => {
      const now = performance.now();
      if (now - lastRef.current < 46) {return;}
      lastRef.current = now;

      if (msg.type === 'pitch') {
        const qn = quantizerRef.current.quantize(msg.midi, msg.confidence);
        const noteName = qn ? midiToNote(qn.midi) : null;
        if (noteName) {
          lastNoteRef.current = noteName;
          lastNoteTimeRef.current = performance.now();
        }
        setNote(noteName);

        const rawSub = typeof msg.subScore === 'number' ? msg.subScore : 0;
        const rawNoise = typeof msg.noiseScore === 'number' ? msg.noiseScore : 0;
        subEmaRef.current = 0.15 * rawSub + 0.85 * subEmaRef.current;
        noiseEmaRef.current = 0.20 * rawNoise + 0.80 * noiseEmaRef.current;
        if (now - metersLastRef.current > 80) {
          metersLastRef.current = now;
          setSubScore(subEmaRef.current);
          setNoiseScore(noiseEmaRef.current);
        }
      } else {
        // Hold last note for 500ms instead of clearing immediately
        const holdMs = 500;
        const elapsed = performance.now() - lastNoteTimeRef.current;
        if (lastNoteRef.current && elapsed < holdMs) {
          setNote(lastNoteRef.current);
        } else {
          setNote(null);
          lastNoteRef.current = null;
        }
        // SUB: always decay on no_pitch (no pitch = no subharmonic info)
        subEmaRef.current *= 0.85;
        
        // NOISE: read from no_pitch message if available
        const noPitchNoise = msg && typeof msg === 'object' && 'noiseScore' in msg
          ? (msg as any).noiseScore : undefined;
        if (typeof noPitchNoise === 'number' && noPitchNoise > 0) {
          noiseEmaRef.current = 0.25 * noPitchNoise + 0.75 * noiseEmaRef.current;
        } else {
          noiseEmaRef.current *= 0.80;
        }
        
        const now2 = performance.now();
        if (now2 - metersLastRef.current > 80) {
          metersLastRef.current = now2;
          setSubScore(subEmaRef.current);
          setNoiseScore(noiseEmaRef.current);
        }
      }
    });

    return () => {
      unsub();
      quantizerRef.current.reset();
    };
  }, [engine]);

  return { note, subScore, noiseScore };
}


/** 902 · вибрато: держим отклонение от центра ноты в центах (для живой линии). */
function useCents(engine: PitchEngineLike | null): number | null {
  const [cents, setCents] = useState<number | null>(null);
  const lastRef = useRef(0);
  useEffect(() => {
    if (!engine) { setCents(null); return; }
    const unsub = engine.subscribe((msg: WorkletMessage) => {
      const now = performance.now();
      if (now - lastRef.current < 46) {return;}
      lastRef.current = now;
      setCents(msg.type === 'pitch' ? midiToCents(msg.midi) : null);
    });
    return () => { unsub(); };
  }, [engine]);
  return cents;
}

function useStableNote(engine: PitchEngineLike | null): string | null {
  const [note, setNote] = useState<string | null>(null);
  const quantizerRef = useRef(new NoteQuantizer());
  const lastRef = useRef(0);

  useEffect(() => {
    if (!engine) {
      setNote(null);
      quantizerRef.current.reset();
      return;
    }

    const unsub = engine.subscribe((msg: WorkletMessage) => {
      const now = performance.now();
      if (now - lastRef.current < 46) {return;}
      lastRef.current = now;

      if (msg.type === 'pitch') {
        const qn = quantizerRef.current.quantize(msg.midi, msg.confidence);
        setNote(qn ? midiToNote(qn.midi) : null);
      } else {
        setNote(null);
      }
    });

    return () => {
      unsub();
      quantizerRef.current.reset();
    };
  }, [engine]);

  return note;
}

/* ── Component ── */

export function PitchTab() {
  const micActive = usePianoStore(s => s.micActive);
  const setMicActive = usePianoStore(s => s.setMicActive);
  const isPlaying = useAudioStore(s => s.isPlaying);
  const trackTimeSec = useAudioStore(s => s.currentTime);

  /* 702 · песок: ?s702PitchV2=1 включает новый движок. Без флага фабрика
     возвращает ровно тот же new PitchEngine(), что был всегда.
     902 (16.11): оба флага действуют ТОЛЬКО в DEV. Раньше `?s702=1` в прод-сборке
     скрывал старую клавиатуру, а замена была под DEV ⇒ питч-блок оставался пустым;
     `?s702PitchV2=1` включал V2-движок в проде. Теперь прод = V1 при любом URL. */
  const devBuild = import.meta.env.DEV;
  const s702Flag = devBuild && typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('s702') === '1';
  const v2Flag = devBuild && typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('s702PitchV2') === '1';
  const [v2On, setV2On] = useState(v2Flag);
  /* 902 · Ф1-b: клавиатуру можно свернуть кнопкой рядом с V1 — полотно занимает весь Док.
     Состояние помним в localStorage, чтобы не переключать каждый раз. */
  const [kbOn, setKbOn] = useState<boolean>(() => {
    if (typeof window === 'undefined') {return false;}
    return window.localStorage.getItem('s702:kb') === '1';
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {window.localStorage.setItem('s702:kb', kbOn ? '1' : '0');}
  }, [kbOn]);
  const v2CtxRef = useRef<PitchV2Context>(createPitchV2Context());
  const v2Ctx = v2CtxRef.current;

  /* 702 · Р3: метрики доли source + экспорт лога V2 (только в DEV, прод V1-only). */
  const [metrics, setMetrics] = useState<PitchMetrics | null>(null);

  useEffect(() => {
    if (!import.meta.env.DEV || !v2On) { setMetrics(null); return; }
    let timer: number;
    const tick = () => {
      setMetrics(getPitchMetrics());
      timer = window.setTimeout(tick, 250);
    };
    timer = window.setTimeout(tick, 250);
    return () => clearTimeout(timer);
  }, [v2On]);

  const onExportPitchLog = () => {
    const data = exportPitchLog();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `s702-pitch-v2-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const vocalEngineRef = useRef<PitchEngineLike | null>(null);
  const [vocalEngine, setVocalEngine] = useState<PitchEngineLike | null>(null);
  const micEngineRef = useRef<PitchEngineLike | null>(null);
  const [micEngine, setMicEngine] = useState<PitchEngineLike | null>(null);
  const genRef = useRef(0);
  const [hasVocals, setHasVocals] = useState<boolean | null>(null);

  const lastTapLogRef = useRef<string>('');
  /* ── Vocal engine — eager init + event-driven ── */
  useEffect(() => {
    const gen = ++genRef.current;
    let destroyed = false;

    const tryInit = (): boolean => {
      if (destroyed) {return false;}
      // ARC-2e: V3-тап вместо мёртвых facade-полей — фейдеронезависимый pre-fader vocal
      const tap = ((window as any).__belive?.pipeline?.vocalReferenceTap ?? null) as AudioNode | null;
      // 902: лог только при смене состояния — иначе консоль забивается NULL-ами
      const tapState = tap ? 'OK' : 'NULL';
      if (import.meta.env.DEV && tapState !== lastTapLogRef.current) {
        lastTapLogRef.current = tapState;
        console.log('[PitchTab][s702] vocal tryInit tap=', tapState);
      }
      setHasVocals(tap !== null);
      if (!tap) {
        vocalEngineRef.current?.pause();   // ARC-2e (002 У-5): гасим тик-зомби (движок жив, тап мёртв)
        return false;
      }
      if (vocalEngineRef.current) {
        vocalEngineRef.current.retarget(tap);
        if (!useAudioStore.getState().isPlaying) {vocalEngineRef.current.pause();} // пауза-тиканье
        return true;
      }
      const eng = createPitchEngine(v2On, v2Ctx, 'vocal');
      vocalEngineRef.current = eng;
      eng.initFromNode(tap).then(() => {
        if (genRef.current !== gen || destroyed) {
          eng.destroy();
          return;
        }
        setVocalEngine(eng);
        if (!useAudioStore.getState().isPlaying) {eng.pause();}   // ARC-2e (002 У-3): isPlaying из store
      }).catch(err => {
        console.warn('[PitchTab] vocal engine failed:', err);
      });
      return true;
    };

    tryInit();

    const onTrackLoaded = () => tryInit();                              // backup: маунт после stem-ready
    document.addEventListener('track-fully-loaded', onTrackLoaded);

    const onVocalStemReady = (e: Event) => {                            // ARC-2e: раньше на сотни ms
      if ((e as CustomEvent).detail?.stemId === 'vocals') {tryInit();}
    };
    document.addEventListener('track-stem-ready', onVocalStemReady);

    const onPlaybackState = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.isPlaying) {vocalEngineRef.current?.resume();}
      else {vocalEngineRef.current?.pause();}
    };
    window.addEventListener('playback-state-changed', onPlaybackState);

    // 702 · песок: события могут прийти до маунта PitchTab (race) — поллим
    // vocalReferenceTap, пока движок не поднимется (или не исчерпаем лимит).
    let pollTries = 0;
    const pollId = setInterval(() => {
      pollTries++;
      if (pollTries > 20 || vocalEngineRef.current) { clearInterval(pollId); return; }
      tryInit();
    }, 500);

    return () => {
      destroyed = true;
      document.removeEventListener('track-fully-loaded', onTrackLoaded);
      document.removeEventListener('track-stem-ready', onVocalStemReady);
      window.removeEventListener('playback-state-changed', onPlaybackState);
      clearInterval(pollId);
      if (vocalEngineRef.current) {
        vocalEngineRef.current.destroy();
        vocalEngineRef.current = null;
        setVocalEngine(null);
      }
    };
  }, [v2On]);

  /* ── Mic engine ── */
  useEffect(() => {
    if (import.meta.env.DEV) {console.log('[PitchTab] Mic engine useEffect, micActive:', micActive);}
    if (!micActive) {
      if (micEngineRef.current) {
        if (import.meta.env.DEV) {console.log('[PitchTab] Mic engine cleanup (inactive)');}
        micEngineRef.current.destroy();
        micEngineRef.current = null;
        setMicEngine(null);
      }
      return;
    }
    if (import.meta.env.DEV) {console.log('[PitchTab] Mic engine init...');}
    const eng = createPitchEngine(v2On, v2Ctx, 'mic');
    micEngineRef.current = eng;
    eng.initFromMic().then(() => {
      if (import.meta.env.DEV) {console.log('[PitchTab] Mic engine initialized');}
      setMicEngine(eng);
    }).catch(err => {
      console.warn('[PitchTab] mic engine failed:', err);
      setMicActive(false);
    });

    return () => {
      if (import.meta.env.DEV) {console.log('[PitchTab] Mic engine cleanup');}
      eng.destroy();
      micEngineRef.current = null;
      setMicEngine(null);
    };
  }, [micActive, setMicActive, v2On]);

  /* ── Tab visibility — pause/resume engine ── */
  useEffect(() => {
    const el = document.getElementById('belive-react');
    if (!el) {return;}
    const obs = new IntersectionObserver((entries) => {
      const visible = entries[0]?.isIntersecting ?? true;
      if (visible) {vocalEngineRef.current?.resume();}
      else {vocalEngineRef.current?.pause();}
    }, { threshold: 0 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  /* ── Fast snap notes ── */
  const vocal = useStableVocalData(vocalEngine);
  const micNote = useStableNote(micEngine);
  const vocalCents = useCents(vocalEngine);
  const micCents = useCents(micEngine);

  /* 902 · телеметрия: центы публикуем в общий канал песочного слоя
     (левая колонка «Y · высота» живёт из этого потока). */
  useEffect(() => {
    publishPitchSample({
      micCents, vocalCents,
      micNote: micNote, vocalNote: vocal.note ?? null,
    });
  }, [micCents, vocalCents, micNote, vocal.note]);

  const vocalDisplay = (() => {
    if (hasVocals === false) {return '\u2014\u2014';}
    if (hasVocals === null && !vocalEngine) {return '\u2026';}
    if (!vocal.note && vocalEngine) {
      if (!isPlaying) {return '\u23F8';}   // ARC-2e (002 У-3): семантика паузы из store
    }
    return vocal.note ?? '\u2014';
  })();

  const isMatch = !!(vocal.note && micNote && vocal.note === micNote);

  return (
    <div style={S.root}>
      {/* 702 · Ф1.3: под ?s702=1 убираем строку Mic/Vocal, освобождая высоту
          для клавиатуры. Mic-тумблер остаётся компактным в roll-баре. */}
      {!s702Flag && (
      <div style={S.controls}>
        <button
          style={{ ...S.btn, ...(micActive ? S.micActive : {}) }}
          onClick={() => setMicActive(!micActive)}
        >
          🎤 Mic
        </button>

        {import.meta.env.DEV && (
          <button
            style={{ ...S.btn, ...(v2On ? S.micActive : {}), fontSize: '11px' }}
            onClick={() => { resetPitchFrames(); setV2On(v => !v); }}
            title="Переключить движок питча V1 / V2 без перезагрузки"
          >
            {v2On ? 'V2 · новый' : 'V1 · старый'}
          </button>
        )}

        {import.meta.env.DEV && v2On && metrics && (
          <span style={{ ...S.label, display: 'flex', gap: '6px', alignItems: 'center' }}>
            {metrics.total === 0
              ? <em style={{ fontStyle: 'normal', opacity: 0.6 }}>жду Mic</em>
              : (
                <>
                  <em style={{ fontStyle: 'normal', color: 'var(--bl-c-pitch-match, #22C55E)' }}>ref {metrics.refPct.toFixed(0)}%</em>
                  <em style={{ fontStyle: 'normal', color: 'var(--bl-c-pitch-mic, #F97316)' }}>blind {metrics.blindPct.toFixed(0)}%</em>
                  {metrics.octUp > 0 && <em style={{ fontStyle: 'normal', color: '#eab308' }}>oct {metrics.octUp}</em>}
                </>
              )}
          </span>
        )}

        {import.meta.env.DEV && v2On && (
          <button
            style={{ ...S.btn, fontSize: '11px' }}
            onClick={onExportPitchLog}
            title="Выгрузить лог кадров V2 в .json"
          >
            ⭳ лог
          </button>
        )}

        <span style={S.label}>vocal</span>

        <div style={S.wingsContainer}>
          <span style={{
            ...S.noteInWings,
          }}>
            {vocalDisplay}
          </span>
        </div>

        {micNote && (
          <>
            <span style={S.label}>mic</span>
            <span style={{ ...S.noteDisplay, ...S.micColor }}>{micNote}</span>
          </>
        )}
        {isMatch && <span style={S.matchColor}>✓</span>}
      </div>
      )}

      {s702Flag && import.meta.env.DEV && (
        <div style={{ position: 'relative', flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {/* 902 · Ф1-e: полоска с кнопками убрана — она съедала высоту полотна.
              Кнопки живут компактным блоком поверх левого края полотна. */}
          <div style={{
            position: 'absolute', top: 4, left: 6, zIndex: 20,
            display: 'flex', alignItems: 'center', gap: 5,
          }}>
            <button
              style={{
                padding: '1px 7px', borderRadius: 4, fontSize: 10, cursor: 'pointer',
                border: `1px solid ${micActive ? '#A855F7' : 'rgba(255,255,255,0.16)'}`,
                background: micActive ? 'rgba(168,85,247,0.35)' : 'rgba(12,10,20,0.6)',
                color: micActive ? '#F5F3FF' : 'rgba(255,255,255,0.7)',
              }}
              onClick={() => setMicActive(!micActive)}
              title={micActive ? 'Микрофон включён' : 'Включить микрофон'}
            >
              🎤
            </button>
            <button
              style={{
                padding: '1px 7px', borderRadius: 4, fontSize: 10, cursor: 'pointer',
                border: `1px solid ${v2On ? '#A855F7' : 'rgba(255,255,255,0.16)'}`,
                background: v2On ? 'rgba(168,85,247,0.28)' : 'rgba(12,10,20,0.6)',
                color: v2On ? '#E9D5FF' : 'rgba(255,255,255,0.7)',
              }}
              onClick={() => { resetPitchFrames(); setV2On(v => !v); }}
              title="Движок питча: V1 старый / V2 новый"
            >
              {v2On ? 'V2' : 'V1'}
            </button>
            <button
              style={{
                padding: '1px 7px', borderRadius: 4, fontSize: 10, cursor: 'pointer',
                border: `1px solid ${kbOn ? 'rgba(167,139,250,0.55)' : 'rgba(255,255,255,0.16)'}`,
                background: kbOn ? 'rgba(168,85,247,0.2)' : 'rgba(12,10,20,0.6)',
                color: kbOn ? '#E9D5FF' : 'rgba(255,255,255,0.7)',
              }}
              onClick={() => setKbOn(v => !v)}
              title={kbOn ? 'Свернуть клавиатуру — полотно на весь Док' : 'Развернуть клавиатуру'}
            >
              keys
            </button>
            {v2On && metrics && metrics.total > 0 && (
              <span style={{
                fontSize: 10, color: 'rgba(196,181,253,0.85)',
                background: 'rgba(12,10,20,0.55)', padding: '1px 6px', borderRadius: 4,
              }}>
                ref {metrics.refPct.toFixed(0)}% · blind {metrics.blindPct.toFixed(0)}%
                {metrics.octUp > 0 ? ` · oct ${metrics.octUp}` : ''}
              </span>
            )}
            {v2On && (
              <button
                style={{
                  padding: '1px 7px', borderRadius: 4, fontSize: 10, cursor: 'pointer',
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: 'rgba(12,10,20,0.6)', color: 'rgba(255,255,255,0.7)',
                }}
                onClick={onExportPitchLog}
                title="Выгрузить лог кадров V2 в .json"
              >⭳ лог</button>
            )}
          </div>

          <PianoRoll
            vocalNote={vocal.note}
            micNote={micNote}
            vocalCents={vocalCents}
            micCents={micCents}
            active={isPlaying || micActive}
            trackTimeSec={trackTimeSec}
            fill
          />
          {kbOn && <PianoKeyboardS702 vocalNote={vocal.note} micNote={micNote} />}
        </div>
      )}

      {!s702Flag && <PianoKeyboard vocalNote={vocal.note} micNote={micNote} />}
    </div>
  );
}
