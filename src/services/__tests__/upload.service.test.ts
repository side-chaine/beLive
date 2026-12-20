import { describe, it, expect, vi } from 'vitest';
import {
  classifyStemFromFilename,
  isExplicitInstrumentalName,
  resolveZipInstrumentalSlot,
  getFileNameWithoutExtension,
  getFileExtension,
  getBaseNameFromPath,
  createMvsepPlaceholder,
  normalizeZipStemBaseName,
} from '../upload.service';

describe('upload.service — чистые функции', () => {
  describe('classifyStemFromFilename', () => {
    it('instrumental (нет совпадений) → null', () => {
      expect(classifyStemFromFilename('track-name.mp3')).toBeNull();
      expect(classifyStemFromFilename('song.wav')).toBeNull();
    });

    it('vocals → vocal', () => {
      expect(classifyStemFromFilename('track_vocals_')).toBe('vocals');
      expect(classifyStemFromFilename('lead_vocal')).toBe('vocals');
      expect(classifyStemFromFilename('track vox')).toBe('vocals');
    });

    it('drums → drums', () => {
      expect(classifyStemFromFilename('track_drums_')).toBe('drums');
      expect(classifyStemFromFilename('drm_track')).toBe('drums');
    });

    it('bass → bass', () => {
      expect(classifyStemFromFilename('bass_track')).toBe('bass');
      expect(classifyStemFromFilename('track_bass_')).toBe('bass');
    });

    it('guitar → guitar', () => {
      expect(classifyStemFromFilename('guitar_track')).toBe('guitar');
      expect(classifyStemFromFilename('track_gtr')).toBe('guitar');
    });

    it('keys/piano → keys', () => {
      expect(classifyStemFromFilename('keys_track')).toBe('keys');
      expect(classifyStemFromFilename('piano_part')).toBe('keys');
      expect(classifyStemFromFilename('synth_pad')).toBe('keys');
    });

    it('backing vocal → backing (даже если есть vocal)', () => {
      // back_voc содержит "voc" — но должен быть классифицирован как backing, не vocals
      expect(classifyStemFromFilename('back_voc')).toBe('backing');
      expect(classifyStemFromFilename('bgvoc_track')).toBe('backing');
    });

    it('other → other (или null если bare other без разделителей)', () => {
      // bare 'other' keyword removed — 'other_track' больше не совпадает (нет _other_)
      expect(classifyStemFromFilename('other_track')).toBeNull();
      // '_other_' keyword всё ещё активен
      expect(classifyStemFromFilename('track_other_')).toBe('other');
      // 'other_[mvsep' keyword всё ещё активен
      expect(classifyStemFromFilename('track_other_[mvsep.com]')).toBe('other');
    });

    it('case insensitive', () => {
      expect(classifyStemFromFilename('DRUMS')).toBe('drums');
      expect(classifyStemFromFilename('Bass_Track')).toBe('bass');
      expect(classifyStemFromFilename('Guitar_Solo')).toBe('guitar');
    });

    describe('2-stem ZIP promote (W9-UX-005)', () => {
      it('other_[mvsep.com] классифицируется как other stem', () => {
        expect(classifyStemFromFilename('Linkin Park - In the End_other_[mvsep.com]')).toBe('other');
      });

      it('vocals_[mvsep.com] классифицируется как vocals', () => {
        expect(classifyStemFromFilename('Linkin Park - In the End_vocals_[mvsep.com]')).toBe('vocals');
      });

      it('instrumental_[mvsep.com] не имеет совпадений → null (instrumental)', () => {
        expect(classifyStemFromFilename('Linkin Park - In the End_instrumental_[mvsep.com]')).toBeNull();
      });

      it('other_track (без разделителя) → null после удаления bare other', () => {
        expect(classifyStemFromFilename('other_track')).toBeNull();
      });
    });
  });

  describe('ZIP instrumental priority (W7.2 / W6.2)', () => {
    it('explicit _instrumental is detected regardless of ordering', () => {
      expect(isExplicitInstrumentalName('Linkin Park - Numb_instrumental')).toBe(true);
      expect(isExplicitInstrumentalName('Linkin Park - Numb_other')).toBe(false);
    });

    it('_other before _instrumental becomes an additional stem, not the main track', () => {
      const files = [
        'Linkin Park - Numb_bass',
        'Linkin Park - Numb_drums',
        'Linkin Park - Numb_guitar',
        'Linkin Park - Numb_other',
        'Linkin Park - Numb_piano',
        'Linkin Park - Numb_vocals',
        'Linkin Park - Numb_instrumental',
      ];
      const hasExplicit = files.some(isExplicitInstrumentalName);
      expect(hasExplicit).toBe(true);
      // The residual file is met earlier in the ZIP.
      expect(resolveZipInstrumentalSlot(files[3], hasExplicit, false)).toBe('other');
      // The real instrumental still takes the slot when its turn comes.
      expect(resolveZipInstrumentalSlot(files[6], hasExplicit, false)).toBe('explicit');
    });

    it('_other still becomes the instrumental when no explicit instrumental exists', () => {
      expect(resolveZipInstrumentalSlot('Linkin Park - Numb_other', false, false)).toBe('residual');
      // A second residual file after the slot is taken is kept as 'other'.
      expect(resolveZipInstrumentalSlot('Linkin Park - Numb_unclassified', false, true)).toBe('other');
    });

    it('duplicate explicit instrumental is skipped, not loaded twice', () => {
      expect(
        resolveZipInstrumentalSlot('Artist - Title_instrumental_2', true, true),
      ).toBe('skip');
    });
  });

  describe('getFileNameWithoutExtension', () => {
    it('убирает одно расширение', () => {
      expect(getFileNameWithoutExtension('track.mp3')).toBe('track');
    });

    it('убирает только последнее расширение', () => {
      expect(getFileNameWithoutExtension('track.name.mp3')).toBe('track.name');
    });

    it('без расширения возвращает как есть', () => {
      expect(getFileNameWithoutExtension('track')).toBe('track');
    });

    it('handles full path', () => {
      expect(getFileNameWithoutExtension('/path/to/file.mp3')).toBe('file');
    });

    it('handles empty string', () => {
      expect(getFileNameWithoutExtension('')).toBe('');
    });

    it('handles hidden files (starting with dot)', () => {
      expect(getFileNameWithoutExtension('.gitignore')).toBe('');
    });
  });

  describe('getFileExtension', () => {
    it('возвращает расширение без точки', () => {
      expect(getFileExtension('track.mp3')).toBe('mp3');
    });

    it('без расширения — пустая строка', () => {
      expect(getFileExtension('track')).toBe('');
    });

    it('handles filenames with multiple dots', () => {
      expect(getFileExtension('my.file.name.mp3')).toBe('mp3');
    });

    it('handles full path', () => {
      expect(getFileExtension('/path/to/file.mp3')).toBe('mp3');
    });

    it('handles empty string', () => {
      expect(getFileExtension('')).toBe('');
    });

    it('handles uppercase extensions', () => {
      expect(getFileExtension('file.MP3')).toBe('MP3');
    });

    it('handles alignment.json pattern', () => {
      expect(getFileExtension('track-alignment.json')).toBe('json');
      expect(getFileExtension('alignment.json')).toBe('json');
    });
  });

  describe('getBaseNameFromPath', () => {
    it('извлекает имя из полного пути', () => {
      expect(getBaseNameFromPath('/path/to/track.mp3')).toBe('track.mp3');
    });

    it('без пути — возвращает как есть', () => {
      expect(getBaseNameFromPath('track.mp3')).toBe('track.mp3');
    });

    it('handles empty string', () => {
      expect(getBaseNameFromPath('')).toBe('');
    });

    it('handles null/undefined gracefully', () => {
      expect(getBaseNameFromPath(null as any)).toBe('');
      expect(getBaseNameFromPath(undefined as any)).toBe('');
    });

    it('handles paths with multiple slashes', () => {
      expect(getBaseNameFromPath('/a/b/c/d/e/file.mp3')).toBe('file.mp3');
    });
  });
});

