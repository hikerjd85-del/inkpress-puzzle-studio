import { generateCrossword } from '../src/lib/engines/crosswordEngine';
import { generateMaze } from '../src/lib/engines/mazeEngine';
import { generateDotToDot } from '../src/lib/engines/dotToDotEngine';
import { getCrosswordThemes, getDotShapes } from '../src/lib/data/registry';
import type { CrosswordPuzzle } from '../src/lib/types';

let failures = 0;

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failures++;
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

if (failures > 0) {
  console.error(`\nFAILED with ${failures} assertion errors.`);
  process.exit(1);
}
console.log('\nALL ENGINE CHECKS PASSED!');
