import type {
  CountColorPuzzle,
  Difficulty,
  DotShapeDefinition,
  DotToDotPuzzle,
  KidsMazeIconPairId,
  Language,
  MazePuzzle,
  ShadowMatchingPuzzle,
  SpotDifferencePuzzle,
  SpotSceneId,
  TracingPuzzle,
} from '@/lib/types';
import { getDotShapes } from '@/lib/data/registry';
import { generateDotToDot } from '@/lib/engines/dotToDotEngine';
import {
  generateCountColor,
  generateShadowMatching,
  generateSpotDifference,
  generateTracing,
} from '@/lib/engines/kidsActivitiesEngine';
import { generateMaze } from '@/lib/engines/mazeEngine';
import { createRng, seededShuffle } from '@/lib/engines/prng';

export type BookLanguage = 'en' | 'fa' | 'both';
export type BookInterestId =
  | 'dinosaurs'
  | 'space'
  | 'ocean'
  | 'pets'
  | 'garden'
  | 'vehicles'
  | 'wild'
  | 'treats';

export interface PersonalBookRequest {
  nameEn: string;
  nameFa: string;
  age: number;
  language: BookLanguage;
  interests: BookInterestId[];
  dedication: string;
  /** false swaps the answers page for a thank-you card, so the book stays 24 pages. */
  includeAnswers: boolean;
  seed: number;
}

export interface BookPalette {
  main: string;
  dark: string;
  tint: string;
  pop: string;
}

export interface BookInterest {
  id: BookInterestId;
  labelEn: string;
  labelFa: string;
  companionShape: string;
  companionEn: string;
  companionFa: string;
  shapes: string[];
  scenes: SpotSceneId[];
  mazePairs: KidsMazeIconPairId[];
  palette: BookPalette;
}

export const MIN_BOOK_AGE = 3;
export const MAX_BOOK_AGE = 7;
export const MAX_NAME_LENGTH = 14;
export const MAX_DEDICATION_LENGTH = 160;
export const MAX_INTERESTS = 3;
export const BOOK_PAGE_COUNT = 24;

/**
 * Words for every shape a personal book may use. Shapes that imitate existing
 * cartoon characters are deliberately absent, so they can never be picked.
 */
export const BOOK_SHAPE_WORDS: Record<string, { en: string; fa: string }> = {
  'kids-mermaid': { en: 'mermaid', fa: 'پری دریایی' },
  'kids-lion-cub': { en: 'lion', fa: 'شیر' },
  'kids-rescue-truck': { en: 'fire truck', fa: 'آتش‌نشانی' },
  'kids-bear': { en: 'bear', fa: 'خرس' },
  'kids-heart': { en: 'heart', fa: 'قلب' },
  'kids-puppy': { en: 'dog', fa: 'سگ' },
  'kids-star': { en: 'star', fa: 'ستاره' },
  'kids-rocket': { en: 'rocket', fa: 'موشک' },
  'kids-house': { en: 'house', fa: 'خانه' },
  'kids-butterfly': { en: 'butterfly', fa: 'پروانه' },
  'kids-cat': { en: 'cat', fa: 'گربه' },
  'kids-sailboat': { en: 'boat', fa: 'قایق' },
  'kids-fish': { en: 'fish', fa: 'ماهی' },
  'kids-apple': { en: 'apple', fa: 'سیب' },
  'kids-ice-cream': { en: 'ice cream', fa: 'بستنی' },
  'kids-car': { en: 'car', fa: 'ماشین' },
  'kids-dinosaur': { en: 'dinosaur', fa: 'دایناسور' },
  'kids-whale': { en: 'whale', fa: 'نهنگ' },
  'kids-crown': { en: 'crown', fa: 'تاج' },
  'kids-sun': { en: 'sun', fa: 'خورشید' },
  'kids-mushroom': { en: 'mushroom', fa: 'قارچ' },
  'kids-cupcake': { en: 'cupcake', fa: 'کیک' },
  'kids-turtle': { en: 'turtle', fa: 'لاک‌پشت' },
  'kids-balloon': { en: 'balloon', fa: 'بالن' },
  'kids-umbrella': { en: 'umbrella', fa: 'چتر' },
  'kids-penguin': { en: 'penguin', fa: 'پنگوئن' },
};

