import type { PersonalBookRequest } from '@/lib/engines/personalBook';

export type Language = 'en' | 'fa';
export type AgeGroup = 'kids' | 'adults';
export type PuzzleType =
  | 'crossword'
  | 'maze'
  | 'dot-to-dot'
  | 'tracing'
  | 'shadow-matching'
  | 'spot-difference'
  | 'count-color';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type AdultMazeDifficulty = 'medium' | 'hard' | 'expert';
export type MazeGeometry = 'rect' | 'circle' | 'hex';
export type CrosswordGridSize = 11 | 13 | 15;
export type ClueScale = 'large' | 'xlarge';
export type DotDensity = 'standard' | 'detailed' | 'extreme';
export type DotNumberingStyle = 'sequential' | 'skip2' | 'reverse';
export type KidsDotLevel = 'simple' | 'normal';
export type BookletLayoutMode = 'duplex' | 'answers-at-end';
export type TracingCategory = 'letters' | 'numbers' | 'shapes';
export type TracingShapeId =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'diamond'
  | 'oval'
  | 'hexagon';
export type SpotSceneId = 'park' | 'ocean' | 'space' | 'farm';
export type CountColorMode = 'count' | 'cut-paste';

export type KidsMazeIconPairId =
  | 'bunny-carrot'
  | 'rocket-star'
  | 'bee-flower'
  | 'cat-fish'
  | 'boat-island'
  | 'car-house';

export interface CrosswordEntry {
  word: string;
  displayWord?: string;
  clue: string;
  difficulty: Difficulty;
}

export interface CrosswordThemeBank {
  id: string;
  nameEn: string;
  nameFa: string;
  descriptionEn?: string;
  descriptionFa?: string;
  entries: CrosswordEntry[];
}

export interface PlacedCrosswordWord {
  number: number;
  word: string;
  displayWord: string;
  clue: string;
  direction: 'across' | 'down';
  row: number;
  col: number;
  length: number;
  difficulty: Difficulty;
}

export interface CrosswordCell {
  row: number;
  col: number;
  letter: string | null; // null = blocked
  number?: number;
}

export interface CrosswordPuzzle {
  kind: 'crossword';
  id: string;
  seed: number;
  lang: Language;
  ageGroup: 'adults';
  themeId: string;
  themeTitle: string;
  gridSize: CrosswordGridSize;
  rows: number;
  cols: number;
  cells: CrosswordCell[][];
  across: PlacedCrosswordWord[];
  down: PlacedCrosswordWord[];
  usedWords: string[];
  intersections: number;
  clueScale: ClueScale;
  usePersianDigits: boolean;
}

