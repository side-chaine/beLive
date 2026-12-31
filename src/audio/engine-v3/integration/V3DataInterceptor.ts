import type { StemOrchestrator } from '../core/StemOrchestrator';
import type { TransportV3 } from '../core/TransportV3';
import type { HybridPipelineService } from '../pipeline/HybridPipelineService';
import { effectiveVocals } from '../../../services/effective-vocals';

/**
 * Matches the IDB TrackRecord schema established earlier in this project's own recon
 * (raw ArrayBuffers per stem) — VERIFY against your actual current idb.service.ts,
 * I have not seen that file, only this shape from earlier context in this thread.
 */
export interface TrackRecord {
  instrumentalData: ArrayBuffer;
  instrumentalType: string;
  vocalsData?: ArrayBuffer | null;
  vocalsType?: string | null;
  leadData?: ArrayBuffer | null;
  leadType?: string | null;
  stemsData?: Record<string, { data: ArrayBuffer; type: string }>;
}

export const MAX_MUSIC_STEMS = 6; // drums, bass, keys, guitar, backing, other
export const MASTER_CLOCK_STEM_ID = 'instrumental';
/**
 * B (FROZEN-REQUEST A+B): сколько стемов декодируется одновременно.
 * 2 × 70.3 МиБ ≈ 141 МиБ пик вместо 492 МиБ при Promise.all по всем 7.
 */
export const DECODE_BATCH = 2;

export interface LoadResult {
  loadedStemIds: string[];
  failedStemIds: string[];
}

/**
 * Pure-ish loading logic, deliberately decoupled from whatever your real EventBus
 * looks like — wire your actual 'before-track-change' subscription to call
 * loadTrack() below; that wiring is 1-2 lines once I can see the real EventBus API,
 * everything that matters is already here.
 *
 * Decode order: PARALLEL, not instrumental-first. Nothing downstream reads
 * instrumental's decode-completion as a timing signal anymore (that was the retired
 * FR-004/HTMLAudioElement world) — HybridClock is performance.now()-based and
 * StemOrchestrator.duration simply reads whatever is in the map once everything has
 * settled. Serializing would only make total load time longer for no correctness
 * benefit I can find; tell me if there's one I'm missing.
 */
export class V3DataInterceptor {
  private _loadGeneration = 0;
  private _pipeline: HybridPipelineService | null = null;

  constructor(
    private readonly ctx: AudioContext,
    private readonly orchestrator: StemOrchestrator,
    private readonly transport: TransportV3,
  ) {}

  /** Подключить HybridPipeline для загрузки стемов в WASM (REGIME 3) */
  attachPipeline(pipeline: HybridPipelineService): void {
    this._pipeline = pipeline
    console.log('[V3DataInterceptor] ✅ Pipeline attached')
  }

