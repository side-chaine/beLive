import { useEffect, useState, type CSSProperties } from 'react';
import { centsColor, getTelemetryStats, subscribePitch, type TelemetryStats } from './pitchTelemetry';

/**
 * 902 · левая колонка «телеметрия» (песок, ?s702=1).
 *
 * Слово Босса 16.11 ~16:4x: «два квадрата крупно: сверху Y — высота, снизу X — ритм,
 * и снизу крупно среднее значение, которое меняется цветом: зелёный — попал, красный — нет».
 *
 *   ┌──────────────┐
 *   │   Y · ВЫСОТА │  квадрат: цель по центру, живая точка отклонения, след 1.2 с
 *   ├──────────────┤
 *   │   X · РИТМ   │  квадрат-плейсхолдер: синхрон по словам появится отдельной волной
 *   ├──────────────┤
 *   │    12 ¢      │  крупное среднее, цвет непрерывно зелёный→красный
 *   │  в строю 84% │
 *   └──────────────┘
 *
 * Компонент самодостаточный (inline-стили, без CSS-классов) — его же рендерит
 * DEV-превью, поэтому видно до подключения приложения.
 */

export interface TelemetryRailProps {
  width?: number;
  /** для превью: показывать мок-данные, если живых нет */
  mock?: boolean;
}

const card: CSSProperties = {
  position: 'relative',
  width: '100%',
  aspectRatio: '1 / 1',
  borderRadius: 10,
  border: '1px solid rgba(167,139,250,0.22)',
  background: 'linear-gradient(180deg, rgba(26,20,46,0.75) 0%, rgba(12,10,20,0.9) 100%)',
  overflow: 'hidden',
};

const cap: CSSProperties = {
  position: 'absolute', top: 8, left: 10, zIndex: 3,
  fontSize: 10, letterSpacing: '1.2px', color: 'rgba(196,181,253,0.75)',
  textTransform: 'uppercase',
};

function useStats(mock: boolean): TelemetryStats & { live: boolean } {
  const [st, setSt] = useState<TelemetryStats>(() => getTelemetryStats());
  useEffect(() => {
    const id = window.setInterval(() => setSt(getTelemetryStats()), 120);
    const un = subscribePitch(() => setSt(getTelemetryStats()));
    return () => { window.clearInterval(id); un(); };
  }, []);
  if (st.n > 0 || !mock) {return { ...st, live: st.n > 0 };}

  // мок: плавное «живое» отклонение, чтобы форма читалась без микрофона
  const t = Date.now() / 1000;
  const series = Array.from({ length: 90 }, (_, i) => ({
    t: i,
    c: 14 * Math.sin(2 * Math.PI * 0.23 * (t - (90 - i) * 0.03)) + 9 * Math.sin(2 * Math.PI * 5.5 * (t - (90 - i) * 0.03)) + 6,
  }));
  return { avgCents: 13.4, inTunePct: 86, n: 90, series, note: 'C#4', live: false };
}

