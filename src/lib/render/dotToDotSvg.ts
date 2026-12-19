import type { DotShapeDefinition, DotToDotPuzzle } from '@/lib/types';
import { formatNumber } from '@/lib/engines/prng';

function f(n: number): string {
  return Number(n.toFixed(1)).toString();
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Pure vector SVG renderer for Dot-to-Dot:
 * - Front (`coloring = false`): numbered dots + subtle hintPaths + directional arrow (1 -> 2) for kids
 * - Back  (`coloring = true`): smooth vector outline + rich interior line-art coloring page!
 */
export function renderDotToDotSvg(
  puzzle: DotToDotPuzzle,
  coloring: boolean,
): string {
  const [vx, vy, vw, vh] = puzzle.viewBox;
  const isKids = puzzle.ageGroup === 'kids';
  const fontFamily =
    puzzle.lang === 'fa' ? "'Vazirmatn', sans-serif" : "'Plus Jakarta Sans', sans-serif";

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" style="width:100%;height:100%;display:block;" stroke-linecap="round" stroke-linejoin="round">`,
  );

  if (coloring) {
    // Back page: crisp clean line-art coloring page matching Front transform 1:1!
    const sc = puzzle.fitTransform?.scale ?? 1;
    const mainStroke = isKids ? 8.5 : Math.max(2.6, 3.6 / sc);
    const detailStroke = isKids ? 5.2 : Math.max(1.7, 2.3 / sc);
    if (puzzle.fitTransform) {
      const { scale, tx, ty } = puzzle.fitTransform;
      parts.push(`<g transform="translate(${f(tx)},${f(ty)}) scale(${Number(scale.toFixed(4))})">`);
    }
    for (const d of puzzle.dotPaths) {
      parts.push(
        `<path d="${d}" fill="none" stroke="#111827" stroke-width="${f(mainStroke)}" />`,
      );
    }
    for (const d of puzzle.coloringPaths) {
      parts.push(
        `<path d="${d}" fill="none" stroke="#111827" stroke-width="${f(detailStroke)}" />`,
      );
    }
    if (puzzle.fitTransform) {
      parts.push('</g>');
    }
    parts.push('</svg>');
    return parts.join('');
  }

  // Optional soft dotted tracing guide underneath for preschool kids (4-5 yrs)
  if (isKids && puzzle.showKidsGuide !== false) {
    for (const d of puzzle.dotPaths) {
      parts.push(
        `<path d="${d}" fill="none" stroke="#CBD5E1" stroke-width="4.2" stroke-dasharray="3 16" opacity="0.78" />`,
      );
    }
  }

  // Front page: light static hints ONLY for Kids (Adults are pure Mystery Reveal Constellations!)
  const showHints = isKids;
  if (showHints) {
    const hintStroke = 4.4;
    const hintColor = '#94A3B8';
    for (const d of puzzle.hintPaths) {
      parts.push(
        `<path d="${d}" fill="none" stroke="${hintColor}" stroke-width="${hintStroke}" />`,
      );
    }
  }

  // Helper dashed arrow from dot 1 -> dot 2 for kids so starting is instantly clear
  if (isKids && puzzle.dots.length >= 2) {
    const p1 = puzzle.dots[0];
    const p2 = puzzle.dots[1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const sx = p1.x + ux * 28;
    const sy = p1.y + uy * 28;
    const ex = p1.x + ux * Math.min(len * 0.56, 98);
    const ey = p1.y + uy * Math.min(len * 0.56, 98);
    const ah = 16;
    const px = -uy;
    const py = ux;
    parts.push(
      `<line x1="${f(sx)}" y1="${f(sy)}" x2="${f(ex)}" y2="${f(ey)}" stroke="#1D4ED8" stroke-width="4.8" stroke-dasharray="10 8" />`,
    );
    parts.push(
      `<path d="M ${f(ex - ux * ah + px * 9.5)} ${f(ey - uy * ah + py * 9.5)} L ${f(ex)} ${f(ey)} L ${f(ex - ux * ah - px * 9.5)} ${f(ey - uy * ah - py * 9.5)}" fill="none" stroke="#1D4ED8" stroke-width="4.8" />`,
    );
  }

  const isUltra = !isKids && puzzle.totalDots > 180;
  const isDense = !isKids && puzzle.totalDots > 140;
  const dotRadius = isKids ? 12.5 : isUltra ? 2.5 : isDense ? 3.2 : 4.2;
  const fontSize = isKids ? 44 : isUltra ? 12.0 : isDense ? 14.5 : 18.5;
  const hasMultiplePaths = new Set(puzzle.dots.map((d) => d.pathIndex)).size > 1;

  for (const pt of puzzle.dots) {
    if (pt.isSegmentStart) {
      // Playful starburst halo for kids Dot #1; crisp blue ring for each contour start in Mystery mode
      if (isKids) {
        const starPts: string[] = [];
        for (let k = 0; k < 16; k++) {
          const rad = (k * Math.PI) / 8 - Math.PI / 2;
          const r = k % 2 === 0 ? 31 : 21;
          starPts.push(`${f(pt.x + Math.cos(rad) * r)},${f(pt.y + Math.sin(rad) * r)}`);
        }
        parts.push(
          `<polygon points="${starPts.join(' ')}" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="3" />`,
        );
        parts.push(
          `<circle cx="${f(pt.x)}" cy="${f(pt.y)}" r="${dotRadius}" fill="#1D4ED8" />`,
        );
      } else {
        const ringR = isUltra ? 7.2 : hasMultiplePaths ? 8.8 : 9.2;
        parts.push(
          `<circle cx="${f(pt.x)}" cy="${f(pt.y)}" r="${ringR}" fill="none" stroke="#1D4ED8" stroke-width="${isUltra ? 1.8 : 2}" />`,
        );
        parts.push(
          `<circle cx="${f(pt.x)}" cy="${f(pt.y)}" r="${dotRadius}" fill="#1D4ED8" />`,
        );
      }
    } else if (!isKids && pt.isSegmentEnd && hasMultiplePaths) {
      // Subtle small square stop marker indicating lift-pencil jump to the next blue ring
      const sz = isUltra ? 5.0 : 6.2;
      parts.push(
        `<rect x="${f(pt.x - sz / 2)}" y="${f(pt.y - sz / 2)}" width="${sz}" height="${sz}" fill="#111827" rx="1" />`,
      );
    } else {
      parts.push(
        `<circle cx="${f(pt.x)}" cy="${f(pt.y)}" r="${dotRadius}" fill="#111827" />`,
      );
    }
  }

  // Labels with crisp white halo so numbers stay razor-sharp even near subtle hint strokes
  const haloWidth = isKids ? 7 : isUltra ? 3.2 : isDense ? 3.8 : 4.5;
  for (const pt of puzzle.dots) {
    const renderedNum = pt.displayNumber ?? pt.index;
    const label = escapeXml(formatNumber(renderedNum, puzzle.lang, puzzle.usePersianDigits));
    const fill = pt.isSegmentStart ? '#1D4ED8' : '#111827';
    parts.push(
      `<text x="${f(pt.labelX)}" y="${f(pt.labelY + fontSize * 0.34)}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="${isKids ? 800 : 700}" fill="${fill}" stroke="#FFFFFF" stroke-width="${haloWidth}" paint-order="stroke fill" text-anchor="middle">${label}</text>`,
    );
  }

  parts.push('</svg>');
  return parts.join('');
}

/**
 * Lightweight monochrome SVG thumbnail for the Editorial Visual Plate Gallery.
 */
export function renderShapeThumbSvg(shape: DotShapeDefinition): string {
  const [vx, vy, vw, vh] = shape.viewBox;
  const isKids = shape.ageGroup === 'kids';
  const mainStroke = isKids ? 13 : 9;
  const detailStroke = isKids ? 7 : 5;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" style="width:100%;height:100%;display:block;" stroke-linecap="round" stroke-linejoin="round">`,
  ];
  for (const d of shape.dotPaths) {
    parts.push(`<path d="${d}" fill="none" stroke="#0F172A" stroke-width="${mainStroke}" />`);
  }
  for (const d of shape.coloringPaths) {
    parts.push(`<path d="${d}" fill="none" stroke="#334155" stroke-width="${detailStroke}" />`);
  }
  parts.push('</svg>');
  return parts.join('');
}
