import type { Language } from '@/lib/types';

export interface StudioStrings {
  brand: string;
  modeSingle: string;
  modeBooklet: string;
  ageGroupLabel: string;
  ageKids: string;
  ageAdults: string;
  typeCrossword: string;
  typeMaze: string;
  typeDotToDot: string;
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
  buildCustomBooklet: string;
  coverOptionsLabel: string;
  includeCoverLabel: string;
  coverTitleLabel: string;
  coverSubtitleLabel: string;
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
  kidsCrosswordHint: string;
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
    modeSingle: 'Single Studio',
    modeBooklet: 'Booklet Builder',
    ageGroupLabel: 'Age Group',
    ageKids: 'Kids 4–5',
    ageAdults: 'Adults 30+',
    typeCrossword: 'Crossword',
    typeMaze: 'Maze',
    typeDotToDot: 'Dot-to-Dot',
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
    buildCustomBooklet: 'Build Custom Booklet',
    coverOptionsLabel: 'Cover & Home Print',
    includeCoverLabel: 'Include printed cover',
    coverTitleLabel: 'Cover Title',
    coverSubtitleLabel: 'Subtitle',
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
    defaultCoverSubKids: 'Wide-path mazes and connect-the-dots with coloring pages on the back',
    defaultCoverTitleAdults: 'Large Print Puzzle Collection',
    defaultCoverSubAdults: 'Crosswords, geometric mazes, and detailed dot-to-dot plates',
    coverPreview: 'Cover Page',
    insideCoverPreview: 'Inside Cover',
    kidsCrosswordHint: 'Crosswords are enabled for Adults 30+. Kids 4–5 includes Mazes and Dot-to-Dot.',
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
    modeSingle: 'ساخت تکی',
    modeBooklet: 'بوکلت‌ساز',
    ageGroupLabel: 'گروه سنی',
    ageKids: 'کودک ۴–۵ سال',
    ageAdults: 'بزرگسال +۳۰',
    typeCrossword: 'کراس‌ورد',
    typeMaze: 'ماز',
    typeDotToDot: 'نقطه‌به‌نقطه',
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
    buildCustomBooklet: 'ساخت با ترکیب دلخواه',
    coverOptionsLabel: 'جلد و چاپ خانگی',
    includeCoverLabel: 'افزودن جلد دفترچه',
    coverTitleLabel: 'عنوان جلد',
    coverSubtitleLabel: 'زیرعنوان',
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
    defaultCoverSubKids: 'مازهای مسیرپهن و نقطه‌به‌نقطه همراه با صفحه رنگ‌آمیزی پشت هر برگ',
    defaultCoverTitleAdults: 'مجموعه پازل‌های چاپ درشت',
    defaultCoverSubAdults: 'جدول کلمات متقاطع، مازهای متنوع و طرح‌های نقطه‌به‌نقطه دقیق',
    coverPreview: 'جلد دفترچه',
    insideCoverPreview: 'پشت جلد',
    kidsCrosswordHint: 'کراس‌ورد مخصوص بزرگسالان است. برای گروه ۴ تا ۵ سال ماز و نقطه‌به‌نقطه فعال است.',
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