describe('createMvsepPlaceholder', () => {
  it('сохраняет placeholder и кидает mvsep-placeholder-created + tracks-changed', async () => {
    const saveTrack = vi.fn(async (t: any) => ({ ...t, id: 424242 }));
    (window as any).idbService = { saveTrack };
    const placeholderEvents: any[] = [];
    const tracksChangedEvents: any[] = [];
    const onPlaceholder = (e: Event) => placeholderEvents.push((e as CustomEvent).detail);
    const onTracksChanged = (e: Event) => tracksChangedEvents.push((e as CustomEvent).detail);
    document.addEventListener('mvsep-placeholder-created', onPlaceholder);
    document.addEventListener('tracks-changed', onTracksChanged);
    try {
      const id = await createMvsepPlaceholder('Amy Winehouse - Back To Black.mp3', 'h1', 'beLive');
      expect(id).toBe(424242);
      expect(placeholderEvents).toHaveLength(1);
      expect(placeholderEvents[0]).toEqual({
        trackId: 424242,
        title: 'Amy Winehouse - Back To Black',
        fileName: 'Amy Winehouse - Back To Black.mp3',
      });
      expect(tracksChangedEvents.some(d => d?.source === 'mvsep-placeholder')).toBe(true);
      expect(saveTrack).toHaveBeenCalledTimes(1);
    } finally {
      delete (window as any).idbService;
      document.removeEventListener('mvsep-placeholder-created', onPlaceholder);
      document.removeEventListener('tracks-changed', onTracksChanged);
    }
  });
});

describe('normalizeZipStemBaseName (P5: stems/Back → backing)', () => {
  it('stems/Back.mp3 → backing', () => {
    expect(normalizeZipStemBaseName('Back', 'stems/Back.mp3')).toBe('backing');
  });

  it('название трека с Back не подменяется', () => {
    expect(normalizeZipStemBaseName('Back To Black', 'stems/Back To Black.mp3')).not.toBe('backing');
  });

  it('легаси stems/backing.mp3 остаётся backing', () => {
    expect(normalizeZipStemBaseName('backing', 'stems/backing.mp3')).toBe('backing');
  });

  it('Back вне папки stems/ не трогаем', () => {
    expect(normalizeZipStemBaseName('Back', 'Back.mp3')).toBe('Back');
  });
});
