'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  FilePlus2,
  Loader2,
  RefreshCw,
  Share2,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdultMazeDifficulty,
  AgeGroup,
  AnyPuzzle,
  BookletLayoutMode,
  ClueScale,
  CountColorMode,
  CrosswordGridSize,
  Difficulty,
  DotNumberingStyle,
  ExportPdfRequest,
  KidsDotLevel,
  KidsMazeIconPairId,
  Language,
  MazeGeometry,
  PuzzleType,
  SavedPack,
  SpotSceneId,
  TracingCategory,
} from '@/lib/types';
import {
  getCrosswordThemes,
  getDataSummary,
  getDotShapes,
} from '@/lib/data/registry';
import { generateBookletBatch, generatePuzzle } from '@/lib/engines/generatePuzzle';
import { formatNumber, randomSeed } from '@/lib/engines/prng';
import {
  buildBookletPagePlan,
  renderCoverSheetHtml,
  renderInsideCoverSheetHtml,
  renderProgressBackSheetHtml,
  renderPuzzleSheetHtml,
  renderTocSheetHtml,
} from '@/lib/render/letterPageHtml';
import {
  decodeSharePack,
  encodeSharePack,
  extractPuzzleRequest,
  loadSavedPacks,
  rehydrateBookletItems,
  saveSavedPacks,
  type SharePackPayload,
} from '@/lib/storage/savedPacks';
import { getKidsPairLabels } from '@/lib/render/mazeSvg';
import { STRINGS } from '@/lib/i18n';
import { SegmentedControl } from '@/components/SegmentedControl';
import { BookMaker } from '@/components/BookMaker';
import { LetterPreview } from '@/components/LetterPreview';
import { ShapeGallery } from '@/components/ShapeGallery';

type StudioMode = 'personal' | 'single' | 'booklet';
type PreviewSide = 'front' | 'back';
type StageView = 'front' | 'back' | 'gallery';
type BookletSelection =
  | { kind: 'cover' }
  | { kind: 'inside-cover' }
  | { kind: 'toc' }
  | { kind: 'toc-back' }
  | { kind: 'puzzle'; index: number; side: PreviewSide };

const KIDS_ONLY_TYPES: Set<PuzzleType> = new Set([
  'tracing',
  'shadow-matching',
  'spot-difference',
  'count-color',
]);

const KIDS_ICON_PAIRS: KidsMazeIconPairId[] = [
  'bunny-carrot',
  'rocket-star',
  'bee-flower',
  'cat-fish',
  'boat-island',
  'car-house',
];

function getPuzzleDisplayTitle(p: AnyPuzzle, lang: Language): { title: string; subtitle: string } {
  if (p.kind === 'crossword') {
    const words = p.across.length + p.down.length;
    return {
      title: lang === 'fa' ? `کراس‌ورد · ${p.themeTitle}` : `${p.themeTitle} Crossword`,
      subtitle:
        lang === 'fa'
          ? `${formatNumber(words, lang, p.usePersianDigits)} کلمه · ${formatNumber(p.rows, lang, p.usePersianDigits)}×${formatNumber(p.cols, lang, p.usePersianDigits)}`
          : `${words} words · ${p.rows}×${p.cols}`,
    };
  }
  if (p.kind === 'maze') {
    const geo =
      p.geometry === 'circle'
        ? lang === 'fa'
          ? 'دایره‌ای'
          : 'Circular'
        : p.geometry === 'hex'
          ? lang === 'fa'
            ? 'شش‌ضلعی'
            : 'Hexagonal'
          : lang === 'fa'
            ? 'کلاسیک'
            : 'Classic';
    return {
      title: lang === 'fa' ? `ماز ${geo}` : `${geo} Maze`,
      subtitle: p.difficultyLabel,
    };
  }
  if (p.kind === 'dot-to-dot') {
    const shapeName = lang === 'fa' ? p.titleFa : p.titleEn;
    return {
      title: lang === 'fa' ? `نقطه‌به‌نقطه · ${shapeName}` : `Dot-to-Dot · ${shapeName}`,
      subtitle:
        lang === 'fa'
          ? `${formatNumber(p.totalDots, lang, p.usePersianDigits)} نقطه`
          : `${p.totalDots} dots`,
    };
  }
  if (p.kind === 'tracing') {
    return {
      title: lang === 'fa' ? `خط‌چین · ${p.titleFa}` : `Tracing · ${p.titleEn}`,
      subtitle:
        p.category === 'letters'
          ? lang === 'fa' ? 'حروف' : 'Letters'
          : p.category === 'numbers'
            ? lang === 'fa' ? 'اعداد' : 'Numbers'
            : lang === 'fa' ? 'اشکال' : 'Shapes',
    };
  }
  if (p.kind === 'shadow-matching') {
    return {
      title: lang === 'fa' ? 'تطبیق سایه‌ها' : 'Shadow Matching',
      subtitle: lang === 'fa' ? '۵ جفت' : '5 pairs',
    };
  }
  if (p.kind === 'spot-difference') {
    return {
      title: lang === 'fa' ? `تفاوت‌ها · ${p.titleFa}` : `Spot Diff · ${p.titleEn}`,
      subtitle:
        lang === 'fa'
          ? `${formatNumber(p.diffCount, lang, p.usePersianDigits)} تفاوت`
          : `${p.diffCount} differences`,
    };
  }
  return {
    title:
      p.activityMode === 'cut-paste'
        ? lang === 'fa' ? 'برش و چسباندن' : 'Cut & Paste Patterns'
        : lang === 'fa' ? 'شمارش و رنگ‌آمیزی' : 'Count & Color',
    subtitle: lang === 'fa' ? '۴ ردیف' : '4 rows',
  };
}

