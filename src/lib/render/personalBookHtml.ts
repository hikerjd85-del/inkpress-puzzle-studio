import type { DotShapeDefinition, Language } from '@/lib/types';
import {
  BOOK_SHAPE_WORDS,
  type BookPage,
  type LetterHunt,
  type NamePath,
  type PersonalBook,
} from '@/lib/engines/personalBook';
import { formatNumber } from '@/lib/engines/prng';
import { getKidsPairLabels, renderMazeSvg } from '@/lib/render/mazeSvg';
import { renderDotToDotSvg } from '@/lib/render/dotToDotSvg';
import {
  renderCountColorSvg,
  renderShadowMatchingSvg,
  renderSpotDifferenceSvg,
  renderTracingSvg,
} from '@/lib/render/kidsActivitiesSvg';

type Copy = Record<Language, string>;

const FONT: Record<Language, string> = {
  en: "'Plus Jakarta Sans','Vazirmatn',system-ui,sans-serif",
  fa: "'Vazirmatn',system-ui,sans-serif",
};
const INK = '#1F2937';
const TRACE = '#C9D1DC';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function dirOf(lang: Language): 'rtl' | 'ltr' {
  return lang === 'fa' ? 'rtl' : 'ltr';
}

/** Font size (pt) that keeps `text` on one line of `widthIn` inches. */
function fitPt(text: string, widthIn: number, maxPt: number, lang: Language): number {
  const perChar = lang === 'fa' ? 0.56 : 0.66;
  return Math.min(maxPt, Math.floor((widthIn * 72) / (Math.max(1, Array.from(text).length) * perChar)));
}

