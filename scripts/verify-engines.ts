import { generateCrossword } from '../src/lib/engines/crosswordEngine';
import { generateMaze } from '../src/lib/engines/mazeEngine';
import { generateDotToDot } from '../src/lib/engines/dotToDotEngine';
import { generateBookletBatch } from '../src/lib/engines/generatePuzzle';
import {
  generateCountColor,
  generateShadowMatching,
  generateSpotDifference,
  generateTracing,
} from '../src/lib/engines/kidsActivitiesEngine';
import { buildBookletPagePlan, buildBookletSheets } from '../src/lib/render/letterPageHtml';
import {
  decodeSharePack,
  encodeSharePack,
  extractPuzzleRequest,
  rehydrateBookletItems,
} from '../src/lib/storage/savedPacks';
import { getCrosswordThemes, getDotShapes } from '../src/lib/data/registry';
import type { BookletOptions, CrosswordPuzzle } from '../src/lib/types';

let failures = 0;

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failures++;
  }
}

/** Runs `fn` with a different (still correct) sort algorithm, standing in for another browser. */
function withOtherSort<T>(fn: () => T): T {
  const native = Array.prototype.sort;
  Array.prototype.sort = function insertionSort(this: unknown[], cmp?: (a: unknown, b: unknown) => number) {
    if (!cmp) return native.call(this);
    for (let i = 1; i < this.length; i++) {
      const item = this[i];
      let j = i - 1;
      while (j >= 0 && cmp(this[j], item) > 0) {
        this[j + 1] = this[j];
        j--;
      }
      this[j + 1] = item;
    }
    return this;
  };
  try {
    return fn();
  } finally {
    Array.prototype.sort = native;
  }
}

function verifySameOnEveryDevice() {
  console.log('=== Verifying Crosswords Match Across Browsers ===');
  for (const lang of ['en', 'fa'] as const) {
    for (const gridSize of [11, 13, 15] as const) {
      const make = () =>
        JSON.stringify(
          generateCrossword({ lang, themeId: 'mixed', gridSize, seed: 4200 + gridSize, clueScale: 'large', usePersianDigits: lang === 'fa' }),
        );
      assert(make() === withOtherSort(make), `${lang}/${gridSize}: same seed gives a different crossword in another browser`);
    }
  }
}

function validateCrossword(cw: CrosswordPuzzle, label: string) {
  const totalWords = cw.across.length + cw.down.length;
  assert(totalWords >= 8, `${label}: expected >= 8 words, got ${totalWords}`);
  assert(cw.intersections >= 6, `${label}: expected >= 6 intersections, got ${cw.intersections}`);
  assert(cw.across.length >= 2 && cw.down.length >= 2, `${label}: unbalanced across/down (${cw.across.length}/${cw.down.length})`);

  // Verify every placed word matches cells & has clue & respects boundaries
  const all = [...cw.across, ...cw.down];
  for (const w of all) {
    assert(w.clue.trim().length > 3, `${label}: missing clue for ${w.word}`);
    const chars = Array.from(w.word);
    const [dr, dc] = w.direction === 'down' ? [1, 0] : cw.lang === 'fa' ? [0, -1] : [0, 1];
    for (let i = 0; i < chars.length; i++) {
      const r = w.row + dr * i;
      const c = w.col + dc * i;
      assert(r >= 0 && r < cw.rows && c >= 0 && c < cw.cols, `${label}: out of bounds ${w.word}`);
      assert(cw.cells[r][c].letter === chars[i], `${label}: mismatch letter at ${r},${c} for ${w.word}`);
    }
    const br = w.row - dr;
    const bc = w.col - dc;
    if (br >= 0 && br < cw.rows && bc >= 0 && bc < cw.cols) {
      assert(cw.cells[br][bc].letter === null, `${label}: illegal before cell for ${w.word}`);
    }
    const ar = w.row + dr * chars.length;
    const ac = w.col + dc * chars.length;
    if (ar >= 0 && ar < cw.rows && ac >= 0 && ac < cw.cols) {
      assert(cw.cells[ar][ac].letter === null, `${label}: illegal after cell for ${w.word}`);
    }
  }
  console.log(`  OK ${label}: ${cw.rows}x${cw.cols}, ${totalWords} words (${cw.across.length}A/${cw.down.length}D), ${cw.intersections} crossings`);
}

verifySameOnEveryDevice();

console.log('=== Verifying English Crosswords ===');
for (const theme of getCrosswordThemes('en')) {
  const cw = generateCrossword({ lang: 'en', themeId: theme.id, gridSize: 13, seed: 42 });
  validateCrossword(cw, `EN/${theme.id}`);
}

console.log('=== Verifying Persian Crosswords ===');
for (const theme of getCrosswordThemes('fa')) {
  const cw = generateCrossword({ lang: 'fa', themeId: theme.id, gridSize: 13, seed: 42 });
  validateCrossword(cw, `FA/${theme.id}`);
}

