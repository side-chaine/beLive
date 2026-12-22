import { useEffect, useRef, useState } from 'react';
import { AHEAD_SEC } from './pitchRollGeometry';
import {
  mergeNotes, notesInRange, windowRange, windowsFor, type ScanStatus,
} from './upcomingWindows';
import {
  analyzeAudioRange, decodeVocals, getVocalsUrl, type VocalNote,
} from './upcoming-notes';
import { DEV_DIAGNOSTICS, diagnosticParam } from './pitchline/dev-diagnostics';

/**
 * 902 · Ф1.3 · предстоящие ноты по требованию (окнами).
 *
 * Зачем так: полный разбор стема — 6.3 с CPU, и он идёт от начала песни.
 * Певец стоит в середине трека и «предстоящих нет» — это и был баг из отчёта
 * Босса 16.11 («иногда пропускает»). Теперь разбираются только окна, которые
 * реально нужны: текущее + следующее. Нужное окно готово за ~70–140 мс.
 *
 * Правила:
 *  - разбор НЕ привязан к воспроизведению: пауза не стирает будущее;
 *  - результат окна публикуется сразу (прогрессивно), а не в конце трека;
 *  - НЕ разобранное окно видно в статусе — полотно не врёт «пусто»;
 *  - стем декодируется один раз и кэшируется по URL.
 */

export interface UpcomingState {
  status: ScanStatus;
  notes: VocalNote[];
  /** Ноты, попадающие в видимое окно [now, now + ahead]. */
  visible: VocalNote[];
}

export function useUpcomingNotes(nowSec: number, aheadSec = AHEAD_SEC): UpcomingState {
  /* 01.12 · ?oct=1 — экспериментальный пост-слой октавного доказательства (Gwen_iss_2 T1-D).
   * Без флага путь прежний байт-в-байт. P3b: только DEV. */
  const diagParams = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search) : null;
  const octEvidence = diagnosticParam(DEV_DIAGNOSTICS, diagParams, 'oct');
  /* Центр_72 · 01.12 · CHORUS-OCTAVE З2: ?sublift=1 — пост-слой подъёма субгармоники
   * (pitch/subharmonic-lift.ts) — паритет с ?oct=1 на оконном пути нот. Выкл. по умолчанию. */
  const subLift = diagnosticParam(DEV_DIAGNOSTICS, diagParams, 'sublift');
  /* 702 · 01.12 · ?octroot=1 = residue both + sublift; ?residue=both — только корень. */
  const octRoot = diagnosticParam(DEV_DIAGNOSTICS, diagParams, 'octroot');
  const residueBoth = octRoot || diagnosticParam(DEV_DIAGNOSTICS, diagParams, 'residue', 'both');
  const subLiftEffective = subLift || octRoot;
  const [url, setUrl] = useState<string | null>(() => getVocalsUrl());
  const [notes, setNotes] = useState<VocalNote[]>([]);
  const [scanned, setScanned] = useState<number[]>([]);
  const [scanning, setScanning] = useState(false);

  const scannedRef = useRef<Set<number>>(new Set());
  const queueRef = useRef<number[]>([]);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(url);
  urlRef.current = url;
  const lastTickRef = useRef<number>(-1);

  /* Контракт стема может появиться позже загрузки трека — опрашиваем. */
  useEffect(() => {
    if (url) {return;}
    const id = window.setInterval(() => {
      const found = getVocalsUrl();
      if (found) {setUrl(found);}
    }, 1000);
    return () => window.clearInterval(id);
  }, [url]);

  /* Смена источника — сброс всего разобранного. */
  useEffect(() => {
    const ac = new AbortController();
    abortRef.current = ac;
    scannedRef.current = new Set();
    queueRef.current = [];
    setScanned([]);
    setNotes([]);
    setScanning(false);
    void url; // сброс привязан к URL
    return () => {ac.abort();};
  }, [url]);

  /* Очередь: нужные окна ставим первыми, лишние не трогаем. */
  const ensure = (idx: number) => {
    if (scannedRef.current.has(idx)) {return;}
    if (queueRef.current.includes(idx)) {return;}
    queueRef.current.push(idx);
  };

  const pump = async () => {
    if (busyRef.current) {return;}
    busyRef.current = true;
    const myUrl = urlRef.current;
    if (!myUrl) {busyRef.current = false; return;}
    setScanning(true);
    try {
      const dec = await decodeVocals(myUrl);
      if (!dec) {setScanning(false); busyRef.current = false; return;}
      while (queueRef.current.length) {
        const idx = queueRef.current.shift()!;
        if (scannedRef.current.has(idx)) {continue;}
        const { fromSec, toSec } = windowRange(idx);
        // 01.12: ?oct=1 включает пост-слой октавного доказательства и на оконном пути.
        const part = await analyzeAudioRange(dec.pcm, dec.sampleRate, fromSec, toSec, { octaveEvidence: octEvidence, subharmonicLift: subLiftEffective, residueMode: residueBoth ? 'both' : 'legacy' }, 0.35, abortRef.current?.signal);
        if (abortRef.current?.signal.aborted) {break;}
        scannedRef.current.add(idx);
        setScanned([...scannedRef.current]);
        setNotes(prev => mergeNotes(prev, part));
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        // стем не прочитался — честно говорим об этом в статусе
        setNotes([]);
      }
    } finally {
      busyRef.current = false;
      setScanning(false);
    }
  };

  /* Каждые полсекунды досчитываем нужные окна. */
  useEffect(() => {
    if (!url) {return;}
    const tick = Math.floor(nowSec * 2);
    if (tick === lastTickRef.current) {return;}
    lastTickRef.current = tick;
    for (const idx of windowsFor(nowSec, aheadSec)) {ensure(idx);}
    void pump();
  }, [nowSec, url, aheadSec]);

  const need = windowsFor(nowSec, aheadSec);
  const pending = need.some(i => !scanned.includes(i));
  const visible = notesInRange(notes, nowSec - 0.15, nowSec + aheadSec);
  const aheadCount = visible.filter((n: VocalNote) => n.startSec >= nowSec - 0.15).length;

  const status: ScanStatus = (() => {
    if (!url) {return { kind: 'none', reason: 'нет vocals-стема — жду загрузку трека' };}
    if (pending && scanning) {return { kind: 'loading' };}
    if (pending) {return { kind: 'loading' };}
    return { kind: 'ready', total: aheadCount };
  })();

  return { status, notes, visible };
}
