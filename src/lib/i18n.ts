import type { Language } from '@/lib/types';

export interface StudioStrings {
  brand: string;
  modePersonal: string;
  modeSingle: string;
  modeBooklet: string;
  ageGroupLabel: string;
  ageKids: string;
  ageAdults: string;
  typeCrossword: string;
  typeMaze: string;
  typeDotToDot: string;
  typeTracing: string;
  typeShadowMatching: string;
  typeSpotDifference: string;
  typeCountColor: string;
  tracingCategoryLabel: string;
  tracingLetters: string;
  tracingNumbers: string;
  tracingShapes: string;
  spotSceneLabel: string;
  scenePark: string;
  sceneOcean: string;
  sceneSpace: string;
  sceneFarm: string;
  countColorModeLabel: string;
  modeCount: string;
  modeCutPaste: string;
  frontPuzzle: string;
  backSolution: string;
  backColoring: string;
  generateNew: string;
  addToBooklet: string;
  addedToast: string;
  exportSinglePdf: string;
  exporting: string;
  // Crossword inspector
  themeLabel: string;
  mixedTheme: string;
  gridSizeLabel: string;
  clueSizeLabel: string;
  clueLarge: string;
  clueXLarge: string;
  // Maze inspector
  difficultyLabel: string;
  diffEasy: string;
  diffMedium: string;
  diffHard: string;
  diffExpert: string;
  geometryLabel: string;
  geoRect: string;
  geoCircle: string;
  geoHex: string;
  iconPairLabel: string;
  // Dot-to-dot inspector
  shapeLabel: string;
  categoryFilterLabel: string;
  allCategories: string;
  galleryTab: (count: string | number) => string;
  galleryHeadingKids: string;
  galleryHeadingAdults: string;
  gallerySub: (shown: string | number, cats: string | number) => string;
  dotsWord: string;
  dotPoolKidsNote: (count: string | number, cats: string | number) => string;
  dotPoolAdultsNote: (count: string | number, cats: string | number) => string;
  kidsDotLevelLabel: string;
  kidsDotSimple: string;
  kidsDotNormal: string;
  showKidsGuideLabel: string;
  numberingStyleLabel: string;
  numSequential: string;
  numSkip2: string;
  numReverse: string;
  surpriseMysteryBtn: string;
  hiddenPlateOption: string;
  mysterySidebarNote: string;
  randomShape: string;
  dotDensityLabel: string;
  densityStandard: string;
  densityDetailed: string;
  densityExtreme: string;
  persianDigitsLabel: string;
  // Sheet info
  letterSizeNote: string;
  crosswordStats: (words: number, crossings: number) => string;
  dotStats: (count: number) => string;
  dataBankNote: (themes: number, words: number, shapes: number) => string;
  // Booklet
  bookletQuickRandom: string;
  totalPuzzlesLabel: string;
  buildRandomBooklet: string;
  bookletCustomMix: string;
  countCrosswords: string;
  countMazes: string;
  countDotToDots: string;
  countTracing: string;
  countShadows: string;
  countSpots: string;
  countCountColor: string;
  buildCustomBooklet: string;
  coverOptionsLabel: string;
  includeCoverLabel: string;
  coverTitleLabel: string;
  coverSubtitleLabel: string;
  coverDedicationLabel: string;
  coverDedicationPlaceholder: string;
  includeTocLabel: string;
  showPageNumbersLabel: string;
  dropFirstPageLabel: string;
  includeAnswersLabel: string;
  answersOffHint: string;
  layoutModeLabel: string;
  layoutDuplex: string;
  layoutEnd: string;
  shuffleOrderLabel: string;
  exportBookletPdf: string;
  clearBooklet: string;
  emptyBookletTitle: string;
  emptyBookletBody: string;
  bookletSummary: (puzzles: number, pages: number, sheets: number) => string;
  defaultCoverTitleKids: string;
  defaultCoverSubKids: string;
  defaultCoverTitleAdults: string;
  defaultCoverSubAdults: string;
  coverPreview: string;
  insideCoverPreview: string;
  tocPreview: string;
  tocBackPreview: string;
  kidsCrosswordHint: string;
  savedPacksBtn: string;
  saveFavoriteBtn: string;
  savePackBtn: string;
  copyShareLinkBtn: string;
  savedToast: string;
  linkCopiedToast: string;
  loadedShareToast: string;
  savedDrawerTitle: string;
  emptySavedText: string;
  loadPackBtn: string;
  deletePackBtn: string;
  savedSingleBadge: string;
  savedBookletBadge: string;
  regenerateItem: string;
  removeItem: string;
  moveUp: string;
  moveDown: string;
  prevPage: string;
  nextPage: string;
  bookletPageOf: (current: string | number, total: string | number) => string;
  errorExport: string;
}