export const BOOK_INTERESTS: BookInterest[] = [
  {
    id: 'dinosaurs', labelEn: 'Dinosaurs', labelFa: 'دایناسورها',
    companionShape: 'kids-dinosaur', companionEn: 'Dino', companionFa: 'دینو',
    shapes: ['kids-dinosaur', 'kids-turtle', 'kids-mushroom', 'kids-sun', 'kids-lion-cub'],
    scenes: ['park', 'farm'], mazePairs: ['bunny-carrot', 'bee-flower'],
    palette: { main: '#5FB878', dark: '#17603A', tint: '#EAF7EE', pop: '#FFC94A' },
  },
  {
    id: 'space', labelEn: 'Space', labelFa: 'فضا',
    companionShape: 'kids-rocket', companionEn: 'Zoomy', companionFa: 'زومی',
    shapes: ['kids-rocket', 'kids-star', 'kids-sun', 'kids-balloon', 'kids-house'],
    scenes: ['space', 'park'], mazePairs: ['rocket-star', 'car-house'],
    palette: { main: '#7C83E8', dark: '#2E3192', tint: '#EFF0FD', pop: '#FFD54D' },
  },
  {
    id: 'ocean', labelEn: 'Ocean', labelFa: 'دریا',
    companionShape: 'kids-whale', companionEn: 'Wally', companionFa: 'والی',
    shapes: ['kids-whale', 'kids-fish', 'kids-sailboat', 'kids-mermaid', 'kids-turtle', 'kids-penguin'],
    scenes: ['ocean', 'park'], mazePairs: ['boat-island', 'cat-fish'],
    palette: { main: '#4FB3D9', dark: '#0B557A', tint: '#E8F6FC', pop: '#FFB65C' },
  },
  {
    id: 'pets', labelEn: 'Pets', labelFa: 'حیوانات خانگی',
    companionShape: 'kids-puppy', companionEn: 'Biscuit', companionFa: 'بیسکویت',
    shapes: ['kids-puppy', 'kids-cat', 'kids-fish', 'kids-house', 'kids-heart'],
    scenes: ['park', 'farm'], mazePairs: ['cat-fish', 'bunny-carrot'],
    palette: { main: '#F0A35E', dark: '#8A4512', tint: '#FDF3E9', pop: '#6CC5B8' },
  },
  {
    id: 'garden', labelEn: 'Butterflies & garden', labelFa: 'پروانه و باغ',
    companionShape: 'kids-butterfly', companionEn: 'Pari', companionFa: 'پری',
    shapes: ['kids-butterfly', 'kids-mushroom', 'kids-apple', 'kids-sun', 'kids-umbrella'],
    scenes: ['park', 'farm'], mazePairs: ['bee-flower', 'bunny-carrot'],
    palette: { main: '#C48BE0', dark: '#64307F', tint: '#F8F0FC', pop: '#FFCB57' },
  },
  {
    id: 'vehicles', labelEn: 'Cars & trucks', labelFa: 'ماشین‌ها',
    companionShape: 'kids-rescue-truck', companionEn: 'Bibo', companionFa: 'بیبو',
    shapes: ['kids-rescue-truck', 'kids-car', 'kids-sailboat', 'kids-rocket', 'kids-balloon'],
    scenes: ['farm', 'space'], mazePairs: ['car-house', 'boat-island'],
    palette: { main: '#EE7A6B', dark: '#8C2418', tint: '#FDEFED', pop: '#FFD056' },
  },
  {
    id: 'wild', labelEn: 'Wild animals', labelFa: 'حیوانات وحشی',
    companionShape: 'kids-lion-cub', companionEn: 'Leo', companionFa: 'لئو',
    shapes: ['kids-lion-cub', 'kids-bear', 'kids-penguin', 'kids-turtle', 'kids-whale'],
    scenes: ['farm', 'park'], mazePairs: ['bunny-carrot', 'bee-flower'],
    palette: { main: '#F2B84B', dark: '#7A4B00', tint: '#FEF7E7', pop: '#7CC58A' },
  },
  {
    id: 'treats', labelEn: 'Sweet treats', labelFa: 'خوراکی‌های شیرین',
    companionShape: 'kids-cupcake', companionEn: 'Toffee', companionFa: 'تافی',
    shapes: ['kids-cupcake', 'kids-ice-cream', 'kids-apple', 'kids-crown', 'kids-heart'],
    scenes: ['park', 'farm'], mazePairs: ['bee-flower', 'car-house'],
    palette: { main: '#EE8DB3', dark: '#8C2456', tint: '#FDF0F6', pop: '#7ACBE0' },
  },
];

