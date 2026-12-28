import type {
  ClueScale,
  CrosswordCell,
  CrosswordEntry,
  CrosswordGridSize,
  CrosswordPuzzle,
  Difficulty,
  Language,
  PlacedCrosswordWord,
} from '@/lib/types';
import { getCrosswordThemeById, getCrosswordThemes } from '@/lib/data/registry';
import { createRng, normalizeWordForLang, seededShuffle } from '@/lib/engines/prng';

interface CandidateWord {
  word: string; // normalized matching key
  displayWord: string;
  clue: string;
  difficulty: Difficulty;
  chars: string[];
}

interface Placement {
  candidate: CandidateWord;
  direction: 'across' | 'down';
  row: number; // start row (0-based)
  col: number; // start col (for FA across, rightmost start col!)
  intersections: number;
}

export interface CrosswordOptions {
  lang: Language;
  themeId: string; // 'mixed' or theme slug
  gridSize: CrosswordGridSize;
  seed: number;
  clueScale?: ClueScale;
  usePersianDigits?: boolean;
  excludeWords?: Set<string>;
}

function getStep(direction: 'across' | 'down', lang: Language): [number, number] {
  if (direction === 'down') return [1, 0];
  return lang === 'fa' ? [0, -1] : [0, 1];
}

function canPlace(
  grid: (string | null)[][],
  cellDirs: number[][],
  size: number,
  candidate: CandidateWord,
  direction: 'across' | 'down',
  startRow: number,
  startCol: number,
  lang: Language,
): { ok: boolean; intersections: number } {
  const [dr, dc] = getStep(direction, lang);
  const dirBit = direction === 'across' ? 1 : 2;
  const len = candidate.chars.length;
  const endRow = startRow + dr * (len - 1);
  const endCol = startCol + dc * (len - 1);

  if (
    startRow < 0 ||
    startRow >= size ||
    startCol < 0 ||
    startCol >= size ||
    endRow < 0 ||
    endRow >= size ||
    endCol < 0 ||
    endCol >= size
  ) {
    return { ok: false, intersections: 0 };
  }

  // Cell immediately before start must be empty
  const beforeR = startRow - dr;
  const beforeC = startCol - dc;
  if (
    beforeR >= 0 &&
    beforeR < size &&
    beforeC >= 0 &&
    beforeC < size &&
    grid[beforeR][beforeC] !== null
  ) {
    return { ok: false, intersections: 0 };
  }

  // Cell immediately after end must be empty
  const afterR = endRow + dr;
  const afterC = endCol + dc;
  if (
    afterR >= 0 &&
    afterR < size &&
    afterC >= 0 &&
    afterC < size &&
    grid[afterR][afterC] !== null
  ) {
    return { ok: false, intersections: 0 };
  }

  let intersections = 0;
  for (let i = 0; i < len; i++) {
    const r = startRow + dr * i;
    const c = startCol + dc * i;
    const ch = candidate.chars[i];
    const existing = grid[r][c];

    if (existing !== null) {
      if (existing !== ch) {
        return { ok: false, intersections: 0 };
      }
      // Never overlap an existing word running in the same direction
      if ((cellDirs[r][c] & dirBit) !== 0) {
        return { ok: false, intersections: 0 };
      }
      intersections++;
    } else {
      // Check perpendicular neighbors so no accidental parallel adjacency happens
      if (direction === 'across') {
        if (r - 1 >= 0 && grid[r - 1][c] !== null) return { ok: false, intersections: 0 };
        if (r + 1 < size && grid[r + 1][c] !== null) return { ok: false, intersections: 0 };
      } else {
        if (c - 1 >= 0 && grid[r][c - 1] !== null) return { ok: false, intersections: 0 };
        if (c + 1 < size && grid[r][c + 1] !== null) return { ok: false, intersections: 0 };
      }
    }
  }

  return { ok: true, intersections };
}

function placeOnGrid(
  grid: (string | null)[][],
  cellDirs: number[][],
  p: Placement,
  lang: Language,
): void {
  const [dr, dc] = getStep(p.direction, lang);
  const dirBit = p.direction === 'across' ? 1 : 2;
  for (let i = 0; i < p.candidate.chars.length; i++) {
    const r = p.row + dr * i;
    const c = p.col + dc * i;
    grid[r][c] = p.candidate.chars[i];
    cellDirs[r][c] |= dirBit;
  }
}

function buildCandidates(
  entries: CrosswordEntry[],
  lang: Language,
  gridSize: number,
  excludeWords?: Set<string>,
): CandidateWord[] {
  const seen = new Set<string>();
  const out: CandidateWord[] = [];

  for (const entry of entries) {
    const normalized = normalizeWordForLang(entry.word, lang);
    if (!normalized) continue;
    const chars = Array.from(normalized);
    if (chars.length < 2 || chars.length > Math.min(gridSize, 10)) continue;
    if (chars.length < 3 && lang === 'en') continue;
    if (seen.has(normalized)) continue;
    if (excludeWords && excludeWords.has(normalized)) continue;
    seen.add(normalized);
    out.push({
      word: normalized,
      displayWord: entry.displayWord || entry.word,
      clue: entry.clue,
      difficulty: entry.difficulty,
      chars,
    });
  }
  return out;
}

