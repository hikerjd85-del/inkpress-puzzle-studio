import type {
  AnyPuzzle,
  BookletOptions,
  CountColorPuzzle,
  CrosswordPuzzle,
  DotToDotPuzzle,
  Language,
  MazePuzzle,
  ShadowMatchingPuzzle,
  SpotDifferencePuzzle,
  TracingPuzzle,
} from '@/lib/types';
import { formatNumber } from '@/lib/engines/prng';
import { renderCrosswordSvg } from '@/lib/render/crosswordSvg';
import { getKidsPairLabels, renderMazeSvg } from '@/lib/render/mazeSvg';
import { renderDotToDotSvg } from '@/lib/render/dotToDotSvg';
import {
  renderCountColorSvg,
  renderShadowMatchingSvg,
  renderSpotDifferenceSvg,
  renderTracingSvg,
} from '@/lib/render/kidsActivitiesSvg';

export type BookletPageEntry =
  | { kind: 'cover'; pageNum: number }
  | { kind: 'inside-cover'; pageNum: number }
  | { kind: 'toc'; pageNum: number }
  | { kind: 'toc-back'; pageNum: number }
  | { kind: 'puzzle'; index: number; side: 'front' | 'back'; pageNum: number };

export function buildBookletPagePlan(
  puzzles: AnyPuzzle[],
  options: BookletOptions,
): BookletPageEntry[] {
  if (puzzles.length === 0) return [];
  const plan: BookletPageEntry[] = [];
  let pageNum = 1;

  if (options.includeCover) {
    plan.push({ kind: 'cover', pageNum: pageNum++ });
    if (options.layoutMode === 'duplex') {
      plan.push({ kind: 'inside-cover', pageNum: pageNum++ });
    }
  }

  if (options.includeToc !== false) {
    plan.push({ kind: 'toc', pageNum: pageNum++ });
    if (options.layoutMode === 'duplex') {
      // Keeps Puzzle 1 Front on an odd sheet front page!
      plan.push({ kind: 'toc-back', pageNum: pageNum++ });
    }
  }

  if (options.includeAnswers === false) {
    for (let i = 0; i < puzzles.length; i++) {
      plan.push({ kind: 'puzzle', index: i, side: 'front', pageNum: pageNum++ });
    }
  } else if (options.layoutMode === 'duplex') {
    for (let i = 0; i < puzzles.length; i++) {
      plan.push({ kind: 'puzzle', index: i, side: 'front', pageNum: pageNum++ });
      plan.push({ kind: 'puzzle', index: i, side: 'back', pageNum: pageNum++ });
    }
  } else {
    for (let i = 0; i < puzzles.length; i++) {
      plan.push({ kind: 'puzzle', index: i, side: 'front', pageNum: pageNum++ });
    }
    for (let i = 0; i < puzzles.length; i++) {
      plan.push({ kind: 'puzzle', index: i, side: 'back', pageNum: pageNum++ });
    }
  }

  if (options.dropFirstPage && plan.length > 1) {
    plan.shift();
    for (let i = 0; i < plan.length; i++) {
      plan[i].pageNum = i + 1;
    }
  }

  return plan;
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function baseFontFamily(lang: Language): string {
  return lang === 'fa'
    ? "'Vazirmatn', system-ui, sans-serif"
    : "'Plus Jakarta Sans', system-ui, sans-serif";
}

function renderSheetFooter(
  lang: Language,
  pageNum: number | undefined,
  usePersianDigits: boolean,
  leftNote: string,
  showPageNumbers = true,
): string {
  const numText =
    showPageNumbers && pageNum !== undefined ? formatNumber(pageNum, lang, usePersianDigits) : '';
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10pt;margin-top:auto;border-top:0.75pt solid #CBD5E1;font-size:9pt;color:#64748B;font-variant-numeric:tabular-nums;">
      <span>${esc(leftNote)}</span>
      <span style="font-weight:700;color:#334155;">${esc(numText)}</span>
    </div>
  `;
}

function renderCrosswordSheet(
  puzzle: CrosswordPuzzle,
  side: 'front' | 'back',
  pageNum?: number,
  showPageNumbers = true,
  hasBack = true,
): string {
  const { lang, usePersianDigits } = puzzle;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);
  const svg = renderCrosswordSvg(puzzle, side === 'back');

  if (side === 'front') {
    const totalClues = puzzle.across.length + puzzle.down.length;
    const isExtra = puzzle.clueScale === 'xlarge';
    let cluePt = isExtra ? 13.5 : 12;
    let lineH = isExtra ? 1.38 : 1.32;
    if (totalClues > 20) {
      cluePt = isExtra ? 11.2 : 10.5;
      lineH = 1.24;
    } else if (totalClues > 16) {
      cluePt = isExtra ? 12 : 11.2;
      lineH = 1.28;
    } else if (totalClues > 13) {
      cluePt = isExtra ? 12.8 : 11.8;
      lineH = 1.32;
    }

    const renderClueList = (items: CrosswordPuzzle['across']) =>
      items
        .map((item) => {
          const n = esc(formatNumber(item.number, lang, usePersianDigits));
          return `<div style="display:flex;align-items:baseline;gap:6pt;margin-bottom:${isExtra ? '5.5pt' : '4.5pt'};font-size:${cluePt}pt;line-height:${lineH};color:#111827;">
            <span style="font-weight:800;color:#1D4ED8;min-width:19pt;font-variant-numeric:tabular-nums;">${n}.</span>
            <span>${esc(item.clue)}</span>
          </div>`;
        })
        .join('');

    const acrossTitle = lang === 'fa' ? 'افقی' : 'Across';
    const downTitle = lang === 'fa' ? 'عمودی' : 'Down';
    const heading = lang === 'fa' ? `جدول کلمات متقاطع · ${puzzle.themeTitle}` : `${puzzle.themeTitle} Crossword`;
    const sub =
      lang === 'fa'
        ? `فونت درشت · ${formatNumber(puzzle.across.length + puzzle.down.length, lang, usePersianDigits)} کلمه${hasBack ? ' · پاسخ در پشت صفحه' : ''}`
        : `Large Print · ${puzzle.across.length + puzzle.down.length} words${hasBack ? ' · Answer key on reverse' : ''}`;

    return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.48in 0.52in 0.42in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
      <div style="display:flex;align-items:baseline;justify-content:space-between;padding-bottom:8pt;border-bottom:1.5pt solid #111827;margin-bottom:14pt;">
        <h1 style="margin:0;font-size:20pt;font-weight:800;letter-spacing:${lang === 'fa' ? '0' : '-0.02em'};color:#111827;">${esc(heading)}</h1>
        <span style="font-size:9.5pt;color:#475569;font-weight:600;white-space:nowrap;">${esc(sub)}</span>
      </div>

      <div style="width:100%;height:4.65in;display:flex;align-items:center;justify-content:center;margin-bottom:16pt;flex-shrink:0;">
        <div style="width:100%;height:100%;max-width:6.4in;display:flex;align-items:center;justify-content:center;">
          ${svg}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:22pt;flex:1;min-height:0;overflow:hidden;border-top:0.75pt solid #CBD5E1;padding-top:12pt;">
        <div>
          <h2 style="margin:0 0 8pt;font-size:${cluePt + 2}pt;font-weight:800;color:#111827;padding-bottom:3pt;border-bottom:1pt solid #E2E8F0;">${acrossTitle}</h2>
          ${renderClueList(puzzle.across)}
        </div>
        <div>
          <h2 style="margin:0 0 8pt;font-size:${cluePt + 2}pt;font-weight:800;color:#111827;padding-bottom:3pt;border-bottom:1pt solid #E2E8F0;">${downTitle}</h2>
          ${renderClueList(puzzle.down)}
        </div>
      </div>

      ${renderSheetFooter(lang, pageNum, usePersianDigits, lang === 'fa' ? 'استودیو پازل · جدول با فونت درشت' : 'InkPress Studio · Large Print Crossword', showPageNumbers)}
    </div>`;
  }

  // BACK: Answer Key
  const title = lang === 'fa' ? `پاسخنامه · ${puzzle.themeTitle}` : `Answer Key · ${puzzle.themeTitle}`;
  const acrossTitle = lang === 'fa' ? 'افقی' : 'Across';
  const downTitle = lang === 'fa' ? 'عمودی' : 'Down';
  const renderWordSummary = (items: CrosswordPuzzle['across']) =>
    items
      .map(
        (w) =>
          `<div style="display:inline-flex;gap:4pt;margin-${lang === 'fa' ? 'left' : 'right'}:12pt;margin-bottom:4pt;font-size:10.5pt;">
            <strong style="color:#1D4ED8;font-variant-numeric:tabular-nums;">${esc(formatNumber(w.number, lang, usePersianDigits))}.</strong>
            <span style="font-weight:700;color:#111827;">${esc(w.displayWord)}</span>
          </div>`,
      )
      .join('');

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.48in 0.52in 0.42in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
    <div style="display:flex;align-items:baseline;justify-content:space-between;padding-bottom:8pt;border-bottom:1.5pt solid #111827;margin-bottom:18pt;">
      <h1 style="margin:0;font-size:20pt;font-weight:800;letter-spacing:${lang === 'fa' ? '0' : '-0.02em'};color:#111827;">${esc(title)}</h1>
      <span style="font-size:10pt;color:#475569;font-weight:600;">${lang === 'fa' ? 'صفحه پشت جدول' : 'Solved Solution'}</span>
    </div>

    <div style="width:100%;height:6.6in;display:flex;align-items:center;justify-content:center;margin-bottom:20pt;flex-shrink:0;">
      <div style="width:100%;height:100%;max-width:7.1in;display:flex;align-items:center;justify-content:center;">
        ${svg}
      </div>
    </div>

    <div style="border-top:0.75pt solid #CBD5E1;padding-top:12pt;display:flex;flex-direction:column;gap:8pt;">
      <div>
        <div style="font-size:10.5pt;font-weight:800;color:#334155;margin-bottom:4pt;">${acrossTitle}</div>
        <div style="line-height:1.5;">${renderWordSummary(puzzle.across)}</div>
      </div>
      <div>
        <div style="font-size:10.5pt;font-weight:800;color:#334155;margin-bottom:4pt;">${downTitle}</div>
        <div style="line-height:1.5;">${renderWordSummary(puzzle.down)}</div>
      </div>
    </div>

    ${renderSheetFooter(lang, pageNum, usePersianDigits, lang === 'fa' ? 'استودیو پازل · پاسخنامه' : 'InkPress Studio · Crossword Answer Key', showPageNumbers)}
  </div>`;
}

function renderMazeSheet(
  puzzle: MazePuzzle,
  side: 'front' | 'back',
  pageNum?: number,
  showPageNumbers = true,
  hasBack = true,
): string {
  const { lang, usePersianDigits, ageGroup, geometry } = puzzle;
  const isKids = ageGroup === 'kids';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);
  const svg = renderMazeSvg(puzzle, side === 'back');

  const geoLabel =
    geometry === 'circle'
      ? lang === 'fa'
        ? 'ماز دایره‌ای'
        : 'Circular Maze'
      : geometry === 'hex'
        ? lang === 'fa'
          ? 'ماز شش‌ضلعی'
          : 'Hexagonal Maze'
        : lang === 'fa'
          ? 'ماز کلاسیک'
          : 'Classic Maze';

  const [startName, endName] = getKidsPairLabels(puzzle.iconPairId, lang);

  const heading =
    side === 'front'
      ? isKids
        ? lang === 'fa'
          ? `به ${startName} کمک کن به ${endName} برسه!`
          : `Help the ${startName} reach the ${endName}!`
        : `${geoLabel} · ${puzzle.difficultyLabel}`
      : lang === 'fa'
        ? isKids
          ? `راه حل ماز (${startName} به ${endName})`
          : `پاسخ ${geoLabel} · ${puzzle.difficultyLabel}`
        : isKids
          ? `Maze Solution (${startName} to ${endName})`
          : `${geoLabel} Solution · ${puzzle.difficultyLabel}`;

  const sub =
    side === 'front'
      ? isKids
        ? lang === 'fa'
          ? `سطح: ${puzzle.difficultyLabel} · مناسب ۴ تا ۵ سال`
          : `Level: ${puzzle.difficultyLabel} · Ages 4 to 5`
        : lang === 'fa'
          ? 'نقطه آبی شروع و حلقه سیاه مقصد است'
          : 'Start at the blue dot · Reach the target ring'
      : lang === 'fa'
        ? 'مسیر حل‌شده با خط آبی مشخص شده است'
        : 'Follow the highlighted blue solution path';

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.52in 0.52in 0.44in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
    <div style="text-align:center;padding-bottom:10pt;border-bottom:1.5pt solid #111827;margin-bottom:18pt;">
      <h1 style="margin:0 0 4pt;font-size:${isKids ? '22pt' : '20pt'};font-weight:800;letter-spacing:${lang === 'fa' ? '0' : '-0.02em'};color:#111827;">${esc(heading)}</h1>
      <div style="font-size:${isKids ? '11.5pt' : '10.5pt'};color:#475569;font-weight:500;">${esc(sub)}</div>
    </div>

    <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:6pt 0;">
      <div style="width:7.2in;height:7.2in;max-width:100%;max-height:100%;display:flex;align-items:center;justify-content:center;">
        ${svg}
      </div>
    </div>

    ${renderSheetFooter(
      lang,
      pageNum,
      usePersianDigits,
      side === 'front'
        ? lang === 'fa'
          ? hasBack ? 'استودیو پازل · پاسخ در پشت صفحه' : 'استودیو پازل · ماز'
          : hasBack ? 'InkPress Studio · Solution on reverse' : 'InkPress Studio · Maze'
        : lang === 'fa'
          ? 'استودیو پازل · پاسخنامه ماز'
          : 'InkPress Studio · Maze Answer Key',
      showPageNumbers,
    )}
  </div>`;
}

