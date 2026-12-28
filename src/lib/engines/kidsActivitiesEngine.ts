import type {
  CountColorMode,
  CountColorPuzzle,
  CountColorRow,
  CutTile,
  Language,
  PatternRow,
  ShadowMatchingPuzzle,
  SpotDifferenceItem,
  SpotDifferencePuzzle,
  SpotSceneId,
  TracingCategory,
  TracingItem,
  TracingPuzzle,
  TracingShapeId,
} from '@/lib/types';
import { getDotShapes } from '@/lib/data/registry';
import { createRng, formatNumber, seededShuffle } from '@/lib/engines/prng';

const EN_LETTERS: string[] = [
  'Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff', 'Gg', 'Hh', 'Ii', 'Jj', 'Kk', 'Ll', 'Mm',
  'Nn', 'Oo', 'Pp', 'Qq', 'Rr', 'Ss', 'Tt', 'Uu', 'Vv', 'Ww', 'Xx', 'Yy', 'Zz',
];

const FA_LETTERS: string[] = [
  'آ', 'ب', 'پ', 'ت', 'ث', 'ج', 'چ', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'ژ', 'س', 'ش',
  'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی',
];

const TRACING_SHAPES: Array<{ id: TracingShapeId; labelEn: string; labelFa: string }> = [
  { id: 'circle', labelEn: 'Circle', labelFa: 'دایره' },
  { id: 'square', labelEn: 'Square', labelFa: 'مربع' },
  { id: 'triangle', labelEn: 'Triangle', labelFa: 'مثلث' },
  { id: 'star', labelEn: 'Star', labelFa: 'ستاره' },
  { id: 'heart', labelEn: 'Heart', labelFa: 'قلب' },
  { id: 'diamond', labelEn: 'Diamond', labelFa: 'لوزی' },
  { id: 'oval', labelEn: 'Oval', labelFa: 'بیضی' },
  { id: 'hexagon', labelEn: 'Hexagon', labelFa: 'شش‌ضلعی' },
];

export const SPOT_SCENE_META: Record<SpotSceneId, { titleEn: string; titleFa: string }> = {
  park: { titleEn: 'Sunny Park', titleFa: 'پارک آفتابی' },
  ocean: { titleEn: 'Ocean Friends', titleFa: 'دنیای زیر آب' },
  space: { titleEn: 'Space Adventure', titleFa: 'سفر فضایی' },
  farm: { titleEn: 'Happy Farm', titleFa: 'مزرعه شاد' },
};

const SPOT_SCENES_LIST: SpotSceneId[] = ['park', 'ocean', 'space', 'farm'];