/** A kids shape drawn as line art, or filled with colour when `fill` is given. */
function art(shape: DotShapeDefinition, size: string, opts: { fill?: string; stroke?: string; weight?: number } = {}): string {
  const { fill = '#FFFFFF', stroke = INK, weight = 14 } = opts;
  const paths = [
    ...shape.dotPaths.map((d) => `<path d="${d}" fill="${fill}" stroke-width="${weight}"/>`),
    ...shape.coloringPaths.map((d) => `<path d="${d}" fill="none" stroke-width="${(weight * 0.65).toFixed(1)}"/>`),
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${shape.viewBox.join(' ')}" style="width:${size};height:${size};display:block;flex-shrink:0;" stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

function star(size: string, fill: string, stroke: string): string {
  return `<svg viewBox="0 0 24 24" style="width:${size};height:${size};display:block;flex-shrink:0;"><polygon points="12,1.5 15.1,8 22.2,8.9 17,13.9 18.3,21 12,17.5 5.7,21 7,13.9 1.8,8.9 8.9,8" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}

interface Ctx {
  book: PersonalBook;
  /** Languages printed on shared pages, main language first. */
  langs: Language[];
  name: Copy;
  friend: Copy;
  age: Copy;
}

function makeCtx(book: PersonalBook): Ctx {
  const { request, interest } = book;
  return {
    book,
    langs: request.language === 'both' ? ['en', 'fa'] : [request.language],
    name: { en: request.nameEn, fa: request.nameFa },
    friend: { en: interest.companionEn, fa: interest.companionFa },
    age: { en: String(request.age), fa: formatNumber(request.age, 'fa', true) },
  };
}

/** Title and story line for each activity. The party plan runs through the whole book. */
function pageCopy(page: BookPage, ctx: Ctx, second: boolean): { title: Copy; line: Copy } | null {
  const { name, friend, age } = ctx;
  switch (page.kind) {
    case 'name-trace':
      return {
        title: { en: 'Write your name', fa: 'اسمت را بنویس' },
        line: { en: `Every party needs a name on the invitation. Trace yours!`, fa: 'روی کارت دعوت باید اسم تو باشد. روی حرف‌ها بنویس!' },
      };
    case 'letter-hunt':
      return {
        title: { en: `Find the letters of ${name.en}`, fa: `حرف‌های اسم ${name.fa} را پیدا کن` },
        line: { en: `${friend.en} dropped the letters! Color only the ones in your name.`, fa: `حرف‌ها از دست ${friend.fa} افتاده! فقط حرف‌های اسمت را رنگ کن.` },
      };
    case 'name-path':
      return {
        title: { en: `Follow the ${name.en} path`, fa: `راهِ ${name.fa} را پیدا کن` },
        line: { en: 'Spell your name again and again until you reach the last row.', fa: 'حرف‌های اسمت را به ترتیب و پشت سر هم دنبال کن تا به ردیف آخر برسی.' },
      };
    case 'dots':
      return second
        ? {
            title: { en: 'Who is at the door?', fa: 'چه کسی پشت در است؟' },
            line: { en: 'The first guest is here! Connect the dots to find out who.', fa: 'اولین مهمان رسید! نقطه‌ها را وصل کن تا بفهمی کیست.' },
          }
        : {
            title: { en: `Meet ${friend.en}`, fa: `با ${friend.fa} آشنا شو` },
            line: { en: 'Start at number 1 and connect the dots.', fa: 'از شماره ۱ شروع کن و نقطه‌ها را به هم وصل کن.' },
          };
    case 'maze': {
      const [sEn, eEn] = getKidsPairLabels(page.puzzle.iconPairId, 'en');
      const [sFa, eFa] = getKidsPairLabels(page.puzzle.iconPairId, 'fa');
      return {
        title: { en: second ? 'One more path!' : 'Find the way', fa: second ? 'یک راه دیگر!' : 'راه را پیدا کن' },
        line: { en: `Draw a line from the ${sEn} to the ${eEn}.`, fa: `از ${sFa} تا ${eFa} خط بکش.` },
      };
    }
    case 'count':
      return {
        title: { en: second ? 'Count the presents' : 'Count the decorations', fa: second ? 'هدیه‌ها را بشمار' : 'تزیین‌ها را بشمار' },
        line: { en: 'Color them, count them, and write the number.', fa: 'رنگشان کن، بشمار و عددشان را بنویس.' },
      };
    case 'words':
      return {
        title: { en: second ? 'More party words' : 'Party words', fa: second ? 'کلمه‌های بیشتر' : 'کلمه‌های مهمانی' },
        line: { en: 'Say the word, then trace it.', fa: 'کلمه را بلند بگو و بعد روی آن بنویس.' },
      };
    case 'spot':
      return {
        title: { en: 'Find 5 differences', fa: '۵ تفاوت پیدا کن' },
        line: { en: `Something changed! Circle what is new in the second picture.`, fa: 'یک چیزهایی عوض شده! در تصویر دوم دورشان خط بکش.' },
      };
    case 'shadow':
      return {
        title: { en: second ? 'More hiding friends' : 'Who is hiding?', fa: second ? 'باز هم سایه‌بازی' : 'این سایه‌ی کیست؟' },
        line: { en: 'Draw a line from each picture to its shadow.', fa: 'هر شکل را با یک خط به سایه‌اش وصل کن.' },
      };
    case 'tracing':
      return {
        title: { en: 'Trace the numbers', fa: 'عددها را بنویس' },
        line: { en: 'Trace each number, then color that many stars.', fa: 'روی عددها بنویس و به همان تعداد ستاره رنگ کن.' },
      };
    case 'coloring':
      return {
        title: { en: `Color ${friend.en}`, fa: `${friend.fa} را رنگ کن` },
        line: { en: 'Use your favorite colors. There is no wrong way!', fa: 'با رنگ‌هایی که دوست داری. هر رنگی قشنگ است!' },
      };
    case 'cake':
      return {
        title: { en: `${name.en}'s cake`, fa: `کیکِ ${name.fa}` },
        line: { en: `Draw ${age.en} candles, one for every year, then decorate the cake.`, fa: `${age.fa} تا شمع بکش، برای هر سال یکی. بعد کیک را تزیین کن.` },
      };
    case 'draw':
      return {
        title: { en: `You and ${friend.en}`, fa: `تو و ${friend.fa}` },
        line: { en: 'Draw yourself at the party!', fa: 'خودت را در مهمانی نقاشی کن!' },
      };
    case 'thank-you':
      return {
        title: { en: 'Make a thank-you card', fa: 'یک کارت تشکر بساز' },
        line: { en: 'Draw a picture for a friend, then sign your name.', fa: 'برای یک دوست نقاشی بکش و پایینش اسمت را بنویس.' },
      };
    case 'answers':
      return {
        title: { en: 'Answers for grown-ups', fa: 'پاسخ‌ها برای بزرگ‌ترها' },
        line: { en: 'No peeking until you have tried!', fa: 'اول خودت امتحان کن، بعد نگاه کن!' },
      };
    default:
      return null;
  }
}