console.log('=== Verifying Mazes ===');
for (const diff of ['easy', 'medium', 'hard'] as const) {
  const m = generateMaze({ lang: 'en', ageGroup: 'kids', seed: 101, kidsDifficulty: diff });
  assert(m.solutionPath.length >= 4, `Kids maze ${diff}: path too short`);
  assert(m.walls.length > 0, `Kids maze ${diff}: no walls`);
  console.log(`  OK kids/${diff}: ${m.cols}x${m.rows}, ${m.walls.length} walls, path=${m.solutionPath.length}`);
}

for (const geo of ['rect', 'circle', 'hex'] as const) {
  for (const diff of ['medium', 'hard', 'expert'] as const) {
    const m = generateMaze({ lang: 'en', ageGroup: 'adults', seed: 202, adultDifficulty: diff, geometry: geo });
    assert(m.solutionPath.length >= 8, `Adult maze ${geo}/${diff}: path too short`);
    assert(m.walls.length + m.arcs.length > 10, `Adult maze ${geo}/${diff}: too few walls`);
    console.log(`  OK adults/${geo}/${diff}: walls=${m.walls.length}, arcs=${m.arcs.length}, path=${m.solutionPath.length}`);
  }
}

console.log('=== Verifying Dot-to-Dot Shapes ===');
for (const ageGroup of ['kids', 'adults'] as const) {
  const shapes = getDotShapes(ageGroup);
  for (const shape of shapes) {
    const d = generateDotToDot({ lang: ageGroup === 'kids' ? 'fa' : 'en', ageGroup, seed: 303, shapeId: shape.id });
    assert(d.dots.length >= 5, `${shape.id}: too few dots (${d.dots.length})`);
    for (const pt of d.dots) {
      assert(Number.isFinite(pt.x) && Number.isFinite(pt.y), `${shape.id}: non-finite dot coord`);
      assert(Number.isFinite(pt.labelX) && Number.isFinite(pt.labelY), `${shape.id}: non-finite label coord`);
    }
  }
  console.log(`  OK ${ageGroup}: validated ${shapes.length} vector shapes`);
}

console.log('=== Verifying Kids 4-5 New Activities ===');
for (const lang of ['en', 'fa'] as const) {
  for (const cat of ['letters', 'numbers', 'shapes'] as const) {
    const tr = generateTracing({ lang, seed: 77, category: cat, usePersianDigits: lang === 'fa' });
    assert(tr.items.length === 4, `Tracing ${lang}/${cat}: expected 4 items`);
  }
  const sh = generateShadowMatching({ lang, seed: 88, usePersianDigits: lang === 'fa' });
  assert(sh.pairs.length === 5, `Shadow ${lang}: expected 5 pairs`);
  assert(sh.rightOrder.every((v, i) => v !== i), `Shadow ${lang}: expected non-identity permutation`);

  for (const sc of ['park', 'ocean', 'space', 'farm'] as const) {
    const sp = generateSpotDifference({ lang, seed: 99, sceneId: sc, usePersianDigits: lang === 'fa' });
    assert(sp.differences.length === 5 && sp.activeDiffIds.length === 5, `Spot ${lang}/${sc}: expected 5 diffs`);
  }
  const cnt = generateCountColor({ lang, seed: 123, mode: 'count', usePersianDigits: lang === 'fa' });
  assert(cnt.countRows?.length === 4, `Count ${lang}: expected 4 rows`);
  const cut = generateCountColor({ lang, seed: 123, mode: 'cut-paste', usePersianDigits: lang === 'fa' });
  assert(cut.patternRows?.length === 4 && cut.cutTiles?.length === 4, `Cut-paste ${lang}: expected 4 rows/tiles`);
  console.log(`  OK kids-activities/${lang}: tracing, shadow, spot(4 scenes), count & cut-paste`);
}

console.log('=== Verifying Booklet Duplex Page Plan & URL Share Codec ===');
const sampleBatch = generateBookletBatch({
  lang: 'en',
  ageGroup: 'kids',
  usePersianDigits: false,
  crosswordCount: 0,
  mazeCount: 2,
  dotToDotCount: 2,
  tracingCount: 1,
  shadowCount: 1,
  spotCount: 1,
  countColorCount: 1,
  seed: 4242,
  shuffle: true,
});
assert(sampleBatch.length === 8, `Expected 8 kids booklet items, got ${sampleBatch.length}`);

for (const includeCover of [false, true]) {
  for (const includeToc of [false, true]) {
    const opts: BookletOptions = {
      includeCover,
      coverTitle: 'Maya Fun Book',
      coverSubtitle: 'Mazes and more',
      coverDedication: 'For Maya!',
      includeToc,
      showPageNumbers: true,
      layoutMode: 'duplex',
      lang: 'en',
      ageGroup: 'kids',
      usePersianDigits: false,
    };
    const plan = buildBookletPagePlan(sampleBatch, opts);
    for (const entry of plan) {
      if (entry.kind === 'puzzle' && entry.side === 'front') {
        assert(entry.pageNum % 2 === 1, `Duplex parity broken: cover=${includeCover} toc=${includeToc} puzzle#${entry.index} front on p.${entry.pageNum}`);
      }
      if (entry.kind === 'puzzle' && entry.side === 'back') {
        assert(entry.pageNum % 2 === 0, `Duplex parity broken: cover=${includeCover} toc=${includeToc} puzzle#${entry.index} back on p.${entry.pageNum}`);
      }
    }
  }
}
console.log('  OK booklet duplex parity across all cover/TOC combos');

