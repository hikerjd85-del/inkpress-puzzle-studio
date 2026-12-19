import type {
  AdultMazeDifficulty,
  AgeGroup,
  AnyPuzzle,
  Difficulty,
  KidsDotLevel,
  Language,
  MazeGeometry,
  SinglePuzzleRequest,
} from '@/lib/types';
import { getCrosswordThemes, getDotShapes } from '@/lib/data/registry';
import { generateCrossword } from '@/lib/engines/crosswordEngine';
import { generateMaze } from '@/lib/engines/mazeEngine';
import { generateDotToDot } from '@/lib/engines/dotToDotEngine';
import { createRng, seededShuffle } from '@/lib/engines/prng';

export function generatePuzzle(
  req: SinglePuzzleRequest,
  excludeWords?: Set<string>,
): AnyPuzzle {
  const effectiveType =
    req.ageGroup === 'kids' && req.type === 'crossword' ? 'maze' : req.type;

  if (effectiveType === 'crossword') {
    return generateCrossword({
      lang: req.lang,
      themeId: req.themeId || 'mixed',
      gridSize: req.gridSize || 13,
      seed: req.seed,
      clueScale: req.clueScale || 'large',
      usePersianDigits: req.usePersianDigits,
      excludeWords,
    });
  }

  if (effectiveType === 'maze') {
    return generateMaze({
      lang: req.lang,
      ageGroup: req.ageGroup,
      seed: req.seed,
      kidsDifficulty: req.kidsMazeDifficulty || 'easy',
      adultDifficulty: req.adultMazeDifficulty || 'medium',
      geometry: req.mazeGeometry || 'rect',
      iconPairId: req.iconPairId,
      usePersianDigits: req.usePersianDigits,
    });
  }

  return generateDotToDot({
    lang: req.lang,
    ageGroup: req.ageGroup,
    seed: req.seed,
    shapeId: req.shapeId,
    dotDensity: req.ageGroup === 'kids' ? 'standard' : 'extreme',
    numberingStyle: req.numberingStyle || 'sequential',
    showAdultHints: req.ageGroup === 'kids' ? true : false,
    kidsDotLevel: req.kidsDotLevel || 'normal',
    showKidsGuide: req.showKidsGuide,
    usePersianDigits: req.usePersianDigits,
  });
}

export interface BookletBatchSpec {
  lang: Language;
  ageGroup: AgeGroup;
  usePersianDigits: boolean;
  crosswordCount: number; // ignored for kids
  mazeCount: number;
  dotToDotCount: number;
  kidsDotLevel?: KidsDotLevel;
  showKidsGuide?: boolean;
  seed: number;
  shuffle?: boolean;
}

export function generateBookletBatch(spec: BookletBatchSpec): AnyPuzzle[] {
  const rng = createRng(spec.seed);
  const nextSeed = () => Math.floor(rng() * 2147483000) + 1;

  const puzzles: AnyPuzzle[] = [];

  // 1. Crosswords (Adults only) — avoid word reuse across booklet!
  if (spec.ageGroup === 'adults' && spec.crosswordCount > 0) {
    const usedWords = new Set<string>();
    const themeOrder = seededShuffle(getCrosswordThemes(spec.lang), rng);

    for (let i = 0; i < spec.crosswordCount; i++) {
      const theme = themeOrder[i % themeOrder.length];
      const cw = generateCrossword({
        lang: spec.lang,
        themeId: theme.id,
        gridSize: i % 3 === 2 ? 15 : i % 2 === 1 ? 13 : 11,
        seed: nextSeed(),
        clueScale: 'large',
        usePersianDigits: spec.usePersianDigits,
        excludeWords: usedWords,
      });
      for (const w of cw.usedWords) usedWords.add(w);
      puzzles.push(cw);
    }
  }

  // 2. Mazes — mix difficulties & adult geometries
  if (spec.mazeCount > 0) {
    const geometries: MazeGeometry[] = ['rect', 'circle', 'hex'];
    const kidsDiffs: Difficulty[] = ['easy', 'medium', 'hard'];
    const adultDiffs: AdultMazeDifficulty[] = ['medium', 'hard', 'expert'];

    for (let i = 0; i < spec.mazeCount; i++) {
      if (spec.ageGroup === 'kids') {
        const diff = kidsDiffs[Math.min(2, Math.floor((i * 3) / Math.max(1, spec.mazeCount)))];
        puzzles.push(
          generateMaze({
            lang: spec.lang,
            ageGroup: 'kids',
            seed: nextSeed(),
            kidsDifficulty: diff,
            usePersianDigits: spec.usePersianDigits,
          }),
        );
      } else {
        const geo = geometries[i % geometries.length];
        const diff = adultDiffs[Math.min(2, Math.floor((i * 3) / Math.max(1, spec.mazeCount)))];
        puzzles.push(
          generateMaze({
            lang: spec.lang,
            ageGroup: 'adults',
            seed: nextSeed(),
            adultDifficulty: diff,
            geometry: geo,
            usePersianDigits: spec.usePersianDigits,
          }),
        );
      }
    }
  }

  // 3. Dot-to-Dot — avoid repeating shapes!
  if (spec.dotToDotCount > 0) {
    const shapePool = seededShuffle(getDotShapes(spec.ageGroup), rng);
    for (let i = 0; i < spec.dotToDotCount; i++) {
      const shape = shapePool[i % shapePool.length];
      puzzles.push(
        generateDotToDot({
          lang: spec.lang,
          ageGroup: spec.ageGroup,
          seed: nextSeed(),
          shapeId: shape.id,
          dotDensity: spec.ageGroup === 'kids' ? 'standard' : 'extreme',
          numberingStyle: 'sequential',
          showAdultHints: spec.ageGroup === 'kids',
          kidsDotLevel: spec.ageGroup === 'kids' ? spec.kidsDotLevel || 'normal' : undefined,
          showKidsGuide: spec.ageGroup === 'kids' ? (spec.showKidsGuide ?? true) : false,
          usePersianDigits: spec.usePersianDigits,
        }),
      );
    }
  }

  return spec.shuffle ? seededShuffle(puzzles, rng) : puzzles;
}