/** Language a single-language puzzle page is set in; shared pages use the main one. */
function pageLangs(page: BookPage, ctx: Ctx): Language[] {
  if (ctx.langs.length === 1) return ctx.langs;
  const own: Language | null =
    'puzzle' in page ? page.puzzle.lang : page.kind === 'letter-hunt' ? page.hunt.lang : page.kind === 'name-path' ? page.route.lang : null;
  return own === 'fa' ? ['fa', 'en'] : ['en', 'fa'];
}

function activitySheet(page: BookPage, ctx: Ctx, pageNum: number, second: boolean, body: string): string {
  const { palette } = ctx.book.interest;
  const langs = pageLangs(page, ctx);
  const main = langs[0];
  const copy = pageCopy(page, ctx, second)!;
  const other = langs[1];
  const titlePt = fitPt(copy.title[main], 5.6, 25, main);
  const footerName = main === 'fa' ? `کتابِ ${ctx.name.fa}` : `${ctx.name.en}'s book`;

  return `<div class="letter-sheet" lang="${main}" dir="${dirOf(main)}" style="width:8.5in;height:11in;padding:0.45in 0.55in 0.4in;box-sizing:border-box;background:#FFFFFF;color:${INK};font-family:${FONT[main]};display:flex;flex-direction:column;overflow:hidden;">
    <div style="display:flex;align-items:center;gap:0.2in;background:${palette.tint};border-radius:20pt;padding:0.13in 0.26in;margin-bottom:0.16in;min-height:1in;box-sizing:border-box;">
      ${art(ctx.book.companion, '0.86in', { fill: palette.main, stroke: palette.dark, weight: 24 })}
      <div style="flex:1;min-width:0;">
        <h1 style="margin:0;font-size:${titlePt}pt;line-height:1.3;font-weight:800;color:${palette.dark};">${esc(copy.title[main])}</h1>
        <p style="margin:2pt 0 0;font-size:12.5pt;line-height:1.5;font-weight:500;">${esc(copy.line[main])}</p>
        ${other ? `<p dir="${dirOf(other)}" lang="${other}" style="margin:1pt 0 0;font-size:10.5pt;line-height:1.5;color:#526071;text-align:${main === 'fa' ? 'right' : 'left'};font-family:${FONT[other]};">${esc(copy.line[other])}</p>` : ''}
      </div>
    </div>
    <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;">${body}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8pt;font-size:10pt;font-weight:600;color:${palette.dark};">
      <span>${esc(footerName)}</span><span>${esc(formatNumber(pageNum, main, main === 'fa'))}</span>
    </div>
  </div>`;
}

function puzzleBox(svg: string): string {
  return `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;">${svg}</div>`;
}

function plainSheet(ctx: Ctx, style: string, body: string): string {
  const main = ctx.langs[0];
  return `<div class="letter-sheet" lang="${main}" dir="${dirOf(main)}" style="width:8.5in;height:11in;box-sizing:border-box;color:${INK};font-family:${FONT[main]};display:flex;flex-direction:column;overflow:hidden;position:relative;${style}">${body}</div>`;
}