export interface LetterHunt {
  lang: Language;
  letters: string[]; // the distinct letters to look for
  cols: number;
  cells: Array<{ letter: string; hit: boolean }>;
}

export interface NamePath {
  lang: Language;
  letters: string[];
  cols: number;
  rows: number;
  cells: string[];
  path: number[];
}

export type BookPage =
  | { kind: 'cover' }
  | { kind: 'belongs' }
  | { kind: 'story' }
  | { kind: 'name-trace' }
  | { kind: 'letter-hunt'; hunt: LetterHunt }
  | { kind: 'name-path'; route: NamePath }
  | { kind: 'words'; shapes: DotShapeDefinition[] }
  | { kind: 'coloring' }
  | { kind: 'cake' }
  | { kind: 'draw' }
  | { kind: 'maze'; puzzle: MazePuzzle }
  | { kind: 'dots'; puzzle: DotToDotPuzzle }
  | { kind: 'tracing'; puzzle: TracingPuzzle }
  | { kind: 'spot'; puzzle: SpotDifferencePuzzle }
  | { kind: 'shadow'; puzzle: ShadowMatchingPuzzle }
  | { kind: 'count'; puzzle: CountColorPuzzle }
  | { kind: 'answers' }
  | { kind: 'thank-you' }
  | { kind: 'certificate' };

export interface PersonalBook {
  request: PersonalBookRequest;
  interest: BookInterest;
  companion: DotShapeDefinition;
  pages: BookPage[];
}

const LATIN_NAME = /[^\p{Script=Latin}\p{M}' -]/gu;
const PERSIAN_NAME = /[^\p{Script=Arabic}\u200c ]/gu;

function cleanName(raw: unknown, disallowed: RegExp): string {
  const text = typeof raw === 'string' ? raw.normalize('NFC').replace(/’/g, "'") : '';
  const kept = text.replace(disallowed, '').replace(/\s+/g, ' ').trim();
  return Array.from(kept).slice(0, MAX_NAME_LENGTH).join('').trim();
}

export function cleanEnglishName(raw: unknown): string {
  return cleanName(raw, LATIN_NAME);
}

export function cleanPersianName(raw: unknown): string {
  const folded = typeof raw === 'string' ? raw.replace(/ي/g, 'ی').replace(/ك/g, 'ک') : raw;
  return cleanName(folded, PERSIAN_NAME);
}

/** Individual letters of a name, ready for puzzle grids. */
export function nameLetters(name: string, lang: Language): string[] {
  const source = lang === 'en' ? name.toUpperCase() : name.normalize('NFC');
  return Array.from(source).filter((ch) => /\p{L}/u.test(ch));
}

/** Names the chosen language still needs. An empty list means the book can be made. */
export function missingNames(req: Pick<PersonalBookRequest, 'language' | 'nameEn' | 'nameFa'>): Language[] {
  const missing: Language[] = [];
  if (req.language !== 'fa' && nameLetters(cleanEnglishName(req.nameEn), 'en').length === 0) missing.push('en');
  if (req.language !== 'en' && nameLetters(cleanPersianName(req.nameFa), 'fa').length === 0) missing.push('fa');
  return missing;
}

/** Turns untrusted input (form, storage or HTTP body) into a safe request, or null. */
export function normalizeBookRequest(input: unknown): PersonalBookRequest | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const language = raw.language;
  if (language !== 'en' && language !== 'fa' && language !== 'both') return null;
  const age = Math.round(Number(raw.age));
  const seed = Math.floor(Number(raw.seed));
  if (!Number.isFinite(age) || !Number.isFinite(seed)) return null;
  const wanted = Array.isArray(raw.interests) ? raw.interests : [];
  const interests = [...new Set(wanted)]
    .filter((id): id is BookInterestId => BOOK_INTERESTS.some((i) => i.id === id))
    .slice(0, MAX_INTERESTS);
  if (interests.length === 0) return null;

  const req: PersonalBookRequest = {
    nameEn: cleanEnglishName(raw.nameEn),
    nameFa: cleanPersianName(raw.nameFa),
    age: Math.min(MAX_BOOK_AGE, Math.max(MIN_BOOK_AGE, age)),
    language,
    interests,
    dedication:
      typeof raw.dedication === 'string' ? raw.dedication.trim().slice(0, MAX_DEDICATION_LENGTH) : '',
    includeAnswers: raw.includeAnswers !== false,
    seed: Math.abs(seed) % 2147483647 || 1,
  };
  return missingNames(req).length === 0 ? req : null;
}