export function StudioApp() {
  const [mode, setMode] = useState<StudioMode>('personal');
  const [lang, setLang] = useState<Language>('en');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('adults');
  const [puzzleType, setPuzzleType] = useState<PuzzleType>('crossword');
  const [usePersianDigits, setUsePersianDigits] = useState(true);
  const [side, setSide] = useState<PreviewSide>('front');
  const [stageView, setStageView] = useState<StageView>('front');
  const [seed, setSeed] = useState(202612);

  // Crossword controls
  const [themeId, setThemeId] = useState('mixed');
  const [gridSize, setGridSize] = useState<CrosswordGridSize>(13);
  const [clueScale, setClueScale] = useState<ClueScale>('large');

  // Maze controls
  const [kidsMazeDifficulty, setKidsMazeDifficulty] = useState<Difficulty>('easy');
  const [adultMazeDifficulty, setAdultMazeDifficulty] = useState<AdultMazeDifficulty>('medium');
  const [mazeGeometry, setMazeGeometry] = useState<MazeGeometry>('rect');
  const [iconPairId, setIconPairId] = useState<KidsMazeIconPairId>('bunny-carrot');

  // Dot-to-dot controls
  const [shapeId, setShapeId] = useState<string>('adults-mystery-fox-forest');
  const [shapeCategory, setShapeCategory] = useState<string>('all');
  const [numberingStyle, setNumberingStyle] = useState<DotNumberingStyle>('sequential');
  const [spoilerFree, setSpoilerFree] = useState(false);
  const [kidsDotLevel, setKidsDotLevel] = useState<KidsDotLevel>('normal');
  const [showKidsGuide, setShowKidsGuide] = useState(true);

  // Kids activity controls
  const [tracingCategory, setTracingCategory] = useState<TracingCategory>('letters');
  const [spotSceneId, setSpotSceneId] = useState<SpotSceneId>('park');
  const [countColorMode, setCountColorMode] = useState<CountColorMode>('count');

  // Booklet state
  const [bookletPuzzles, setBookletPuzzles] = useState<AnyPuzzle[]>([]);
  const [randomTotal, setRandomTotal] = useState(8);
  const [customCrosswords, setCustomCrosswords] = useState(3);
  const [customMazes, setCustomMazes] = useState(2);
  const [customDots, setCustomDots] = useState(2);
  const [customTracing, setCustomTracing] = useState(1);
  const [customShadows, setCustomShadows] = useState(1);
  const [customSpots, setCustomSpots] = useState(1);
  const [customCountColor, setCustomCountColor] = useState(1);
  const [includeCover, setIncludeCover] = useState(true);
  const [includeToc, setIncludeToc] = useState(true);
  const [showPageNumbers, setShowPageNumbers] = useState(true);
  const [dropFirstPage, setDropFirstPage] = useState(false);
  const [coverTitle, setCoverTitle] = useState(STRINGS.en.defaultCoverTitleAdults);
  const [coverSubtitle, setCoverSubtitle] = useState(STRINGS.en.defaultCoverSubAdults);
  const [coverDedication, setCoverDedication] = useState('');
  const [layoutMode, setLayoutMode] = useState<BookletLayoutMode>('duplex');
  const [includeAnswers, setIncludeAnswers] = useState(true);
  const [shuffleOrder, setShuffleOrder] = useState(true);
  const [bookletSelection, setBookletSelection] = useState<BookletSelection>({ kind: 'cover' });
  const [savedPacks, setSavedPacks] = useState<SavedPack[]>([]);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const skipCoverResetRef = React.useRef(false);

  // Export & feedback
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const t = STRINGS[lang];
  const dataSummary = useMemo(() => getDataSummary(), []);
  const themes = useMemo(() => getCrosswordThemes(lang), [lang]);
  const shapes = useMemo(() => getDotShapes(ageGroup), [ageGroup]);
  const shapeCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of shapes) {
      map.set(s.categoryEn, lang === 'fa' ? s.categoryFa : s.categoryEn);
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [shapes, lang]);
  const filteredShapes = useMemo(() => {
    if (shapeCategory === 'all') return shapes;
    return shapes.filter((s) => s.categoryEn === shapeCategory);
  }, [shapes, shapeCategory]);

  // Sync document dir & lang attribute
  useEffect(() => {
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Keep cover defaults aligned when user switches language or age group
  useEffect(() => {
    if (skipCoverResetRef.current) {
      skipCoverResetRef.current = false;
      return;
    }
    const s = STRINGS[lang];
    setCoverTitle(ageGroup === 'kids' ? s.defaultCoverTitleKids : s.defaultCoverTitleAdults);
    setCoverSubtitle(ageGroup === 'kids' ? s.defaultCoverSubKids : s.defaultCoverSubAdults);
  }, [lang, ageGroup]);

  const applySharePayload = useCallback((payload: SharePackPayload, toastText?: string) => {
    if (payload.kind === 'single' && payload.single) {
      const req = payload.single;
      skipCoverResetRef.current = true;
      setMode('single');
      setLang(req.lang);
      setAgeGroup(req.ageGroup);
      setPuzzleType(req.type);
      setSeed(req.seed);
      setUsePersianDigits(req.usePersianDigits);
      if (req.themeId) setThemeId(req.themeId);
      if (req.gridSize) setGridSize(req.gridSize);
      if (req.clueScale) setClueScale(req.clueScale);
      if (req.kidsMazeDifficulty) setKidsMazeDifficulty(req.kidsMazeDifficulty);
      if (req.adultMazeDifficulty) setAdultMazeDifficulty(req.adultMazeDifficulty);
      if (req.mazeGeometry) setMazeGeometry(req.mazeGeometry);
      if (req.iconPairId) setIconPairId(req.iconPairId);
      if (req.shapeId) setShapeId(req.shapeId);
      if (req.numberingStyle) setNumberingStyle(req.numberingStyle);
      if (req.kidsDotLevel) setKidsDotLevel(req.kidsDotLevel);
      if (req.showKidsGuide !== undefined) setShowKidsGuide(req.showKidsGuide);
      if (req.tracingCategory) setTracingCategory(req.tracingCategory);
      if (req.spotSceneId) setSpotSceneId(req.spotSceneId);
      if (req.countColorMode) setCountColorMode(req.countColorMode);
      setSide('front');
      setStageView('front');
      if (toastText) {
        setToast(toastText);
        setTimeout(() => setToast(null), 2600);
      }
      return;
    }

    if (payload.kind === 'booklet' && payload.booklet) {
      const opts = payload.booklet.options;
      skipCoverResetRef.current = true;
      setLang(opts.lang);
      setAgeGroup(opts.ageGroup);
      setUsePersianDigits(opts.usePersianDigits);
      setIncludeCover(opts.includeCover);
      setIncludeToc(opts.includeToc !== false);
      setShowPageNumbers(opts.showPageNumbers !== false);
      setDropFirstPage(Boolean(opts.dropFirstPage));
      setCoverTitle(opts.coverTitle);
      setCoverSubtitle(opts.coverSubtitle);
      setCoverDedication(opts.coverDedication || '');
      setLayoutMode(opts.layoutMode);
      setIncludeAnswers(opts.includeAnswers !== false);
      const rebuilt = rehydrateBookletItems(payload.booklet.items);
      setBookletPuzzles(rebuilt);
      setMode('booklet');
      setBookletSelection(
        opts.includeCover
          ? { kind: 'cover' }
          : opts.includeToc !== false
            ? { kind: 'toc' }
            : { kind: 'puzzle', index: 0, side: 'front' },
      );
      if (toastText) {
        setToast(toastText);
        setTimeout(() => setToast(null), 2600);
      }
    }
  }, []);

  // Load saved favorites/packs from localStorage and check ?pack= share URL on mount
  useEffect(() => {
    setSavedPacks(loadSavedPacks());
    const params = new URLSearchParams(window.location.search);
    const rawPack = params.get('pack');
    if (rawPack) {
      const decoded = decodeSharePack(rawPack);
      if (decoded) {
        applySharePayload(decoded, STRINGS[decoded.kind === 'booklet' && decoded.booklet ? decoded.booklet.options.lang : decoded.single?.lang || 'en'].loadedShareToast);
      }
    }
  }, [applySharePayload]);

  // Auto-switch between age-appropriate types and keep valid shape ids
  const handleAgeChange = (nextAge: AgeGroup) => {
    setAgeGroup(nextAge);
    if (nextAge === 'kids' && puzzleType === 'crossword') {
      setPuzzleType('maze');
    } else if (nextAge === 'adults' && KIDS_ONLY_TYPES.has(puzzleType)) {
      setPuzzleType('crossword');
    }
    const nextShapes = getDotShapes(nextAge);
    setShapeId(nextShapes[0].id);
    setShapeCategory('all');
    setSpoilerFree(false);
    setSide('front');
    if (stageView === 'back') setStageView('front');
  };

  const handleLanguageChange = (nextLang: Language) => {
    setLang(nextLang);
    setThemeId('mixed');
    setUsePersianDigits(nextLang === 'fa');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const effectiveType: PuzzleType =
    ageGroup === 'kids' && puzzleType === 'crossword'
      ? 'maze'
      : ageGroup === 'adults' && KIDS_ONLY_TYPES.has(puzzleType)
        ? 'crossword'
        : puzzleType;

  // Live generated single puzzle (deterministic for current seed & controls)
  const currentPuzzle = useMemo<AnyPuzzle>(() => {
    return generatePuzzle({
      type: effectiveType,
      lang,
      ageGroup,
      seed,
      usePersianDigits,
      themeId,
      gridSize,
      clueScale,
      kidsMazeDifficulty,
      adultMazeDifficulty,
      mazeGeometry,
      iconPairId,
      shapeId,
      numberingStyle,
      kidsDotLevel,
      showKidsGuide,
      tracingCategory,
      spotSceneId,
      countColorMode,
    });
  }, [
    effectiveType,
    lang,
    ageGroup,
    seed,
    usePersianDigits,
    themeId,
    gridSize,
    clueScale,
    kidsMazeDifficulty,
    adultMazeDifficulty,
    mazeGeometry,
    iconPairId,
    shapeId,
    numberingStyle,
    kidsDotLevel,
    showKidsGuide,
    tracingCategory,
    spotSceneId,
    countColorMode,
  ]);

  const currentSheetHtml = useMemo(() => {
    return renderPuzzleSheetHtml(currentPuzzle, side);
  }, [currentPuzzle, side]);

  const bookletOptions = useMemo(
    () => ({
      includeCover,
      coverTitle,
      coverSubtitle,
      coverDedication,
      includeToc,
      showPageNumbers,
      dropFirstPage,
      layoutMode,
      includeAnswers,
      lang,
      ageGroup,
      usePersianDigits,
    }),
    [
      includeCover,
      coverTitle,
      coverSubtitle,
      coverDedication,
      includeToc,
      showPageNumbers,
      dropFirstPage,
      layoutMode,
      includeAnswers,
      lang,
      ageGroup,
      usePersianDigits,
    ],
  );

  const bookletPages = useMemo(() => {
    return buildBookletPagePlan(bookletPuzzles, bookletOptions);
  }, [bookletPuzzles, bookletOptions]);

  const bookletPageCount = bookletPages.length;

  const activeBookletPageIdx = useMemo(() => {
    if (bookletPages.length === 0) return 0;
    const found = bookletPages.findIndex((p) => {
      if (p.kind !== bookletSelection.kind) return false;
      if (p.kind === 'puzzle' && bookletSelection.kind === 'puzzle') {
        return p.index === bookletSelection.index && p.side === bookletSelection.side;
      }
      return true;
    });
    return found === -1 ? 0 : found;
  }, [bookletPages, bookletSelection]);

  const activeBookletSelection = bookletPages[activeBookletPageIdx] ?? bookletSelection;

  const bookletPreviewHtml = useMemo(() => {
    if (bookletPuzzles.length === 0) {
      return renderCoverSheetHtml(bookletOptions, 0);
    }
    if (activeBookletSelection.kind === 'cover') {
      return renderCoverSheetHtml(bookletOptions, bookletPuzzles.length);
    }
    if (activeBookletSelection.kind === 'inside-cover') {
      return renderInsideCoverSheetHtml(bookletOptions);
    }
    if (activeBookletSelection.kind === 'toc') {
      return renderTocSheetHtml(bookletPuzzles, bookletOptions, bookletPages, activeBookletPageIdx + 1);
    }
    if (activeBookletSelection.kind === 'toc-back') {
      return renderProgressBackSheetHtml(bookletOptions, bookletPuzzles.length, activeBookletPageIdx + 1);
    }
    const target = bookletPuzzles[activeBookletSelection.index] || bookletPuzzles[0];
    return renderPuzzleSheetHtml(
      target,
      activeBookletSelection.side,
      activeBookletPageIdx + 1,
      showPageNumbers,
      includeAnswers,
    );
  }, [bookletPuzzles, activeBookletSelection, activeBookletPageIdx, bookletOptions, bookletPages, showPageNumbers, includeAnswers]);

  const stepBookletPage = useCallback(
    (delta: -1 | 1) => {
      if (bookletPages.length === 0) return;
      const nextIdx = activeBookletPageIdx + delta;
      if (nextIdx >= 0 && nextIdx < bookletPages.length) {
        setBookletSelection(bookletPages[nextIdx]);
      }
    },
    [bookletPages, activeBookletPageIdx],
  );

  // Flip through booklet pages with Left / Right arrow keys
  useEffect(() => {
    if (mode !== 'booklet' || bookletPages.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBookletPage(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBookletPage(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, bookletPages.length, stepBookletPage]);

  const handleGenerateNew = () => {
    if (effectiveType === 'dot-to-dot') {
      const idx = shapes.findIndex((s) => s.id === shapeId);
      const nextShape = shapes[(idx + 1 + Math.floor(Math.random() * Math.max(1, shapes.length - 1))) % shapes.length];
      setShapeId(nextShape.id);
    }
    if (effectiveType === 'maze' && ageGroup === 'kids') {
      const curIdx = KIDS_ICON_PAIRS.indexOf(iconPairId);
      setIconPairId(KIDS_ICON_PAIRS[(curIdx + 1) % KIDS_ICON_PAIRS.length]);
    }
    if (effectiveType === 'spot-difference') {
      const scenes: SpotSceneId[] = ['park', 'ocean', 'space', 'farm'];
      const curIdx = scenes.indexOf(spotSceneId);
      setSpotSceneId(scenes[(curIdx + 1) % scenes.length]);
    }
    setSeed(randomSeed());
  };

  const handleSaveCurrentFavorite = () => {
    const info = getPuzzleDisplayTitle(currentPuzzle, lang);
    const entry: SavedPack = {
      id: `fav-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      version: 1,
      kind: 'single',
      name: info.title,
      createdAt: Date.now(),
      single: extractPuzzleRequest(currentPuzzle),
    };
    const next = [entry, ...savedPacks];
    setSavedPacks(next);
    saveSavedPacks(next);
    showToast(t.savedToast);
  };

  const handleSaveCurrentBooklet = () => {
    if (bookletPuzzles.length === 0) return;
    const entry: SavedPack = {
      id: `pack-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      version: 1,
      kind: 'booklet',
      name: coverTitle.trim() || `${t.modeBooklet} (${bookletPuzzles.length})`,
      createdAt: Date.now(),
      booklet: {
        options: bookletOptions,
        items: bookletPuzzles.map(extractPuzzleRequest),
      },
    };
    const next = [entry, ...savedPacks];
    setSavedPacks(next);
    saveSavedPacks(next);
    showToast(t.savedToast);
  };

  const copyPayloadLink = async (payload: SharePackPayload) => {
    const encoded = encodeSharePack(payload);
    const url = `${window.location.origin}${window.location.pathname}?pack=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('Copy share link:', url);
    }
    showToast(t.linkCopiedToast);
  };

  const handleCopySingleLink = () => {
    const info = getPuzzleDisplayTitle(currentPuzzle, lang);
    void copyPayloadLink({
      version: 1,
      kind: 'single',
      name: info.title,
      single: extractPuzzleRequest(currentPuzzle),
    });
  };

  const handleCopyBookletLink = () => {
    if (bookletPuzzles.length === 0) return;
    void copyPayloadLink({
      version: 1,
      kind: 'booklet',
      name: coverTitle.trim() || t.modeBooklet,
      booklet: {
        options: bookletOptions,
        items: bookletPuzzles.map(extractPuzzleRequest),
      },
    });
  };

  const handleDeleteSavedPack = (id: string) => {
    const next = savedPacks.filter((p) => p.id !== id);
    setSavedPacks(next);
    saveSavedPacks(next);
  };

  const handleAddToBooklet = () => {
    setBookletPuzzles((prev) => [...prev, currentPuzzle]);
    showToast(t.addedToast);
  };

  const handleBuildRandomBooklet = () => {
    const total = Math.max(2, Math.min(24, randomTotal));
    let cw = 0;
    let mz = 0;
    let d2d = 0;
    let tr = 0;
    let sh = 0;
    let sp = 0;
    let cc = 0;
    if (ageGroup === 'kids') {
      const counts = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < total; i++) counts[i % 6]++;
      mz = counts[0];
      d2d = counts[1];
      tr = counts[2];
      sh = counts[3];
      sp = counts[4];
      cc = counts[5];
    } else {
      cw = Math.floor(total / 3);
      mz = Math.floor(total / 3);
      d2d = total - cw - mz;
      if (cw === 0 && total >= 3) cw = 1;
    }
    const batch = generateBookletBatch({
      lang,
      ageGroup,
      usePersianDigits,
      crosswordCount: cw,
      mazeCount: mz,
      dotToDotCount: d2d,
      tracingCount: tr,
      shadowCount: sh,
      spotCount: sp,
      countColorCount: cc,
      kidsDotLevel,
      showKidsGuide,
      seed: randomSeed(),
      shuffle: shuffleOrder,
    });
    setBookletPuzzles(batch);
    setBookletSelection(
      includeCover
        ? { kind: 'cover' }
        : includeToc
          ? { kind: 'toc' }
          : { kind: 'puzzle', index: 0, side: 'front' },
    );
  };

  const handleBuildCustomBooklet = () => {
    const cw = ageGroup === 'adults' ? Math.max(0, customCrosswords) : 0;
    const mz = Math.max(0, customMazes);
    const d2d = Math.max(0, customDots);
    const tr = ageGroup === 'kids' ? Math.max(0, customTracing) : 0;
    const sh = ageGroup === 'kids' ? Math.max(0, customShadows) : 0;
    const sp = ageGroup === 'kids' ? Math.max(0, customSpots) : 0;
    const cc = ageGroup === 'kids' ? Math.max(0, customCountColor) : 0;
    if (cw + mz + d2d + tr + sh + sp + cc === 0) return;

    const batch = generateBookletBatch({
      lang,
      ageGroup,
      usePersianDigits,
      crosswordCount: cw,
      mazeCount: mz,
      dotToDotCount: d2d,
      tracingCount: tr,
      shadowCount: sh,
      spotCount: sp,
      countColorCount: cc,
      kidsDotLevel,
      showKidsGuide,
      seed: randomSeed(),
      shuffle: shuffleOrder,
    });
    setBookletPuzzles(batch);
    setBookletSelection(
      includeCover
        ? { kind: 'cover' }
        : includeToc
          ? { kind: 'toc' }
          : { kind: 'puzzle', index: 0, side: 'front' },
    );
  };

  const handleRegenerateBookletItem = (idx: number) => {
    const old = bookletPuzzles[idx];
    const nextSeed = randomSeed();
    let replacement: AnyPuzzle;
    if (old.kind === 'crossword') {
      const otherWords = new Set<string>();
      bookletPuzzles.forEach((p, i) => {
        if (i !== idx && p.kind === 'crossword') p.usedWords.forEach((w) => otherWords.add(w));
      });
      replacement = generatePuzzle(
        {
          type: 'crossword',
          lang: old.lang,
          ageGroup: 'adults',
          seed: nextSeed,
          usePersianDigits: old.usePersianDigits,
          themeId: old.themeId,
          gridSize: old.gridSize,
          clueScale: old.clueScale,
        },
        otherWords,
      );
    } else if (old.kind === 'maze') {
      replacement = generatePuzzle({
        type: 'maze',
        lang: old.lang,
        ageGroup: old.ageGroup,
        seed: nextSeed,
        usePersianDigits: old.usePersianDigits,
        mazeGeometry: old.geometry,
        kidsMazeDifficulty: old.ageGroup === 'kids' ? (old.difficultyKey as Difficulty) : undefined,
        adultMazeDifficulty: old.ageGroup === 'adults' ? (old.difficultyKey as AdultMazeDifficulty) : undefined,
      });
    } else if (old.kind === 'dot-to-dot') {
      const pool = getDotShapes(old.ageGroup);
      const otherIds = new Set(bookletPuzzles.filter((_, i) => i !== idx && _.kind === 'dot-to-dot').map((_) => (_.kind === 'dot-to-dot' ? _.shapeId : '')));
      const unused = pool.filter((s) => !otherIds.has(s.id));
      const pickPool = unused.length > 0 ? unused : pool;
      const picked = pickPool[Math.floor(Math.random() * pickPool.length)];
      replacement = generatePuzzle({
        type: 'dot-to-dot',
        lang: old.lang,
        ageGroup: old.ageGroup,
        seed: nextSeed,
        usePersianDigits: old.usePersianDigits,
        shapeId: picked.id,
        dotDensity: old.dotDensity,
        numberingStyle: old.numberingStyle,
        showAdultHints: old.showAdultHints,
        kidsDotLevel: old.kidsDotLevel,
        showKidsGuide: old.showKidsGuide,
      });
    } else {
      const req = extractPuzzleRequest(old);
      replacement = generatePuzzle({ ...req, seed: nextSeed });
    }
    setBookletPuzzles((prev) => prev.map((item, i) => (i === idx ? replacement : item)));
  };

  const handleMoveItem = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= bookletPuzzles.length) return;
    setBookletPuzzles((prev) => {
      const copy = prev.slice();
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
    if (bookletSelection.kind === 'puzzle' && bookletSelection.index === idx) {
      setBookletSelection({ ...bookletSelection, index: target });
    }
  };

  const handleRemoveItem = (idx: number) => {
    setBookletPuzzles((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length === 0) {
        setBookletSelection({ kind: 'cover' });
      } else if (bookletSelection.kind === 'puzzle' && bookletSelection.index >= next.length) {
        setBookletSelection({ kind: 'puzzle', index: next.length - 1, side: 'front' });
      }
      return next;
    });
  };

  const downloadPdf = async (payload: ExportPdfRequest) => {
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payload.filename || 'inkpress-puzzle'}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setErrorMsg(t.errorExport);
    } finally {
      setIsExporting(false);
    }
  };

  const puzzleTypeOptions =
    ageGroup === 'kids'
      ? [
          { value: 'maze' as PuzzleType, label: t.typeMaze },
          { value: 'dot-to-dot' as PuzzleType, label: t.typeDotToDot },
          { value: 'tracing' as PuzzleType, label: t.typeTracing },
          { value: 'shadow-matching' as PuzzleType, label: t.typeShadowMatching },
          { value: 'spot-difference' as PuzzleType, label: t.typeSpotDifference },
          { value: 'count-color' as PuzzleType, label: t.typeCountColor },
        ]
      : [
          { value: 'crossword' as PuzzleType, label: t.typeCrossword },
          { value: 'maze' as PuzzleType, label: t.typeMaze },
          { value: 'dot-to-dot' as PuzzleType, label: t.typeDotToDot },
        ];

  const backLabel = effectiveType === 'dot-to-dot' ? t.backColoring : t.backSolution;
  const currentStats =
    currentPuzzle.kind === 'crossword'
      ? t.crosswordStats(
          currentPuzzle.across.length + currentPuzzle.down.length,
          currentPuzzle.intersections,
        )
      : currentPuzzle.kind === 'dot-to-dot'
        ? t.dotStats(currentPuzzle.totalDots)
        : currentPuzzle.kind === 'maze'
          ? currentPuzzle.difficultyLabel
          : getPuzzleDisplayTitle(currentPuzzle, lang).subtitle;

  const fontClass = lang === 'fa' ? 'font-fa' : 'font-en';

  return (
    <div
      dir={lang === 'fa' ? 'rtl' : 'ltr'}
      className={`${fontClass} min-h-screen flex flex-col bg-[#F2F4F7] text-[#111827]`}
    >
      {/* Single Compact Top Bar */}
      <header className="min-h-[60px] shrink-0 bg-white border-b border-[#E2E8F0] px-4 lg:px-6 py-2 md:py-0 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 sticky top-0 z-20">
        <div className="flex items-center gap-3 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="w-8 h-8 shrink-0" />
          <span className="text-[18px] font-extrabold tracking-[-0.025em] text-[#111827] whitespace-nowrap">
            {t.brand}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
          <SegmentedControl<StudioMode>
            ariaLabel="Studio Mode"
            value={mode}
            onChange={setMode}
            compact
            options={[
              { value: 'personal', label: t.modePersonal },
              { value: 'single', label: t.modeSingle },
              {
                value: 'booklet',
                label: t.modeBooklet,
                count: bookletPuzzles.length,
              },
            ]}
          />

          <div className="h-5 w-px bg-[#E2E8F0] hidden sm:block" />

          {mode !== 'personal' && (
            <SegmentedControl<AgeGroup>
              ariaLabel="Age Group"
              value={ageGroup}
              onChange={handleAgeChange}
              compact
              options={[
                { value: 'kids', label: t.ageKids },
                { value: 'adults', label: t.ageAdults },
              ]}
            />
          )}

          <SegmentedControl<Language>
            ariaLabel="Language"
            value={lang}
            onChange={handleLanguageChange}
            compact
            options={[
              { value: 'en', label: 'EN' },
              { value: 'fa', label: 'فارسی' },
            ]}
          />

          <button
            type="button"
            onClick={() => setSavedDrawerOpen(true)}
            className="studio-transition h-8 px-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[#111827] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{t.savedPacksBtn}</span>
            {savedPacks.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-bold tabular-nums">
                {formatNumber(savedPacks.length, lang, usePersianDigits)}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Studio Body */}
      {mode === 'personal' ? (
        <BookMaker lang={lang} isExporting={isExporting} errorMsg={errorMsg} onExport={downloadPdf} />
      ) : mode === 'single' ? (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Left Inspector Sidebar */}
          <aside className="w-full lg:w-[328px] shrink-0 bg-white border-b lg:border-b-0 lg:border-e border-[#E2E8F0] p-5 flex flex-col gap-5 overflow-y-auto">
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-[#374151]">{t.ageGroupLabel}</span>
              <SegmentedControl<AgeGroup>
                ariaLabel={t.ageGroupLabel}
                value={ageGroup}
                onChange={handleAgeChange}
                fullWidth
                options={[
                  { value: 'kids', label: t.ageKids },
                  { value: 'adults', label: t.ageAdults },
                ]}
              />
            </div>

            <div>
              {ageGroup === 'kids' ? (
                <div role="tablist" aria-label="Puzzle Type" className="grid grid-cols-2 gap-1.5">
                  {puzzleTypeOptions.map((opt) => {
                    const active = effectiveType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setPuzzleType(opt.value);
                          setSide('front');
                          setStageView('front');
                        }}
                        className={`studio-transition h-9 rounded-lg border px-2 text-[12.5px] font-semibold cursor-pointer truncate ${
                          active
                            ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                            : 'bg-white border-[#CBD5E1] text-[#111827] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <SegmentedControl<PuzzleType>
                  ariaLabel="Puzzle Type"
                  value={effectiveType}
                  onChange={(next) => {
                    setPuzzleType(next);
                    setSide('front');
                    setStageView('front');
                  }}
                  fullWidth
                  options={puzzleTypeOptions}
                />
              )}
              {ageGroup === 'kids' && (
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#4B5563]">
                  {t.kidsCrosswordHint}
                </p>
              )}
            </div>

            <div className="h-px bg-[#E2E8F0]" />

            {/* Type-Specific Controls */}
            {effectiveType === 'crossword' && (
              <div className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">{t.themeLabel}</span>
                  <select
                    value={themeId}
                    onChange={(e) => setThemeId(e.target.value)}
                    className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[14px] text-[#111827] focus:outline-none focus:border-[#1D4ED8]"
                  >
                    <option value="mixed">{t.mixedTheme}</option>
                    {themes.map((th) => (
                      <option key={th.id} value={th.id}>
                        {lang === 'fa' ? th.nameFa : th.nameEn}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">
                    {t.gridSizeLabel}
                  </span>
                  <SegmentedControl<`${CrosswordGridSize}`>
                    ariaLabel={t.gridSizeLabel}
                    value={`${gridSize}`}
                    onChange={(v) => setGridSize(Number(v) as CrosswordGridSize)}
                    fullWidth
                    options={[
                      { value: '11', label: '11×11' },
                      { value: '13', label: '13×13' },
                      { value: '15', label: '15×15' },
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">
                    {t.clueSizeLabel}
                  </span>
                  <SegmentedControl<ClueScale>
                    ariaLabel={t.clueSizeLabel}
                    value={clueScale}
                    onChange={setClueScale}
                    fullWidth
                    options={[
                      { value: 'large', label: t.clueLarge },
                      { value: 'xlarge', label: t.clueXLarge },
                    ]}
                  />
                </div>
              </div>
            )}

            {effectiveType === 'maze' && ageGroup === 'kids' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">
                    {t.difficultyLabel}
                  </span>
                  <SegmentedControl<Difficulty>
                    ariaLabel={t.difficultyLabel}
                    value={kidsMazeDifficulty}
                    onChange={setKidsMazeDifficulty}
                    fullWidth
                    options={[
                      { value: 'easy', label: t.diffEasy },
                      { value: 'medium', label: t.diffMedium },
                      { value: 'hard', label: t.diffHard },
                    ]}
                  />
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">
                    {t.iconPairLabel}
                  </span>
                  <select
                    value={iconPairId}
                    onChange={(e) => setIconPairId(e.target.value as KidsMazeIconPairId)}
                    className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[14px] text-[#111827] focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {KIDS_ICON_PAIRS.map((pair) => {
                      const [a, b] = getKidsPairLabels(pair, lang);
                      return (
                        <option key={pair} value={pair}>
                          {a} → {b}
                        </option>
                      );
                    })}
                  </select>
                </label>
              </div>
            )}

            {effectiveType === 'maze' && ageGroup === 'adults' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">
                    {t.geometryLabel}
                  </span>
                  <SegmentedControl<MazeGeometry>
                    ariaLabel={t.geometryLabel}
                    value={mazeGeometry}
                    onChange={setMazeGeometry}
                    fullWidth
                    options={[
                      { value: 'rect', label: t.geoRect },
                      { value: 'circle', label: t.geoCircle },
                      { value: 'hex', label: t.geoHex },
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">
                    {t.difficultyLabel}
                  </span>
                  <SegmentedControl<AdultMazeDifficulty>
                    ariaLabel={t.difficultyLabel}
                    value={adultMazeDifficulty}
                    onChange={setAdultMazeDifficulty}
                    fullWidth
                    options={[
                      { value: 'medium', label: t.diffMedium },
                      { value: 'hard', label: t.diffHard },
                      { value: 'expert', label: t.diffExpert },
                    ]}
                  />
                </div>
              </div>
            )}

            {effectiveType === 'dot-to-dot' && (
              <div className="flex flex-col gap-4">
                <p className="text-[13px] font-medium text-[#475569] tabular-nums">
                  {ageGroup === 'kids'
                    ? t.dotPoolKidsNote(
                        formatNumber(shapes.length, lang, usePersianDigits),
                        formatNumber(shapeCategories.length, lang, usePersianDigits),
                      )
                    : t.dotPoolAdultsNote(
                        formatNumber(shapes.length, lang, usePersianDigits),
                        formatNumber(shapeCategories.length, lang, usePersianDigits),
                      )}
                </p>

                {ageGroup === 'adults' && (
                  <button
                    type="button"
                    onClick={() => {
                      const pool = filteredShapes.length > 0 ? filteredShapes : shapes;
                      const others = pool.filter((s) => s.id !== shapeId);
                      const pickPool = others.length > 0 ? others : pool;
                      const picked = pickPool[Math.floor(Math.random() * pickPool.length)];
                      setShapeId(picked.id);
                      setSpoilerFree(true);
                      setSide('front');
                      setStageView('front');
                      setSeed(randomSeed());
                    }}
                    className={`studio-transition h-10 rounded-lg border text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      spoilerFree
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A]'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>{t.surpriseMysteryBtn}</span>
                  </button>
                )}

                {shapeCategories.length > 1 && (
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-semibold text-[#374151]">
                      {t.categoryFilterLabel}
                    </span>
                    <select
                      value={shapeCategory}
                      onChange={(e) => {
                        const nextCat = e.target.value;
                        setShapeCategory(nextCat);
                        const nextList =
                          nextCat === 'all'
                            ? shapes
                            : shapes.filter((s) => s.categoryEn === nextCat);
                        if (nextList.length > 0 && !nextList.some((s) => s.id === shapeId)) {
                          setShapeId(nextList[0].id);
                        }
                      }}
                      className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[14px] text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="all">{t.allCategories}</option>
                      {shapeCategories.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#374151]">{t.shapeLabel}</span>
                  <select
                    value={spoilerFree && ageGroup === 'adults' ? '__mystery__' : shapeId}
                    onChange={(e) => {
                      if (e.target.value === '__mystery__') return;
                      setShapeId(e.target.value);
                      setSpoilerFree(false);
                      if (stageView === 'gallery') setStageView('front');
                    }}
                    className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[14px] text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {spoilerFree && ageGroup === 'adults' && (
                      <option value="__mystery__">{t.hiddenPlateOption}</option>
                    )}
                    {filteredShapes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {lang === 'fa' ? s.titleFa : s.titleEn}
                        {ageGroup === 'kids'
                          ? ` (${formatNumber(s.defaultDots, lang, usePersianDigits)} ${t.dotsWord})`
                          : ''}
                      </option>
                    ))}
                  </select>
                </label>

                {ageGroup === 'kids' && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[13px] font-semibold text-[#374151]">
                        {t.kidsDotLevelLabel}
                      </span>
                      <SegmentedControl<KidsDotLevel>
                        ariaLabel={t.kidsDotLevelLabel}
                        value={kidsDotLevel}
                        onChange={setKidsDotLevel}
                        fullWidth
                        compact
                        options={[
                          { value: 'simple', label: t.kidsDotSimple },
                          { value: 'normal', label: t.kidsDotNormal },
                        ]}
                      />
                    </div>

                    <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                      <span className="text-[13px] font-medium text-[#0F172A]">
                        {t.showKidsGuideLabel}
                      </span>
                      <input
                        type="checkbox"
                        checked={showKidsGuide}
                        onChange={(e) => setShowKidsGuide(e.target.checked)}
                        className="w-4 h-4 accent-[#1D4ED8] cursor-pointer"
                      />
                    </label>
                  </>
                )}

                {ageGroup === 'adults' && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[13px] font-semibold text-[#374151]">
                        {t.numberingStyleLabel}
                      </span>
                      <SegmentedControl<DotNumberingStyle>
                        ariaLabel={t.numberingStyleLabel}
                        value={numberingStyle}
                        onChange={setNumberingStyle}
                        fullWidth
                        compact
                        options={[
                          { value: 'sequential', label: t.numSequential },
                          { value: 'skip2', label: t.numSkip2 },
                          { value: 'reverse', label: t.numReverse },
                        ]}
                      />
                    </div>

                    <p className="text-[13px] leading-relaxed text-[#475569]">
                      {t.mysterySidebarNote}
                    </p>
                  </>
                )}
              </div>
            )}

            {effectiveType === 'tracing' && ageGroup === 'kids' && (
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-semibold text-[#374151]">
                  {t.tracingCategoryLabel}
                </span>
                <SegmentedControl<TracingCategory>
                  ariaLabel={t.tracingCategoryLabel}
                  value={tracingCategory}
                  onChange={setTracingCategory}
                  fullWidth
                  compact
                  options={[
                    { value: 'letters', label: t.tracingLetters },
                    { value: 'numbers', label: t.tracingNumbers },
                    { value: 'shapes', label: t.tracingShapes },
                  ]}
                />
              </div>
            )}

            {effectiveType === 'spot-difference' && ageGroup === 'kids' && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold text-[#374151]">
                  {t.spotSceneLabel}
                </span>
                <select
                  value={spotSceneId}
                  onChange={(e) => setSpotSceneId(e.target.value as SpotSceneId)}
                  className="h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[14px] text-[#111827] focus:outline-none focus:border-[#1D4ED8]"
                >
                  <option value="park">{t.scenePark}</option>
                  <option value="ocean">{t.sceneOcean}</option>
                  <option value="space">{t.sceneSpace}</option>
                  <option value="farm">{t.sceneFarm}</option>
                </select>
              </label>
            )}

            {effectiveType === 'count-color' && ageGroup === 'kids' && (
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-semibold text-[#374151]">
                  {t.countColorModeLabel}
                </span>
                <SegmentedControl<CountColorMode>
                  ariaLabel={t.countColorModeLabel}
                  value={countColorMode}
                  onChange={setCountColorMode}
                  fullWidth
                  compact
                  options={[
                    { value: 'count', label: t.modeCount },
                    { value: 'cut-paste', label: t.modeCutPaste },
                  ]}
                />
              </div>
            )}

            {/* Persian numerals option when FA active */}
            {lang === 'fa' && (
              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-[14px] font-medium text-[#111827]">
                  {t.persianDigitsLabel}
                </span>
                <input
                  type="checkbox"
                  checked={usePersianDigits}
                  onChange={(e) => setUsePersianDigits(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8] cursor-pointer"
                />
              </label>
            )}

            <div className="h-px bg-[#E2E8F0]" />

            {/* Actions */}
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleGenerateNew}
                  className="studio-transition h-10 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#111827] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.generateNew}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddToBooklet}
                  className="studio-transition h-10 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#111827] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>{t.addToBooklet}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSaveCurrentFavorite}
                  className="studio-transition h-9 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#374151] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span className="truncate">{t.saveFavoriteBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySingleLink}
                  className="studio-transition h-9 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#374151] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="truncate">{t.copyShareLinkBtn}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={isExporting}
                onClick={() =>
                  downloadPdf({
                    mode: 'single',
                    puzzle: currentPuzzle,
                    filename: currentPuzzle.id,
                  })
                }
                className="studio-transition h-11 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isExporting ? t.exporting : t.exportSinglePdf}</span>
              </button>

              {errorMsg && (
                <p className="text-[13px] text-[#B91C1C] font-medium">{errorMsg}</p>
              )}
              {toast && (
                <p className="text-[13px] text-[#15803D] font-semibold text-center">{toast}</p>
              )}
            </div>

            <div className="mt-auto pt-3 border-t border-[#E2E8F0] text-[13px] text-[#4B5563] leading-relaxed">
              <div className="font-semibold text-[#111827] tabular-nums">{currentStats}</div>
              <div>{t.letterSizeNote}</div>
              <div className="mt-1 text-[#6B7280]">
                {t.dataBankNote(
                  lang === 'fa' ? dataSummary.faThemes : dataSummary.enThemes,
                  lang === 'fa' ? dataSummary.faWordCount : dataSummary.enWordCount,
                  ageGroup === 'kids' ? dataSummary.kidsShapes : dataSummary.adultsShapes,
                )}
              </div>
            </div>
          </aside>

          {/* Live US Letter Paper Stage */}
          <section className="atelier-desk flex-1 flex flex-col p-4 lg:p-6 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              {effectiveType === 'dot-to-dot' ? (
                <SegmentedControl<StageView>
                  ariaLabel="Stage view"
                  value={stageView}
                  onChange={(next) => {
                    setStageView(next);
                    if (next === 'front' || next === 'back') setSide(next);
                  }}
                  options={[
                    { value: 'front', label: t.frontPuzzle },
                    { value: 'back', label: backLabel },
                    { value: 'gallery', label: t.galleryTab(formatNumber(shapes.length, lang, usePersianDigits)) },
                  ]}
                />
              ) : (
                <SegmentedControl<PreviewSide>
                  ariaLabel="Sheet side"
                  value={side}
                  onChange={setSide}
                  options={[
                    { value: 'front', label: t.frontPuzzle },
                    { value: 'back', label: backLabel },
                  ]}
                />
              )}
              <span className="text-[13px] font-medium text-[#475569] tabular-nums">
                {t.letterSizeNote}
              </span>
            </div>

            {effectiveType === 'dot-to-dot' && stageView === 'gallery' ? (
              <ShapeGallery
                shapes={shapes}
                selectedShapeId={shapeId}
                selectedCategory={shapeCategory}
                onCategoryChange={setShapeCategory}
                onSelectShape={(id) => {
                  setShapeId(id);
                  setSpoilerFree(false);
                  setSide('front');
                  setStageView('front');
                }}
                lang={lang}
                usePersianDigits={usePersianDigits}
                allLabel={t.allCategories}
                dotsWord={t.dotsWord}
                heading={ageGroup === 'kids' ? t.galleryHeadingKids : t.galleryHeadingAdults}
                subtitle={t.gallerySub(
                  formatNumber(filteredShapes.length, lang, usePersianDigits),
                  formatNumber(shapeCategories.length, lang, usePersianDigits),
                )}
              />
            ) : (
              <LetterPreview html={currentSheetHtml} altLabel="US Letter Puzzle Preview" />
            )}
          </section>
        </main>
      ) : (
        /* Booklet Builder Workspace */
        <main className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Left Booklet Config Panel */}
          <aside className="w-full lg:w-[328px] shrink-0 bg-white border-b lg:border-b-0 lg:border-e border-[#E2E8F0] p-5 flex flex-col gap-5 overflow-y-auto">
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-[#374151]">{t.ageGroupLabel}</span>
              <SegmentedControl<AgeGroup>
                ariaLabel={t.ageGroupLabel}
                value={ageGroup}
                onChange={handleAgeChange}
                fullWidth
                options={[
                  { value: 'kids', label: t.ageKids },
                  { value: 'adults', label: t.ageAdults },
                ]}
              />
            </div>

            <div className="h-px bg-[#E2E8F0]" />

            {/* Random Mix */}
            <div className="flex flex-col gap-3">
              <h2 className="text-[15px] font-bold text-[#111827]">{t.bookletQuickRandom}</h2>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#374151] font-medium">{t.totalPuzzlesLabel}</span>
                  <span className="font-bold text-[#111827] tabular-nums">
                    {formatNumber(randomTotal, lang, usePersianDigits)}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={randomTotal}
                  onChange={(e) => setRandomTotal(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>
              <button
                type="button"
                onClick={handleBuildRandomBooklet}
                className="studio-transition h-10 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#111827] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{t.buildRandomBooklet}</span>
              </button>
            </div>

            <div className="h-px bg-[#E2E8F0]" />

            {/* Custom Mix */}
            <div className="flex flex-col gap-3">
              <h2 className="text-[15px] font-bold text-[#111827]">{t.bookletCustomMix}</h2>
              <div className="flex flex-col gap-2.5">
                {ageGroup === 'adults' && (
                  <label className="flex items-center justify-between text-[14px]">
                    <span className="text-[#374151]">{t.countCrosswords}</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={customCrosswords}
                      onChange={(e) => setCustomCrosswords(Math.max(0, Number(e.target.value)))}
                      className="w-20 h-9 rounded-md border border-[#CBD5E1] px-2.5 text-center tabular-nums"
                    />
                  </label>
                )}
                <label className="flex items-center justify-between text-[14px]">
                  <span className="text-[#374151]">{t.countMazes}</span>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={customMazes}
                    onChange={(e) => setCustomMazes(Math.max(0, Number(e.target.value)))}
                    className="w-20 h-9 rounded-md border border-[#CBD5E1] px-2.5 text-center tabular-nums"
                  />
                </label>
                <label className="flex items-center justify-between text-[14px]">
                  <span className="text-[#374151]">{t.countDotToDots}</span>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={customDots}
                    onChange={(e) => setCustomDots(Math.max(0, Number(e.target.value)))}
                    className="w-20 h-9 rounded-md border border-[#CBD5E1] px-2.5 text-center tabular-nums"
                  />
                </label>
                {ageGroup === 'kids' && (
                  <>
                    <label className="flex items-center justify-between text-[14px]">
                      <span className="text-[#374151]">{t.countTracing}</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={customTracing}
                        onChange={(e) => setCustomTracing(Math.max(0, Number(e.target.value)))}
                        className="w-20 h-9 rounded-md border border-[#CBD5E1] px-2.5 text-center tabular-nums"
                      />
                    </label>
                    <label className="flex items-center justify-between text-[14px]">
                      <span className="text-[#374151]">{t.countShadows}</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={customShadows}
                        onChange={(e) => setCustomShadows(Math.max(0, Number(e.target.value)))}
                        className="w-20 h-9 rounded-md border border-[#CBD5E1] px-2.5 text-center tabular-nums"
                      />
                    </label>
                    <label className="flex items-center justify-between text-[14px]">
                      <span className="text-[#374151]">{t.countSpots}</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={customSpots}
                        onChange={(e) => setCustomSpots(Math.max(0, Number(e.target.value)))}
                        className="w-20 h-9 rounded-md border border-[#CBD5E1] px-2.5 text-center tabular-nums"
                      />
                    </label>
                    <label className="flex items-center justify-between text-[14px]">
                      <span className="text-[#374151]">{t.countCountColor}</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={customCountColor}
                        onChange={(e) => setCustomCountColor(Math.max(0, Number(e.target.value)))}
                        className="w-20 h-9 rounded-md border border-[#CBD5E1] px-2.5 text-center tabular-nums"
                      />
                    </label>
                  </>
                )}
              </div>
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[13px] font-medium text-[#374151]">
                  {t.shuffleOrderLabel}
                </span>
                <input
                  type="checkbox"
                  checked={shuffleOrder}
                  onChange={(e) => setShuffleOrder(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
              </label>
              <button
                type="button"
                onClick={handleBuildCustomBooklet}
                className="studio-transition h-10 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#111827] text-[13px] font-semibold cursor-pointer"
              >
                {t.buildCustomBooklet}
              </button>
            </div>

            <div className="h-px bg-[#E2E8F0]" />

            {/* Cover & Duplex Print Settings */}
            <div className="flex flex-col gap-3">
              <h2 className="text-[15px] font-bold text-[#111827]">{t.coverOptionsLabel}</h2>
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[14px] text-[#374151]">{t.includeCoverLabel}</span>
                <input
                  type="checkbox"
                  checked={includeCover}
                  onChange={(e) => setIncludeCover(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
              </label>

              {includeCover && (
                <>
                  <label className="flex flex-col gap-1">
                    <span className="text-[13px] font-medium text-[#374151]">
                      {t.coverTitleLabel}
                    </span>
                    <input
                      type="text"
                      value={coverTitle}
                      onChange={(e) => setCoverTitle(e.target.value)}
                      className="h-9 rounded-md border border-[#CBD5E1] px-2.5 text-[14px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[13px] font-medium text-[#374151]">
                      {t.coverSubtitleLabel}
                    </span>
                    <input
                      type="text"
                      value={coverSubtitle}
                      onChange={(e) => setCoverSubtitle(e.target.value)}
                      className="h-9 rounded-md border border-[#CBD5E1] px-2.5 text-[14px]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[13px] font-medium text-[#374151]">
                      {t.coverDedicationLabel}
                    </span>
                    <input
                      type="text"
                      value={coverDedication}
                      placeholder={t.coverDedicationPlaceholder}
                      onChange={(e) => setCoverDedication(e.target.value)}
                      className="h-9 rounded-md border border-[#CBD5E1] px-2.5 text-[14px]"
                    />
                  </label>
                </>
              )}

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[13.5px] text-[#374151]">{t.includeTocLabel}</span>
                <input
                  type="checkbox"
                  checked={includeToc}
                  onChange={(e) => setIncludeToc(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[13.5px] text-[#374151]">{t.showPageNumbersLabel}</span>
                <input
                  type="checkbox"
                  checked={showPageNumbers}
                  onChange={(e) => setShowPageNumbers(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[13.5px] text-[#374151]">{t.dropFirstPageLabel}</span>
                <input
                  type="checkbox"
                  checked={dropFirstPage}
                  onChange={(e) => setDropFirstPage(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[13.5px] text-[#374151]">{t.includeAnswersLabel}</span>
                <input
                  type="checkbox"
                  checked={includeAnswers}
                  onChange={(e) => {
                    setIncludeAnswers(e.target.checked);
                    // Stay on the same puzzle when its back page disappears.
                    setBookletSelection((sel) => (sel.kind === 'puzzle' ? { ...sel, side: 'front' } : sel));
                  }}
                  className="w-4 h-4 accent-[#1D4ED8]"
                />
              </label>

              {!includeAnswers && (
                <p className="text-[13px] leading-relaxed text-[#475569]">{t.answersOffHint}</p>
              )}

              <div className={includeAnswers ? 'flex flex-col gap-1.5' : 'hidden'}>
                <span className="text-[13px] font-medium text-[#374151]">{t.layoutModeLabel}</span>
                <SegmentedControl<BookletLayoutMode>
                  ariaLabel={t.layoutModeLabel}
                  value={layoutMode}
                  onChange={setLayoutMode}
                  fullWidth
                  compact
                  options={[
                    { value: 'duplex', label: t.layoutDuplex },
                    { value: 'answers-at-end', label: t.layoutEnd },
                  ]}
                />
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-[#E2E8F0] flex flex-col gap-2.5">
              {bookletPuzzles.length > 0 && (
                <p className="text-[13px] text-[#374151] font-medium tabular-nums">
                  {t.bookletSummary(
                    bookletPuzzles.length,
                    bookletPageCount,
                    Math.ceil(bookletPageCount / 2),
                  )}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={bookletPuzzles.length === 0}
                  onClick={handleSaveCurrentBooklet}
                  className="studio-transition h-9 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-45 text-[#374151] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span className="truncate">{t.savePackBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={bookletPuzzles.length === 0}
                  onClick={handleCopyBookletLink}
                  className="studio-transition h-9 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-45 text-[#374151] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="truncate">{t.copyShareLinkBtn}</span>
                </button>
              </div>
              <button
                type="button"
                disabled={bookletPuzzles.length === 0 || isExporting}
                onClick={() =>
                  downloadPdf({
                    mode: 'booklet',
                    puzzles: bookletPuzzles,
                    booklet: bookletOptions,
                    filename: `inkpress-booklet-${ageGroup}-${lang}`,
                  })
                }
                className="studio-transition h-11 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isExporting ? t.exporting : t.exportBookletPdf}</span>
              </button>
              {errorMsg && (
                <p className="text-[13px] text-[#B91C1C] font-medium">{errorMsg}</p>
              )}
              {toast && (
                <p className="text-[13px] text-[#15803D] font-semibold text-center">{toast}</p>
              )}
            </div>
          </aside>

          {/* Center Preview + Right Queue */}
          <div className="flex-1 flex flex-col xl:flex-row min-w-0 min-h-0">
            <section className="atelier-desk flex-1 flex flex-col p-4 lg:p-6 min-w-0">
              {bookletPuzzles.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    {activeBookletSelection.kind === 'puzzle' ? (
                      <>
                        {(() => {
                          const hasFront = bookletPages.some(
                            (p) =>
                              p.kind === 'puzzle' &&
                              p.index === activeBookletSelection.index &&
                              p.side === 'front',
                          );
                          const hasBack = bookletPages.some(
                            (p) =>
                              p.kind === 'puzzle' &&
                              p.index === activeBookletSelection.index &&
                              p.side === 'back',
                          );
                          const sideOpts: Array<{ value: PreviewSide; label: string }> = [];
                          if (hasFront) {
                            sideOpts.push({ value: 'front', label: t.frontPuzzle });
                          }
                          if (hasBack) {
                            sideOpts.push({
                              value: 'back',
                              label:
                                bookletPuzzles[activeBookletSelection.index]?.kind === 'dot-to-dot'
                                  ? t.backColoring
                                  : t.backSolution,
                            });
                          }
                          return sideOpts.length > 1 ? (
                            <SegmentedControl<PreviewSide>
                              ariaLabel="Booklet sheet side"
                              value={activeBookletSelection.side}
                              onChange={(nextSide) =>
                                setBookletSelection({ ...activeBookletSelection, side: nextSide })
                              }
                              options={sideOpts}
                            />
                          ) : (
                            <span className="text-[14px] font-bold text-[#111827]">
                              {sideOpts[0]?.label}
                            </span>
                          );
                        })()}
                        <span className="text-[13px] font-medium text-[#4B5563] tabular-nums hidden sm:inline">
                          #{formatNumber(activeBookletSelection.index + 1, lang, usePersianDigits)} /{' '}
                          {formatNumber(bookletPuzzles.length, lang, usePersianDigits)}
                        </span>
                      </>
                    ) : (
                      <span className="text-[14px] font-bold text-[#111827]">
                        {activeBookletSelection.kind === 'cover'
                          ? t.coverPreview
                          : activeBookletSelection.kind === 'inside-cover'
                            ? t.insideCoverPreview
                            : activeBookletSelection.kind === 'toc'
                              ? t.tocPreview
                              : t.tocBackPreview}
                      </span>
                    )}
                  </div>

                  <div dir="ltr" className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={t.prevPage}
                      title={t.prevPage}
                      disabled={activeBookletPageIdx <= 0}
                      onClick={() => stepBookletPage(-1)}
                      className="studio-transition w-8 h-8 rounded-lg border border-[#CBD5E1] bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[#111827] disabled:opacity-35 disabled:pointer-events-none inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span
                      dir={lang === 'fa' ? 'rtl' : 'ltr'}
                      className="text-[13px] font-semibold text-[#374151] tabular-nums px-2 min-w-[92px] text-center"
                    >
                      {t.bookletPageOf(
                        formatNumber(activeBookletPageIdx + 1, lang, usePersianDigits),
                        formatNumber(bookletPages.length, lang, usePersianDigits),
                      )}
                    </span>
                    <button
                      type="button"
                      aria-label={t.nextPage}
                      title={t.nextPage}
                      disabled={activeBookletPageIdx >= bookletPages.length - 1}
                      onClick={() => stepBookletPage(1)}
                      className="studio-transition w-8 h-8 rounded-lg border border-[#CBD5E1] bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[#111827] disabled:opacity-35 disabled:pointer-events-none inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {bookletPuzzles.length === 0 ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="max-w-sm text-center">
                    <h2 className="text-[20px] font-bold text-[#111827] mb-2">
                      {t.emptyBookletTitle}
                    </h2>
                    <p className="text-[14px] text-[#4B5563] leading-relaxed mb-5">
                      {t.emptyBookletBody}
                    </p>
                    <button
                      type="button"
                      onClick={handleBuildRandomBooklet}
                      className="studio-transition h-10 px-5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Shuffle className="w-4 h-4" />
                      <span>{t.buildRandomBooklet}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div dir="ltr" className="relative flex-1 flex min-h-0 w-full">
                  <button
                    type="button"
                    aria-label={t.prevPage}
                    title={t.prevPage}
                    disabled={activeBookletPageIdx <= 0}
                    onClick={() => stepBookletPage(-1)}
                    className="hidden sm:inline-flex w-10 h-10 rounded-full bg-white/95 border border-[#CBD5E1] shadow-sm hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[#111827] disabled:opacity-30 disabled:pointer-events-none studio-transition cursor-pointer items-center justify-center absolute top-1/2 -translate-y-1/2 left-2 lg:left-4 z-10"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <LetterPreview html={bookletPreviewHtml} altLabel="Booklet Page Preview" />
                  <button
                    type="button"
                    aria-label={t.nextPage}
                    title={t.nextPage}
                    disabled={activeBookletPageIdx >= bookletPages.length - 1}
                    onClick={() => stepBookletPage(1)}
                    className="hidden sm:inline-flex w-10 h-10 rounded-full bg-white/95 border border-[#CBD5E1] shadow-sm hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[#111827] disabled:opacity-30 disabled:pointer-events-none studio-transition cursor-pointer items-center justify-center absolute top-1/2 -translate-y-1/2 right-2 lg:right-4 z-10"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </section>

            {/* Booklet Sheet List */}
            <aside className="w-full xl:w-[324px] shrink-0 bg-white border-t xl:border-t-0 xl:border-s border-[#E2E8F0] flex flex-col max-h-[380px] xl:max-h-none overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                <span className="text-[14px] font-bold text-[#111827] tabular-nums">
                  {t.modeBooklet} ({formatNumber(bookletPuzzles.length, lang, usePersianDigits)})
                </span>
                {bookletPuzzles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBookletPuzzles([]);
                      setBookletSelection({ kind: 'cover' });
                    }}
                    className="text-[13px] font-medium text-[#4B5563] hover:text-[#B91C1C] cursor-pointer"
                  >
                    {t.clearBooklet}
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
                {bookletPages.some((p) => p.kind === 'cover') && (
                  <button
                    type="button"
                    onClick={() => setBookletSelection({ kind: 'cover' })}
                    className={`w-full px-4 py-3 text-start studio-transition cursor-pointer ${
                      activeBookletSelection.kind === 'cover' ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="text-[14px] font-semibold text-[#111827]">
                      {t.coverPreview}
                    </div>
                    <div className="text-[13px] text-[#4B5563] truncate">{coverTitle}</div>
                  </button>
                )}
                {bookletPages.some((p) => p.kind === 'inside-cover') && (
                  <button
                    type="button"
                    onClick={() => setBookletSelection({ kind: 'inside-cover' })}
                    className={`w-full px-4 py-2.5 text-start studio-transition cursor-pointer ${
                      activeBookletSelection.kind === 'inside-cover'
                        ? 'bg-[#EFF6FF]'
                        : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="text-[13px] font-medium text-[#374151]">
                      {t.insideCoverPreview}
                    </div>
                  </button>
                )}

                {bookletPages.some((p) => p.kind === 'toc') && (
                  <button
                    type="button"
                    onClick={() => setBookletSelection({ kind: 'toc' })}
                    className={`w-full px-4 py-2.5 text-start studio-transition cursor-pointer ${
                      activeBookletSelection.kind === 'toc' ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#111827]">
                      {t.tocPreview}
                    </div>
                  </button>
                )}
                {bookletPages.some((p) => p.kind === 'toc-back') && (
                  <button
                    type="button"
                    onClick={() => setBookletSelection({ kind: 'toc-back' })}
                    className={`w-full px-4 py-2.5 text-start studio-transition cursor-pointer ${
                      activeBookletSelection.kind === 'toc-back'
                        ? 'bg-[#EFF6FF]'
                        : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="text-[13px] font-medium text-[#374151]">
                      {t.tocBackPreview}
                    </div>
                  </button>
                )}

                {bookletPuzzles.map((p, idx) => {
                  const info = getPuzzleDisplayTitle(p, lang);
                  const active =
                    activeBookletSelection.kind === 'puzzle' && activeBookletSelection.index === idx;
                  const preferredSide: PreviewSide = bookletPages.some(
                    (pg) => pg.kind === 'puzzle' && pg.index === idx && pg.side === 'front',
                  )
                    ? 'front'
                    : 'back';
                  return (
                    <div
                      key={`${p.id}-${idx}`}
                      className={`px-4 py-2.5 flex items-center gap-2 studio-transition ${
                        active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setBookletSelection({ kind: 'puzzle', index: idx, side: preferredSide })
                        }
                        className="flex-1 min-w-0 text-start cursor-pointer"
                      >
                        <div className="text-[14px] font-semibold text-[#111827] truncate">
                          <span className="text-[#1D4ED8] tabular-nums me-1.5">
                            {formatNumber(idx + 1, lang, usePersianDigits)}.
                          </span>
                          {info.title}
                        </div>
                        <div className="text-[13px] text-[#4B5563] truncate">{info.subtitle}</div>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          title={t.moveUp}
                          disabled={idx === 0}
                          onClick={() => handleMoveItem(idx, -1)}
                          className="p-1 text-[#4B5563] hover:text-[#111827] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title={t.moveDown}
                          disabled={idx === bookletPuzzles.length - 1}
                          onClick={() => handleMoveItem(idx, 1)}
                          className="p-1 text-[#4B5563] hover:text-[#111827] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title={t.regenerateItem}
                          onClick={() => handleRegenerateBookletItem(idx)}
                          className="p-1 text-[#4B5563] hover:text-[#1D4ED8] cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title={t.removeItem}
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1 text-[#4B5563] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
        </main>
      )}

      {/* Saved Favorites & Packs Drawer */}
      {savedDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/30"
          onClick={() => setSavedDrawerOpen(false)}
        >
          <aside
            role="dialog"
            aria-label={t.savedDrawerTitle}
            className="w-full max-w-[380px] h-full bg-white border-s border-[#E2E8F0] shadow-xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#111827]">{t.savedDrawerTitle}</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSavedDrawerOpen(false)}
                className="p-1.5 rounded-md text-[#475569] hover:text-[#111827] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
              {savedPacks.length === 0 ? (
                <p className="p-6 text-[13.5px] leading-relaxed text-[#475569] text-center">
                  {t.emptySavedText}
                </p>
              ) : (
                savedPacks.map((pack) => (
                  <div key={pack.id} className="p-4 flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold text-[#111827] truncate">
                          {pack.name}
                        </div>
                        <div className="text-[12px] text-[#64748B] tabular-nums">
                          {pack.kind === 'booklet' ? t.savedBookletBadge : t.savedSingleBadge}
                          {pack.kind === 'booklet' && pack.booklet
                            ? ` · ${formatNumber(pack.booklet.items.length, lang, usePersianDigits)}`
                            : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          applySharePayload(pack);
                          setSavedDrawerOpen(false);
                        }}
                        className="studio-transition flex-1 h-8 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[12.5px] font-semibold cursor-pointer"
                      >
                        {t.loadPackBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void copyPayloadLink({
                            version: 1,
                            kind: pack.kind,
                            name: pack.name,
                            single: pack.single,
                            booklet: pack.booklet,
                          })
                        }
                        className="studio-transition h-8 px-2.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#374151] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={t.deletePackBtn}
                        onClick={() => handleDeleteSavedPack(pack.id)}
                        className="studio-transition h-8 px-2.5 rounded-md border border-[#CBD5E1] bg-white hover:border-[#DC2626] hover:text-[#DC2626] text-[#475569] inline-flex items-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
