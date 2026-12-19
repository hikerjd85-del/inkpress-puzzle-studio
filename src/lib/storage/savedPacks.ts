import type {
  AdultMazeDifficulty,
  AnyPuzzle,
  Difficulty,
  SavedPack,
  SinglePuzzleRequest,
} from '@/lib/types';
import { generatePuzzle } from '@/lib/engines/generatePuzzle';

const STORAGE_KEY = 'inkpress.savedPacks.v1';

export function extractPuzzleRequest(puzzle: AnyPuzzle): SinglePuzzleRequest {
  if (puzzle.kind === 'crossword') {
    return {
      type: 'crossword',
      lang: puzzle.lang,
      ageGroup: 'adults',
      seed: puzzle.seed,
      usePersianDigits: puzzle.usePersianDigits,
      themeId: puzzle.themeId,
      gridSize: puzzle.gridSize,
      clueScale: puzzle.clueScale,
    };
  }
  if (puzzle.kind === 'maze') {
    return {
      type: 'maze',
      lang: puzzle.lang,
      ageGroup: puzzle.ageGroup,
      seed: puzzle.seed,
      usePersianDigits: puzzle.usePersianDigits,
      mazeGeometry: puzzle.geometry,
      iconPairId: puzzle.iconPairId,
      kidsMazeDifficulty:
        puzzle.ageGroup === 'kids' ? (puzzle.difficultyKey as Difficulty) : undefined,
      adultMazeDifficulty:
        puzzle.ageGroup === 'adults' ? (puzzle.difficultyKey as AdultMazeDifficulty) : undefined,
    };
  }
  if (puzzle.kind === 'dot-to-dot') {
    return {
      type: 'dot-to-dot',
      lang: puzzle.lang,
      ageGroup: puzzle.ageGroup,
      seed: puzzle.seed,
      usePersianDigits: puzzle.usePersianDigits,
      shapeId: puzzle.shapeId,
      dotDensity: puzzle.dotDensity,
      numberingStyle: puzzle.numberingStyle,
      showAdultHints: puzzle.showAdultHints,
      kidsDotLevel: puzzle.kidsDotLevel,
      showKidsGuide: puzzle.showKidsGuide,
    };
  }
  if (puzzle.kind === 'tracing') {
    return {
      type: 'tracing',
      lang: puzzle.lang,
      ageGroup: 'kids',
      seed: puzzle.seed,
      usePersianDigits: puzzle.usePersianDigits,
      tracingCategory: puzzle.category,
    };
  }
  if (puzzle.kind === 'shadow-matching') {
    return {
      type: 'shadow-matching',
      lang: puzzle.lang,
      ageGroup: 'kids',
      seed: puzzle.seed,
      usePersianDigits: puzzle.usePersianDigits,
    };
  }
  if (puzzle.kind === 'spot-difference') {
    return {
      type: 'spot-difference',
      lang: puzzle.lang,
      ageGroup: 'kids',
      seed: puzzle.seed,
      usePersianDigits: puzzle.usePersianDigits,
      spotSceneId: puzzle.sceneId,
    };
  }
  return {
    type: 'count-color',
    lang: puzzle.lang,
    ageGroup: 'kids',
    seed: puzzle.seed,
    usePersianDigits: puzzle.usePersianDigits,
    countColorMode: puzzle.activityMode,
  };
}

export function rehydrateBookletItems(items: SinglePuzzleRequest[]): AnyPuzzle[] {
  const usedWords = new Set<string>();
  const out: AnyPuzzle[] = [];
  for (const req of items) {
    if (req.type === 'crossword') {
      const p = generatePuzzle(req, usedWords);
      if (p.kind === 'crossword') {
        for (const w of p.usedWords) usedWords.add(w);
      }
      out.push(p);
    } else {
      out.push(generatePuzzle(req));
    }
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bin, 'binary').toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export type SharePackPayload = Omit<SavedPack, 'id' | 'createdAt'>;

export function encodeSharePack(payload: SharePackPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeSharePack(raw: string): SharePackPayload | null {
  try {
    const bytes = base64UrlToBytes(raw.trim());
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<SharePackPayload>;
    if (!parsed || parsed.version !== 1 || typeof parsed.name !== 'string') return null;
    if (parsed.kind === 'single' && parsed.single && typeof parsed.single.seed === 'number') {
      return parsed as SharePackPayload;
    }
    if (
      parsed.kind === 'booklet' &&
      parsed.booklet &&
      parsed.booklet.options &&
      Array.isArray(parsed.booklet.items) &&
      parsed.booklet.items.length > 0 &&
      parsed.booklet.items.length <= 30
    ) {
      return parsed as SharePackPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadSavedPacks(): SavedPack[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedPack =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (item.kind === 'single' || item.kind === 'booklet'),
    );
  } catch {
    return [];
  }
}

export function saveSavedPacks(packs: SavedPack[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(packs.slice(0, 40)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