const ALPHABETS: Record<Language, string[]> = {
  en: Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
  fa: Array.from('ابپتجچخدرزسشفقکگلمنوهی'),
};

export function buildLetterHunt(name: string, lang: Language, seed: number): LetterHunt {
  const rng = createRng(seed);
  const letters = [...new Set(nameLetters(name, lang))];
  const cols = 6;
  const total = 36;
  const hits = Math.max(letters.length, 14);
  const decoys = ALPHABETS[lang].filter((ch) => !letters.includes(ch));
  const cells = Array.from({ length: total }, (_, i) =>
    i < hits
      ? { letter: letters[i % letters.length], hit: true }
      : { letter: decoys[Math.floor(rng() * decoys.length)], hit: false },
  );
  return { lang, letters, cols, cells: seededShuffle(cells, rng) };
}

function neighbours(cell: number, cols: number, rows: number): number[] {
  const c = cell % cols;
  const r = Math.floor(cell / cols);
  const out: number[] = [];
  if (c > 0) out.push(cell - 1);
  if (c < cols - 1) out.push(cell + 1);
  if (r > 0) out.push(cell - cols);
  if (r < rows - 1) out.push(cell + cols);
  return out;
}

/**
 * A letter grid with exactly one route that spells the name again and again.
 * The route never touches itself, and no decoy beside it is the next letter,
 * so a child can never be led off the path by a correct-looking letter.
 */
export function buildNamePath(name: string, lang: Language, seed: number): NamePath {
  const rng = createRng(seed);
  const letters = nameLetters(name, lang);
  const cols = 6;
  const rows = 7;
  const minLength = Math.max(13, letters.length);

  let best: number[] = [];
  for (let attempt = 0; attempt < 600; attempt++) {
    const path = [0];
    while (Math.floor(path[path.length - 1] / cols) < rows - 1) {
      const head = path[path.length - 1];
      const options = neighbours(head, cols, rows).filter(
        (n) => !path.includes(n) && neighbours(n, cols, rows).every((m) => m === head || !path.includes(m)),
      );
      if (options.length === 0) break;
      path.push(options[Math.floor(rng() * options.length)]);
    }
    const finished = Math.floor(path[path.length - 1] / cols) === rows - 1;
    if (!finished || path.length < minLength) continue;
    if (path.length % letters.length === 0) {
      best = path;
      break;
    }
    if (best.length === 0) best = path;
  }
  if (best.length === 0) {
    // Serpentine fallback: always valid, never touches itself.
    for (let r = 0; r < rows; r++) {
      if (r % 4 === 0) for (let c = 0; c < cols; c++) best.push(r * cols + c);
      else if (r % 4 === 2) for (let c = cols - 1; c >= 0; c--) best.push(r * cols + c);
      else best.push(r * cols + (r % 4 === 1 ? cols - 1 : 0));
    }
  }

  const cells = new Array<string>(cols * rows).fill('');
  best.forEach((cell, i) => {
    cells[cell] = letters[i % letters.length];
  });
  for (let cell = 0; cell < cells.length; cell++) {
    if (cells[cell]) continue;
    const banned = new Set<string>();
    for (const n of neighbours(cell, cols, rows)) {
      const at = best.indexOf(n);
      if (at !== -1) banned.add(letters[(at + 1) % letters.length]);
    }
    // Mixing in the name's own letters keeps the path from standing out.
    const pool = [...ALPHABETS[lang], ...letters, ...letters].filter((ch) => !banned.has(ch));
    cells[cell] = pool[Math.floor(rng() * pool.length)];
  }
  return { lang, letters, cols, rows, cells, path: best };
}

