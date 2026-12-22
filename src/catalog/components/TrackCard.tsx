import { useSyncExternalStore } from 'react';
import { useTrackStore } from '../../stores/track.store';
import { useCatalogStore } from '../store/catalog.store';
import { useMvsepStore } from '../../stores/mvsep.store';
import { CoverArt } from '../../components/CoverArt';
import { AvatarEngine } from '../../avatar/AvatarEngine';
import { T } from '../theme';
import { parseTrackName } from '../types';
import { CamelotWheel } from './CamelotWheel';
import { CAMELOT_NAMES_RU, camelotViewMode } from '../camelot-wheel';
import { useTrackStats } from '../hooks/useTrackStats';
import { formatLastDay } from '../../services/practice-journal/aggregate';
import { isTrackAnalysisPending, subscribeAnalysisQueue } from '../../services/audio-analysis-queue.service';
import { BackSplitControl } from './BackSplitControl';

interface Props {
  selectedTrackId: number | null;
  onDelete: (id: number, label: string) => void;
}

export function TrackCard({ selectedTrackId, onDelete }: Props) {
  const tracks = useTrackStore(s => s.tracksMeta);
  const activeJobs = useMvsepStore(s => s.activeJobs);
  const camelotLibrary = useCatalogStore(s => s.camelotLibrary);
  const camelotFilter = useCatalogStore(s => s.camelotFilter);
  const toggleCamelotFilter = useCatalogStore(s => s.toggleCamelotFilter);
  const colorMode = useCatalogStore(s => s.colorMode);
  const track = selectedTrackId == null ? undefined : tracks.find(t => Number(t.id) === selectedTrackId);
  const tracksTotal = tracks.length;
  // C1.1 ADD8: без выбранного трека Камелот показывает карту библиотеки (map), а не пустоту.
  const camelotMode = camelotViewMode(Boolean(track), tracksTotal);
  // C1.2 ADD9: статус «анализирую…» — пока выбранный трек в очереди локального аудио-анализа.
  const analyzing = useSyncExternalStore(
    subscribeAnalysisQueue,
    () => selectedTrackId != null && isTrackAnalysisPending(selectedTrackId),
  );
  // C2 P2: реальные счётчики практики (owner-scoped журнал)
  const stats = useTrackStats(selectedTrackId != null ? String(selectedTrackId) : null, track?.blockIds ?? []);

  if (!track) {
    return (
      <div className="bl-track-card bl-track-card--empty" data-testid="track-card-empty">
        <CamelotWheel
          mode={camelotMode}
          totalTracks={tracksTotal}
          counts={camelotLibrary.index.counts}
          selectedKey={null}
          filter={camelotFilter}
          colorMode={colorMode}
          source="источник не указан"
          conflict={false}
          onToggleKey={toggleCamelotFilter}
        />
        <AvatarEngine mode="compact" />
        <div style={{ fontSize: 11, color: T.mute, textAlign: 'center', marginTop: 10 }}>
          Выбери трек в каталоге
        </div>
      </div>
    );
  }

  const p = parseTrackName(track.title || '');
  const label = p.artist ? `${p.artist} — ${p.title}` : p.title || `Track ${track.index + 1}`;
  const info = selectedTrackId == null ? undefined : camelotLibrary.byTrack[selectedTrackId];
  const backRunning = [...activeJobs.values()].some(
    (j) => j.kind === 'back' && String(j.trackId) === String(track.id),
  );

  return (
    <div className="bl-track-card bl-track-card--selected" data-testid="track-card">
      <CamelotWheel
        mode={camelotMode}
        totalTracks={tracksTotal}
        counts={camelotLibrary.index.counts}
        selectedKey={info?.key ?? null}
        analyzing={analyzing}
        keyLabelRu={info?.key ? CAMELOT_NAMES_RU[info.key] : null}
        colorMode={colorMode}
        filter={camelotFilter}
        source={info?.source ?? 'источник не указан'}
        conflict={info?.status === 'conflicting'}
        onToggleKey={toggleCamelotFilter}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <CoverArt url={track.coverArtUrl} title={track.title} size={44} borderRadius={8} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            data-testid="track-card-title"
            style={{ fontSize: 13, fontWeight: 600, color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >{label}</div>
          {info?.bpm != null && (
            <div
              className="bl-track-meta"
              data-testid="track-card-meta"
              title={`${info.bpm} BPM · ${info.source}${info.bpmConflict ? ' · Источники расходятся' : ''}`}
            >
              {info.bpm} BPM
              {info.bpmConflict && <span className="bl-track-meta-conflict" title="Источники расходятся"> ≠</span>}
            </div>
          )}
        </div>
        {/* ADD18 (§4): × удаления в конце строки названия (вместо отдельной строки «Удалить трек») */}
        <button
          type="button"
          data-testid="track-card-delete"
          className="bl-track-card-delete"
          aria-label={`Удалить трек: ${label}`}
          title="Удалить трек"
          onClick={() => onDelete(Number(track.id), label)}
        >×</button>
      </div>

      {/* ADD16 §3 / ADD17: «Моя практика» — плейсхолдер до прод-статистики (C2), без фейковых чисел */}
      <div className="bl-practice" data-testid="practice-block">
        <div className="bl-practice-title">МОЯ ПРАКТИКА</div>
        <div className="bl-practice-grid">
          <div className="bl-practice-tile">
            <span className="bl-practice-value" data-testid="practice-minutes">{stats && stats.minutes > 0 ? String(stats.minutes) : '—'}</span>
            <span className="bl-practice-label">минут с треком</span>
          </div>
          <div className="bl-practice-tile">
            <span className="bl-practice-value" data-testid="practice-runs">{stats && stats.runs > 0 ? String(stats.runs) : '—'}</span>
            <span className="bl-practice-label">прогонов</span>
          </div>
          <div className="bl-practice-tile">
            <span className="bl-practice-value" data-testid="practice-blocks">{stats && stats.blockRuns > 0 ? String(stats.blockRuns) : '—'}</span>
            <span className="bl-practice-label">Блок Loop</span>
          </div>
          <div className="bl-practice-tile">
            <span className="bl-practice-value" data-testid="practice-last">{stats?.lastDay ? formatLastDay(stats.lastDay) : '—'}</span>
            <span className="bl-practice-label">последний раз</span>
          </div>
        </div>
        <div className="bl-practice-hint" data-testid="practice-hint">
          {stats && (stats.minutes > 0 || stats.runs > 0 || stats.blockRuns > 0 || stats.lastDay !== null) ? '' : 'Статистика появится после первой репетиции'}
        </div>
      </div>
      <div className="bl-track-card-back" data-testid="track-card-back">
        <BackSplitControl meta={track} backRunning={backRunning} trackLabel={label} />
      </div>
    </div>
  );
}