function line(lang: Language, text: string, style: string): string {
  return `<div lang="${lang}" dir="${dirOf(lang)}" style="font-family:${FONT[lang]};${style}">${esc(text)}</div>`;
}

function coverSheet(ctx: Ctx): string {
  const { palette } = ctx.book.interest;
  const names = ctx.langs
    .map((l, i) => {
      const pt = fitPt(ctx.name[l], 6.6, ctx.langs.length === 2 ? (i === 0 ? 84 : 66) : 104, l);
      return line(l, ctx.name[l], `font-size:${pt}pt;line-height:1.25;font-weight:800;color:${palette.dark};white-space:nowrap;`);
    })
    .join('');
  const tag: Copy = {
    en: `and ${ctx.friend.en}'s Big Party`,
    fa: `و مهمانی بزرگِ ${ctx.friend.fa}`,
  };
  const tags = ctx.langs
    .map((l, i) => line(l, tag[l], `font-size:${i === 0 ? 25 : 20}pt;line-height:1.45;font-weight:700;`))
    .join('');
  const badge = ctx.langs
    .map((l) => line(l, l === 'fa' ? `ویژه‌ی ${ctx.age.fa} ساله‌ها` : `Age ${ctx.age.en}`, 'font-size:13pt;font-weight:700;'))
    .join('<span style="width:4pt;height:4pt;border-radius:50%;background:currentColor;"></span>');
  const spots: Array<[string, string, string]> = [
    ['0.45in', '0.6in', '0.62in'], ['7.35in', '0.8in', '0.8in'], ['0.55in', '5.2in', '0.75in'],
    ['7.3in', '4.7in', '0.6in'], ['0.6in', '9.7in', '0.7in'], ['7.2in', '9.55in', '0.78in'],
  ];
  const confetti = spots
    .map(([x, y, s]) => `<div style="position:absolute;z-index:1;left:${x};top:${y};">${star(s, palette.pop, palette.dark)}</div>`)
    .join('');
  return plainSheet(
    ctx,
    `background:${palette.main};align-items:center;padding:0.75in;`,
    `${confetti}
     <div style="width:100%;background:#FFFFFF;border-radius:34pt;padding:0.3in 0.2in 0.26in;box-sizing:border-box;text-align:center;position:relative;">${names}${tags}</div>
     <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative;padding:0.22in 0;">
       <div style="height:100%;max-height:5.3in;aspect-ratio:1;border-radius:50%;background:${palette.tint};display:flex;align-items:center;justify-content:center;">${art(ctx.book.companion, '87%', { fill: palette.pop, stroke: palette.dark, weight: 15 })}</div>
     </div>
     <div style="display:flex;align-items:center;gap:9pt;background:${palette.dark};color:#FFFFFF;border-radius:99pt;padding:7pt 20pt;">${badge}</div>`,
  );
}

function belongsSheet(ctx: Ctx): string {
  const { palette } = ctx.book.interest;
  const lead: Copy = { en: 'This book belongs to', fa: 'این کتاب مالِ' };
  const names = ctx.langs
    .map((l) =>
      line(l, lead[l], 'font-size:17pt;line-height:1.6;font-weight:600;color:#526071;') +
      line(l, ctx.name[l], `font-size:${fitPt(ctx.name[l], 6, 46, l)}pt;line-height:1.4;font-weight:800;color:${palette.dark};margin-bottom:8pt;`),
    )
    .join('');
  const photo: Copy = { en: 'Draw your face here', fa: 'صورتت را اینجا بکش' };
  const dedication = ctx.book.request.dedication;
  return plainSheet(
    ctx,
    'background:#FFFFFF;align-items:center;justify-content:center;gap:0.32in;padding:0.8in;text-align:center;',
    `<div>${names}</div>
     <div style="width:4in;height:4in;border-radius:50%;border:4pt dashed ${palette.main};box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:0.42in;">
       ${ctx.langs.map((l) => line(l, photo[l], 'font-size:12pt;line-height:1.6;color:#6B7686;')).join('')}
     </div>
     ${dedication ? `<div dir="auto" style="max-width:5.8in;font-size:16pt;line-height:1.65;font-weight:500;white-space:pre-line;overflow-wrap:anywhere;font-family:${/[\u0600-\u06ff]/.test(dedication) ? FONT.fa : FONT.en};">${esc(dedication)}</div>` : ''}`,
  );
}

