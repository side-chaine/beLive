import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { UploadPanel } from '../UploadPanel';
import { sanitizeTrackTitleForSearch } from '../../catalog/types';

vi.mock('../../services/upload.actions', () => ({ resetUploadSession: vi.fn(), handleFileSelect: vi.fn(), clearFile: vi.fn(), saveTrack: vi.fn(), cancelUpload: vi.fn() }));
vi.mock('../../services/auto-lyrics.service', () => ({ extractCleanLyrics: vi.fn(), detectedBlocksToPersistedBlocks: vi.fn() }));

const noop = () => {};

describe('UploadPanel Genius CTA (P2)', () => {
  it('рендерит крупную кнопку-ссылку Genius с правильным href/target/rel', () => {
    render(<UploadPanel onClose={noop} onSaved={noop} autoOpenLyrics pendingTrackId={101} pendingTrackTitle="Amy Winehouse - Back To Black" />);
    const cta = screen.getByTestId('genius-lyrics-cta');
    expect(cta.tagName).toBe('A');
    expect(cta.getAttribute('href')).toBe(`https://genius.com/search?q=${encodeURIComponent(sanitizeTrackTitleForSearch('Amy Winehouse - Back To Black'))}`);
    expect(cta.getAttribute('target')).toBe('_blank');
    expect(cta.getAttribute('rel')).toContain('noopener');
    expect(cta.textContent).toContain('Genius');
    expect(cta.textContent).toContain('ТЫК');
    expect(cta.textContent).toContain('→');
  });

  it('без pendingTrackTitle кнопки нет', () => {
    render(<UploadPanel onClose={noop} onSaved={noop} autoOpenLyrics pendingTrackId={101} pendingTrackTitle={null} />);
    expect(screen.queryByTestId('genius-lyrics-cta')).toBeNull();
  });

  it('Genius CTA имеет класс пульсации (P3)', () => {
    render(<UploadPanel onClose={noop} onSaved={noop} autoOpenLyrics pendingTrackId={101} pendingTrackTitle="Amy Winehouse - Back To Black" />);
    expect(screen.getByTestId('genius-lyrics-cta').className).toContain('belive-genius-pulse');
  });
});
