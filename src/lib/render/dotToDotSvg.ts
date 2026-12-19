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

  // Helper dashed arrows for kids: bold primary arrow (1 -> 2) + 3–5 mid-path directional arrows
  if (isKids && puzzle.dots.length >= 2) {
    interface DotSeg {
      p1: (typeof puzzle.dots)[number];
      p2: (typeof puzzle.dots)[number];
      len: number;
      ux: number;
      uy: number;
    }
    const segs: DotSeg[] = [];
    for (let i = 0; i < puzzle.dots.length - 1; i++) {
      const p1 = puzzle.dots[i];
      const p2 = puzzle.dots[i + 1];
      if (p1.pathIndex !== p2.pathIndex) continue;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      segs.push({ p1, p2, len, ux: dx / len, uy: dy / len });
    }
    const lastDot = puzzle.dots[puzzle.dots.length - 1];
    const firstDot = puzzle.dots[0];
    if (lastDot.isClosedSegmentEnd && lastDot.pathIndex === firstDot.pathIndex) {
      const dx = firstDot.x - lastDot.x;
      const dy = firstDot.y - lastDot.y;
      const len = Math.hypot(dx, dy) || 1;
      segs.push({ p1: lastDot, p2: firstDot, len, ux: dx / len, uy: dy / len });
    }

    if (segs.length > 0) {
      // Primary Start arrow on segment 0 (1 -> 2)
      const s0 = segs[0];
      const startDist = Math.min(34, s0.len * 0.28);
      const endDist = Math.min(s0.len - 24, Math.max(s0.len * 0.58, startDist + 55), startDist + 95);
      if (endDist > startDist + 14) {
        const sx = s0.p1.x + s0.ux * startDist;
        const sy = s0.p1.y + s0.uy * startDist;
        const ex = s0.p1.x + s0.ux * endDist;
        const ey = s0.p1.y + s0.uy * endDist;
        const ah = 16;
        const px = -s0.uy;
        const py = s0.ux;
        parts.push(
          `<line x1="${f(sx)}" y1="${f(sy)}" x2="${f(ex)}" y2="${f(ey)}" stroke="#1D4ED8" stroke-width="4.8" stroke-dasharray="10 8" />`,
        );
        parts.push(
          `<path d="M ${f(ex - s0.ux * ah + px * 9.5)} ${f(ey - s0.uy * ah + py * 9.5)} L ${f(ex)} ${f(ey)} L ${f(ex - s0.ux * ah - px * 9.5)} ${f(ey - s0.uy * ah - py * 9.5)}" fill="none" stroke="#1D4ED8" stroke-width="4.8" />`,
        );
      }

      // 3 to 5 evenly spaced mid-path helper arrows avoiding labels and crowded segments
      const n = puzzle.dots.length;
      const desiredExtras = n <= 11 ? 3 : n <= 16 ? 4 : 5;
      const chosen = new Set<number>([0]);

      const minLabelClearance = (mx: number, my: number): number => {
        let best = Infinity;
        for (const d of puzzle.dots) {
          const dist = Math.hypot(mx - d.labelX, my - d.labelY);
          if (dist < best) best = dist;
        }
        return best;
      };

      const isAdjacentToChosen = (idx: number): boolean => {
        for (const c of chosen) {
          if (Math.abs(idx - c) <= 1) return true;
        }
        return false;
      };

      for (let k = 1; k <= desiredExtras; k++) {
        const target = Math.round((k * segs.length) / (desiredExtras + 1));
        const offsets = [0, 1, -1];
        let bestIdx = -1;
        let bestClear = -1;

        for (const allowAdjacent of [false, true]) {
          for (const off of offsets) {
            const idx = target + off;
            if (idx <= 0 || idx >= segs.length) continue;
            if (chosen.has(idx)) continue;
            if (!allowAdjacent && isAdjacentToChosen(idx)) continue;
            const seg = segs[idx];
            if (seg.len < 68) continue;
            const mx = (seg.p1.x + seg.p2.x) * 0.5;
            const my = (seg.p1.y + seg.p2.y) * 0.5;
            const clear = minLabelClearance(mx, my);
            if (clear > bestClear) {
              bestClear = clear;
              bestIdx = idx;
            }
          }
          if (bestIdx !== -1) break;
        }

        if (bestIdx !== -1) {
          chosen.add(bestIdx);
          const seg = segs[bestIdx];
          const arrowLen = Math.min(82, Math.max(28, seg.len - 54));
          const mx = (seg.p1.x + seg.p2.x) * 0.5;
          const my = (seg.p1.y + seg.p2.y) * 0.5;
          const sx = mx - seg.ux * (arrowLen * 0.5);
          const sy = my - seg.uy * (arrowLen * 0.5);
          const ex = mx + seg.ux * (arrowLen * 0.5);
          const ey = my + seg.uy * (arrowLen * 0.5);
          const ah = 13.5;
          const px = -seg.uy;
          const py = seg.ux;
          parts.push(
            `<g opacity="0.88">`,
          );
          parts.push(
            `<line x1="${f(sx)}" y1="${f(sy)}" x2="${f(ex)}" y2="${f(ey)}" stroke="#3B82F6" stroke-width="4.2" stroke-dasharray="8 7" />`,
          );
          parts.push(
            `<path d="M ${f(ex - seg.ux * ah + px * 8.0)} ${f(ey - seg.uy * ah + py * 8.0)} L ${f(ex)} ${f(ey)} L ${f(ex - seg.ux * ah - px * 8.0)} ${f(ey - seg.uy * ah - py * 8.0)}" fill="none" stroke="#3B82F6" stroke-width="4.2" />`,
          );
          parts.push(`</g>`);
        }
      }
    }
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
