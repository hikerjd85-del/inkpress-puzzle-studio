import type { CrosswordPuzzle } from '@/lib/types';
import { formatNumber } from '@/lib/engines/prng';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Pure vector SVG renderer for both Front (empty solve grid) and Back (answer key grid).
 * Uses crisp black-bordered white squares with NO heavy black pools to save home printer ink.
 */
export function renderCrosswordSvg(
  puzzle: CrosswordPuzzle,
  solved: boolean,
): string {
  const { rows, cols, cells, lang, usePersianDigits } = puzzle;
  const cellSize = 48;
  const pad = 4;
  const width = cols * cellSize + pad * 2;
  const height = rows * cellSize + pad * 2;
  const fontFamily = lang === 'fa' ? "'Vazirmatn', sans-serif" : "'Plus Jakarta Sans', sans-serif";

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" direction="ltr" style="width:100%;height:100%;display:block;" shape-rendering="geometricPrecision">`,
  );

  // Subtle backdrop for open cells only (light neutral frame)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = cells[r][c];
      if (cell.letter === null) continue;
      const x = pad + c * cellSize;
      const y = pad + r * cellSize;

      parts.push(
        `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="${solved ? '#F8FAFC' : '#FFFFFF'}" stroke="#111827" stroke-width="1.8" />`,
      );

      if (cell.number !== undefined) {
        const numLabel = escapeXml(formatNumber(cell.number, lang, usePersianDigits));
        const numX = lang === 'fa' ? x + cellSize - 5 : x + 5;
        const anchor = lang === 'fa' ? 'end' : 'start';
        parts.push(
          `<text x="${numX}" y="${y + 13.5}" font-family="${fontFamily}" font-size="11.5" font-weight="700" fill="${solved ? '#64748B' : '#1D4ED8'}" text-anchor="${anchor}">${numLabel}</text>`,
        );
      }

      if (solved && cell.letter) {
        const letterY = lang === 'fa' ? y + cellSize * 0.67 : y + cellSize * 0.71;
        parts.push(
          `<text x="${x + cellSize / 2}" y="${letterY}" font-family="${fontFamily}" font-size="${lang === 'fa' ? '23' : '24'}" font-weight="800" fill="#111827" text-anchor="middle">${escapeXml(cell.letter)}</text>`,
        );
      }
    }
  }

  parts.push('</svg>');
  return parts.join('');
}