const SPOT_DIFF_DEFS: Record<SpotSceneId, SpotDifferenceItem[]> = {
  park: [
    { id: 'sun-rays', cx: 112, cy: 76, r: 52, labelEn: 'Sun smile', labelFa: 'لبخند خورشید' },
    { id: 'bird', cx: 432, cy: 84, r: 44, labelEn: 'Flying bird', labelFa: 'پرنده در آسمان' },
    { id: 'cloud-small', cx: 642, cy: 82, r: 52, labelEn: 'Extra cloud', labelFa: 'ابر اضافه' },
    { id: 'tree-apple', cx: 185, cy: 182, r: 42, labelEn: 'Red apple', labelFa: 'سیب روی درخت' },
    { id: 'kite', cx: 528, cy: 170, r: 48, labelEn: 'Kite bow', labelFa: 'بادبادک' },
    { id: 'house-window', cx: 662, cy: 222, r: 40, labelEn: 'Round window', labelFa: 'پنجره گرد' },
    { id: 'flower-pink', cx: 342, cy: 300, r: 38, labelEn: 'Extra flower', labelFa: 'گل کوچک' },
    { id: 'pond-duck', cx: 520, cy: 306, r: 46, labelEn: 'Little duck', labelFa: 'اردک در برکه' },
  ],
  ocean: [
    { id: 'bubbles', cx: 196, cy: 96, r: 44, labelEn: 'Bubble trio', labelFa: 'حباب‌ها' },
    { id: 'fish-hat', cx: 465, cy: 122, r: 44, labelEn: 'Star sticker', labelFa: 'ستاره روی ماهی' },
    { id: 'jelly', cx: 682, cy: 118, r: 50, labelEn: 'Jellyfish', labelFa: 'عروس دریایی' },
    { id: 'boat-flag', cx: 332, cy: 62, r: 44, labelEn: 'Boat flag', labelFa: 'پرچم قایق' },
    { id: 'pearl', cx: 230, cy: 294, r: 42, labelEn: 'Shell pearl', labelFa: 'مروارید صدف' },
    { id: 'starfish', cx: 422, cy: 304, r: 42, labelEn: 'Starfish', labelFa: 'ستاره دریایی' },
    { id: 'crab', cx: 616, cy: 298, r: 46, labelEn: 'Little crab', labelFa: 'خرچنگ کوچک' },
    { id: 'seaweed-leaf', cx: 92, cy: 242, r: 44, labelEn: 'Tall seaweed', labelFa: 'جلبک بلند' },
  ],
  space: [
    { id: 'ring-moon', cx: 660, cy: 98, r: 54, labelEn: 'Planet ring', labelFa: 'حلقه سیاره' },
    { id: 'shooting-star', cx: 426, cy: 68, r: 48, labelEn: 'Shooting star', labelFa: 'شهاب‌سنگ' },
    { id: 'rocket-window', cx: 205, cy: 170, r: 42, labelEn: 'Extra window', labelFa: 'پنجره اضافه' },
    { id: 'ufo', cx: 525, cy: 196, r: 52, labelEn: 'Little UFO', labelFa: 'بشقاب‌پرنده' },
    { id: 'star-big', cx: 96, cy: 92, r: 40, labelEn: 'Bright star', labelFa: 'ستاره درخشان' },
    { id: 'crater', cx: 374, cy: 292, r: 42, labelEn: 'Moon crater', labelFa: 'چاله ماه' },
    { id: 'flag', cx: 554, cy: 288, r: 46, labelEn: 'Moon flag', labelFa: 'پرچم روی ماه' },
    { id: 'antenna', cx: 706, cy: 246, r: 42, labelEn: 'Alien waving', labelFa: 'ربات کوچک' },
  ],
  farm: [
    { id: 'barn-star', cx: 245, cy: 142, r: 42, labelEn: 'Barn star', labelFa: 'ستاره انبار' },
    { id: 'weather-vane', cx: 245, cy: 76, r: 42, labelEn: 'Roof flag', labelFa: 'پرچم سقف' },
    { id: 'sun-glasses', cx: 678, cy: 78, r: 48, labelEn: 'Sun wink', labelFa: 'چشمک خورشید' },
    { id: 'bird-fence', cx: 472, cy: 224, r: 40, labelEn: 'Fence bird', labelFa: 'پرنده روی نرده' },
    { id: 'extra-sheep', cx: 642, cy: 274, r: 48, labelEn: 'Baby chick', labelFa: 'جوجه کوچک' },
    { id: 'cloud-bird', cx: 446, cy: 74, r: 46, labelEn: 'Extra cloud', labelFa: 'ابر اضافه' },
    { id: 'flower-barn', cx: 112, cy: 298, r: 40, labelEn: 'Sunflower', labelFa: 'آفتابگردان' },
    { id: 'tractor-smoke', cx: 485, cy: 158, r: 42, labelEn: 'Balloon', labelFa: 'بادکنک' },
  ],
};

export const KIDS_ICON_LIST: Array<{ id: string; labelEn: string; labelFa: string }> = [
  { id: 'star', labelEn: 'Stars', labelFa: 'ستاره' },
  { id: 'apple', labelEn: 'Apples', labelFa: 'سیب' },
  { id: 'heart', labelEn: 'Hearts', labelFa: 'قلب' },
  { id: 'flower', labelEn: 'Flowers', labelFa: 'گل' },
  { id: 'fish', labelEn: 'Fish', labelFa: 'ماهی' },
  { id: 'butterfly', labelEn: 'Butterflies', labelFa: 'پروانه' },
  { id: 'sun', labelEn: 'Suns', labelFa: 'خورشید' },
  { id: 'cupcake', labelEn: 'Cupcakes', labelFa: 'کاپ‌کیک' },
  { id: 'balloon', labelEn: 'Balloons', labelFa: 'بادکنک' },
  { id: 'paw', labelEn: 'Paws', labelFa: 'پنجه' },
];