export const STRINGS: Record<Language, StudioStrings> = {
  en: {
    brand: 'InkPress Studio',
    modePersonal: 'My Book',
    modeSingle: 'Single Studio',
    modeBooklet: 'Booklet Builder',
    ageGroupLabel: 'Age Group',
    ageKids: 'Kids 4–5',
    ageAdults: 'Adults 30+',
    typeCrossword: 'Crossword',
    typeMaze: 'Maze',
    typeDotToDot: 'Dot-to-Dot',
    typeTracing: 'Tracing',
    typeShadowMatching: 'Shadow Match',
    typeSpotDifference: 'Spot Diff',
    typeCountColor: 'Count / Cut',
    tracingCategoryLabel: 'Practice Type',
    tracingLetters: 'Letters',
    tracingNumbers: 'Numbers',
    tracingShapes: 'Shapes',
    spotSceneLabel: 'Scene',
    scenePark: 'Sunny Park',
    sceneOcean: 'Ocean Friends',
    sceneSpace: 'Space Adventure',
    sceneFarm: 'Happy Farm',
    countColorModeLabel: 'Sheet Mode',
    modeCount: 'Count & Color',
    modeCutPaste: 'Cut & Paste',
    frontPuzzle: 'Front: Puzzle',
    backSolution: 'Back: Solution',
    backColoring: 'Back: Coloring Page',
    generateNew: 'Generate New',
    addToBooklet: 'Add to Booklet',
    addedToast: 'Added to booklet',
    exportSinglePdf: 'Export PDF (Front + Back)',
    exporting: 'Generating PDF…',
    themeLabel: 'Theme',
    mixedTheme: 'Mixed Themes',
    gridSizeLabel: 'Grid Size',
    clueSizeLabel: 'Clue Typography',
    clueLarge: 'Standard Large',
    clueXLarge: 'Extra Large',
    difficultyLabel: 'Difficulty',
    diffEasy: 'Easy',
    diffMedium: 'Medium',
    diffHard: 'Hard',
    diffExpert: 'Expert',
    geometryLabel: 'Maze Style',
    geoRect: 'Classic',
    geoCircle: 'Circular',
    geoHex: 'Hexagonal',
    iconPairLabel: 'Start & Goal Icons',
    shapeLabel: 'Vector Shape',
    categoryFilterLabel: 'Category',
    allCategories: 'All Categories',
    galleryTab: (count) => `All Plates (${count})`,
    galleryHeadingKids: 'Kids 4–5 Plate Archive',
    galleryHeadingAdults: 'Adults 30+ Plate Archive',
    gallerySub: (shown, cats) => `${shown} plates · ${cats} categories`,
    dotsWord: 'dots',
    dotPoolKidsNote: (count, cats) => `${count} simple kids shapes across ${cats} categories`,
    dotPoolAdultsNote: (count, cats) => `${count} detailed adult plates across ${cats} categories`,
    kidsDotLevelLabel: 'Kids Dot Count',
    kidsDotSimple: 'Very Simple (8–14)',
    kidsDotNormal: 'Normal (14–22)',
    showKidsGuideLabel: 'Light dotted tracing guide',
    numberingStyleLabel: 'Numbering Mode',
    numSequential: '1, 2, 3…',
    numSkip2: 'Skip by 2',
    numReverse: 'Reverse',
    surpriseMysteryBtn: 'Surprise Mystery (Spoiler-Free)',
    hiddenPlateOption: 'Hidden Mystery Plate (reveal on back)',
    mysterySidebarNote: 'Numbers weave across inner & outer lines so the image stays hidden until solved.',
    randomShape: 'Random Shape',
    dotDensityLabel: 'Dot Detail',
    densityStandard: 'Relaxed',
    densityDetailed: 'Detailed',
    densityExtreme: 'Extreme',
    persianDigitsLabel: 'Use Persian numerals',
    letterSizeNote: 'US Letter · 8.5 × 11 in · Vector PDF',
    crosswordStats: (words, crossings) => `${words} words · ${crossings} crossings`,
    dotStats: (count) => `${count} dots · coloring art on reverse`,
    dataBankNote: (themes, words, shapes) =>
      `Offline bank: ${themes} themes (${words} clues), ${shapes} SVG shapes`,
    bookletQuickRandom: 'Random Mix',
    totalPuzzlesLabel: 'Number of puzzles',
    buildRandomBooklet: 'Generate Random Booklet',
    bookletCustomMix: 'Custom Mix',
    countCrosswords: 'Crosswords',
    countMazes: 'Mazes',
    countDotToDots: 'Dot-to-Dots',
    countTracing: 'Tracing',
    countShadows: 'Shadow Match',
    countSpots: 'Spot the Diff',
    countCountColor: 'Count / Cut-Paste',
    buildCustomBooklet: 'Build Custom Booklet',
    coverOptionsLabel: 'Cover & Home Print',
    includeCoverLabel: 'Include printed cover',
    coverTitleLabel: 'Cover Title',
    coverSubtitleLabel: 'Subtitle',
    coverDedicationLabel: 'Dedication (optional)',
    coverDedicationPlaceholder: 'e.g. Made with love for Maya',
    includeTocLabel: 'Table of Contents & checklist',
    showPageNumbersLabel: 'Show page numbers',
    dropFirstPageLabel: 'Drop first page',
    includeAnswersLabel: 'Include answers',
    answersOffHint: 'One page per puzzle. The coloring and practice backs are left out too.',
    layoutModeLabel: 'Page Pairing',
    layoutDuplex: 'Duplex (Front / Back)',
    layoutEnd: 'Answers at End',
    shuffleOrderLabel: 'Shuffle puzzle order',
    exportBookletPdf: 'Export Booklet PDF',
    clearBooklet: 'Clear',
    emptyBookletTitle: 'Your booklet queue is empty',
    emptyBookletBody: 'Generate a random mix from the left panel or add individual puzzles from Single Studio.',
    bookletSummary: (puzzles, pages, sheets) =>
      `${puzzles} puzzles · ${pages} pages · ${sheets} double-sided sheets`,
    defaultCoverTitleKids: 'Play & Learn Activity Book',
    defaultCoverSubKids: 'Wide-path mazes, connect-the-dots and playful activities',
    defaultCoverTitleAdults: 'Large Print Puzzle Collection',
    defaultCoverSubAdults: 'Crosswords, geometric mazes, and detailed dot-to-dot plates',
    coverPreview: 'Cover Page',
    insideCoverPreview: 'Inside Cover',
    tocPreview: 'Contents & Checklist',
    tocBackPreview: 'Certificate / Notes',
    kidsCrosswordHint: 'Ages 4–5 includes Mazes, Dot-to-Dot, Tracing, Shadow Match, Spot-the-Diff & Count/Cut.',
    savedPacksBtn: 'Saved',
    saveFavoriteBtn: 'Save Favorite',
    savePackBtn: 'Save Pack',
    copyShareLinkBtn: 'Copy Share Link',
    savedToast: 'Saved to your favorites',
    linkCopiedToast: 'Share link copied!',
    loadedShareToast: 'Loaded shared pack from URL',
    savedDrawerTitle: 'Saved Favorites & Packs',
    emptySavedText: 'Save any single puzzle or booklet to reprint it anytime or copy a shareable link.',
    loadPackBtn: 'Load',
    deletePackBtn: 'Delete',
    savedSingleBadge: 'Single',
    savedBookletBadge: 'Booklet',
    regenerateItem: 'Regenerate puzzle',
    removeItem: 'Remove',
    moveUp: 'Move up',
    moveDown: 'Move down',
    prevPage: 'Previous page (←)',
    nextPage: 'Next page (→)',
    bookletPageOf: (current, total) => `Page ${current} / ${total}`,
    errorExport: 'Could not export PDF. Check that Google Chrome is installed on this Mac.',
  },
  fa: {
    brand: 'استودیو پازل',
    modePersonal: 'کتاب من',
    modeSingle: 'ساخت تکی',
    modeBooklet: 'بوکلت‌ساز',
    ageGroupLabel: 'گروه سنی',
    ageKids: 'کودک ۴–۵ سال',
    ageAdults: 'بزرگسال +۳۰',
    typeCrossword: 'کراس‌ورد',
    typeMaze: 'ماز',
    typeDotToDot: 'نقطه‌به‌نقطه',
    typeTracing: 'خط‌چین',
    typeShadowMatching: 'تطبیق سایه',
    typeSpotDifference: 'تفاوت‌ها',
    typeCountColor: 'شمارش / برش',
    tracingCategoryLabel: 'نوع تمرین',
    tracingLetters: 'حروف',
    tracingNumbers: 'اعداد',
    tracingShapes: 'اشکال',
    spotSceneLabel: 'صحنه',
    scenePark: 'پارک آفتابی',
    sceneOcean: 'دنیای زیر آب',
    sceneSpace: 'سفر فضایی',
    sceneFarm: 'مزرعه شاد',
    countColorModeLabel: 'حالت برگه',
    modeCount: 'شمارش و رنگ',
    modeCutPaste: 'برش و چسباندن',
    frontPuzzle: 'روی صفحه: پازل',
    backSolution: 'پشت صفحه: پاسخ',
    backColoring: 'پشت صفحه: رنگ‌آمیزی',
    generateNew: 'ساخت جدید',
    addToBooklet: 'افزودن به بوکلت',
    addedToast: 'به بوکلت اضافه شد',
    exportSinglePdf: 'خروجی PDF (رو و پشت)',
    exporting: 'در حال ساخت PDF…',
    themeLabel: 'موضوع',
    mixedTheme: 'موضوع ترکیبی',
    gridSizeLabel: 'اندازه جدول',
    clueSizeLabel: 'اندازه راهنماها',
    clueLarge: 'درشت استاندارد',
    clueXLarge: 'خیلی درشت',
    difficultyLabel: 'سطح سختی',
    diffEasy: 'آسان',
    diffMedium: 'متوسط',
    diffHard: 'سخت',
    diffExpert: 'حرفه‌ای',
    geometryLabel: 'سبک ماز',
    geoRect: 'کلاسیک',
    geoCircle: 'دایره‌ای',
    geoHex: 'شش‌ضلعی',
    iconPairLabel: 'آیکون شروع و پایان',
    shapeLabel: 'طرح وکتور',
    categoryFilterLabel: 'دسته‌بندی',
    allCategories: 'همه دسته‌ها',
    galleryTab: (count) => `همه طرح‌ها (${count})`,
    galleryHeadingKids: 'آرشیو طرح‌های کودک ۴ تا ۵ سال',
    galleryHeadingAdults: 'آرشیو طرح‌های بزرگسال +۳۰',
    gallerySub: (shown, cats) => `${shown} طرح · ${cats} دسته‌بندی`,
    dotsWord: 'نقطه',
    dotPoolKidsNote: (count, cats) => `${count} طرح ساده و بامزه در ${cats} دسته‌بندی`,
    dotPoolAdultsNote: (count, cats) => `${count} طرح پرجزئیات بزرگسال در ${cats} دسته‌بندی`,
    kidsDotLevelLabel: 'تعداد نقاط کودک',
    kidsDotSimple: 'خیلی ساده (۸–۱۴)',
    kidsDotNormal: 'عادی (۱۴–۲۲)',
    showKidsGuideLabel: 'خط راهنمای نقطه‌چین برای کودک',
    numberingStyleLabel: 'الگوی شماره‌گذاری',
    numSequential: '۱، ۲، ۳…',
    numSkip2: 'دوتا دوتا',
    numReverse: 'معکوس',
    surpriseMysteryBtn: 'طرح مخفی تصادفی (بدون لو رفتن)',
    hiddenPlateOption: 'طرح مخفی (پشت صفحه ببینید)',
    mysterySidebarNote: 'شماره‌ها بین خطوط داخلی و خارجی پخش می‌شوند تا شکل تا پایان لو نرود.',
    randomShape: 'انتخاب تصادفی',
    dotDensityLabel: 'تعداد نقاط',
    densityStandard: 'آرام',
    densityDetailed: 'پرجزئیات',
    densityExtreme: 'اکستریم',
    persianDigitsLabel: 'نمایش اعداد فارسی',
    letterSizeNote: 'کاغذ Letter · ۸.۵ × ۱۱ اینچ · PDF وکتور',
    crosswordStats: (words, crossings) => `${words} کلمه · ${crossings} تقاطع`,
    dotStats: (count) => `${count} نقطه · طرح کامل پشت صفحه`,
    dataBankNote: (themes, words, shapes) =>
      `بانک آفلاین: ${themes} موضوع (${words} واژه)، ${shapes} طرح وکتور`,
    bookletQuickRandom: 'چیدمان تصادفی',
    totalPuzzlesLabel: 'تعداد پازل‌ها',
    buildRandomBooklet: 'ساخت بوکلت تصادفی',
    bookletCustomMix: 'ترکیب دلخواه',
    countCrosswords: 'کراس‌ورد',
    countMazes: 'ماز',
    countDotToDots: 'نقطه‌به‌نقطه',
    countTracing: 'خط‌چین',
    countShadows: 'تطبیق سایه',
    countSpots: 'تفاوت‌ها',
    countCountColor: 'شمارش / برش',
    buildCustomBooklet: 'ساخت با ترکیب دلخواه',
    coverOptionsLabel: 'جلد و چاپ خانگی',
    includeCoverLabel: 'افزودن جلد دفترچه',
    coverTitleLabel: 'عنوان جلد',
    coverSubtitleLabel: 'زیرعنوان',
    coverDedicationLabel: 'تقدیم به (اختیاری)',
    coverDedicationPlaceholder: 'مثلاً با عشق برای...',
    includeTocLabel: 'فهرست و چک‌لیست پیشرفت',
    showPageNumbersLabel: 'شماره‌گذاری صفحات',
    dropFirstPageLabel: 'حذف صفحه اول',
    includeAnswersLabel: 'همراه با پاسخ‌ها',
    answersOffHint: 'هر پازل فقط یک صفحه دارد. صفحه‌های رنگ‌آمیزی و تمرینِ پشت برگ هم حذف می‌شوند.',
    layoutModeLabel: 'چیدمان صفحات',
    layoutDuplex: 'دوطرفه (رو و پشت)',
    layoutEnd: 'پاسخ‌ها در انتها',
    shuffleOrderLabel: 'به‌هم‌ریختن ترتیب پازل‌ها',
    exportBookletPdf: 'خروجی PDF بوکلت',
    clearBooklet: 'پاک کردن',
    emptyBookletTitle: 'فهرست بوکلت خالی است',
    emptyBookletBody: 'از پنل کناری یک بوکلت تصادفی بسازید یا از بخش ساخت تکی پازل اضافه کنید.',
    bookletSummary: (puzzles, pages, sheets) =>
      `${puzzles} پازل · ${pages} صفحه · ${sheets} برگ چاپ دوطرفه`,
    defaultCoverTitleKids: 'دفترچه سرگرمی و نقاشی',
    defaultCoverSubKids: 'مازهای مسیرپهن، نقطه‌به‌نقطه و بازی‌های شاد',
    defaultCoverTitleAdults: 'مجموعه پازل‌های چاپ درشت',
    defaultCoverSubAdults: 'جدول کلمات متقاطع، مازهای متنوع و طرح‌های نقطه‌به‌نقطه دقیق',
    coverPreview: 'جلد دفترچه',
    insideCoverPreview: 'پشت جلد',
    tocPreview: 'فهرست و چک‌لیست',
    tocBackPreview: 'گواهی / یادداشت',
    kidsCrosswordHint: 'گروه ۴ تا ۵ سال شامل ماز، نقطه‌به‌نقطه، خط‌چین، تطبیق سایه، تفاوت‌ها و شمارش/برش است.',
    savedPacksBtn: 'ذخیره‌ها',
    saveFavoriteBtn: 'ذخیره',
    savePackBtn: 'ذخیره پک',
    copyShareLinkBtn: 'کپی لینک اشتراک',
    savedToast: 'در ذخیره‌ها ثبت شد',
    linkCopiedToast: 'لینک اشتراک کپی شد!',
    loadedShareToast: 'پک اشتراک‌گذاری‌شده بارگذاری شد',
    savedDrawerTitle: 'علاقه‌مندی‌ها و پک‌های ذخیره‌شده',
    emptySavedText: 'هر پازل یا بوکلت را ذخیره کنید تا دوباره چاپ کنید یا لینک آن را بفرستید.',
    loadPackBtn: 'باز کردن',
    deletePackBtn: 'حذف',
    savedSingleBadge: 'تکی',
    savedBookletBadge: 'بوکلت',
    regenerateItem: 'تولید مجدد پازل',
    removeItem: 'حذف',
    moveUp: 'انتقال به بالا',
    moveDown: 'انتقال به پایین',
    prevPage: 'صفحه قبل (←)',
    nextPage: 'صفحه بعد (→)',
    bookletPageOf: (current, total) => `صفحه ${current} از ${total}`,
    errorExport: 'ساخت PDF انجام نشد. مطمئن شوید Google Chrome روی مک نصب است.',
  },
};