function attemptLayout(
  candidates: CandidateWord[],
  gridSize: number,
  lang: Language,
  rng: () => number,
  maxWords: number,
): { grid: (string | null)[][]; placements: Placement[]; score: number; intersections: number } {
  const grid: (string | null)[][] = Array.from({ length: gridSize }, () =>
    Array<string | null>(gridSize).fill(null),
  );
  const cellDirs: number[][] = Array.from({ length: gridSize }, () =>
    Array<number>(gridSize).fill(0),
  );
  const placements: Placement[] = [];
  const used = new Set<string>();

  // Sort loosely with randomness, favoring medium/longer anchor words first
  // Each word is scored once, before sorting: calling rng() inside the comparator would make
  // the layout depend on the browser's sort algorithm, so one seed could give two puzzles.
  const pool = seededShuffle(candidates, rng)
    .map((word) => ({ word, score: word.chars.length + rng() * 3.5 }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.word);

  if (pool.length === 0) {
    return { grid, placements, score: -1, intersections: 0 };
  }

  // Place seed word near center horizontally
  const seedWord =
    pool.find((w) => w.chars.length >= 4 && w.chars.length <= Math.min(gridSize - 2, 7)) ||
    pool[0];
  const centerRow = Math.floor(gridSize / 2);
  const seedStartCol =
    lang === 'fa'
      ? Math.floor((gridSize + seedWord.chars.length) / 2) - 1
      : Math.floor((gridSize - seedWord.chars.length) / 2);

  const first: Placement = {
    candidate: seedWord,
    direction: 'across',
    row: centerRow,
    col: Math.max(
      lang === 'fa' ? seedWord.chars.length - 1 : 0,
      Math.min(lang === 'fa' ? gridSize - 1 : gridSize - seedWord.chars.length, seedStartCol),
    ),
    intersections: 0,
  };
  placeOnGrid(grid, cellDirs, first, lang);
  placements.push(first);
  used.add(seedWord.word);

  // Maintain letter -> positions map for fast intersection lookup
  const letterMap = new Map<string, Array<{ row: number; col: number }>>();
  const registerWord = (p: Placement) => {
    const [dr, dc] = getStep(p.direction, lang);
    for (let i = 0; i < p.candidate.chars.length; i++) {
      const ch = p.candidate.chars[i];
      const r = p.row + dr * i;
      const c = p.col + dc * i;
      if (!letterMap.has(ch)) letterMap.set(ch, []);
      letterMap.get(ch)!.push({ row: r, col: c });
    }
  };
  registerWord(first);

  let totalIntersections = 0;

  // Iterative greedy placement with randomized tie-breaking
  for (let pass = 0; pass < 3 && placements.length < maxWords; pass++) {
    let addedInPass = 0;
    const order = seededShuffle(pool, rng);

    for (const candidate of order) {
      if (used.has(candidate.word)) continue;
      if (placements.length >= maxWords) break;

      const options: Array<Placement & { rank: number }> = [];

      for (let i = 0; i < candidate.chars.length; i++) {
        const ch = candidate.chars[i];
        const hits = letterMap.get(ch);
        if (!hits) continue;

        for (const hit of hits) {
          for (const direction of ['across', 'down'] as const) {
            const [dr, dc] = getStep(direction, lang);
            const startRow = hit.row - dr * i;
            const startCol = hit.col - dc * i;
            const check = canPlace(grid, cellDirs, gridSize, candidate, direction, startRow, startCol, lang);
            if (check.ok && check.intersections > 0) {
              const midDist =
                Math.abs(startRow + (dr * candidate.chars.length) / 2 - gridSize / 2) +
                Math.abs(startCol + (dc * candidate.chars.length) / 2 - gridSize / 2);
              const acrossCount = placements.filter((p) => p.direction === 'across').length;
              const downCount = placements.length - acrossCount;
              const balanceBonus =
                (direction === 'across' && acrossCount < downCount) ||
                (direction === 'down' && downCount < acrossCount)
                  ? 4
                  : 0;
              const rank =
                check.intersections * 25 +
                balanceBonus +
                candidate.chars.length * 1.4 -
                midDist * 0.6 +
                rng() * 6;
              options.push({
                candidate,
                direction,
                row: startRow,
                col: startCol,
                intersections: check.intersections,
                rank,
              });
            }
          }
        }
      }

      if (options.length > 0) {
        options.sort((a, b) => b.rank - a.rank);
        const pick = options[0];
        placeOnGrid(grid, cellDirs, pick, lang);
        placements.push(pick);
        registerWord(pick);
        used.add(candidate.word);
        totalIntersections += pick.intersections;
        addedInPass++;
      }
    }

    if (addedInPass === 0) break;
  }

  // Compute tight bounding box for scoring
  let minR = gridSize;
  let maxR = 0;
  let minC = gridSize;
  let maxC = 0;
  let filled = 0;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] !== null) {
        filled++;
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  const h = maxR - minR + 1;
  const w = maxC - minC + 1;
  const aspectPenalty = Math.abs(h - w) * 6;
  const wastedArea = h * w - filled;

  const acrossCount = placements.filter((p) => p.direction === 'across').length;
  const downCount = placements.length - acrossCount;
  const balancePenalty = Math.abs(acrossCount - downCount) * 4;

  const score =
    placements.length * 22 +
    totalIntersections * 30 -
    aspectPenalty -
    wastedArea * 0.65 -
    balancePenalty;

  return { grid, placements, score, intersections: totalIntersections };
}