function renderDotToDotSheet(
  puzzle: DotToDotPuzzle,
  side: 'front' | 'back',
  pageNum?: number,
  showPageNumbers = true,
  hasBack = true,
): string {
  const { lang, usePersianDigits, ageGroup } = puzzle;
  const isKids = ageGroup === 'kids';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);
  const svg = renderDotToDotSvg(puzzle, side === 'back');
  const title = lang === 'fa' ? puzzle.titleFa : puzzle.titleEn;
  const dotCountStr = formatNumber(puzzle.totalDots, lang, usePersianDigits);

  const numbering = puzzle.numberingStyle || 'sequential';
  const maxLabelStr = formatNumber(
    numbering === 'skip2' ? puzzle.totalDots * 2 : puzzle.totalDots,
    lang,
    usePersianDigits,
  );
  const oneStr = formatNumber(1, lang, usePersianDigits);
  const twoStr = formatNumber(2, lang, usePersianDigits);

  const heading =
    side === 'front'
      ? isKids
        ? lang === 'fa'
          ? 'نقطه‌ها را به ترتیب به هم وصل کن!'
          : 'Connect the Dots in Order!'
        : lang === 'fa'
          ? `معمای نقطه‌به‌نقطه · ${dotCountStr} نقطه`
          : `Mystery Dot-to-Dot · ${dotCountStr} Dots`
      : isKids
        ? lang === 'fa'
          ? `آفرین! حالا «${title}» را رنگ کن`
          : `Color Your ${title}!`
        : lang === 'fa'
          ? `طرح کامل · ${title}`
          : `Completed Art · ${title}`;

  let adultFrontSub =
    lang === 'fa'
      ? `از حلقه آبی شروع کن · هر حلقه آبی شروع خط جدید است${hasBack ? ' · طرح کامل پشت صفحه' : ''}`
      : `Connect from the blue ring · Each blue ring starts a new line${hasBack ? ' · Reveal on reverse' : ''}`;
  if (numbering === 'skip2') {
    adultFrontSub =
      lang === 'fa'
        ? `دوتا دوتا (${twoStr} تا ${maxLabelStr}) · هر حلقه آبی شروع خط جدید است`
        : `Count by 2s (${twoStr} → ${maxLabelStr}) · Each blue ring starts a new line`;
  } else if (numbering === 'reverse') {
    adultFrontSub =
      lang === 'fa'
        ? `معکوس (${maxLabelStr} تا ${oneStr}) · هر حلقه آبی شروع خط جدید است`
        : `Count down (${maxLabelStr} → ${oneStr}) · Each blue ring starts a new line`;
  }

  const sub =
    side === 'front'
      ? isKids
        ? lang === 'fa'
          ? `از ${oneStr} تا ${dotCountStr}${hasBack ? ' · شکل کامل برای رنگ‌آمیزی پشت صفحه است' : ' را به ترتیب وصل کن'}`
          : `Count from 1 to ${dotCountStr}${hasBack ? ' · Coloring page on the reverse' : ' and connect the dots'}`
        : adultFrontSub
      : isKids
        ? lang === 'fa'
          ? 'مداد رنگی یا ماژیک بردار و نقاشی را زنده کن'
          : 'Grab crayons or colored pencils and bring your drawing to life'
        : lang === 'fa'
          ? 'صفحه آماده رنگ‌آمیزی و الگوی کامل'
          : 'Finished reference and coloring page';

  if (isKids) {
    const smallStar = (color: string) =>
      `<svg viewBox="0 0 24 24" style="width:18pt;height:18pt;flex-shrink:0;" aria-hidden="true"><polygon points="12,1.5 15.1,8 22.2,8.9 17,13.9 18.3,21 12,17.5 5.7,21 7,13.9 1.8,8.9 8.9,8" fill="${color}" stroke="#1D4ED8" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    const nameLine = lang === 'fa' ? 'نام: _________________' : 'Name: _________________';
    const ageTag = lang === 'fa' ? 'ویژه کودکان ۴ تا ۵ سال' : 'Ages 4–5';

    return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.42in 0.44in 0.36in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
      <div style="flex:1;min-height:0;border:2.5pt dashed #93C5FD;border-radius:18pt;padding:0.28in 0.34in 0.24in;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;">
        ${
          side === 'front'
            ? `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10pt;font-size:11pt;font-weight:700;color:#334155;">
                <span>${esc(nameLine)}</span>
                <span style="color:#1D4ED8;">${esc(ageTag)}</span>
              </div>`
            : `<div style="text-align:center;margin-bottom:6pt;font-size:10.5pt;font-weight:700;color:#1D4ED8;">${esc(ageTag)}</div>`
        }

        <div style="display:flex;align-items:center;justify-content:center;gap:12pt;padding-bottom:8pt;border-bottom:1.5pt dashed #CBD5E1;margin-bottom:10pt;">
          ${smallStar('#DBEAFE')}
          <div style="text-align:center;">
            <h1 style="margin:0 0 3pt;font-size:23pt;font-weight:800;letter-spacing:${lang === 'fa' ? '0' : '-0.02em'};color:#111827;">${esc(heading)}</h1>
            <div style="font-size:11.5pt;color:#475569;font-weight:500;">${esc(sub)}</div>
          </div>
          ${smallStar('#DBEAFE')}
        </div>

        <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:2pt 0;">
          <div style="width:6.85in;height:6.85in;max-width:100%;max-height:100%;display:flex;align-items:center;justify-content:center;">
            ${svg}
          </div>
        </div>

        ${renderSheetFooter(
          lang,
          pageNum,
          usePersianDigits,
          side === 'front'
            ? lang === 'fa'
              ? `استودیو پازل · کودک ۴–۵ سال · ${dotCountStr} نقطه`
              : `InkPress Studio · Ages 4–5 · ${dotCountStr} dots`
            : lang === 'fa'
              ? `استودیو پازل · صفحه رنگ‌آمیزی (${title})`
              : `InkPress Studio · Coloring Page (${title})`,
          showPageNumbers,
        )}
      </div>
    </div>`;
  }

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.34in 0.36in 0.30in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
    <div style="text-align:center;padding-bottom:6pt;border-bottom:1.25pt solid #111827;margin-bottom:8pt;">
      <h1 style="margin:0 0 2pt;font-size:17.5pt;font-weight:800;letter-spacing:${lang === 'fa' ? '0' : '-0.02em'};color:#111827;">${esc(heading)}</h1>
      <div style="font-size:9.8pt;color:#475569;font-weight:500;">${esc(sub)}</div>
    </div>

    <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0;">
      <div style="width:7.78in;height:9.25in;max-width:100%;max-height:100%;display:flex;align-items:center;justify-content:center;">
        ${svg}
      </div>
    </div>

    ${renderSheetFooter(
      lang,
      pageNum,
      usePersianDigits,
      side === 'front'
        ? lang === 'fa'
          ? `استودیو پازل · ${dotCountStr} نقطه`
          : `InkPress Studio · ${dotCountStr} dots`
        : lang === 'fa'
          ? `استودیو پازل · صفحه رنگ‌آمیزی (${title})`
          : `InkPress Studio · Coloring Page (${title})`,
      showPageNumbers,
    )}
  </div>`;
}

function getBriefPuzzleLabel(p: AnyPuzzle, lang: Language): { title: string; meta: string } {
  if (p.kind === 'crossword') {
    const words = p.across.length + p.down.length;
    return {
      title: lang === 'fa' ? `کراس‌ورد · ${p.themeTitle}` : `${p.themeTitle} Crossword`,
      meta: lang === 'fa' ? `${formatNumber(words, lang, p.usePersianDigits)} کلمه` : `${words} words`,
    };
  }
  if (p.kind === 'maze') {
    const geo =
      p.geometry === 'circle'
        ? lang === 'fa' ? 'دایره‌ای' : 'Circular'
        : p.geometry === 'hex'
          ? lang === 'fa' ? 'شش‌ضلعی' : 'Hexagonal'
          : lang === 'fa' ? 'کلاسیک' : 'Classic';
    return {
      title: lang === 'fa' ? `ماز ${geo}` : `${geo} Maze`,
      meta: p.difficultyLabel,
    };
  }
  if (p.kind === 'dot-to-dot') {
    return {
      title: lang === 'fa' ? `نقطه‌به‌نقطه · ${p.titleFa}` : `Dot-to-Dot · ${p.titleEn}`,
      meta: lang === 'fa' ? `${formatNumber(p.totalDots, lang, p.usePersianDigits)} نقطه` : `${p.totalDots} dots`,
    };
  }
  if (p.kind === 'tracing') {
    return {
      title: lang === 'fa' ? `تمرین نوشتن · ${p.titleFa}` : `Tracing · ${p.titleEn}`,
      meta:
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
      meta: lang === 'fa' ? '۵ تصویر' : '5 pairs',
    };
  }
  if (p.kind === 'spot-difference') {
    return {
      title: lang === 'fa' ? `تفاوت‌ها · ${p.titleFa}` : `Spot the Difference · ${p.titleEn}`,
      meta: lang === 'fa' ? `${formatNumber(p.diffCount, lang, p.usePersianDigits)} تفاوت` : `${p.diffCount} diffs`,
    };
  }
  return {
    title:
      p.activityMode === 'cut-paste'
        ? lang === 'fa' ? 'برش و چسباندن الگو' : 'Cut & Paste Patterns'
        : lang === 'fa' ? 'شمارش و رنگ‌آمیزی' : 'Count & Color',
    meta: lang === 'fa' ? '۴ ردیف' : '4 rows',
  };
}

function renderKidsActivitySheet(
  puzzle: TracingPuzzle | ShadowMatchingPuzzle | SpotDifferencePuzzle | CountColorPuzzle,
  side: 'front' | 'back',
  pageNum?: number,
  showPageNumbers = true,
  hasBack = true,
): string {
  const { lang, usePersianDigits } = puzzle;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);
  const smallStar = (color: string) =>
    `<svg viewBox="0 0 24 24" style="width:18pt;height:18pt;flex-shrink:0;" aria-hidden="true"><polygon points="12,1.5 15.1,8 22.2,8.9 17,13.9 18.3,21 12,17.5 5.7,21 7,13.9 1.8,8.9 8.9,8" fill="${color}" stroke="#1D4ED8" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const nameLine = lang === 'fa' ? 'نام: _________________' : 'Name: _________________';
  const ageTag = lang === 'fa' ? 'ویژه کودکان ۴ تا ۵ سال' : 'Ages 4–5';

  let heading = '';
  let sub = '';
  let svg = '';
  let footerNote = '';

  if (puzzle.kind === 'tracing') {
    svg = renderTracingSvg(puzzle, side);
    heading =
      side === 'front'
        ? lang === 'fa' ? `روی خط‌چین بکش · ${puzzle.titleFa}` : `Trace Along the Lines · ${puzzle.titleEn}`
        : lang === 'fa' ? 'صفحه تمرین آزاد!' : 'Free Practice Page!';
    sub =
      side === 'front'
        ? lang === 'fa'
          ? `از نقطه آبی شروع کن${hasBack ? ' · صفحه تمرین پشت برگ است' : ''}`
          : `Start at the blue dot${hasBack ? ' · Extra practice rows on reverse' : ''}`
        : lang === 'fa' ? 'خودت روی خط‌چین‌ها بنویس و ستاره‌ها را رنگ کن' : 'Try writing on your own and color a star for each row';
    footerNote = lang === 'fa' ? 'استودیو پازل · تمرین دست‌ورزی' : 'InkPress Studio · Tracing Sheet';
  } else if (puzzle.kind === 'shadow-matching') {
    svg = renderShadowMatchingSvg(puzzle, side);
    heading =
      side === 'front'
        ? lang === 'fa' ? 'هر شکل را به سایه خودش وصل کن!' : 'Match Each Shape to Its Shadow!'
        : lang === 'fa' ? 'پاسخ تطبیق سایه‌ها' : 'Shadow Matching Answer Key';
    sub =
      side === 'front'
        ? lang === 'fa' ? `از نقطه آبی خط بکش${hasBack ? ' · پاسخ پشت صفحه است' : ''}` : 'Draw a line from each blue dot to its matching shadow'
        : lang === 'fa' ? 'هر رنگ و عدد جفت درست را نشان می‌دهد' : 'Follow the colored lines and numbers to check your matches';
    footerNote = lang === 'fa' ? 'استودیو پازل · تطبیق سایه' : 'InkPress Studio · Shadow Matching';
  } else if (puzzle.kind === 'spot-difference') {
    svg = renderSpotDifferenceSvg(puzzle, side);
    const sceneName = lang === 'fa' ? puzzle.titleFa : puzzle.titleEn;
    const diffStr = formatNumber(puzzle.diffCount, lang, usePersianDigits);
    heading =
      side === 'front'
        ? lang === 'fa' ? `${diffStr} تفاوت پیدا کن! (${sceneName})` : `Find ${diffStr} Differences! (${sceneName})`
        : lang === 'fa' ? `پاسخ تفاوت‌ها · ${sceneName}` : `Spot the Difference Key · ${sceneName}`;
    sub =
      side === 'front'
        ? lang === 'fa' ? 'تصویر الف و ب را مقایسه کن و دور تفاوت‌ها خط بکش' : 'Compare Picture A and B · Circle the differences in B'
        : lang === 'fa' ? 'هر ۵ تفاوت با دایره قرمز مشخص شده‌اند' : 'All 5 differences are circled in red on Picture B';
    footerNote = lang === 'fa' ? 'استودیو پازل · تفاوت‌ها' : 'InkPress Studio · Spot the Difference';
  } else {
    svg = renderCountColorSvg(puzzle, side);
    const isCut = puzzle.activityMode === 'cut-paste';
    heading =
      side === 'front'
        ? isCut
          ? lang === 'fa' ? 'الگو را کامل کن: ببر و بچسبان!' : 'Cut & Paste the Missing Pattern!'
          : lang === 'fa' ? 'بشمار، رنگ کن و عدد را بنویس!' : 'Count, Color & Write the Number!'
        : isCut
          ? lang === 'fa' ? 'پاسخ الگوهای کامل‌شده' : 'Completed Pattern Key'
          : lang === 'fa' ? 'پاسخ شمارش و رنگ‌آمیزی' : 'Count & Color Answer Key';
    sub =
      side === 'front'
        ? isCut
          ? lang === 'fa' ? 'پیشنهاد والدین: این برگه را یک‌رو چاپ کنید' : 'Parent tip: Print single-sided when cutting tiles out'
          : lang === 'fa' ? 'شکل‌ها را رنگ کن و تعداد را در کادر آبی بنویس' : 'Color each group and write the total in the dashed box'
        : isCut
          ? lang === 'fa' ? 'شکل درست هر ردیف در کادر آبی نشان داده شده است' : 'Each missing piece is shown in the blue box'
          : lang === 'fa' ? 'اعداد ردیف‌ها برای بررسی پاسخ‌ها' : 'Check each count using the numbers shown';
    footerNote = isCut
      ? lang === 'fa' ? 'استودیو پازل · برش و چسباندن' : 'InkPress Studio · Cut & Paste'
      : lang === 'fa' ? 'استودیو پازل · شمارش و رنگ‌آمیزی' : 'InkPress Studio · Count & Color';
  }

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.42in 0.44in 0.36in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
    <div style="flex:1;min-height:0;border:2.5pt dashed #93C5FD;border-radius:18pt;padding:0.26in 0.32in 0.22in;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;">
      ${
        side === 'front'
          ? `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8pt;font-size:11pt;font-weight:700;color:#334155;">
              <span>${esc(nameLine)}</span>
              <span style="color:#1D4ED8;">${esc(ageTag)}</span>
            </div>`
          : `<div style="text-align:center;margin-bottom:6pt;font-size:10.5pt;font-weight:700;color:#1D4ED8;">${esc(ageTag)}</div>`
      }

      <div style="display:flex;align-items:center;justify-content:center;gap:12pt;padding-bottom:8pt;border-bottom:1.5pt dashed #CBD5E1;margin-bottom:10pt;">
        ${smallStar('#DBEAFE')}
        <div style="text-align:center;">
          <h1 style="margin:0 0 3pt;font-size:20.5pt;font-weight:800;letter-spacing:${lang === 'fa' ? '0' : '-0.02em'};color:#111827;">${esc(heading)}</h1>
          <div style="font-size:10.8pt;color:#475569;font-weight:500;">${esc(sub)}</div>
        </div>
        ${smallStar('#DBEAFE')}
      </div>

      <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:2pt 0;">
        <div style="width:6.85in;height:7.88in;max-width:100%;max-height:100%;display:flex;align-items:center;justify-content:center;">
          ${svg}
        </div>
      </div>

      ${renderSheetFooter(lang, pageNum, usePersianDigits, footerNote, showPageNumbers)}
    </div>
  </div>`;
}

export function renderPuzzleSheetHtml(
  puzzle: AnyPuzzle,
  side: 'front' | 'back',
  pageNum?: number,
  showPageNumbers = true,
  hasBack = true,
): string {
  if (puzzle.kind === 'crossword') {
    return renderCrosswordSheet(puzzle, side, pageNum, showPageNumbers, hasBack);
  }
  if (puzzle.kind === 'maze') {
    return renderMazeSheet(puzzle, side, pageNum, showPageNumbers, hasBack);
  }
  if (puzzle.kind === 'dot-to-dot') {
    return renderDotToDotSheet(puzzle, side, pageNum, showPageNumbers, hasBack);
  }
  return renderKidsActivitySheet(puzzle, side, pageNum, showPageNumbers, hasBack);
}

export function renderCoverSheetHtml(options: BookletOptions, puzzleCount: number): string {
  const { lang, ageGroup, coverTitle, coverSubtitle, usePersianDigits } = options;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);
  const ageLabel =
    ageGroup === 'kids'
      ? lang === 'fa'
        ? 'ویژه کودکان ۴ تا ۵ سال'
        : 'Ages 4 to 5 Activity Edition'
      : lang === 'fa'
        ? 'ویژه بزرگسالان +۳۰ سال · چاپ درشت'
        : 'Adults 30+ Large Print Edition';

  const countText =
    lang === 'fa'
      ? `${formatNumber(puzzleCount, lang, usePersianDigits)} پازل متنوع${options.includeAnswers === false ? '' : ' با پاسخنامه و صفحه رنگ‌آمیزی'}`
      : `${puzzleCount} Curated Puzzles${options.includeAnswers === false ? '' : ' · Front & Back Home Print'}`;

  // Clean geometric vector emblem for editorial cover
  const emblem = `<svg viewBox="0 0 360 360" style="width:2.7in;height:2.7in;display:block;margin:0 auto;">
    <circle cx="180" cy="180" r="158" fill="none" stroke="#111827" stroke-width="2"/>
    <circle cx="180" cy="180" r="142" fill="none" stroke="#CBD5E1" stroke-width="1.2"/>
    <polygon points="180,44 214,132 308,132 232,190 262,282 180,226 98,282 128,190 52,132 146,132" fill="none" stroke="#1D4ED8" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="132" y="132" width="96" height="96" fill="#FFFFFF" stroke="#111827" stroke-width="2"/>
    <line x1="164" y1="132" x2="164" y2="228" stroke="#111827" stroke-width="1.4"/>
    <line x1="196" y1="132" x2="196" y2="228" stroke="#111827" stroke-width="1.4"/>
    <line x1="132" y1="164" x2="228" y2="164" stroke="#111827" stroke-width="1.4"/>
    <line x1="132" y1="196" x2="228" y2="196" stroke="#111827" stroke-width="1.4"/>
    <rect x="164" y="164" width="32" height="32" fill="#1D4ED8"/>
    <circle cx="180" cy="22" r="5" fill="#111827"/>
    <circle cx="180" cy="338" r="5" fill="#111827"/>
    <circle cx="22" cy="180" r="5" fill="#111827"/>
    <circle cx="338" cy="180" r="5" fill="#111827"/>
  </svg>`;

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.75in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;align-items:center;justify-content:space-between;overflow:hidden;">
    <div style="width:100%;height:100%;border:2pt solid #111827;padding:0.65in 0.55in;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;">
      <div style="font-size:11.5pt;font-weight:700;letter-spacing:${lang === 'fa' ? '0' : '0.08em'};color:#1D4ED8;text-transform:${lang === 'fa' ? 'none' : 'uppercase'};">
        ${esc(ageLabel)}
      </div>

      <div style="width:100%;">
        <h1 style="margin:0 0 14pt;font-size:${lang === 'fa' ? '36pt' : '38pt'};font-weight:800;line-height:1.15;letter-spacing:${lang === 'fa' ? '0' : '-0.03em'};color:#111827;">
          ${esc(coverTitle)}
        </h1>
        <p style="margin:0 auto;max-width:5.4in;font-size:14pt;line-height:1.5;color:#475569;font-weight:500;">
          ${esc(coverSubtitle)}
        </p>
        ${
          options.coverDedication?.trim()
            ? `<div style="margin:18pt auto 0;max-width:5.0in;font-size:12.5pt;font-style:${lang === 'fa' ? 'normal' : 'italic'};font-weight:600;color:#1D4ED8;padding:8pt 16pt;border-top:0.75pt solid #CBD5E1;border-bottom:0.75pt solid #CBD5E1;">${esc(options.coverDedication.trim())}</div>`
            : ''
        }
      </div>

      ${emblem}

      <div style="width:100%;border-top:1pt solid #CBD5E1;padding-top:16pt;">
        <div style="font-size:12pt;font-weight:700;color:#111827;margin-bottom:4pt;">${esc(countText)}</div>
        <div style="font-size:10pt;color:#64748B;">${lang === 'fa' ? 'چاپ خانگی در قطع Letter (۸.۵ × ۱۱ اینچ)' : 'US Letter (8.5 × 11 in) · Ready for Home Duplex Printing'}</div>
      </div>
    </div>
  </div>`;
}

