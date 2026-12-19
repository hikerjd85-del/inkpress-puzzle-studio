import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import puppeteer from 'puppeteer-core';
import { generatePuzzle, generateBookletBatch } from '../src/lib/engines/generatePuzzle';
import type { ExportPdfRequest } from '../src/lib/types';

const BASE_URL = 'http://127.0.0.1:3000';
const SCRATCH = '/Users/alireza/.gemini/antigravity/brain/dc80419a-ba59-408f-aab2-c6ac544088d6/scratch';
fs.mkdirSync(SCRATCH, { recursive: true });

async function testPdf(name: string, payload: ExportPdfRequest, expectedPages: number) {
  const res = await fetch(`${BASE_URL}/api/export-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`${name}: HTTP ${res.status} — ${await res.text()}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const header = buf.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    throw new Error(`${name}: Invalid PDF header "${header}"`);
  }
  const pdf = await PDFDocument.load(buf);
  const pageCount = pdf.getPageCount();
  const { width, height } = pdf.getPage(0).getSize();
  // US Letter = 612 x 792 pt
  const outPath = path.join(SCRATCH, `${name}.pdf`);
  fs.writeFileSync(outPath, buf);
  console.log(
    `OK PDF ${name}: ${pageCount} pages (expected ${expectedPages}), size=${Math.round(width)}x${Math.round(height)}pt, bytes=${buf.length}`,
  );
  if (pageCount !== expectedPages) {
    throw new Error(`${name}: Expected ${expectedPages} pages, got ${pageCount}`);
  }
  if (Math.abs(width - 612) > 2 || Math.abs(height - 792) > 2) {
    throw new Error(`${name}: Expected US Letter 612x792pt, got ${width}x${height}pt`);
  }
}

