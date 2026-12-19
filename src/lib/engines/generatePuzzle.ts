import type {
  AdultMazeDifficulty,
  AgeGroup,
  AnyPuzzle,
  CountColorMode,
  Difficulty,
  KidsDotLevel,
  Language,
  MazeGeometry,
  PuzzleType,
  SinglePuzzleRequest,
  SpotSceneId,
  TracingCategory,
} from '@/lib/types';
import { getCrosswordThemes, getDotShapes } from '@/lib/data/registry';
import { generateCrossword } from '@/lib/engines/crosswordEngine';
import { generateMaze } from '@/lib/engines/mazeEngine';
import { generateDotToDot } from '@/lib/engines/dotToDotEngine';
import {
  generateCountColor,
  generateShadowMatching,
  generateSpotDifference,
  generateTracing,
} from '@/lib/engines/kidsActivitiesEngine';
import { createRng, seededShuffle } from '@/lib/engines/prng';

const KIDS_ONLY_TYPES: Set<PuzzleType> = new Set([
  'tracing',
  'shadow-matching',
  'spot-difference',
  'count-color',
]);

export function generatePuzzle(
  req: SinglePuzzleRequest,
  excludeWords?: Set<string>,
): AnyPuzzle {
  let effectiveType: PuzzleType = req.type;
  if (req.ageGroup === 'kids' && effectiveType === 'crossword') {
    effectiveType = 'maze';
  } else if (req.ageGroup === 'adults' && KIDS_ONLY_TYPES.has(effectiveType)) {
    effectiveType = 'dot-to-dot';
  }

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

  if (effectiveType === 'tracing') {
    return generateTracing({
      lang: req.lang,
      seed: req.seed,
      category: req.tracingCategory || 'letters',
      usePersianDigits: req.usePersianDigits,
    });
  }

  if (effectiveType === 'shadow-matching') {
    return generateShadowMatching({
      lang: req.lang,
      seed: req.seed,
      usePersianDigits: req.usePersianDigits,
    });
  }

  if (effectiveType === 'spot-difference') {
    return generateSpotDifference({
      lang: req.lang,
      seed: req.seed,
      sceneId: req.spotSceneId,
      usePersianDigits: req.usePersianDigits,
    });
  }

  if (effectiveType === 'count-color') {
    return generateCountColor({
      lang: req.lang,
      seed: req.seed,
      mode: req.countColorMode || 'count',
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
  tracingCount?: number;
  shadowCount?: number;
  spotCount?: number;
  countColorCount?: number;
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

  // 4. Kids 4-5 Activity Variety
  if (spec.ageGroup === 'kids') {
    const tracingCount = spec.tracingCount || 0;
    const tracingCats: TracingCategory[] = ['letters', 'numbers', 'shapes'];
    for (let i = 0; i < tracingCount; i++) {
      puzzles.push(
        generateTracing({
          lang: spec.lang,
          seed: nextSeed(),
          category: tracingCats[i % tracingCats.length],
          usePersianDigits: spec.usePersianDigits,
        }),
      );
    }

    const shadowCount = spec.shadowCount || 0;
    for (let i = 0; i < shadowCount; i++) {
      puzzles.push(
        generateShadowMatching({
          lang: spec.lang,
          seed: nextSeed(),
          usePersianDigits: spec.usePersianDigits,
        }),
      );
    }

    const spotCount = spec.spotCount || 0;
    const spotScenes: SpotSceneId[] = seededShuffle(['park', 'ocean', 'space', 'farm'], rng);
    for (let i = 0; i < spotCount; i++) {
      puzzles.push(
        generateSpotDifference({
          lang: spec.lang,
          seed: nextSeed(),
          sceneId: spotScenes[i % spotScenes.length],
          usePersianDigits: spec.usePersianDigits,
        }),
      );
    }

    const ccCount = spec.countColorCount || 0;
    const ccModes: CountColorMode[] = ['count', 'cut-paste'];
    for (let i = 0; i < ccCount; i++) {
      puzzles.push(
        generateCountColor({
          lang: spec.lang,
          seed: nextSeed(),
          mode: ccModes[i % ccModes.length],
          usePersianDigits: spec.usePersianDigits,
        }),
      );
    }
  }

  return spec.shuffle ? seededShuffle(puzzles, rng) : puzzles;
}
