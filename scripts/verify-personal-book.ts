import {
  BOOK_INTERESTS,
  BOOK_PAGE_COUNT,
  BOOK_SHAPE_WORDS,
  buildPersonalBook,
  normalizeBookRequest,
  type NamePath,
} from '../src/lib/engines/personalBook';
import { getDotShapes } from '../src/lib/data/registry';
import { renderPersonalBookSheets } from '../src/lib/render/personalBookHtml';

let failures = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failures++;
  }
}

/** Walks the grid as a child would, spelling the name, and collects every way to reach the last row. */
function routesToLastRow(p: NamePath): string[] {
  const routes: string[] = [];
  const walk = (cell: number, step: number, seen: number[]) => {
    if (routes.length > 3) return;
    if (Math.floor(cell / p.cols) === p.rows - 1) {
      routes.push(seen.join(','));
      return;
    }
    const c = cell % p.cols;
    const next = [c > 0 ? cell - 1 : -1, c < p.cols - 1 ? cell + 1 : -1, cell - p.cols, cell + p.cols];
    for (const n of next) {
      if (n < 0 || n >= p.cells.length || seen.includes(n)) continue;
      if (p.cells[n] === p.letters[(step + 1) % p.letters.length]) walk(n, step + 1, [...seen, n]);
    }
  };
  walk(p.path[0], 0, [p.path[0]]);
  return routes;
}

const NAMES: Array<[string, string]> = [
  ['Sara', 'سارا'], ['Bo', 'مه'], ['Anne-Marie', 'امیرحسین'], ['O', 'آ'], ['Aa', 'ددد'],
  ['Maximilian Lee', 'محمدامین'], ['Zoë', 'آوا'],
];
const base = { age: 5, dedication: '', seed: 1 };

for (const [id, word] of Object.entries(BOOK_SHAPE_WORDS)) {
  const shape = getDotShapes('kids').find((s) => s.id === id);
  assert(!!shape, `${id}: word has no shape`);
  assert(!/style|disney/i.test(shape?.titleEn ?? ''), `${id}: imitates an existing character`);
  assert(!!word.en && !!word.fa, `${id}: missing word`);
}
for (const i of BOOK_INTERESTS) {
  for (const s of [i.companionShape, ...i.shapes]) assert(s in BOOK_SHAPE_WORDS, `${i.id}: ${s} is not an approved shape`);
}

let books = 0;
for (const language of ['en', 'fa', 'both'] as const) {
  for (const interest of BOOK_INTERESTS) {
    NAMES.forEach(([nameEn, nameFa], n) => {
      const seed = 1000 + n * 97 + interest.id.length;
      const req = normalizeBookRequest({ ...base, nameEn, nameFa, language, interests: [interest.id], seed, age: 3 + (n % 5) })!;
      const label = `${language}/${interest.id}/${nameEn}`;
      const book = buildPersonalBook(req);
      const sheets = renderPersonalBookSheets(book);
      books++;
      assert(sheets.length === BOOK_PAGE_COUNT, `${label}: ${sheets.length} pages`);
      assert(!sheets.some((h) => /undefined|NaN/.test(h)), `${label}: broken value on a page`);
      assert(renderPersonalBookSheets(buildPersonalBook(req)).join() === sheets.join(), `${label}: not repeatable`);
      for (const page of book.pages) {
        if (page.kind === 'name-path') {
          const routes = routesToLastRow(page.route);
          assert(routes.length === 1 && routes[0] === page.route.path.join(','), `${label}: name path has ${routes.length} routes`);
        }
        if (page.kind === 'letter-hunt') {
          assert(page.hunt.cells.every((c) => c.hit === page.hunt.letters.includes(c.letter)), `${label}: letter hunt key is wrong`);
          assert(page.hunt.letters.every((l) => page.hunt.cells.some((c) => c.letter === l)), `${label}: a name letter is missing`);
        }
        if (page.kind === 'shadow') {
          assert(new Set(page.puzzle.pairs.map((p) => p.shapeId)).size === 5, `${label}: shadow page needs 5 shapes`);
          assert(page.puzzle.pairs.every((p) => p.shapeId in BOOK_SHAPE_WORDS), `${label}: unapproved shape in shadows`);
        }
      }
    });
  }
}

for (const includeAnswers of [true, false]) {
  const req = normalizeBookRequest({ ...base, nameEn: 'Sara', nameFa: 'سارا', language: 'both', interests: ['ocean'], includeAnswers })!;
  const book = buildPersonalBook(req);
  assert(book.pages.some((p) => p.kind === 'answers') === includeAnswers, `answers switch ignored (${includeAnswers})`);
  assert(renderPersonalBookSheets(book).length === BOOK_PAGE_COUNT, 'answers switch changed the page count');
}

const ok = { ...base, nameEn: 'Sara', nameFa: 'سارا', language: 'both', interests: ['space'] };
assert(normalizeBookRequest(ok) !== null, 'valid request rejected');
assert(normalizeBookRequest({ ...ok, nameFa: 'Sara' }) === null, 'Latin text accepted as Persian name');
assert(normalizeBookRequest({ ...ok, interests: ['nope'] }) === null, 'unknown interest accepted');
assert(normalizeBookRequest(null) === null, 'null accepted');
const nasty = normalizeBookRequest({ ...ok, nameEn: '<b>Sara</b>', dedication: '<script>x</script>', age: 99 })!;
assert(!/[<>]/.test(nasty.nameEn) && nasty.age === 7, 'name or age not cleaned');
assert(!renderPersonalBookSheets(buildPersonalBook(nasty)).join().includes('<script'), 'dedication not escaped');

console.log(`${books} books checked`);
if (failures) {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
console.log('ALL PERSONAL BOOK CHECKS PASSED!');