const fullOpts: BookletOptions = {
  includeCover: true,
  coverTitle: 'Maya Fun Book',
  coverSubtitle: 'Activities',
  coverDedication: 'Made with love for Maya',
  includeToc: true,
  showPageNumbers: true,
  layoutMode: 'duplex',
  lang: 'en',
  ageGroup: 'kids',
  usePersianDigits: false,
};
const fullPlan = buildBookletPagePlan(sampleBatch, fullOpts);
const droppedPlan = buildBookletPagePlan(sampleBatch, { ...fullOpts, dropFirstPage: true });
assert(droppedPlan.length === fullPlan.length - 1, `Expected dropped plan length ${fullPlan.length - 1}, got ${droppedPlan.length}`);
assert(droppedPlan[0].kind === 'inside-cover', `Expected first dropped page to be inside-cover, got ${droppedPlan[0].kind}`);
assert(droppedPlan.every((e, i) => e.pageNum === i + 1), 'Expected dropped plan pages to be renumbered 1..N');
console.log(`  OK dropFirstPage: ${fullPlan.length} -> ${droppedPlan.length} pages, starts on ${droppedPlan[0].kind}, renumbered 1..${droppedPlan.length}`);

const shareOpts: BookletOptions = {
  includeCover: true,
  coverTitle: 'Maya Fun Book',
  coverSubtitle: 'Activities',
  coverDedication: 'Made with love for Maya',
  includeToc: true,
  showPageNumbers: true,
  layoutMode: 'duplex',
  lang: 'en',
  ageGroup: 'kids',
  usePersianDigits: false,
};
const encoded = encodeSharePack({
  version: 1,
  kind: 'booklet',
  name: 'Maya Fun Book',
  booklet: { options: shareOpts, items: sampleBatch.map(extractPuzzleRequest) },
});
console.log(`  OK share URL encoded length (8-item booklet): ${encoded.length} chars`);
assert(encoded.length < 3500, `Share URL too long: ${encoded.length}`);
const decoded = decodeSharePack(encoded);
assert(decoded !== null && decoded.kind === 'booklet' && decoded.booklet?.items.length === 8, 'Failed to decode share pack');
const rehydrated = rehydrateBookletItems(decoded!.booklet!.items);
assert(rehydrated.map((p) => p.id).join(',') === sampleBatch.map((p) => p.id).join(','), 'Rehydrated booklet IDs mismatch');
console.log('  OK share URL round-trip matches every puzzle ID identically');

for (const [lang, ageGroup] of [['en', 'kids'], ['en', 'adults'], ['fa', 'kids'], ['fa', 'adults']] as const) {
  const puzzles = generateBookletBatch({
    lang, ageGroup, usePersianDigits: lang === 'fa', seed: 77, crosswordCount: 2, mazeCount: 2, dotToDotCount: 2,
    tracingCount: 1, shadowCount: 1, spotCount: 1, countColorCount: 1,
  });
  for (const layoutMode of ['duplex', 'answers-at-end'] as const) {
    const opts: BookletOptions = {
      includeCover: true, coverTitle: 'T', coverSubtitle: 'S', includeToc: true, layoutMode, lang, ageGroup,
      usePersianDigits: lang === 'fa', includeAnswers: false,
    };
    const plan = buildBookletPagePlan(puzzles, opts);
    const puzzlePages = plan.filter((e) => e.kind === 'puzzle');
    assert(puzzlePages.length === puzzles.length && puzzlePages.every((e) => e.kind === 'puzzle' && e.side === 'front'), `${lang}/${ageGroup}/${layoutMode}: answers still in booklet`);
    assert(plan.every((e, i) => e.pageNum === i + 1), `${lang}/${ageGroup}/${layoutMode}: page numbers have gaps`);
    const html = buildBookletSheets(puzzles, opts).join('');
    assert(!/on (the )?reverse|on the back|پشت (صفحه|برگ|همان)/.test(html), `${lang}/${ageGroup}/${layoutMode}: a page still points to a missing back`);
  }
}
console.log('  OK booklets without answers: one page per puzzle, no mention of a back page');

for (const shape of [...getDotShapes('kids'), ...getDotShapes('adults')]) {
  const text = `${shape.id} ${shape.titleEn} ${shape.titleFa}`;
  assert(!/style|disney|paw.?patrol|bluey|spider|frozen|marvel|دیزنی|اسپایدر|بلویی|پاترول/i.test(text), `${shape.id}: named after an existing character`);
}

if (failures > 0) {
  console.error(`\nFAILED with ${failures} assertion errors.`);
  process.exit(1);
}
console.log('\nALL ENGINE CHECKS PASSED!');