async function main() {
  // 1. Test Single English Crossword
  const enCw = generatePuzzle({
    type: 'crossword',
    lang: 'en',
    ageGroup: 'adults',
    seed: 1001,
    usePersianDigits: false,
    themeId: 'world-travel',
    gridSize: 13,
    clueScale: 'large',
  });
  await testPdf('en-crossword', { mode: 'single', puzzle: enCw, filename: 'en-crossword' }, 2);

  // 2. Test Single Persian Crossword
  const faCw = generatePuzzle({
    type: 'crossword',
    lang: 'fa',
    ageGroup: 'adults',
    seed: 1002,
    usePersianDigits: true,
    themeId: 'adabiat-farhang',
    gridSize: 13,
    clueScale: 'large',
  });
  await testPdf('fa-crossword', { mode: 'single', puzzle: faCw, filename: 'fa-crossword' }, 2);

  // 3. Test Single Kids Maze
  const kidsMaze = generatePuzzle({
    type: 'maze',
    lang: 'fa',
    ageGroup: 'kids',
    seed: 1003,
    usePersianDigits: true,
    kidsMazeDifficulty: 'medium',
    iconPairId: 'bunny-carrot',
  });
  await testPdf('fa-kids-maze', { mode: 'single', puzzle: kidsMaze, filename: 'fa-kids-maze' }, 2);

  // 4. Test Single Kids Dot-to-Dot
  const kidsDot = generatePuzzle({
    type: 'dot-to-dot',
    lang: 'fa',
    ageGroup: 'kids',
    seed: 1004,
    usePersianDigits: true,
    shapeId: 'kids-penguin',
  });
  await testPdf('fa-kids-dot', { mode: 'single', puzzle: kidsDot, filename: 'fa-kids-dot' }, 2);

  // 5. Test Adult Mystery Reveal Constellation PDF (Azadi Tower, skip-by-2!)
  const adultExtreme = generatePuzzle({
    type: 'dot-to-dot',
    lang: 'fa',
    ageGroup: 'adults',
    seed: 1005,
    usePersianDigits: true,
    shapeId: 'adults-azadi',
    numberingStyle: 'skip2',
  });
  await testPdf('fa-adult-azadi-mystery', { mode: 'single', puzzle: adultExtreme, filename: 'fa-adult-azadi-mystery' }, 2);

  // 6. Test Adult Circular Maze + Adult Owl Dot-to-Dot inside Duplex Booklet (6 puzzles + cover + inside cover = 14 pages!)
  const batch = generateBookletBatch({
    lang: 'en',
    ageGroup: 'adults',
    usePersianDigits: false,
    crosswordCount: 2,
    mazeCount: 2,
    dotToDotCount: 2,
    seed: 2026,
    shuffle: false,
  });
  await testPdf(
    'en-adults-booklet-duplex',
    {
      mode: 'booklet',
      puzzles: batch,
      booklet: {
        includeCover: true,
        coverTitle: 'Large Print Puzzle Collection',
        coverSubtitle: 'Crosswords, geometric mazes, and detailed dot-to-dot plates',
        layoutMode: 'duplex',
        lang: 'en',
        ageGroup: 'adults',
        usePersianDigits: false,
      },
      filename: 'en-adults-booklet-duplex',
    },
    14,
  );

  // 6. Visual screenshot verification of live Studio UI across EN, FA RTL, Kids, Booklet, and Mobile
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
    await page.goto(BASE_URL, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 400));

    // Screenshot 1: Desktop EN Adult Crossword Front
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-crossword-front.png') });

    // Click Back: Solution
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Back: Solution'));
      btn?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-crossword-back.png') });

    // Switch to Adult Circular Maze
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Maze')?.click();
    });
    await new Promise((r) => setTimeout(r, 200));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Circular')?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Back: Solution'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-circular-maze-sol.png') });

    // Switch to Adult Dot-to-Dot Front + Back Coloring
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Dot-to-Dot')?.click();
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Front: Puzzle'))?.click();
    });
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-dot-owl-front.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Back: Coloring Page'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-dot-owl-back.png') });

    // Capture Adult Visual Plate Gallery (EN)
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('All Plates'))?.click();
    });
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-adult-gallery.png') });

    // Select Monarch Butterfly (Mystery Constellation Front & Back)
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Monarch Butterfly'))?.click();
    });
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-adult-monarch-extreme.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Back: Coloring Page'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-adult-monarch-back.png') });

    // Click Surprise Mystery (Spoiler-Free)
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Surprise Mystery'))?.click();
    });
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-mystery-surprise.png') });

    // Select Persian Boteh Paisley Coloring Back
    await page.evaluate(() => {
      const selects = [...document.querySelectorAll('select')] as HTMLSelectElement[];
      const shapeSel = selects[selects.length - 1];
      if (shapeSel) {
        shapeSel.value = 'adults-boteh';
        shapeSel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-adult-boteh-back.png') });

    // Switch to Persian RTL + Adult Dot-to-Dot Gallery + Azadi Tower Extreme Skip-by-2
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'فارسی')?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('همه طرح‌ها'))?.click();
    });
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-adult-gallery.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('برج آزادی تهران'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'دوتا دوتا')?.click();
    });
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-adult-azadi-front.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('پشت صفحه: رنگ‌آمیزی'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-adult-azadi-back.png') });

    // Reset back to EN before Booklet & Crossword checks
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'EN')?.click();
    });
    await new Promise((r) => setTimeout(r, 250));

    // Switch to Booklet Builder & generate random booklet
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Booklet Builder'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Generate Random Booklet'))?.click();
    });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-en-booklet.png') });

    // Switch to Persian RTL + Single Studio + Crossword
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'فارسی')?.click();
    });
    await new Promise((r) => setTimeout(r, 200));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('ساخت تکی'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'کراس‌ورد')?.click();
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('روی صفحه'))?.click();
    });
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-crossword-front.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('پشت صفحه'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-crossword-back.png') });

    // Switch to Kids 4-5 FA Maze + Dot-to-Dot
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('کودک'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('روی صفحه'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-kids-maze.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'نقطه‌به‌نقطه')?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-kids-dot-front.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('رنگ‌آمیزی'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-kids-dot-back.png') });

    // Also capture Kids Heart (simple 8-14 dots) and Kids Puppy
    await page.evaluate(() => {
      const selects = [...document.querySelectorAll('select')] as HTMLSelectElement[];
      const sel = selects[selects.length - 1];
      if (sel) {
        sel.value = 'kids-heart';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('روی صفحه'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-kids-heart-front.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('رنگ‌آمیزی'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-kids-heart-back.png') });

    await page.evaluate(() => {
      const selects = [...document.querySelectorAll('select')] as HTMLSelectElement[];
      const sel = selects[selects.length - 1];
      if (sel) {
        sel.value = 'kids-puppy';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-kids-puppy-back.png') });

    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('روی صفحه'))?.click();
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('خیلی ساده'))?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-fa-kids-puppy-simple.png') });

    // Mobile 390x844 screenshot
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    await page.evaluate(() => {
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'EN')?.click();
    });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: path.join(SCRATCH, 'ui-mobile.png') });
  } finally {
    await browser.close();
  }

  console.log('\nALL PDF & SCREENSHOT CHECKS COMPLETED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
