/**
 * P8 + C1.3: кнопка «Back» внизу Track Card + модалка подтверждения.
 *
 * C1.3: перенесена из строки трека в колонку (sticky). Default/retry — спокойная
 * кнопка (как GO default, без неона); running — приглушена; active (Back готов:
 * hasLead || hasBacking || backSplitStatus === 'done') — «Back ✓» с мягким
 * свечением и aria-pressed=true (клик — без разрушительных действий).
 * Модалка и логика запуска (MVSep, дуэты, квота, оригинал сохраняется) — без изменений.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { backButtonMode } from '../back-split-ui';
import { isBackSplitAvailable, startBackSplit } from '../../services/back-split.service';
import { isWithinDailyLimit } from '../../services/mvsep.service';
import { useMvsepKeyStore } from '../../stores/mvsep-key.store';
import type { TrackMeta } from '../../stores/track.store';

interface Props {
  meta: TrackMeta;
  backRunning?: boolean;
  trackLabel?: string;
}

const CANCEL_STYLE: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid rgba(255,255,255,0.16)',
  color: '#b9b9b9',
  fontSize: 12.5,
  padding: '7px 16px',
  borderRadius: 8,
  cursor: 'pointer',
};

export function BackSplitControl({ meta, backRunning, trackLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [quotaOk, setQuotaOk] = useState(true);

  // Esc закрывает модалку (пока идёт отправка — не закрываем).
  useEffect(() => {
    if (!open) {return;}
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {setOpen(false);}
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy]);

  // P8-03: kill-switch прячет и кнопку, и empty-подпись, и active-индикатор. После хуков — rules of hooks.
  if (!isBackSplitAvailable()) {return null;}

  const mode = backButtonMode(meta, { backRunning });

  if (mode === 'hidden') {return null;}
  if (mode === 'empty') {
    return (
      <span
        data-testid="back-split-empty"
        title="Модель не выделила Back"
        className="bl-back-empty"
      >
        Модель не выделила Back
      </span>
    );
  }
  if (mode === 'active') {
    return (
      <button
        type="button"
        data-testid="back-split-active"
        className="bl-back-btn bl-back-btn--active"
        aria-pressed="true"
        title="Back выделен: вокал без бэка + стем Back"
        onClick={(e) => { e.stopPropagation(); }}
      >
        Back ✓
      </button>
    );
  }
  if (mode === 'running') {
    return (
      <button
        type="button"
        data-testid="back-split-running"
        className="bl-back-btn bl-back-btn--running"
        disabled
        aria-label="Back обрабатывается"
        title="Back обрабатывается — отмена в Пульте"
      >
        <span className="bl-back-pulse" aria-hidden="true">●</span>
        <span>Back…</span>
      </button>
    );
  }

  const retry = mode === 'retry';

  const openModal = () => {
    const byok = !!useMvsepKeyStore.getState().apiKey?.trim();
    setQuotaOk(byok || isWithinDailyLimit());
    setBusy(false);
    setOpen(true);
  };

  const confirm = async () => {
    setBusy(true);
    try {
      const r = await startBackSplit(Number(meta.id));
      if (r === 'skipped_quota') {setQuotaOk(false); return;}
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="back-split-btn"
        className="bl-back-btn"
        aria-label={trackLabel ? `Разделить вокал «${trackLabel}» на Voc и Back` : 'Разделить вокал на Voc и Back'}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); openModal(); }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {retry ? 'Повторить Back' : 'Разделить вокал на Back'}
      </button>

      {open && createPortal(
        <div
          data-testid="back-split-overlay"
          onClick={(e) => { e.stopPropagation(); if (!busy) {setOpen(false);} }}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 10000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Разделить вокал на основной и бэк"
            data-testid="back-split-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 420, maxWidth: '90vw', background: '#14141c',
              border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12,
              padding: 18, color: '#e6e6e6', fontSize: 13, lineHeight: 1.55,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
              Разделить вокал на Voc и Back?
            </div>
            <p style={{ margin: '0 0 8px' }}>
              Аудио вокала уйдёт в MVSep для разделения на основной вокал (Voc) и бэк (Back).
            </p>
            <p style={{ margin: '0 0 8px' }}>
              Это эксперимент: на дуэтах и в треках с двумя голосами Voc может стать неполным
              (одна из линий), а в Back может уйти ведущий голос.
            </p>
            <p style={{ margin: '0 0 8px' }}>
              На треках с бэк-вокалом Voc очистится от бэка; Back появится отдельным стемом.
            </p>
            <p style={{ margin: '0 0 8px' }}>
              Расход: 1 слот суточной квоты MVSep. Оригинал вокала сохраняется.
            </p>
            {!quotaOk && (
              <p style={{ margin: '0 0 8px', color: '#ff8c00' }}>
                Дневной лимит MVSep исчерпан — попробуйте позже.
              </p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button
                type="button"
                data-testid="back-split-cancel"
                autoFocus
                onClick={() => { if (!busy) {setOpen(false);} }}
                style={CANCEL_STYLE}
              >
                Отмена
              </button>
              <button
                type="button"
                data-testid="back-split-confirm"
                disabled={busy || !quotaOk}
                onClick={() => { void confirm(); }}
                style={{
                  background: busy || !quotaOk ? '#3a3a46' : '#81ecec',
                  border: 'none',
                  color: busy || !quotaOk ? '#9a9a9a' : '#101014',
                  fontSize: 12.5,
                  fontWeight: 700,
                  padding: '7px 16px',
                  borderRadius: 8,
                  cursor: busy || !quotaOk ? 'default' : 'pointer',
                }}
              >
                {busy ? 'Отправляю…' : 'Разделить'}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