export function renderInsideCoverSheetHtml(options: BookletOptions): string {
  const { lang } = options;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);

  const label =
    lang === 'fa' ? 'این دفترچه پازل متعلق به:' : 'This Puzzle Book Belongs To';
  const hasAnswers = options.includeAnswers !== false;
  const tipTitle =
    lang === 'fa' ? (hasAnswers ? 'راهنمای چاپ دوطرفه خانگی' : 'راهنمای چاپ خانگی') : 'Home Printing Note';
  const tipText = !hasAnswers
    ? lang === 'fa'
      ? 'روی کاغذ US Letter چاپ کنید. این دفترچه پاسخنامه ندارد.'
      : 'Print on US Letter paper. This booklet has no answer pages.'
    : lang === 'fa'
      ? 'در تنظیمات پرینتر گزینه Double-Sided (Flip on Long Edge) را انتخاب کنید تا پاسخ هر جدول و ماز، و همچنین طرح کامل هر نقطه‌به‌نقطه دقیقاً در پشت همان صفحه چاپ شود.'
      : 'Print double-sided (Flip on Long Edge) on US Letter paper. Every puzzle sits on the front of its sheet, with its solution or coloring page directly on the back.';

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.9in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;overflow:hidden;">
    <div></div>

    <div style="width:100%;max-width:5.4in;">
      <div style="font-size:18pt;font-weight:700;color:#111827;margin-bottom:32pt;">${esc(label)}</div>
      <div style="border-bottom:1.5pt solid #111827;height:40pt;margin-bottom:16pt;"></div>
      <div style="font-size:11pt;color:#64748B;">${lang === 'fa' ? 'تاریخ شروع: _______________' : 'Date Started: _______________'}</div>
      ${
        options.coverDedication?.trim()
          ? `<div style="margin-top:34pt;padding:16pt 22pt;border:1pt dashed #93C5FD;border-radius:12pt;background:#F8FAFC;font-size:12.5pt;line-height:1.65;color:#1E3A8A;font-weight:600;">${esc(options.coverDedication.trim())}</div>`
          : ''
      }
    </div>

    <div style="width:100%;max-width:5.2in;border-top:0.75pt solid #CBD5E1;padding-top:14pt;font-size:10.5pt;line-height:1.6;color:#475569;">
      <div style="font-weight:700;color:#111827;margin-bottom:4pt;">${esc(tipTitle)}</div>
      <div>${esc(tipText)}</div>
    </div>
  </div>`;
}

export function buildStandalonePrintDocument(
  sheets: string[],
  fontFaceCss: string,
  title: string,
): string {
  const joined = sheets
    .map((html, idx) => {
      const isLast = idx === sheets.length - 1;
      return `<div class="print-page" style="${isLast ? '' : 'page-break-after:always;break-after:page;'}">${html}</div>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <style>
    ${fontFaceCss}
    @page {
      size: 8.5in 11in;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .print-page {
      width: 8.5in;
      height: 11in;
      overflow: hidden;
    }
  </style>
</head>
<body>
  ${joined}
</body>
</html>`;
}

export function renderTocSheetHtml(
  puzzles: AnyPuzzle[],
  options: BookletOptions,
  plan: BookletPageEntry[],
  pageNum?: number,
): string {
  const { lang, ageGroup, usePersianDigits } = options;
  const isKids = ageGroup === 'kids';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);
  const showPageNumbers = options.showPageNumbers !== false;
  const twoCol = puzzles.length > 14;

  const heading = lang === 'fa' ? 'فهرست و چک‌لیست پیشرفت' : 'Contents & Progress Checklist';
  const sub =
    lang === 'fa'
      ? isKids ? 'هر بازی را که تمام کردی یک ستاره رنگ کن!' : 'هر پازل را پس از حل تیک بزنید'
      : isKids ? 'Color or check off each star as you finish!' : 'Check off each puzzle as you complete it';

  const startPages = new Map<number, number>();
  for (const entry of plan) {
    if (entry.kind === 'puzzle' && entry.side === 'front' && !startPages.has(entry.index)) {
      startPages.set(entry.index, entry.pageNum);
    }
  }

  const rowsHtml = puzzles
    .map((p, idx) => {
      const info = getBriefPuzzleLabel(p, lang);
      const pg = startPages.get(idx);
      const pgStr = pg !== undefined ? formatNumber(pg, lang, usePersianDigits) : '';
      const numStr = formatNumber(idx + 1, lang, usePersianDigits);
      const checkbox = isKids
        ? `<svg viewBox="0 0 24 24" style="width:${twoCol ? '13pt' : '16pt'};height:${twoCol ? '13pt' : '16pt'};flex-shrink:0;" aria-hidden="true"><polygon points="12,2 15,8.5 22,9.3 16.8,14.1 18.2,21 12,17.6 5.8,21 7.2,14.1 2,9.3 9,8.5" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.8" stroke-linejoin="round"/></svg>`
        : `<span style="display:inline-block;width:${twoCol ? '11pt' : '13pt'};height:${twoCol ? '11pt' : '13pt'};border:1.5pt solid #111827;border-radius:2.5pt;flex-shrink:0;"></span>`;

      return `<div style="display:flex;align-items:center;gap:8pt;padding:${twoCol ? '6pt 4pt' : '8.5pt 4pt'};border-bottom:0.75pt dashed #E2E8F0;break-inside:avoid;">
        ${checkbox}
        <span style="font-size:${twoCol ? '9.5pt' : '11pt'};font-weight:800;color:#1D4ED8;min-width:18pt;font-variant-numeric:tabular-nums;">${esc(numStr)}.</span>
        <span style="font-size:${twoCol ? '9.2pt' : '10.8pt'};font-weight:700;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:${twoCol ? '1.85in' : '3.8in'};">${esc(info.title)}</span>
        <span style="flex:1;border-bottom:1pt dotted #CBD5E1;margin:0 4pt;min-width:12pt;"></span>
        <span style="font-size:${twoCol ? '8.5pt' : '9.5pt'};color:#64748B;white-space:nowrap;">${esc(info.meta)}</span>
        ${
          showPageNumbers
            ? `<span style="font-size:${twoCol ? '9.5pt' : '10.8pt'};font-weight:800;color:#111827;min-width:24pt;text-align:${lang === 'fa' ? 'left' : 'right'};font-variant-numeric:tabular-nums;">${lang === 'fa' ? 'ص ' : 'p.'}${esc(pgStr)}</span>`
            : ''
        }
      </div>`;
    })
    .join('');

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.55in 0.56in 0.44in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
    <div style="text-align:center;padding-bottom:12pt;border-bottom:1.75pt solid #111827;margin-bottom:16pt;">
      <h1 style="margin:0 0 4pt;font-size:22pt;font-weight:800;color:#111827;">${esc(heading)}</h1>
      <div style="font-size:11pt;color:#475569;font-weight:500;">${esc(sub)}</div>
    </div>

    <div style="flex:1;min-height:0;${twoCol ? 'display:grid;grid-template-columns:1fr 1fr;gap:0 22pt;align-content:start;' : 'display:flex;flex-direction:column;'}overflow:hidden;">
      ${rowsHtml}
    </div>

    ${renderSheetFooter(
      lang,
      pageNum,
      usePersianDigits,
      lang === 'fa' ? 'استودیو پازل · فهرست دفترچه' : 'InkPress Studio · Booklet Contents',
      showPageNumbers,
    )}
  </div>`;
}

export function renderProgressBackSheetHtml(
  options: BookletOptions,
  puzzleCount: number,
  pageNum?: number,
): string {
  const { lang, ageGroup, usePersianDigits } = options;
  const isKids = ageGroup === 'kids';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const font = baseFontFamily(lang);
  const showPageNumbers = options.showPageNumbers !== false;
  const countStr = formatNumber(puzzleCount, lang, usePersianDigits);

  if (isKids) {
    const title = lang === 'fa' ? 'گواهی قهرمان پازل!' : 'Puzzle Star Certificate!';
    const body =
      lang === 'fa'
        ? `آفرین! تمام ${countStr} بازی و نقاشی این دفترچه را با موفقیت کامل کردی.`
        : `Hooray! Awarded for completing all ${countStr} fun activities in this booklet!`;
    const bigStar = `<svg viewBox="0 0 120 120" style="width:1.45in;height:1.45in;display:block;margin:0 auto;"><polygon points="60,8 75,42 112,46 84,71 92,108 60,89 28,108 36,71 8,46 45,42" fill="#FDE047" stroke="#111827" stroke-width="4" stroke-linejoin="round"/></svg>`;

    return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.65in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
      <div style="flex:1;border:3pt dashed #1D4ED8;border-radius:20pt;padding:0.6in 0.5in;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;">
        <div style="font-size:12pt;font-weight:700;color:#1D4ED8;">${lang === 'fa' ? 'ویژه کودکان ۴ تا ۵ سال' : 'Ages 4–5 Activity Achievement'}</div>
        <div>
          ${bigStar}
          <h1 style="margin:18pt 0 10pt;font-size:28pt;font-weight:800;color:#111827;">${esc(title)}</h1>
          <p style="margin:0 auto;max-width:4.8in;font-size:14pt;line-height:1.6;color:#334155;">${esc(body)}</p>
        </div>
        <div style="width:100%;max-width:4.8in;">
          <div style="font-size:12pt;font-weight:700;color:#475569;margin-bottom:26pt;">${lang === 'fa' ? 'نام قهرمان کوچک:' : 'Awarded To:'}</div>
          <div style="border-bottom:1.5pt solid #111827;margin-bottom:24pt;"></div>
          <div style="display:flex;justify-content:space-between;font-size:11pt;color:#64748B;">
            <span>${lang === 'fa' ? 'تاریخ: ____________' : 'Date: ____________'}</span>
            <span>${lang === 'fa' ? 'ستاره تشویق: ☆ ☆ ☆' : 'Bonus Stars: ☆ ☆ ☆'}</span>
          </div>
        </div>
      </div>
      <div style="height:10pt;"></div>
      ${renderSheetFooter(lang, pageNum, usePersianDigits, lang === 'fa' ? 'استودیو پازل · گواهی پایان' : 'InkPress Studio · Completion Certificate', showPageNumbers)}
    </div>`;
  }

  // Adults Completion Log & Notes
  const lines = Array.from({ length: 14 })
    .map(() => `<div style="border-bottom:0.75pt solid #CBD5E1;height:34pt;"></div>`)
    .join('');

  return `<div class="letter-sheet" dir="${dir}" style="width:8.5in;height:11in;padding:0.6in 0.6in 0.44in;box-sizing:border-box;background:#FFFFFF;color:#111827;font-family:${font};display:flex;flex-direction:column;overflow:hidden;">
    <div style="padding-bottom:10pt;border-bottom:1.5pt solid #111827;margin-bottom:18pt;">
      <h1 style="margin:0 0 4pt;font-size:21pt;font-weight:800;color:#111827;">${lang === 'fa' ? 'یادداشت‌ها و گزارش پیشرفت' : 'Notes & Solve Log'}</h1>
      <div style="font-size:10.5pt;color:#475569;">${lang === 'fa' ? `مجموع پازل‌ها: ${countStr} · برای ثبت زمان حل یا کلمات جدید` : `Total puzzles: ${countStr} · Track completion dates, solve times, or favorite clues`}</div>
    </div>
    <div style="flex:1;min-height:0;overflow:hidden;">${lines}</div>
    ${renderSheetFooter(lang, pageNum, usePersianDigits, lang === 'fa' ? 'استودیو پازل · یادداشت' : 'InkPress Studio · Notes & Log', showPageNumbers)}
  </div>`;
}

export function buildBookletSheets(
  puzzles: AnyPuzzle[],
  options: BookletOptions,
): string[] {
  const plan = buildBookletPagePlan(puzzles, options);
  const showPageNumbers = options.showPageNumbers !== false;
  return plan.map((entry) => {
    if (entry.kind === 'cover') return renderCoverSheetHtml(options, puzzles.length);
    if (entry.kind === 'inside-cover') return renderInsideCoverSheetHtml(options);
    if (entry.kind === 'toc') return renderTocSheetHtml(puzzles, options, plan, entry.pageNum);
    if (entry.kind === 'toc-back') return renderProgressBackSheetHtml(options, puzzles.length, entry.pageNum);
    return renderPuzzleSheetHtml(puzzles[entry.index], entry.side, entry.pageNum, showPageNumbers, options.includeAnswers !== false);
  });
}
