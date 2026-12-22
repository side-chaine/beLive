import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { RollCanvas } from '../RollCanvas';
import { PianoRoll } from '../PianoRoll';
import { PianoKeyboardS702 } from '../PianoKeyboardS702';
import { TelemetryRail } from '../TelemetryRail';
import { useMarkersStore } from '../../stores/markers.store';
import { WINDOW_SEC, zoomByBlock, zoomTarget, type RollSample } from '../pitchRollGeometry';
import type { VocalNote } from '../upcoming-notes';

/**
 * 902 · DEV-превью Ф1.3 (только песок, только dev-сервер).
 *
 * Зачем: клавиатуру и полотно надо смотреть глазами, не загружая трек и не
 * включая микрофон. Здесь тот же RollCanvas и та же PianoKeyboardS702, что в
 * приложении, но с моками и ползунком времени: можно проскроллить «сейчас» и
 * увидеть, что слева факт, справа — предстоящие.
 *
 * Страница НЕ попадает в прод-сборку: vite собирает только index.html.
 */

const NOTES = ['C4', 'D#4', 'E4', 'F#4', 'A4', 'B4', 'C#5', 'E5'];
// блоки TrackMap (мок для превью): цвета — из канонического контракта блоков
const MOCK_SECTIONS = [
  { start: 0, end: 3, color: '#2196F3', label: 'Intro' },
  { start: 3, end: 6, color: '#4CAF50', label: 'Verse 1' },
  { start: 6, end: 9, color: '#FFC107', label: 'Pre-Chorus' },
  { start: 9, end: 13, color: '#F44336', label: 'Chorus 1' },
  { start: 13, end: 17, color: '#9C27B0', label: 'Bridge' },
];

const MELODY: VocalNote[] = [
  { startSec: 3, endSec: 3.8, midi: 60, note: 'C4', depth: 0.1 },
  { startSec: 4.0, endSec: 4.7, midi: 63, note: 'D#4', depth: 0.1 },
  { startSec: 5.0, endSec: 5.9, midi: 64, note: 'E4', depth: 0.1 },
  { startSec: 6.2, endSec: 7.1, midi: 66, note: 'F#4', depth: 0.1 },
  { startSec: 7.4, endSec: 8.2, midi: 69, note: 'A4', depth: 0.1 },
  { startSec: 8.6, endSec: 9.5, midi: 71, note: 'B4', depth: 0.1 },
  { startSec: 9.9, endSec: 10.8, midi: 73, note: 'C#5', depth: 0.1 },
  { startSec: 11.2, endSec: 12.4, midi: 76, note: 'E5', depth: 0.1 },
  // «рык»: нота слышна, но точная высота не определяется — так это и рисуем
  { startSec: 13.0, endSec: 13.9, midi: 73, note: 'C#5', depth: 0.1, aperiodicity: 0.72 },
  { startSec: 14.3, endSec: 15.4, midi: 69, note: 'A4', depth: 0.1 }, // SEESAW-BLOCK
  { startSec: 15.6, endSec: 16.3, midi: 63, note: 'D#4', depth: 0.1 },
  { startSec: 16.3, endSec: 17.0, midi: 51, note: 'D#3', depth: 0.1 },
  { startSec: 17.0, endSec: 17.7, midi: 63, note: 'D#4', depth: 0.1 },
  { startSec: 17.7, endSec: 18.4, midi: 51, note: 'D#3', depth: 0.1 },
  { startSec: 18.4, endSec: 19.1, midi: 63, note: 'D#4', depth: 0.1 },
  // изолированный выброс — свернётся в регистр
  { startSec: 19.4, endSec: 19.7, midi: 51, note: 'D#3', depth: 0.1 },
  { startSec: 19.9, endSec: 20.9, midi: 63, note: 'D#4', depth: 0.1 },
  // REGION: целый регион октавой ниже (припев/второй голос) — свертка не применяется
  { startSec: 21.2, endSec: 21.9, midi: 51, note: 'D#3', depth: 0.1 },
  { startSec: 21.9, endSec: 22.6, midi: 53, note: 'E3', depth: 0.1 },
  { startSec: 22.6, endSec: 23.3, midi: 51, note: 'D#3', depth: 0.1 },
  { startSec: 23.3, endSec: 24.0, midi: 53, note: 'E3', depth: 0.1 },
  { startSec: 24.4, endSec: 25.4, midi: 63, note: 'D#4', depth: 0.1 },
];