export function buildPersonalBook(request: PersonalBookRequest): PersonalBook {
  const rng = createRng(request.seed);
  const nextSeed = () => Math.floor(rng() * 2147483000) + 1;

  const chosen = request.interests.map((id) => BOOK_INTERESTS.find((i) => i.id === id)!);
  const interest = chosen[0];
  const shapeById = new Map(getDotShapes('kids').map((s) => [s.id, s]));
  const companion = shapeById.get(interest.companionShape)!;

  // Loved shapes first, then neutral ones to fill any gaps.
  const loved = seededShuffle([...new Set(chosen.flatMap((i) => i.shapes))], rng);
  const others = seededShuffle(Object.keys(BOOK_SHAPE_WORDS).filter((id) => !loved.includes(id)), rng);
  const pool = [...loved, ...others];
  const supporting = pool.filter((id) => id !== companion.id);

  // A bilingual book swaps language from one puzzle to its sibling.
  const langA: Language = request.language === 'fa' ? 'fa' : 'en';
  const langB: Language = request.language === 'en' ? 'en' : 'fa';
  const nameIn = (lang: Language) => (lang === 'en' ? request.nameEn : request.nameFa);

  const scenes = [...new Set(chosen.flatMap((i) => i.scenes))];
  const pairs = [...new Set(chosen.flatMap((i) => i.mazePairs))];
  const levels: [Difficulty, Difficulty] =
    request.age <= 4 ? ['easy', 'easy'] : request.age === 5 ? ['easy', 'medium'] : ['medium', 'hard'];
  const dotLevel = request.age <= 4 ? 'simple' : 'normal';

  const maze = (lang: Language, slot: 0 | 1): BookPage => ({
    kind: 'maze',
    puzzle: generateMaze({
      lang, ageGroup: 'kids', seed: nextSeed(), kidsDifficulty: levels[slot], adultDifficulty: 'medium',
      geometry: 'rect', iconPairId: pairs[slot], usePersianDigits: lang === 'fa',
    }),
  });
  const dots = (lang: Language, shapeId: string): BookPage => ({
    kind: 'dots',
    puzzle: generateDotToDot({
      lang, ageGroup: 'kids', seed: nextSeed(), shapeId, dotDensity: 'standard', numberingStyle: 'sequential',
      showAdultHints: true, kidsDotLevel: dotLevel, showKidsGuide: request.age <= 4, usePersianDigits: lang === 'fa',
    }),
  });
  const spot = (lang: Language, slot: 0 | 1): BookPage => ({
    kind: 'spot',
    puzzle: generateSpotDifference({ lang, seed: nextSeed(), sceneId: scenes[slot] }),
  });
  const shadow = (lang: Language, shapeIds: string[]): BookPage => ({
    kind: 'shadow',
    puzzle: generateShadowMatching({ lang, seed: nextSeed(), shapeIds }),
  });
  const count = (lang: Language): BookPage => ({
    kind: 'count',
    puzzle: generateCountColor({ lang, seed: nextSeed(), mode: 'count' }),
  });
  const words = (ids: string[]): BookPage => ({
    kind: 'words',
    shapes: ids.map((id) => shapeById.get(id)!),
  });

  const pages: BookPage[] = [
    { kind: 'cover' },
    { kind: 'belongs' },
    { kind: 'story' },
    { kind: 'name-trace' },
    dots(langA, companion.id),
    { kind: 'letter-hunt', hunt: buildLetterHunt(nameIn(langA), langA, nextSeed()) },
    maze(langA, 0),
    count(langA),
    words([companion.id, ...supporting.slice(0, 3)]),
    spot(langA, 0),
    { kind: 'coloring' },
    { kind: 'name-path', route: buildNamePath(nameIn(langB), langB, nextSeed()) },
    shadow(langB, pool.slice(0, 5)),
    { kind: 'tracing', puzzle: generateTracing({ lang: langB, seed: nextSeed(), category: 'numbers' }) },
    { kind: 'cake' },
    dots(langB, supporting[0]),
    maze(langB, 1),
    words(supporting.slice(3, 7)),
    spot(langB, 1),
    count(langB),
    shadow(langA, pool.slice(5, 10)),
    { kind: 'draw' },
    { kind: request.includeAnswers ? 'answers' : 'thank-you' },
    { kind: 'certificate' },
  ];
  return { request, interest, companion, pages };
}
