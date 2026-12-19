import fs from 'node:fs';
import path from 'node:path';

let cachedCss: string | null = null;

function fontDataUri(filename: string): string {
  const fullPath = path.join(process.cwd(), 'public/fonts', filename);
  const buf = fs.readFileSync(fullPath);
  return `data:font/woff2;base64,${buf.toString('base64')}`;
}

/**
 * Generates self-contained base64 @font-face CSS for offline Headless Chrome PDF rendering.
 * Cached in-memory across requests.
 */
export function getEmbeddedFontFaceCss(): string {
  if (cachedCss) return cachedCss;

  const weights = [400, 500, 600, 700, 800];
  const rules: string[] = [];

  for (const w of weights) {
    rules.push(`@font-face {
      font-family: 'Plus Jakarta Sans';
      font-style: normal;
      font-weight: ${w};
      font-display: swap;
      src: url(${fontDataUri(`plus-jakarta-sans-latin-${w}-normal.woff2`)}) format('woff2');
    }`);
    rules.push(`@font-face {
      font-family: 'Vazirmatn';
      font-style: normal;
      font-weight: ${w};
      font-display: swap;
      src: url(${fontDataUri(`vazirmatn-arabic-${w}-normal.woff2`)}) format('woff2');
      unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200F;
    }`);
    const latinVazir = path.join(process.cwd(), 'public/fonts', `vazirmatn-latin-${w}-normal.woff2`);
    if (fs.existsSync(latinVazir)) {
      rules.push(`@font-face {
        font-family: 'Vazirmatn';
        font-style: normal;
        font-weight: ${w};
        font-display: swap;
        src: url(${fontDataUri(`vazirmatn-latin-${w}-normal.woff2`)}) format('woff2');
        unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122;
      }`);
    }
  }

  cachedCss = rules.join('\n');
  return cachedCss;
}