/**
 * История: та же мелодия, но «спето» как поёт человек —
 * вибрато 5.5 Гц, ±35 ¢, с разгоном амплитуды в начале ноты.
 * Микрофон (mic) — тот же контур, но на 6 ¢ ниже и с чуть меньшей амплитудой.
 */
function mockHistory(nowSec: number): RollSample[] {
  const out: RollSample[] = [];
  const from = Math.max(0, nowSec - WINDOW_SEC * 0.5 - 1);
  for (let t = from; t <= nowSec; t += 0.02) {
    const seg = MELODY.find(n => t >= n.startSec && t <= n.endSec);
    if (!seg) {out.push({ tt: t, vocal: null, mic: null, vocalCents: null, micCents: null }); continue;}
    const into = t - seg.startSec;
    const ramp = Math.min(1, into / 0.35);              // вибрато включается не сразу
    const depth = 35 * ramp;
    const vib = depth * Math.sin(2 * Math.PI * 5.5 * into);
    const drift = 6 * Math.sin(2 * Math.PI * 0.7 * t);  // медленный «съезд» высоты
    out.push({
      tt: t, vocal: seg.note, mic: seg.note,
      vocalCents: +(vib + drift).toFixed(1),
      micCents: +(vib * 0.85 + drift - 6).toFixed(1),
    });
  }
  return out;
}


/** 16-битный WAV из мелодии: настоящий стем для настоящего разбора. */
function makeVocalsWav(notes: VocalNote[], durSec = 24, sr = 24000): string {
  const n = Math.floor(sr * durSec);
  const pcm = new Float32Array(n);
  const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  for (const note of notes) {
    const a = Math.floor(note.startSec * sr);
    const b = Math.min(n, Math.floor(note.endSec * sr));
    const hz = midiToHz(note.midi);
    for (let i = a; i < b; i++) {
      const t = (i - a) / sr;
      const env = Math.min(1, t / 0.02, (b - i) / (sr * 0.03));
      // голос = основной тон + 2-я гармоника с лёгким вибрато
      const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t);
      pcm[i] += env * (0.30 * Math.sin(2 * Math.PI * hz * vib * t)
        + 0.09 * Math.sin(4 * Math.PI * hz * vib * t));
    }
  }
  const buf = new ArrayBuffer(44 + n * 2);
  const dv = new DataView(buf);
  const w = (o: number, v: string) => { for (let i = 0; i < v.length; i++) {dv.setUint8(o + i, v.charCodeAt(i));} };
  w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  w(36, 'data'); dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, pcm[i]));
    dv.setInt16(44 + i * 2, v * 0x7fff, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

function LiveSection({ now, activeNote }: { now: number; activeNote: string | null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Кладём синтетический стем туда, откуда его берёт приложение.
    const w = window as any;
    w.__belive = w.__belive || {};
    w.__belive.trackUrls = { instrumentalUrl: null, vocalsUrl: makeVocalsWav(MELODY) };
    // 902 · блоки TrackMap: чтобы настоящий PianoRoll в превью тоже считал зум ПО БЛОКУ
    useMarkersStore.getState().setSections(
      MOCK_SECTIONS.map(b => ({ ...b, id: `preview-${b.label}`, end: b.end }) as any),
    );
    setReady(true);
    return () => { w.__belive.trackUrls.vocalsUrl = null; };
  }, []);
  if (!ready) {return null;}
  return (
    <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(34,197,94,0.3)', marginTop: 18 }}>
      <div style={{ padding: '6px 10px', fontSize: 11, color: '#86EFAC', background: 'rgba(34,197,94,0.08)' }}>
        как в приложении: настоящий PianoRoll, настоящий разбор стема (кусками, без блокировки вкладки)
      </div>
      <PianoRoll vocalNote={activeNote} micNote={null} active trackTimeSec={now} />
      <div style={{ padding: '4px 10px', fontSize: 10, color: 'rgba(255,255,255,0.45)' }}>
        стем = синтетическая мелодия 24 с, 16-бит WAV · разбор идёт по 2 с звука с уступанием UI
      </div>
    </div>
  );
}