export function generateTracing(opts: {
  lang: Language;
  seed: number;
  category?: TracingCategory;
  usePersianDigits?: boolean;
}): TracingPuzzle {
  const { lang, seed, category = 'letters', usePersianDigits = lang === 'fa' } = opts;
  const rng = createRng(seed);

  let items: TracingItem[] = [];
  let titleEn = 'Letter Tracing';
  let titleFa = 'تمرین نوشتن حروف';

  if (category === 'letters') {
    const bank = lang === 'fa' ? FA_LETTERS : EN_LETTERS;
    const maxStart = Math.max(0, bank.length - 4);
    const startIdx = Math.abs(seed) % (maxStart + 1);
    const slice = bank.slice(startIdx, startIdx + 4);
    items = slice.map((g) => ({
      glyph: g,
      labelEn: g,
      labelFa: g,
      kind: 'letter',
    }));
    titleEn = lang === 'fa' ? 'Persian Letters' : `Letters ${slice[0][0]}–${slice[slice.length - 1][0]}`;
    titleFa = `حروف ${slice[0]} تا ${slice[slice.length - 1]}`;
  } else if (category === 'numbers') {
    const maxStart = 6; // 1..7 start gives up to 10
    const start = (Math.abs(seed) % (maxStart + 1)) + 1;
    const nums = [start, start + 1, start + 2, start + 3];
    items = nums.map((n) => ({
      glyph: formatNumber(n, lang, usePersianDigits),
      labelEn: String(n),
      labelFa: formatNumber(n, lang, usePersianDigits),
      kind: 'number',
      count: n,
    }));
    titleEn = `Numbers ${nums[0]}–${nums[3]}`;
    titleFa = `اعداد ${formatNumber(nums[0], lang, usePersianDigits)} تا ${formatNumber(nums[3], lang, usePersianDigits)}`;
  } else {
    const picked = seededShuffle(TRACING_SHAPES, rng).slice(0, 4);
    items = picked.map((s) => ({
      glyph: s.id,
      labelEn: s.labelEn,
      labelFa: s.labelFa,
      kind: 'shape',
      shapeId: s.id,
    }));
    titleEn = 'Shape Tracing';
    titleFa = 'تمرین کشیدن اشکال';
  }

  return {
    kind: 'tracing',
    id: `tracing-${category}-${seed}`,
    seed,
    lang,
    ageGroup: 'kids',
    category,
    titleEn,
    titleFa,
    items,
    usePersianDigits,
  };
}

export function generateShadowMatching(opts: {
  lang: Language;
  seed: number;
  /** Restricts the drawing to these kids shapes (needs at least 5). */
  shapeIds?: string[];
  usePersianDigits?: boolean;
}): ShadowMatchingPuzzle {
  const { lang, seed, usePersianDigits = lang === 'fa' } = opts;
  const rng = createRng(seed);
  const allowed = opts.shapeIds;
  const pool = allowed ? getDotShapes('kids').filter((s) => allowed.includes(s.id)) : getDotShapes('kids');
  const shuffledShapes = seededShuffle(pool, rng);

  // Pick 5 distinct shapes, preferring distinct categories so silhouettes stay clear
  const chosen: typeof shuffledShapes = [];
  const usedCategories = new Set<string>();
  for (const s of shuffledShapes) {
    if (chosen.length >= 5) break;
    if (!usedCategories.has(s.categoryEn)) {
      chosen.push(s);
      usedCategories.add(s.categoryEn);
    }
  }
  for (const s of shuffledShapes) {
    if (chosen.length >= 5) break;
    if (!chosen.some((c) => c.id === s.id)) {
      chosen.push(s);
    }
  }

  // Non-identity permutation so lines visibly cross
  const order = seededShuffle([0, 1, 2, 3, 4], rng);
  for (let i = 0; i < order.length; i++) {
    if (order[i] === i) {
      const swapWith = (i + 1) % order.length;
      [order[i], order[swapWith]] = [order[swapWith], order[i]];
    }
  }

  return {
    kind: 'shadow-matching',
    id: `shadow-${seed}`,
    seed,
    lang,
    ageGroup: 'kids',
    pairs: chosen.map((s) => ({
      shapeId: s.id,
      titleEn: s.titleEn,
      titleFa: s.titleFa,
      viewBox: s.viewBox,
      dotPaths: s.dotPaths,
      coloringPaths: s.coloringPaths,
    })),
    rightOrder: order,
    usePersianDigits,
  };
}

