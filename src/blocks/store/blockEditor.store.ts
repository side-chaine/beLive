import { create } from 'zustand';
import type { BlockType, EditingBlock, SavedBlock } from '../types';
import { BLOCK_TYPE_CONFIG } from '../types';
import { parseTaggedLyrics } from '../parser/tagged-lyrics.parser';
import { resolveBlockAlias, TAXONOMY_VERSION, TRACKMAP_VERSION } from '../../blocks/parser/block-taxonomy';

/* ═══════════════════════════════════════════
   Block Editor Store — Sprint 36
   Editor-only state (transient, not persisted)
   Separate from blocks.store.ts (read-only mirror)
   ═══════════════════════════════════════════ */

// ── Helpers ──────────────────────────────

function uid(): string {
  return `block-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function detectType(content: string): BlockType {
  // Используем resolveBlockAlias из SSOT вместо substring matching
  const alias = resolveBlockAlias(content);
  if (alias) {return alias.type;}
  // Fallback: поиск по ключевым словам для untagged текста
  const l = content.toLowerCase();
  if (l.includes('припев') || l.includes('refrain')) {return 'chorus';}
  if (l.includes('предприпев')) {return 'prechorus';}
  if (l.includes('бридж')) {return 'bridge';}
  if (l.includes('интро')) {return 'intro';}
  if (l.includes('аутро')) {return 'outro';}
  return 'verse';
}

/** Parse raw lyrics text into EditingBlock[] with tracked lineIndices */
function parseText(text: string): { blocks: EditingBlock[]; lyricsLines: string[] } {
  const lyricsLines = (text || '').split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (!text || !text.trim()) {return { blocks: [], lyricsLines };}

  const normalized = text.replace(/\r\n|\r/g, '\n');
  const chunks = normalized.split(/\n{2,}/).filter(c => c.trim());
  let cursor = 0;

  const blocks: EditingBlock[] = chunks.map(chunk => {
    const trimmed = chunk.trim();
    const type = detectType(trimmed);
    const lines = trimmed.split('\n').map(l => l.trim()).filter(Boolean);
    const lineIndices: number[] = [];

    for (const line of lines) {
      const idx = lyricsLines.indexOf(line, cursor);
      if (idx !== -1) {
        lineIndices.push(idx);
        cursor = idx + 1;
      }
    }

    return { id: uid(), text: trimmed, type, lineIndices };
  });

  return { blocks, lyricsLines };
}

/** Parse text with tag detection — tries tagged parser first, falls back to parseText */
function parseTextWithTagDetection(text: string): {
  blocks: EditingBlock[];
  lyricsLines: string[];
  wasTagDetected: boolean;
} {
  if (!text || !text.trim()) {
    return { blocks: [], lyricsLines: [], wasTagDetected: false };
  }

  // Try tagged parser first
  const tagResult = parseTaggedLyrics(text);

  if (tagResult.hasStructure && tagResult.blocks.length >= 2) {
    // Build clean lyric-only lines from parsed blocks (no tag headers)
    const cleanLyricsLines: string[] = [];
    const blocks: EditingBlock[] = [];

    for (const b of tagResult.blocks) {
      const lineIndices: number[] = [];
      for (const line of b.contentLines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) {continue;}
        const idx = cleanLyricsLines.length;
        cleanLyricsLines.push(trimmedLine);
        lineIndices.push(idx);
      }

      // M2 closing marker: no separator line needed — M2 is placed on last line of block via key 2
      // Old separator line mechanism removed (lines 84-93) — M2 closes blocks explicitly

      blocks.push({
        id: uid(),
        text: b.contentLines.filter(l => l.trim()).join('\n'),
        type: b.type,
        lineIndices,
      });
    }

    return { blocks, lyricsLines: cleanLyricsLines, wasTagDetected: true };
  }

  // No tags found — fallback to existing parseText
  const fallback = parseText(text);
  return { ...fallback, wasTagDetected: false };
}

/** Seed blocks from persisted blocksData — preserve id/type/lineIndices, text from line-space */
function buildSeededBlocks(seedBlocks: any[], lyricsLines: string[]): EditingBlock[] {
  return seedBlocks.map((b: any) => {
    const lineIndices = Array.isArray(b?.lineIndices)
      ? b.lineIndices.filter((i: any) => typeof i === 'number' && i >= 0 && i < lyricsLines.length)
      : [];
    return {
      id: typeof b?.id === 'string' && b.id ? b.id : uid(),
      text: lineIndices.map((i: number) => lyricsLines[i]).join('\n'),
      type: b?.type ?? 'verse',
      lineIndices,
      instrument: b?.instrument,
      variant: b?.variant,
    };
  });
}

/** Tag overlay without seed: types/indices are mapped onto the line-space, tags stay out of lines */
function buildTagOverlay(tagText: string, lyricsLines: string[]): EditingBlock[] {
  const tagResult = parseTaggedLyrics(tagText);
  if (!tagResult.hasStructure || tagResult.blocks.length === 0) {return [];}

  const blocks: EditingBlock[] = [];
  let cursor = 0;
  for (const b of tagResult.blocks) {
    const contentLines = b.contentLines.map(l => l.trim()).filter(Boolean);
    if (contentLines.length === 0) {continue;}

    const lineIndices: number[] = [];
    for (const line of contentLines) {
      const idx = lyricsLines.indexOf(line, cursor);
      if (idx !== -1) {
        lineIndices.push(idx);
        cursor = idx + 1;
      }
    }
    if (lineIndices.length === 0) {continue;}

    blocks.push({
      id: uid(),
      text: contentLines.join('\n'),
      type: b.type,
      lineIndices,
    });
  }
  return blocks;
}

function serialize(blocks: EditingBlock[]): string {
  return JSON.stringify(blocks);
}

function deserialize(json: string): EditingBlock[] {
  return JSON.parse(json);
}

// ── Types ────────────────────────────────

type SaveCb = (blocks: SavedBlock[], lyrics: string, trackInfo: any) => Promise<any>;
type CancelCb = () => void;

export interface BlockEditorExtras {
  seedBlocks?: any[] | null;
  tagText?: string | null;
  onSaved?: (() => void) | null;
}

interface BlockEditorState {
  /* modal */
  isOpen: boolean;

  /* data */
  blocks: EditingBlock[];
  lyricsLines: string[];
  trackInfo: any | null;

  /* ui */
  isEditMode: boolean;
  selectedBlockId: string | null;
  isSaving: boolean;
  isDirty: boolean;

  /* history */
  undoStack: string[];
  redoStack: string[];

  /* legacy callbacks (set by bridge) */
  _onSave: SaveCb | null;
  _onCancel: CancelCb | null;
  _onSaved: (() => void) | null;

  /* ── actions ── */
  open: (text: string, trackInfo: any, onSave: SaveCb | null, onCancel?: CancelCb | null, extras?: BlockEditorExtras) => void;
  close: () => void;
  cancel: () => void;

  selectBlock: (id: string | null) => void;
  setBlockType: (id: string, type: BlockType) => void;
  addBlock: () => void;
  deleteBlock: (id: string) => void;
  mergeBlocks: (sourceId: string, targetId: string) => void;
  updateBlockText: (id: string, text: string) => void;
  toggleEditMode: () => void;

  undo: () => void;
  redo: () => void;

  save: () => Promise<void>;
}

// ── Snapshot helper ──

function pushSnapshot(get: () => BlockEditorState, set: (p: Partial<BlockEditorState>) => void) {
  const snap = serialize(get().blocks);
  const stack = get().undoStack;
  if (stack.length > 0 && stack[stack.length - 1] === snap) {return;}
  set({ undoStack: [...stack, snap], redoStack: [] });
}

// ── Empty state ──

const EMPTY: Partial<BlockEditorState> = {
  isOpen: false,
  blocks: [],
  lyricsLines: [],
  trackInfo: null,
  isEditMode: false,
  selectedBlockId: null,
  isSaving: false,
  isDirty: false,
  undoStack: [],
  redoStack: [],
  _onSave: null,
  _onCancel: null,
  _onSaved: null,
};

// ── Store ──────────────────────────────

export const useBlockEditorStore = create<BlockEditorState>((set, get) => ({
  ...(EMPTY as BlockEditorState),

  /* ── lifecycle ── */

  open: (text, trackInfo, onSave, onCancel, extras) => {
    const { blocks: parsedBlocks, lyricsLines, wasTagDetected } = parseTextWithTagDetection(text);

    let blocks = parsedBlocks;
    if (Array.isArray(extras?.seedBlocks) && extras.seedBlocks.length > 0) {
      blocks = buildSeededBlocks(extras.seedBlocks, lyricsLines);
    } else if (extras?.tagText) {
      const overlay = buildTagOverlay(extras.tagText, lyricsLines);
      if (overlay.length > 0) {blocks = overlay;}
    }

    if (wasTagDetected) {
      console.debug('[BlockEditor] Auto-detected', blocks.length, 'blocks from tags');
    }
    set({
      isOpen: true,
      blocks,
      lyricsLines,
      trackInfo,
      isEditMode: false,
      selectedBlockId: null,
      isSaving: false,
      isDirty: false,
      undoStack: [],
      redoStack: [],
      _onSave: onSave ?? null,
      _onCancel: onCancel ?? null,
      _onSaved: extras?.onSaved ?? null,
    });
  },

  close: () => set(EMPTY),

  cancel: () => {
    try {
      get()._onCancel?.();
    } finally {
      set(EMPTY);
    }
  },

  /* ── selection ── */

  selectBlock: (id) => set({ selectedBlockId: id }),

  /* ── block mutations (all push snapshot first) ── */

  setBlockType: (id, type) => {
    pushSnapshot(get, set);
    set(s => ({
      blocks: s.blocks.map(b => b.id === id ? { ...b, type } : b),
      isDirty: true,
    }));
  },

  addBlock: () => {
    pushSnapshot(get, set);
    const newBlock: EditingBlock = { id: uid(), text: '', type: 'verse', lineIndices: [] };
    set(s => ({ blocks: [...s.blocks, newBlock], isDirty: true }));
  },

  deleteBlock: (id) => {
    pushSnapshot(get, set);
    set(s => ({
      blocks: s.blocks.filter(b => b.id !== id),
      selectedBlockId: s.selectedBlockId === id ? null : s.selectedBlockId,
      isDirty: true,
    }));
  },

  mergeBlocks: (sourceId, targetId) => {
    if (sourceId === targetId) {return;}
    const { blocks } = get();
    const src = blocks.find(b => b.id === sourceId);
    const tgt = blocks.find(b => b.id === targetId);
    if (!src || !tgt) {return;}

    pushSnapshot(get, set);

    const merged: EditingBlock = {
      ...tgt,
      text: tgt.text + '\n' + src.text,
      lineIndices: [...tgt.lineIndices, ...src.lineIndices],
    };
    set({
      blocks: blocks
        .filter(b => b.id !== sourceId)
        .map(b => b.id === targetId ? merged : b),
      selectedBlockId: targetId,
      isDirty: true,
    });
  },

  updateBlockText: (id, text) => {
    pushSnapshot(get, set);
    set(s => ({
      blocks: s.blocks.map(b => b.id === id ? { ...b, text } : b),
      isDirty: true,
    }));
  },

  toggleEditMode: () => set(s => ({
    isEditMode: !s.isEditMode,
    selectedBlockId: null,
  })),

  /* ── history ── */

  undo: () => {
    const { undoStack, blocks } = get();
    if (undoStack.length === 0) {return;}

    const currentSnap = serialize(blocks);
    const newUndo = [...undoStack];
    const prevSnap = newUndo.pop()!;

    set({
      blocks: deserialize(prevSnap),
      undoStack: newUndo,
      redoStack: [...get().redoStack, currentSnap],
      isDirty: newUndo.length > 0,
      selectedBlockId: null,
    });
  },

  redo: () => {
    const { redoStack, blocks } = get();
    if (redoStack.length === 0) {return;}

    const currentSnap = serialize(blocks);
    const newRedo = [...redoStack];
    const nextSnap = newRedo.pop()!;

    set({
      blocks: deserialize(nextSnap),
      undoStack: [...get().undoStack, currentSnap],
      redoStack: newRedo,
      isDirty: true,
      selectedBlockId: null,
    });
  },

  /* ── save ── */

  save: async () => {
    const state = get();
    if (state.isSaving) {return;}
    if (state.lyricsLines.length === 0) {return;}
    set({ isSaving: true });

    try {
      const typesToNumber = new Set(['verse', 'chorus']);
      const sameTypeTotals: Record<string, number> = {};
      state.blocks.forEach(b => {
        sameTypeTotals[b.type] = (sameTypeTotals[b.type] || 0) + 1;
      });

      const typeCounters: Record<string, number> = {};
      const savedBlocks: SavedBlock[] = state.blocks.map((b, i) => {
        typeCounters[b.type] = (typeCounters[b.type] || 0) + 1;
        const baseLabel = BLOCK_TYPE_CONFIG.find(c => c.type === b.type)?.label;
        const shouldNumber = typesToNumber.has(b.type) && sameTypeTotals[b.type] > 1;
        const name = baseLabel
          ? (shouldNumber ? `${baseLabel} ${typeCounters[b.type]}` : baseLabel)
          : `Block ${i + 1}`;
        return {
          id: b.id,
          name,
          lineIndices: b.lineIndices,
          type: b.type,
          instrument: b.instrument,
          taxonomyVersion: TAXONOMY_VERSION,
          trackMapVersion: TRACKMAP_VERSION,
        };
      });

      const lyricsText = state.lyricsLines.join('\n');

      if (state._onSave) {
        const result = await state._onSave(savedBlocks, lyricsText, state.trackInfo);
        if (result === false) {throw new Error('Block save rejected');}
      }

      const onSaved = state._onSaved;
      set(EMPTY);
      onSaved?.();

    } catch (error) {
      console.error('[BlockEditor] Save failed:', error);
      set({ isSaving: false });
    }
  },
}));