/**
 * 902 · зум-демо (слово Босса 17.11): та же фраза, что он показал на скриншоте —
 * A4 F4 F#4 D#4 E4 C#4 G4 — плюс ОДНА ложная низкая нота C3 (октавная ошибка детекта).
 * Слева — старый расчёт по видимому окну, справа — новый по блоку с отсечкой выбросов.
 */
const ZOOM_DEMO: VocalNote[] = [
  { startSec: 1.0, endSec: 1.6, midi: 61, note: 'C#4', depth: 0.1 },
  { startSec: 2.0, endSec: 2.6, midi: 63, note: 'D#4', depth: 0.1 },
  { startSec: 3.0, endSec: 3.6, midi: 64, note: 'E4', depth: 0.1 },
  { startSec: 4.0, endSec: 4.6, midi: 65, note: 'F4', depth: 0.1 },
  { startSec: 5.0, endSec: 5.6, midi: 66, note: 'F#4', depth: 0.1 },
  { startSec: 6.0, endSec: 6.6, midi: 67, note: 'G4', depth: 0.1 },
  { startSec: 7.0, endSec: 7.9, midi: 69, note: 'A4', depth: 0.1 },
  { startSec: 4.5, endSec: 4.7, midi: 48, note: 'C3', depth: 0.1 }, // ← ложная октава
];

function ZoomDemo() {
  const before = zoomTarget(ZOOM_DEMO.map(n => ({ note: n.note, startSec: n.startSec, endSec: n.endSec })), 10);
  const after = zoomByBlock(ZOOM_DEMO, { minSpan: 10, maxSpan: 24 });
  const samples: RollSample[] = [];
  const panel = (z: { base: number; span: number }, title: string, sub: string) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 12, marginBottom: 6 }}>
        <b>{title}</b>{' '}
        <span style={{ opacity: 0.6, fontVariantNumeric: 'tabular-nums' }}>
          диапазон {z.span} полутонов
        </span>
      </div>
      <div style={{ height: 260, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(167,139,250,0.22)' }}>
        <RollCanvas
          nowSec={0.5}
          samples={samples}
          upcoming={ZOOM_DEMO}
          status={{ kind: 'ready', total: ZOOM_DEMO.length }}
          sections={MOCK_SECTIONS}
          fill
          zoom={z}
        />
      </div>
      <div style={{ fontSize: 11, opacity: 0.6, marginTop: 6 }}>{sub}</div>
    </div>
  );
  return (
    <div style={{ marginTop: 18 }}>
      <div style={{ fontSize: 13, marginBottom: 8 }}>
        зум: по видимому окну (было) против зума по блоку TrackMap (стало)
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        {panel(before, 'было', 'ложная C3 в окне растягивала полотно: нота мельче, половина пустая')}
        {panel(after, 'стало', 'медиана блока + отсечка выбросов: те же ноты, крупнее в 2 с лишним раза')}
      </div>
    </div>
  );
}