function storySheet(ctx: Ctx): string {
  const { palette } = ctx.book.interest;
  const { name, friend } = ctx;
  const story: Record<Language, string[]> = {
    en: [
      `Hi ${name.en}! I'm ${friend.en}.`,
      `I am planning the biggest party ever, and I need a clever helper.`,
      `There are paths to find, friends to spot and a cake to decorate.`,
      `Will you help me? Turn the page and let's go!`,
    ],
    fa: [
      `سلام ${name.fa} جان! من ${friend.fa} هستم.`,
      'می‌خواهم بزرگ‌ترین مهمانی دنیا را بگیرم و یک کمکِ باهوش لازم دارم.',
      'باید راه‌ها را پیدا کنیم، دوست‌ها را بشناسیم و کیک را تزیین کنیم.',
      'کمکم می‌کنی؟ ورق بزن تا شروع کنیم!',
    ],
  };
  const both = ctx.langs.length === 2;
  const text = ctx.langs
    .map((l) => {
      const [hello, ...rest] = story[l];
      return `<div style="${both ? 'flex:1;min-width:0;' : ''}">
        ${line(l, hello, `font-size:${both ? 18 : 26}pt;line-height:1.5;font-weight:800;color:${palette.dark};margin-bottom:8pt;`)}
        ${rest.map((r) => line(l, r, `font-size:${both ? 14 : 18}pt;line-height:1.7;font-weight:500;margin-bottom:7pt;`)).join('')}
      </div>`;
    })
    .join('');
  return plainSheet(
    ctx,
    `background:${palette.tint};align-items:center;justify-content:center;gap:0.35in;padding:0.7in;`,
    `<div style="width:100%;box-sizing:border-box;background:#FFFFFF;border-radius:30pt;padding:0.42in 0.45in;display:flex;gap:0.4in;${both ? '' : 'flex-direction:column;'}">${text}</div>
     ${art(ctx.book.companion, '4.9in', { fill: palette.main, stroke: palette.dark, weight: 15 })}`,
  );
}

function traceRow(text: string, lang: Language, heightIn: number, widthIn: number, solid: boolean): string {
  const pt = fitPt(text, widthIn - 0.3, heightIn * 40, lang);
  return `<div lang="${lang}" dir="${dirOf(lang)}" style="position:relative;height:${heightIn}in;border-top:1.5pt solid #D5DCE6;border-bottom:2pt solid #8492A6;display:flex;align-items:center;box-sizing:border-box;padding:0 0.15in;">
    <div style="position:absolute;left:0;right:0;top:50%;border-top:1.2pt dashed #BBD3EE;"></div>
    <span style="position:relative;font-family:${FONT[lang]};font-size:${pt}pt;line-height:1;font-weight:700;white-space:nowrap;color:${solid ? INK : TRACE};">${esc(text)}</span>
  </div>`;
}

function nameTraceBody(ctx: Ctx): string {
  const perLang = ctx.langs.length === 2 ? 3 : 5;
  const h = ctx.langs.length === 2 ? 1.17 : 1.36;
  const rows = ctx.langs.flatMap((l) =>
    Array.from({ length: perLang }, (_, i) =>
      // The last row of each set is empty so the child can try alone.
      i === perLang - 1 ? traceRow('', l, h, 7.4, false) : traceRow(ctx.name[l], l, h, 7.4, i === 0),
    ),
  );
  return `<div style="width:100%;display:flex;flex-direction:column;gap:0.17in;">${rows.join('')}</div>`;
}

