import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import type { ExportPdfRequest } from '@/lib/types';
import { getEmbeddedFontFaceCss } from '@/lib/pdf/fonts';
import {
  buildBookletSheets,
  buildStandalonePrintDocument,
  renderPuzzleSheetHtml,
} from '@/lib/render/letterPageHtml';
import { buildPersonalBook, normalizeBookRequest } from '@/lib/engines/personalBook';
import { renderPersonalBookSheets } from '@/lib/render/personalBookHtml';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function findLocalChromeExecutable(): string | null {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].filter(Boolean) as string[];

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function safePdfFilename(raw: string | undefined, fallback: string): string {
  const base = (raw || fallback)
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const name = base || fallback;
  return name.endsWith('.pdf') ? name : `${name}.pdf`;
}

export async function POST(req: NextRequest) {
  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;

  try {
    const body = (await req.json()) as ExportPdfRequest;
    const fontCss = getEmbeddedFontFaceCss();

    let sheets: string[] = [];
    let title = 'InkPress Puzzle';
    let filename = 'puzzle.pdf';

    if (body.mode === 'single' && body.puzzle) {
      sheets = [
        renderPuzzleSheetHtml(body.puzzle, 'front', 1),
        renderPuzzleSheetHtml(body.puzzle, 'back', 2),
      ];
      title = `InkPress - ${body.puzzle.id}`;
      filename = safePdfFilename(body.filename, body.puzzle.id);
    } else if (body.mode === 'booklet' && body.puzzles && body.puzzles.length > 0 && body.booklet) {
      sheets = buildBookletSheets(body.puzzles, body.booklet);
      title = body.booklet.coverTitle || 'InkPress Booklet';
      filename = safePdfFilename(body.filename, 'inkpress-booklet');
    } else if (body.mode === 'personal') {
      const request = normalizeBookRequest(body.personal);
      if (!request) {
        return NextResponse.json({ error: 'Invalid personal book details.' }, { status: 400 });
      }
      sheets = renderPersonalBookSheets(buildPersonalBook(request));
      title = request.nameEn || request.nameFa;
      filename = safePdfFilename(body.filename, 'my-book');
    } else {
      return NextResponse.json(
        { error: 'Invalid PDF export payload.' },
        { status: 400 },
      );
    }

    const html = buildStandalonePrintDocument(sheets, fontCss, title);
    const localChrome = findLocalChromeExecutable();

    if (localChrome) {
      browser = await puppeteer.launch({
        executablePath: localChrome,
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      });
    } else {
      // Serverless Linux runtime (e.g., Vercel Functions) using @sparticuz/chromium
      const chromium = (await import('@sparticuz/chromium')).default;
      const executablePath = await chromium.executablePath();
      browser = await puppeteer.launch({
        args: chromium.args,
        executablePath,
        headless: true,
      });
    }

    const page = await browser.newPage();
    await page.setViewport({ width: 816, height: 1056, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: 'load', timeout: 30000 });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    });

    const pdfBuffer = await page.pdf({
      format: 'Letter',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0in', right: '0in', bottom: '0in', left: '0in' },
    });

    const bytes = new Uint8Array(pdfBuffer);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(bytes.byteLength),
        'X-Page-Count': String(sheets.length),
      },
    });
  } catch (err) {
    console.error('PDF export failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'PDF generation failed' },
      { status: 500 },
    );
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