export interface WallSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ArcSegment {
  r: number;
  startAngle: number;
  endAngle: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface MazePuzzle {
  kind: 'maze';
  id: string;
  seed: number;
  lang: Language;
  ageGroup: AgeGroup;
  geometry: MazeGeometry;
  difficultyLabel: string;
  difficultyKey: string;
  iconPairId: KidsMazeIconPairId;
  viewBox: [number, number, number, number];
  walls: WallSegment[];
  arcs: ArcSegment[];
  outerFrame?: {
    type: 'rect';
    x: number;
    y: number;
    width: number;
    height: number;
    rx: number;
  };
  outerWalls?: WallSegment[];
  entryArrow?: WallSegment;
  exitArrow?: WallSegment;
  solutionPath: Point2D[];
  startPoint: Point2D;
  endPoint: Point2D;
  startMarkerRadius: number;
  wallStrokeWidth: number;
  solutionStrokeWidth: number;
  cols?: number;
  rows?: number;
  rings?: number;
  usePersianDigits: boolean;
}

export interface DotShapeDefinition {
  id: string;
  ageGroup: AgeGroup;
  titleEn: string;
  titleFa: string;
  categoryEn: string;
  categoryFa: string;
  defaultDots: number;
  viewBox: [number, number, number, number];
  dotPaths: string[];
  hintPaths: string[];
  coloringPaths: string[];
}

export interface DotPoint {
  index: number; // 1-based global path sequence
  displayNumber?: number; // rendered label number (sequential, skip2, reverse)
  pathIndex: number;
  localIndex: number;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  isSegmentStart: boolean;
  isSegmentEnd?: boolean;
  isClosedSegmentEnd?: boolean;
  closeToX?: number;
  closeToY?: number;
}

export interface DotToDotPuzzle {
  kind: 'dot-to-dot';
  id: string;
  seed: number;
  lang: Language;
  ageGroup: AgeGroup;
  shapeId: string;
  titleEn: string;
  titleFa: string;
  categoryEn: string;
  categoryFa: string;
  dotDensity: DotDensity;
  numberingStyle?: DotNumberingStyle;
  showAdultHints?: boolean;
  kidsDotLevel?: KidsDotLevel;
  showKidsGuide?: boolean;
  targetDots: number;
  totalDots: number;
  viewBox: [number, number, number, number];
  fitTransform?: { scale: number; tx: number; ty: number };
  dots: DotPoint[];
  dotPaths: string[];
  hintPaths: string[];
  coloringPaths: string[];
  usePersianDigits: boolean;
  closedPathFlags: boolean[];
}

export interface TracingItem {
  glyph: string;
  labelEn: string;
  labelFa: string;
  kind: 'letter' | 'number' | 'shape';
  shapeId?: TracingShapeId;
  count?: number;
}

export interface TracingPuzzle {
  kind: 'tracing';
  id: string;
  seed: number;
  lang: Language;
  ageGroup: 'kids';
  category: TracingCategory;
  titleEn: string;
  titleFa: string;
  items: TracingItem[];
  usePersianDigits: boolean;
}

export interface ShadowMatchPair {
  shapeId: string;
  titleEn: string;
  titleFa: string;
  viewBox: [number, number, number, number];
  dotPaths: string[];
  coloringPaths: string[];
}

export interface ShadowMatchingPuzzle {
  kind: 'shadow-matching';
  id: string;
  seed: number;
  lang: Language;
  ageGroup: 'kids';
  pairs: ShadowMatchPair[];
  rightOrder: number[];
  usePersianDigits: boolean;
}

export interface SpotDifferenceItem {
  id: string;
  cx: number;
  cy: number;
  r: number;
  labelEn: string;
  labelFa: string;
}

export interface SpotDifferencePuzzle {
  kind: 'spot-difference';
  id: string;
  seed: number;
  lang: Language;
  ageGroup: 'kids';
  sceneId: SpotSceneId;
  titleEn: string;
  titleFa: string;
  diffCount: number;
  activeDiffIds: string[];
  differences: SpotDifferenceItem[];
  usePersianDigits: boolean;
}

export interface CountColorRow {
  iconId: string;
  labelEn: string;
  labelFa: string;
  count: number;
}

export interface PatternRow {
  sequence: string[];
  answerIcon: string;
}

export interface CutTile {
  id: string;
  iconId: string;
  correctRow: number;
}

export interface CountColorPuzzle {
  kind: 'count-color';
  id: string;
  seed: number;
  lang: Language;
  ageGroup: 'kids';
  activityMode: CountColorMode;
  countRows?: CountColorRow[];
  patternRows?: PatternRow[];
  cutTiles?: CutTile[];
  usePersianDigits: boolean;
}

export type AnyPuzzle =
  | CrosswordPuzzle
  | MazePuzzle
  | DotToDotPuzzle
  | TracingPuzzle
  | ShadowMatchingPuzzle
  | SpotDifferencePuzzle
  | CountColorPuzzle;

export interface SinglePuzzleRequest {
  type: PuzzleType;
  lang: Language;
  ageGroup: AgeGroup;
  seed: number;
  usePersianDigits: boolean;
  // Crossword
  themeId?: string;
  gridSize?: CrosswordGridSize;
  clueScale?: ClueScale;
  // Maze
  kidsMazeDifficulty?: Difficulty;
  adultMazeDifficulty?: AdultMazeDifficulty;
  mazeGeometry?: MazeGeometry;
  iconPairId?: KidsMazeIconPairId;
  // Dot-to-dot
  shapeId?: string;
  dotDensity?: DotDensity;
  numberingStyle?: DotNumberingStyle;
  showAdultHints?: boolean;
  kidsDotLevel?: KidsDotLevel;
  showKidsGuide?: boolean;
  // Kids activities
  tracingCategory?: TracingCategory;
  spotSceneId?: SpotSceneId;
  countColorMode?: CountColorMode;
}

export interface BookletOptions {
  includeCover: boolean;
  coverTitle: string;
  coverSubtitle: string;
  coverDedication?: string;
  includeToc?: boolean;
  showPageNumbers?: boolean;
  dropFirstPage?: boolean;
  layoutMode: BookletLayoutMode;
  /** false prints one page per puzzle, with no solution, coloring or practice backs. */
  includeAnswers?: boolean;
  lang: Language;
  ageGroup: AgeGroup;
  usePersianDigits: boolean;
}

export interface SavedPack {
  id: string;
  version: 1;
  kind: 'single' | 'booklet';
  name: string;
  createdAt: number;
  single?: SinglePuzzleRequest;
  booklet?: {
    options: BookletOptions;
    items: SinglePuzzleRequest[];
  };
}

export interface ExportPdfRequest {
  mode: 'single' | 'booklet' | 'personal';
  filename?: string;
  personal?: PersonalBookRequest;
  puzzle?: AnyPuzzle;
  puzzles?: AnyPuzzle[];
  booklet?: BookletOptions;
}