function letterHuntBody(hunt: LetterHunt, ctx: Ctx, solved: boolean): string {
  const { palette } = ctx.book.interest;
  const cells = hunt.cells
    .map((c) => {
      const on = solved && c.hit;
      return `<div style="aspect-ratio:1;border:${solved ? 1 : 2.4}pt solid ${on ? palette.dark : '#64748B'};background:${on ? palette.pop : '#FFFFFF'};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:${solved ? 8.5 : 31}pt;line-height:1;font-weight:700;">${esc(c.letter)}</div>`;
    })
    .join('');
  const grid = `<div style="display:grid;grid-template-columns:repeat(${hunt.cols},1fr);gap:${solved ? '2pt' : '0.15in'};width:${solved ? '1.72in' : '6.9in'};">${cells}</div>`;
  if (solved) return `<div dir="${dirOf(hunt.lang)}" style="font-family:${FONT[hunt.lang]};">${grid}</div>`;
  const chipPt = Math.min(24, Math.floor(330 / (hunt.letters.length * 1.7)));
  const chips = hunt.letters
    .map((l) => `<span style="min-width:1.5em;text-align:center;padding:3pt 5pt;border-radius:9pt;background:${palette.tint};color:${palette.dark};font-size:${chipPt}pt;line-height:1.4;font-weight:800;">${esc(l)}</span>`)
    .join('');
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:0.24in;"><div style="display:flex;gap:7pt;">${chips}</div>${grid}</div>`;
}

function namePathBody(route: NamePath, ctx: Ctx, solved: boolean): string {
  const { palette } = ctx.book.interest;
  const cells = route.cells
    .map((letter, i) => {
      const on = (solved && route.path.includes(i)) || i === route.path[0];
      return `<div style="aspect-ratio:1;border:${solved ? 1 : 2}pt solid #64748B;background:${on ? palette.pop : '#FFFFFF'};border-radius:${solved ? 4 : 12}pt;display:flex;align-items:center;justify-content:center;font-size:${solved ? 8.5 : 30}pt;line-height:1;font-weight:700;">${esc(letter)}</div>`;
    })
    .join('');
  return `<div dir="${dirOf(route.lang)}" style="display:grid;grid-template-columns:repeat(${route.cols},1fr);gap:${solved ? '2pt' : '0.09in'};width:${solved ? '1.45in' : '6.75in'};font-family:${FONT[route.lang]};">${cells}</div>`;
}

function wordsBody(shapes: DotShapeDefinition[], ctx: Ctx): string {
  const both = ctx.langs.length === 2;
  const rows = shapes.map((shape) => {
    const word = BOOK_SHAPE_WORDS[shape.id];
    const lines: string[] = both
      ? ctx.langs.map((l) => traceRow(word[l], l, 0.8, 5.2, false))
      : [traceRow(word[ctx.langs[0]], ctx.langs[0], 0.8, 5.2, true), traceRow(word[ctx.langs[0]], ctx.langs[0], 0.8, 5.2, false)];
    return `<div style="display:flex;align-items:center;gap:0.3in;">${art(shape, '1.75in', { weight: 16 })}<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:0.12in;">${lines.join('')}</div></div>`;
  });
  return `<div dir="${dirOf(ctx.langs[0])}" style="width:100%;display:flex;flex-direction:column;gap:0.24in;">${rows.join('')}</div>`;
}

function cakeBody(ctx: Ctx): string {
  const names = ctx.langs
    .map((l, i) => {
      const size = Math.min(54, fitPt(ctx.name[l], 4.4, 54, l));
      const y = ctx.langs.length === 2 ? 512 + i * 74 : 556;
      return `<text x="400" y="${y}" direction="${dirOf(l)}" text-anchor="middle" font-family="${FONT[l].replace(/"/g, "'")}" font-size="${size}" font-weight="800" fill="#FFFFFF" stroke="${INK}" stroke-width="3" paint-order="stroke">${esc(ctx.name[l])}</text>`;
    })
    .join('');
  return puzzleBox(`<svg viewBox="0 0 800 900" style="width:100%;height:100%;display:block;" fill="#FFFFFF" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="400" cy="800" rx="370" ry="46"/>
    <path d="M90 630 H710 V790 Q400 830 90 790 Z"/>
    <path d="M90 630 q39 62 78 0 q39 62 78 0 q39 62 77 0 q39 62 78 0 q39 62 77 0 q39 62 78 0 q39 62 77 0 q39 62 77 0" fill="none"/>
    <path d="M170 430 H630 V630 H170 Z"/>
    <path d="M170 430 q38 56 76 0 q39 56 77 0 q39 56 77 0 q38 56 77 0 q38 56 76 0 q39 56 77 0" fill="none"/>
    <ellipse cx="400" cy="430" rx="230" ry="26"/>
    ${names}
  </svg>`);
}