function PitchSquare({ st }: { st: TelemetryStats }) {
  const last = st.series.at(-1)?.c ?? 0;
  const clamp = (c: number) => Math.max(-50, Math.min(50, c));
  return (
    <div style={card} data-s702-telemetry="pitch">
      <span style={cap}>Y · высота</span>

      {/* сетка и цель */}
      <div style={{ position: 'absolute', inset: '26px 14px 14px 14px', borderRadius: 6, overflow: 'hidden' }}>
        {[0.25, 0.5, 0.75].map(k => (
          <div key={k} style={{
            position: 'absolute', left: 0, right: 0, top: `${k * 100}%`, height: 1,
            background: k === 0.5 ? 'rgba(134,239,172,0.5)' : 'rgba(255,255,255,0.07)',
          }} />
        ))}
        {/* ±25 ¢ — «в строю» */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: '30%', height: '40%', background: 'rgba(134,239,172,0.07)' }} />

        {/* след последних 1.2 с */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
          {st.series.length > 1 && (
            <path
              d={st.series.map((p, i) => `${i === 0 ? 'M' : 'L'}${(i / (st.series.length - 1)) * 100},${50 - (clamp(p.c) / 50) * 45}`).join(' ')}
              fill="none" stroke={centsColor(Math.abs(st.avgCents), 0.85)} strokeWidth="1.4"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {/* текущая точка */}
        <div style={{
          position: 'absolute', right: 2, top: `${50 - (clamp(last) / 50) * 45}%`,
          width: 9, height: 9, marginTop: -4, borderRadius: 5,
          background: centsColor(Math.abs(last)),
          boxShadow: `0 0 10px ${centsColor(Math.abs(last), 0.9)}`,
        }} />
      </div>

      <span style={{
        position: 'absolute', right: 10, bottom: 8, fontSize: 10,
        color: 'rgba(255,255,255,0.55)', fontVariantNumeric: 'tabular-nums',
      }}>{st.note ?? '—'}</span>
    </div>
  );
}

function RhythmSquare() {
  return (
    <div style={card} data-s702-telemetry="rhythm">
      <span style={cap}>X · ритм</span>
      <div style={{ position: 'absolute', inset: '26px 14px 14px 14px', borderRadius: 6, overflow: 'hidden' }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', top: 0, bottom: 0, left: `${(i / 8) * 100}%`, width: 1,
            background: 'rgba(255,255,255,0.06)',
          }} />
        ))}
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: 1, background: 'rgba(134,239,172,0.45)' }} />
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: 4,
        }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: 'rgba(255,255,255,0.22)' }}>—</span>
          <span style={{ fontSize: 10, color: 'rgba(196,181,253,0.6)', letterSpacing: '0.4px' }}>по словам · скоро</span>
        </div>
      </div>
    </div>
  );
}

export function TelemetryRail({ width, mock = false }: TelemetryRailProps) {
  const st = useStats(mock);
  const color = centsColor(st.avgCents);

  return (
    <div style={{ width, display: 'flex', flexDirection: 'column', gap: 10, padding: '10px 10px 12px' }}
      data-s702-telemetry-rail="on" aria-label="Телеметрия репетиции">
      <div style={{
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
        fontSize: 10, letterSpacing: '1.2px', color: 'rgba(196,181,253,0.7)',
      }}>
        <span>Y · X</span>
        <em style={{ fontStyle: 'normal', opacity: 0.6 }}>{st.live ? 'live' : mock ? 'демо' : 'нет данных'}</em>
      </div>

      {!st.live && !mock && (
        <div style={{
          fontSize: 11, lineHeight: 1.5, color: 'rgba(255,255,255,0.55)',
          border: '1px dashed rgba(167,139,250,0.3)', borderRadius: 8, padding: '8px 10px',
        }}>
          Пока нет данных. Нажми <b style={{ color: '#DDD6FE' }}>Mic</b> и спой —
          появятся высота (Y) и попадания в строю.
        </div>
      )}

      <PitchSquare st={st} />
      <RhythmSquare />

      {/* Крупное среднее — цвет непрерывный: зелёный попал → красный нет */}
      <div style={{
        borderRadius: 10, border: `1px solid ${centsColor(st.avgCents, 0.35)}`,
        background: `linear-gradient(180deg, ${centsColor(st.avgCents, 0.10)} 0%, rgba(12,10,20,0.9) 100%)`,
        padding: '10px 12px 12px',
      }}>
        <div style={{ fontSize: 10, letterSpacing: '1.2px', color: 'rgba(196,181,253,0.7)' }}>СРЕДНЕЕ · ВЫСОТА</div>
        <div style={{
          fontSize: 40, fontWeight: 800, lineHeight: 1.05, color,
          fontVariantNumeric: 'tabular-nums', textShadow: `0 0 22px ${centsColor(st.avgCents, 0.45)}`,
        }}>
          {st.avgCents.toFixed(0)}<span style={{ fontSize: 18, fontWeight: 700, marginLeft: 3 }}>¢</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
          <span>в строю {st.inTunePct}%</span>
          <span style={{ color: centsColor(st.avgCents, 0.9) }}>
            {st.avgCents <= 10 ? 'точно' : st.avgCents <= 20 ? 'почти' : st.avgCents <= 35 ? 'мимо' : 'далеко'}
          </span>
        </div>
      </div>
    </div>
  );
}