function App() {
  const [now, setNow] = useState(8.8);
  const [fold, setFold] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState<string | null>('E4');

  useEffect(() => {
    if (!playing) {return;}
    const id = window.setInterval(() => {
      setNow(n => (n >= 16 ? 3 : +(n + 0.06).toFixed(2)));
    }, 60);
    return () => window.clearInterval(id);
  }, [playing]);

  const samples = useMemo(() => mockHistory(now), [now]);
  const seg = MELODY.find(n => now >= n.startSec && now <= n.endSec);
  const color = '#86EFAC';

  useEffect(() => {setActive(seg ? seg.note : null);}, [seg?.note]);

  return (
    <div style={{
      minHeight: '100vh', padding: 24, color: '#e9e9f2',
      background: 'radial-gradient(1200px 500px at 50% -10%, #1a1330 0%, #0a0a10 60%, #06060a 100%)',
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      <h1 style={{ fontSize: 18, margin: '0 0 4px' }}>beLive · 902 · превью Ф1.3 (песок, DEV)</h1>
      <p style={{ fontSize: 12, opacity: 0.65, margin: '0 0 18px' }}>
        Слева от маркера — что уже спето. Справа — предстоящие ноты, которые певец должен увидеть заранее.
      </p>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10, fontSize: 12 }}>
        <button onClick={() => setPlaying(p => !p)} style={btn}>{playing ? '⏸ пауза' : '▶ play'}</button>
        <input
          type="range" min={2} max={26} step={0.05} value={now}
          onChange={e => setNow(Number(e.target.value))}
          style={{ width: 320 }}
        />
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>now = {now.toFixed(2)} с</span>
        <span style={{ opacity: 0.6 }}>окно {WINDOW_SEC} с · маркер 50 %</span>
        <button onClick={() => setFold(f => !f)} style={btn}>
          {fold ? 'свёртка: ВКЛ' : 'свёртка: выкл'}
        </button>
      </div>

      {/* как в Доке без клавиатуры: полотно на всю доступную высоту */}
      <div style={{
        height: 330, display: 'flex', flexDirection: 'column',
        borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(167,139,250,0.22)',
      }}>
        <RollCanvas
          nowSec={now}
          samples={samples}
          upcoming={MELODY}
          status={{ kind: 'ready', total: MELODY.length }}
          sections={MOCK_SECTIONS}
          fold={fold}
          fill
        />
      </div>

      <div style={{ marginTop: 10, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(167,139,250,0.16)' }}>
        <PianoKeyboardS702 vocalNote={active} micNote={null} />
      </div>

      <ZoomDemo />

      <LiveSection now={now} activeNote={active} />

      {/* Левая колонка телеметрии — то, что Босс просил показать крупно */}
      <div style={{ marginTop: 18, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <div style={{
          borderRadius: 12, border: '1px solid rgba(167,139,250,0.22)',
          background: 'linear-gradient(180deg, rgba(22,22,30,0.9), rgba(13,13,19,0.88))',
          width: 300,
        }}>
          <TelemetryRail mock width={298} />
        </div>
        <div style={{ fontSize: 12, opacity: 0.65, maxWidth: 560, lineHeight: 1.6 }}>
          <b style={{ color: '#DDD6FE' }}>Y · высота</b> — квадрат: зелёная середина = «в строю» (±25 ¢),
          живая точка и след 1.2 с показывают, куда уехал голос.<br />
          <b style={{ color: '#DDD6FE' }}>X · ритм</b> — квадрат-плейсхолдер: синхрон по словам придёт
          отдельной волной, сетка уже стоит.<br />
          <b style={{ color }}>Среднее</b> крупно снизу: цвет непрерывно от зелёного (попал) к красному (мимо),
          плюс «в строю N %». Это и есть главный инструмент телеметрии.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        {NOTES.map(n => (
          <button key={n} onClick={() => setActive(n)} style={btn}>{n}</button>
        ))}
        <button onClick={() => setActive(null)} style={btn}>нет ноты</button>
      </div>

      <p style={{ fontSize: 11, opacity: 0.55, marginTop: 16 }}>
        Проверяется глазами: (1) чёрные клавиши не обрезаны активной; (2) клавиши не «пятнами»
        — края гасит общая маска; (3) у активной есть луч и чип с нотой; (4) предстоящие ноты
        справа от маркера и не уезжают при скролле.
      </p>
    </div>
  );
}

const btn: React.CSSProperties = {
  padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 12,
  border: '1px solid rgba(167,139,250,0.35)', background: 'rgba(88,28,135,0.35)', color: '#EEE',
};

const el = document.getElementById('root');
if (el) {createRoot(el).render(<App />);}