  async loadTrack(record: TrackRecord): Promise<LoadResult> {
    const myGeneration = ++this._loadGeneration;
    // 🧹 009: сбрасываем флаг V3 при новой загрузке (cleanup предыдущей)
    try { (window as any).__setV3Active?.(false) } catch {}

    try { performance.mark('belive:load:02-reset') } catch {}

    // 1. 🛑 Stop, но НЕ сбрасываем pipeline (оставляем старые WASM буферы живыми)
    this.transport.stop();
    this.orchestrator.disposeAll();

    try { performance.mark('belive:load:03-jobs') } catch {}

    // 2. Build decode jobs
    // MX-01: If individual stems exist, skip instrumental master (would cause phasing)
    const hasStems = record.stemsData && Object.keys(record.stemsData).length > 0;
    const jobs: Array<{ id: string; data: ArrayBuffer; type: string }> = [];
    if (!hasStems) {
      jobs.push({ id: MASTER_CLOCK_STEM_ID, data: record.instrumentalData, type: record.instrumentalType });
    }
    const ev = effectiveVocals(record);
    if (ev) {
      jobs.push({ id: 'vocals', data: ev.data, type: ev.type });
    }
    if (hasStems) {
      // @ts-expect-error [FROZEN-REQUEST N1b | Центр_5 2026-11-08 | ok: 707 (и.о. Gate R) | ревью: Соннет постфактум] TS2769 stemsData опционален по типу, сужен гейтом hasStems (стр. 78) — типовая дыра, не рантайм-баг; лечится при разморозке
      const allEntries = Object.entries(record.stemsData);
      // BAC-002 (VMO-005/036): «other» must never be silently dropped by slice(0,6)
      // when a track exposes >6 music stems. Keep first MAX_MUSIC_STEMS, but if
      // «other» was sliced off, swap it into the last slot (still bounded to 6).
      let chosen = allEntries.slice(0, MAX_MUSIC_STEMS);
      if (allEntries.some(([id]) => id === 'other') && !chosen.some(([id]) => id === 'other')) {
        const other = allEntries.find(([id]) => id === 'other')!;
        chosen = [...chosen.slice(0, MAX_MUSIC_STEMS - 1), other];
      }
      for (const [id, stem] of chosen) {jobs.push({ id, data: stem.data, type: stem.type });}
    }

    try { performance.mark('belive:load:04-decode') } catch {}

    // 3. 🔄 ATOMIC: decode ВСЕ сначала (до pipeline.reset)
    // B (FROZEN-REQUEST A+B): батчами, не все разом — пик декода ограничен
    // DECODE_BATCH × размер стема, а не суммой всех стемов трека.
    type JobResult = { id: string; ok: true; buffer: AudioBuffer } | { id: string; ok: false; error: unknown };

    const decodeOne = async (job: { id: string; data: ArrayBuffer; type: string }): Promise<JobResult> => {
      try {
        const copy = job.data.slice(0);
        const buffer = await this.ctx.decodeAudioData(copy);
        return { id: job.id, ok: true, buffer };
      } catch (error) {
        // BAC-002 (VMO-005/036): 1 retry with small backoff before giving up.
        // Transient decode failures (e.g. the «other» 5/6 stem) get a second
        // chance so the fader still renders; only a final failure is excluded.
        try {
          await new Promise<void>((r) => setTimeout(r, 120));
          const retryCopy = job.data.slice(0);
          const buffer = await this.ctx.decodeAudioData(retryCopy);
          return { id: job.id, ok: true, buffer };
        } catch {
          return { id: job.id, ok: false, error };
        }
      }
    };

    const results: JobResult[] = [];
    for (let i = 0; i < jobs.length; i += DECODE_BATCH) {
      const batch = jobs.slice(i, i + DECODE_BATCH);
      results.push(...(await Promise.all(batch.map(decodeOne))));
      // generation-гард между батчами: смена трека во время загрузки не тратит декоды
      if (myGeneration !== this._loadGeneration) {
        return { loadedStemIds: [], failedStemIds: jobs.map((j) => j.id) };
      }
    }

    // 4. Проверка generation — если устарел, abort
    if (myGeneration !== this._loadGeneration) {
      return { loadedStemIds: [], failedStemIds: jobs.map((j) => j.id) };
    }

    // 4a. A (FROZEN-REQUEST A+B): ни один стем не декодировался → НЕ трогаем старый трек.
    // pipeline.reset() ниже не выполнится, поэтому прошлый трек остаётся живым.
    const okCount = results.filter((r) => r.ok).length;
    if (jobs.length > 0 && okCount === 0) {
      // Флаг V3 вернуть только если в пайплайне реально есть живые стемы прошлого трека.
      if (this._pipeline && this._pipeline.liveStems.length > 0) {
        try { (window as any).__setV3Active?.(true) } catch {}
      }
      console.error('[V3DataInterceptor] ❌ 0/N decoded — old track preserved (A)');
      try {
        window.dispatchEvent(new CustomEvent('belive:track-load-failed', {
          detail: { failedStemIds: jobs.map((j) => j.id) },
        }));
      } catch {}
      return { loadedStemIds: [], failedStemIds: jobs.map((j) => j.id) };
    }

    try { performance.mark('belive:load:05-wasm-reset') } catch {}

    // 5. 🧹 Теперь сбрасываем pipeline (старые буферы больше не нужны)
    if (this._pipeline) {
      await this._pipeline.reset()
    }

    try { performance.mark('belive:load:06-wasm-load') } catch {}

    // 6. Добавляем в orchestrator + pipeline
    const loadedStemIds: string[] = [];
    const failedStemIds: string[] = [];
    const pipelineJobs: Promise<void>[] = [];

    for (const r of results) {
      if (r.ok) {
        // 🔥 MP-23: когда pipeline активен, orchestrator НЕ нужен
        if (!this._pipeline) {
          this.orchestrator.addStem(r.id, r.buffer);
        }
        loadedStemIds.push(r.id);
        if (this._pipeline) {
          pipelineJobs.push(
            this._pipeline.loadStem(r.id, r.buffer).catch((e: unknown) => {
              console.warn(`[V3DataInterceptor] Pipeline load failed for ${r.id}:`, e)
            })
          )
        }
      } else {
        failedStemIds.push(r.id);
        // @PR-2: причина 0-стемовой загрузки — теперь в логе, всегда (Crawling +144с без причины)
        console.error(`[V3DataInterceptor] ❌ decode failed for "${r.id}":`, (r as { error?: unknown }).error);
      }
    }

    // 7. Ждём загрузки всех стемов в WASM
    if (pipelineJobs.length > 0) {
      await Promise.all(pipelineJobs)
    }
    // @PR-2 (C6): честный счётчик стемов в WASM — N/M, и явная 0/N при пустой очереди
    console.log(`[V3DataInterceptor] ✅ Pipeline: ${loadedStemIds.length}/${jobs.length} stems in WASM`)
    if (loadedStemIds.length === 0 && jobs.length > 0) {
      console.error('[V3DataInterceptor] ❌ 0 stems loaded — track unusable:', failedStemIds)
      try {
        window.dispatchEvent(new CustomEvent('belive:track-load-failed', { detail: { failedStemIds } }))
      } catch {}
    }

    // R1: generation-check ПОСЛЕ decode+reset+loadStem×N — сталый лад не активирует клетку/флаг
    if (myGeneration !== this._loadGeneration) {
      console.log('[V3DataInterceptor] stale load aborted — track superseded')
      return { loadedStemIds: [], failedStemIds }
    }

    try { performance.mark('belive:load:07-activate') } catch {}

    // 8. 🎯 Zombie Kill Switch — заглушить V2 + запуск V3 с offset + safety net 🔴
    if (this._pipeline && loadedStemIds.length > 0) {
      // 8b. Помечаем V3 активным — блокируем V2.play() через interceptor
      try { (window as any).__setV3Active(true) } catch { /* ignore */ }

      // новый трек всегда стартует с 0. (Хендофф был легален только в консольном переключателе — удалён в W3.)
      const offset = 0

      // 8d. 🛡️ MP-28: safety net — запуск с timeout и rollback
      const PLAY_TIMEOUT_MS = 5000
      let playTimer: ReturnType<typeof setTimeout> | null = null
      try {
        const timeoutPromise = new Promise<void>((_, reject) => {
          playTimer = setTimeout(() => reject(new Error('V3 play timeout')), PLAY_TIMEOUT_MS)
        })
        await Promise.race([this.transport.play(offset), timeoutPromise])
        // P1: тихий возврат play() без 'playing' (TransportV3.ts:135-155) = фейл → catch :177 → rollback
        if (this.transport.state !== 'playing') {throw new Error('V3 play() resolved without playing state')}
        console.log('[V3DataInterceptor] 🎯 Auto-play V3 at', offset.toFixed(1) + 's')
      } catch (error) {
        // R1: generation-check — stale rollback не гасит флаг/пайплайн нового трека
        if (myGeneration !== this._loadGeneration) {
          console.log('[V3DataInterceptor] stale rollback skipped — track superseded')
          return { loadedStemIds, failedStemIds }
        }
        console.error('[V3DataInterceptor] ❌ V3 activation failed — V3-native recovery:', error)
        try { this._pipeline?.stop() } catch {}                          // 🔇 ghost sound kill
        try { (window as any).__setV3Active(false) } catch {}            // ⛔ сброс флага
        // M1 (342): V3-native recovery через transport health + crash UI.
        // P3 fix: pause() async — отменяет in-flight play() (generation-гард TransportV3),
        // затем stop() добивает состояние, если play уже успел стартовать.
        try {
          await this.transport.pause?.()
        } catch {}
        if (this.transport.state === 'playing' || this.transport.state === 'ready') {
          try { this.transport.stop?.() } catch { /* already stopped */ }
        }
        // всплываем событие для AudioCrashModal / useAudioContextHealth
        try {
          window.dispatchEvent(new CustomEvent('belive:v3-activation-failed', { detail: { error: String(error) } }))
        } catch {}
      } finally {
        if (playTimer !== null) {clearTimeout(playTimer)}
      }
    }

    // 🪦 OBS-1: __setLoadingV3 был сеттер-фантомом (нигде не определён, 3 вызова = no-op) — удалён.
    // Индикатора загрузки не существует; см. docs/MACRO-PACK-DUO-PHASE1.md MP-28.
    try { performance.mark('belive:load:08-loaded') } catch {}

    try { performance.mark('belive:load:09-dispatch') } catch {}

    // M1-2 (342, расширение): V3 заменяет V2 как источник 'track-loaded'.
    // UI-мосты (blocks/track/audio/text-style/block-scene/auto-lyrics) ждут это
    // событие для TrackMap, плашки текста, волн, маркеров и stem.store.
    // V2 эмитил document CustomEvent + колбэки (AudioEngineV2.ts:2147); здесь
    // публикуем и в EventBus (AudioBus.trackLoaded), и в document — для обоих
    // типов подписчиков.
    if (loadedStemIds.length > 0) {
      const duration = this.transport.duration;
      const hasVocals = !!record.leadData || !!record.vocalsData || loadedStemIds.includes('vocals');
      // M1-2 фикс: V2-эмиттер (AudioEngineV2.ts:2147) передавал markers в detail.
      // marker-manager.js (слушает document 'track-loaded') при отсутствии
      // event.detail.markers вызывает resetMarkers() → сбрасывает mm.markers в 0.
      // Берём маркеры из mm (оркестратор:333 уже вызвал setMarkers ДО нас).
      const mm = (window as any).markerManager;
      const markers = (mm?.markers && Array.isArray(mm.markers)) ? mm.markers : undefined;
      const detail: any = { duration, hasVocals, loadedStems: loadedStemIds };
      if (markers && markers.length > 0) {
        detail.markers = markers;
      }
      try {
        // EventBus-подписчики (blocks-events, track-events, audio-events, text-style-events)
        const { AudioBus } = await import('../../../foundation/event-bus');
        AudioBus.trackLoaded(detail);
      } catch (e) {
        console.warn('[V3DataInterceptor] track-loaded EventBus publish failed:', e)
      }
      try {
        // document-подписчики (block-scene.service, auto-lyrics.service)
        document.dispatchEvent(new CustomEvent('track-loaded', { detail }));
      } catch (e) {
        console.warn('[V3DataInterceptor] track-loaded document dispatch failed:', e)
      }
      // B1: bridge-compat alias — track-stem-ready + track-fully-loaded (consumers: audio.bridge.ts:109,217)
      // BAC-002 (VMO-005/036): emit ONE event per stem with `detail.stemId` so the
      // frozen incremental addStem(stemId) consumer revives (was sending {stemIds:[...]}
      // → addStem(undefined), dropping the «other» fader). Loop over loadedStemIds.
      try {
        for (const id of loadedStemIds) {
          document.dispatchEvent(new CustomEvent('track-stem-ready', { detail: { stemId: id } }));
        }
      } catch {}
      try {
        document.dispatchEvent(new CustomEvent('track-fully-loaded', { detail }));
      } catch {}
      // В1 п.8: все-dead = движок жив, данные мертвы → глитч-канал.
      // loadedStemIds не пуст, но ни одного из них нет в живых HPS.liveStems
      // (п.1-геттер: chainA.stems минус _deadStems) — все стемы в dead-наборе движка.
      // Эскалация в СУЩЕСТВУЮЩИЙ канал TransportV3 'audioglitch' (единственный
      // подписчик — useAudioContextHealth), новый канал/подписку не создаём.
      const pipeline = this._pipeline;
      if (pipeline && loadedStemIds.length > 0 && loadedStemIds.every((id) => !pipeline.liveStems.includes(id))) {
        try {
          this.transport.dispatchEvent(new Event('audioglitch'));
        } catch (e) {
          console.warn('[V3DataInterceptor] all-dead → audioglitch escalation failed:', e)
        }
      }
    }

    return { loadedStemIds, failedStemIds };
  }
}