export function generateSpotDifference(opts: {
  lang: Language;
  seed: number;
  sceneId?: SpotSceneId;
  usePersianDigits?: boolean;
}): SpotDifferencePuzzle {
  const { lang, seed, usePersianDigits = lang === 'fa' } = opts;
  const rng = createRng(seed);
  const sceneId: SpotSceneId = opts.sceneId || SPOT_SCENES_LIST[Math.floor(rng() * SPOT_SCENES_LIST.length)];
  const meta = SPOT_SCENE_META[sceneId];
  const allDiffs = SPOT_DIFF_DEFS[sceneId];
  const picked = seededShuffle(allDiffs, rng).slice(0, 5);

  return {
    kind: 'spot-difference',
    id: `spot-${sceneId}-${seed}`,
    seed,
    lang,
    ageGroup: 'kids',
    sceneId,
    titleEn: meta.titleEn,
    titleFa: meta.titleFa,
    diffCount: picked.length,
    activeDiffIds: picked.map((d) => d.id),
    differences: picked,
    usePersianDigits,
  };
}

export function generateCountColor(opts: {
  lang: Language;
  seed: number;
  mode?: CountColorMode;
  usePersianDigits?: boolean;
}): CountColorPuzzle {
  const { lang, seed, mode = 'count', usePersianDigits = lang === 'fa' } = opts;
  const rng = createRng(seed);

  if (mode === 'count') {
    const pickedIcons = seededShuffle(KIDS_ICON_LIST, rng).slice(0, 4);
    const pickedCounts = seededShuffle([2, 3, 4, 5, 6, 7, 8], rng).slice(0, 4);
    const countRows: CountColorRow[] = pickedIcons.map((icon, i) => ({
      iconId: icon.id,
      labelEn: icon.labelEn,
      labelFa: icon.labelFa,
      count: pickedCounts[i],
    }));

    return {
      kind: 'count-color',
      id: `count-${seed}`,
      seed,
      lang,
      ageGroup: 'kids',
      activityMode: 'count',
      countRows,
      usePersianDigits,
    };
  }

  // cut-paste: 4 clear preschool 5-item pattern strips + 1 missing slot (total 6 boxes)
  const pool = seededShuffle(KIDS_ICON_LIST, rng);
  const patternTemplates: Array<(a: string, b: string, c: string) => { sequence: string[]; answerIcon: string }> = [
    (a, b) => ({ sequence: [a, b, a, b, a], answerIcon: b }), // ABABA -> B
    (a, b) => ({ sequence: [a, a, b, a, a], answerIcon: b }), // AABAA -> B
    (a, b) => ({ sequence: [a, b, b, a, b], answerIcon: b }), // ABBAB -> B
    (a, b, c) => ({ sequence: [a, b, c, a, b], answerIcon: c }), // ABCAB -> C
  ];

  // Guarantee distinct answer icons so each cut tile matches a unique row clearly!
  const usedAnswers = new Set<string>();
  const patternRows: PatternRow[] = [];
  for (let r = 0; r < 4; r++) {
    const a = pool[(r * 2) % pool.length].id;
    let b = pool[(r * 2 + 1) % pool.length].id;
    let c = pool[(r * 2 + 3) % pool.length].id;
    if (b === a) b = pool[(r * 2 + 2) % pool.length].id;
    if (c === a || c === b) c = pool[(r * 2 + 5) % pool.length].id;
    let built = patternTemplates[r](a, b, c);
    if (usedAnswers.has(built.answerIcon)) {
      const alt = pool.find((item) => !usedAnswers.has(item.id) && item.id !== a);
      if (alt) {
        built = r === 3
          ? patternTemplates[r](a, b, alt.id)
          : patternTemplates[r](a, alt.id, c);
      }
    }
    usedAnswers.add(built.answerIcon);
    patternRows.push(built);
  }

  const cutTiles: CutTile[] = seededShuffle(
    patternRows.map((row, idx) => ({
      id: `tile-${idx}`,
      iconId: row.answerIcon,
      correctRow: idx,
    })),
    rng,
  );

  return {
    kind: 'count-color',
    id: `cutpaste-${seed}`,
    seed,
    lang,
    ageGroup: 'kids',
    activityMode: 'cut-paste',
    patternRows,
    cutTiles,
    usePersianDigits,
  };
}