function drawBody(ctx: Ctx): string {
  const { palette } = ctx.book.interest;
  return `<div style="width:100%;height:100%;border:4pt solid ${palette.main};border-radius:26pt;box-sizing:border-box;position:relative;">
    <div style="position:absolute;bottom:0.2in;inset-inline-end:0.2in;">${art(ctx.book.companion, '2.9in', { weight: 14 })}</div>
  </div>`;
}

function thankYouBody(ctx: Ctx): string {
  const { palette } = ctx.book.interest;
  const thanks: Copy = { en: 'Thank you!', fa: 'ممنونم!' };
  const from: Copy = { en: 'From', fa: 'از طرفِ' };
  return `<div style="width:100%;height:100%;border:4pt solid ${palette.main};border-radius:26pt;box-sizing:border-box;padding:0.3in 0.4in 0.4in;display:flex;flex-direction:column;align-items:center;">
    ${ctx.langs.map((l) => line(l, thanks[l], `font-size:34pt;line-height:1.4;font-weight:800;color:${palette.dark};`)).join('')}
    <div style="flex:1;"></div>
    <div style="width:100%;display:flex;align-items:flex-end;gap:10pt;font-size:16pt;font-weight:600;"><span>${ctx.langs.map((l) => from[l]).join(' / ')}</span><span style="flex:1;border-bottom:2pt solid #8492A6;"></span></div>
  </div>`;
}

function answersBody(ctx: Ctx): string {
  const main = ctx.langs[0];
  const tiles: string[] = [];
  ctx.book.pages.forEach((page, idx) => {
    let inner = '';
    if (page.kind === 'maze') inner = renderMazeSvg(page.puzzle, true);
    else if (page.kind === 'spot') inner = renderSpotDifferenceSvg(page.puzzle, 'back');
    else if (page.kind === 'shadow') inner = renderShadowMatchingSvg(page.puzzle, 'back');
    else if (page.kind === 'letter-hunt') inner = letterHuntBody(page.hunt, ctx, true);
    else if (page.kind === 'name-path') inner = namePathBody(page.route, ctx, true);
    else if (page.kind === 'count') {
      const l = page.puzzle.lang;
      inner = `<div dir="${dirOf(l)}" style="font-family:${FONT[l]};font-size:13pt;line-height:2;font-weight:600;">${(page.puzzle.countRows ?? [])
        .map((r) => `<div>${esc(l === 'fa' ? r.labelFa : r.labelEn)}: ${formatNumber(r.count, l, l === 'fa')}</div>`)
        .join('')}</div>`;
    } else return;
    const label = main === 'fa' ? `صفحه‌ی ${formatNumber(idx + 1, 'fa', true)}` : `Page ${idx + 1}`;
    tiles.push(`<div style="border:1pt solid #CBD5E1;border-radius:10pt;padding:5pt;display:flex;flex-direction:column;min-height:0;overflow:hidden;">
      <div style="font-size:9.5pt;font-weight:700;text-align:center;color:${ctx.book.interest.palette.dark};padding-bottom:3pt;">${esc(label)}</div>
      <div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;">${inner}</div>
    </div>`);
  });
  return `<div style="width:100%;height:100%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);gap:8pt;">${tiles.join('')}</div>`;
}