export function generateCrossword(opts: CrosswordOptions): CrosswordPuzzle {
  const {
    lang,
    themeId,
    gridSize,
    seed,
    clueScale = 'large',
    usePersianDigits = lang === 'fa',
    excludeWords,
  } = opts;

  const rng = createRng(seed);
  const allThemes = getCrosswordThemes(lang);
  const selectedTheme =
    themeId !== 'mixed' ? getCrosswordThemeById(lang, themeId) : undefined;

  let rawEntries: CrosswordEntry[] = [];
  let themeTitle = lang === 'fa' ? 'موضوع ترکیبی' : 'Mixed Themes';
  let resolvedThemeId = 'mixed';

  if (selectedTheme) {
    rawEntries = [...selectedTheme.entries];
    themeTitle = lang === 'fa' ? selectedTheme.nameFa : selectedTheme.nameEn;
    resolvedThemeId = selectedTheme.id;

    // Supplement subtly with matching-language mixed pool only if excludeWords drained the theme
    const available = buildCandidates(rawEntries, lang, gridSize, excludeWords);
    if (available.length < 28) {
      for (const other of seededShuffle(allThemes, rng)) {
        if (other.id === selectedTheme.id) continue;
        rawEntries.push(...other.entries);
      }
    }
  } else {
    for (const t of allThemes) {
      rawEntries.push(...t.entries);
    }
  }

  let candidates = buildCandidates(rawEntries, lang, gridSize, excludeWords);
  // Safety fallback if excludeWords exhausted everything
  if (candidates.length < 18) {
    const fallbackEntries = allThemes.flatMap((t) => t.entries);
    candidates = buildCandidates(fallbackEntries, lang, gridSize);
  }

  const maxWords = gridSize === 11 ? 15 : gridSize === 13 ? 18 : 22;
  const attempts = 60;

  let best = attemptLayout(candidates, gridSize, lang, rng, maxWords);
  for (let i = 1; i < attempts; i++) {
    const candidate = attemptLayout(candidates, gridSize, lang, rng, maxWords);
    if (candidate.score > best.score) {
      best = candidate;
    }
  }

  // Trim empty outer rows & columns
  let minR: number = gridSize;
  let maxR = 0;
  let minC: number = gridSize;
  let maxC = 0;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (best.grid[r][c] !== null) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;

  const cells: CrosswordCell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      letter: best.grid[minR + r][minC + c],
    })),
  );

  // Shift placements into trimmed coordinates
  const shifted = best.placements.map((p) => ({
    ...p,
    row: p.row - minR,
    col: p.col - minC,
  }));

  // Map start coordinates -> clue numbers using natural reading order
  // EN (LTR): top -> bottom, left -> right
  // FA (RTL): top -> bottom, right -> left
  const startKey = (r: number, c: number) => `${r},${c}`;
  const startsSet = new Set(shifted.map((p) => startKey(p.row, p.col)));
  const numMap = new Map<string, number>();

  let nextNum = 1;
  for (let r = 0; r < rows; r++) {
    if (lang === 'fa') {
      for (let c = cols - 1; c >= 0; c--) {
        const key = startKey(r, c);
        if (startsSet.has(key)) {
          numMap.set(key, nextNum);
          cells[r][c].number = nextNum;
          nextNum++;
        }
      }
    } else {
      for (let c = 0; c < cols; c++) {
        const key = startKey(r, c);
        if (startsSet.has(key)) {
          numMap.set(key, nextNum);
          cells[r][c].number = nextNum;
          nextNum++;
        }
      }
    }
  }

  const across: PlacedCrosswordWord[] = [];
  const down: PlacedCrosswordWord[] = [];

  for (const p of shifted) {
    const number = numMap.get(startKey(p.row, p.col))!;
    const item: PlacedCrosswordWord = {
      number,
      word: p.candidate.word,
      displayWord: p.candidate.displayWord,
      clue: p.candidate.clue,
      direction: p.direction,
      row: p.row,
      col: p.col,
      length: p.candidate.chars.length,
      difficulty: p.candidate.difficulty,
    };
    if (p.direction === 'across') across.push(item);
    else down.push(item);
  }

  across.sort((a, b) => a.number - b.number);
  down.sort((a, b) => a.number - b.number);

  return {
    kind: 'crossword',
    id: `cw-${lang}-${resolvedThemeId}-${seed}`,
    seed,
    lang,
    ageGroup: 'adults',
    themeId: resolvedThemeId,
    themeTitle,
    gridSize,
    rows,
    cols,
    cells,
    across,
    down,
    usedWords: shifted.map((p) => p.candidate.word),
    intersections: best.intersections,
    clueScale,
    usePersianDigits,
  };
}