function certificateSheet(ctx: Ctx): string {
  const { palette } = ctx.book.interest;
  const head: Copy = { en: 'Party Hero', fa: 'قهرمان مهمانی' };
  const body: Copy = {
    en: `You found every path, met every guest and finished the whole book. Thank you for helping ${ctx.friend.en}!`,
    fa: `همه‌ی راه‌ها را پیدا کردی، با همه‌ی مهمان‌ها آشنا شدی و کتاب را تمام کردی. ممنون که به ${ctx.friend.fa} کمک کردی!`,
  };
  const date: Copy = { en: 'Date', fa: 'تاریخ' };
  const both = ctx.langs.length === 2;
  const blocks = ctx.langs
    .map(
      (l) =>
        line(l, head[l], `font-size:${both ? 24 : 34}pt;line-height:1.4;font-weight:800;color:${palette.dark};`) +
        line(l, ctx.name[l], `font-size:${fitPt(ctx.name[l], 5.6, both ? 40 : 58, l)}pt;line-height:1.4;font-weight:800;`) +
        line(l, body[l], `font-size:${both ? 12.5 : 16}pt;line-height:1.7;font-weight:500;max-width:5.4in;margin:0 auto ${both ? 14 : 0}pt;`),
    )
    .join('');
  return plainSheet(
    ctx,
    `background:${palette.main};padding:0.55in;`,
    `<div style="flex:1;min-height:0;background:#FFFFFF;border-radius:34pt;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.26in;padding:0.45in;text-align:center;">
      <div style="display:flex;align-items:flex-end;gap:0.15in;">${star('0.8in', palette.pop, palette.dark)}${art(ctx.book.companion, both ? '2.5in' : '3.1in', { fill: palette.main, stroke: palette.dark, weight: 16 })}${star('0.8in', palette.pop, palette.dark)}</div>
      <div>${blocks}</div>
      <div style="font-size:13pt;font-weight:600;color:#526071;display:flex;gap:8pt;align-items:flex-end;"><span>${ctx.langs.map((l) => date[l]).join(' / ')}</span><span style="display:inline-block;width:2.4in;border-bottom:1.5pt solid #8492A6;"></span></div>
    </div>`,
  );
}

export function renderPersonalBookSheets(book: PersonalBook): string[] {
  const ctx = makeCtx(book);
  const seen = new Set<string>();
  return book.pages.map((page, idx) => {
    const second = seen.has(page.kind);
    seen.add(page.kind);
    let body: string;
    switch (page.kind) {
      case 'cover': return coverSheet(ctx);
      case 'belongs': return belongsSheet(ctx);
      case 'story': return storySheet(ctx);
      case 'certificate': return certificateSheet(ctx);
      case 'name-trace': body = nameTraceBody(ctx); break;
      case 'letter-hunt': body = letterHuntBody(page.hunt, ctx, false); break;
      case 'name-path': body = namePathBody(page.route, ctx, false); break;
      case 'words': body = wordsBody(page.shapes, ctx); break;
      case 'coloring': body = puzzleBox(art(book.companion, '7.3in', { weight: 9 })); break;
      case 'cake': body = cakeBody(ctx); break;
      case 'draw': body = drawBody(ctx); break;
      case 'thank-you': body = thankYouBody(ctx); break;
      case 'answers': body = answersBody(ctx); break;
      case 'maze': body = puzzleBox(renderMazeSvg(page.puzzle, false)); break;
      case 'dots': body = puzzleBox(renderDotToDotSvg(page.puzzle, false)); break;
      case 'tracing': body = puzzleBox(renderTracingSvg(page.puzzle, 'front')); break;
      case 'spot': body = puzzleBox(renderSpotDifferenceSvg(page.puzzle, 'front')); break;
      case 'shadow': body = puzzleBox(renderShadowMatchingSvg(page.puzzle, 'front')); break;
      case 'count': body = puzzleBox(renderCountColorSvg(page.puzzle, 'front')); break;
    }
    return activitySheet(page, ctx, idx + 1, second, body);
  });
}
