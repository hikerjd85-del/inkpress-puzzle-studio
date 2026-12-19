import type {
  CountColorPuzzle,
  ShadowMatchingPuzzle,
  SpotDifferencePuzzle,
  SpotSceneId,
  TracingPuzzle,
  TracingShapeId,
} from '@/lib/types';
import { formatNumber } from '@/lib/engines/prng';

function f(n: number): string {
  return Number(n.toFixed(1)).toString();
}

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getFont(lang: 'en' | 'fa'): string {
  return lang === 'fa' ? "'Vazirmatn', sans-serif" : "'Plus Jakarta Sans', sans-serif";
}

function smallStarPolygon(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${f(cx + Math.cos(rad) * r)},${f(cy + Math.sin(rad) * r)}`);
  }
  return pts.join(' ');
}

function getTracingShapePath(shapeId: TracingShapeId, cx: number, cy: number, r: number): {
  d: string;
  startX: number;
  startY: number;
  arrowX: number;
  arrowY: number;
} {
  switch (shapeId) {
    case 'circle':
      return {
        d: `M ${f(cx)} ${f(cy - r)} A ${f(r)} ${f(r)} 0 1 1 ${f(cx - 0.1)} ${f(cy - r)} Z`,
        startX: cx,
        startY: cy - r,
        arrowX: cx + 38,
        arrowY: cy - r + 8,
      };
    case 'oval':
      return {
        d: `M ${f(cx)} ${f(cy - r * 0.72)} A ${f(r * 1.16)} ${f(r * 0.72)} 0 1 1 ${f(cx - 0.1)} ${f(cy - r * 0.72)} Z`,
        startX: cx,
        startY: cy - r * 0.72,
        arrowX: cx + 40,
        arrowY: cy - r * 0.72 + 6,
      };
    case 'square': {
      const s = r * 0.88;
      return {
        d: `M ${f(cx - s)} ${f(cy - s)} H ${f(cx + s)} V ${f(cy + s)} H ${f(cx - s)} Z`,
        startX: cx - s,
        startY: cy - s,
        arrowX: cx - s + 44,
        arrowY: cy - s,
      };
    }
    case 'triangle': {
      const topY = cy - r * 0.95;
      const botY = cy + r * 0.82;
      const halfW = r * 0.98;
      return {
        d: `M ${f(cx)} ${f(topY)} L ${f(cx + halfW)} ${f(botY)} L ${f(cx - halfW)} ${f(botY)} Z`,
        startX: cx,
        startY: topY,
        arrowX: cx + halfW * 0.25,
        arrowY: topY + (botY - topY) * 0.25,
      };
    }
    case 'diamond':
      return {
        d: `M ${f(cx)} ${f(cy - r * 1.02)} L ${f(cx + r * 0.82)} ${f(cy)} L ${f(cx)} ${f(cy + r * 1.02)} L ${f(cx - r * 0.82)} ${f(cy)} Z`,
        startX: cx,
        startY: cy - r * 1.02,
        arrowX: cx + r * 0.26,
        arrowY: cy - r * 0.7,
      };
    case 'hexagon': {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${f(x)} ${f(y)}`).join(' ') + ' Z';
      return {
        d,
        startX: pts[0][0],
        startY: pts[0][1],
        arrowX: pts[0][0] + (pts[1][0] - pts[0][0]) * 0.42,
        arrowY: pts[0][1] + (pts[1][1] - pts[0][1]) * 0.42,
      };
    }
    case 'heart': {
      const w = r * 1.02;
      const h = r * 0.96;
      return {
        d: `M ${f(cx)} ${f(cy + h * 0.92)} C ${f(cx - w * 1.15)} ${f(cy + h * 0.2)} ${f(cx - w * 1.1)} ${f(cy - h * 0.95)} ${f(cx)} ${f(cy - h * 0.28)} C ${f(cx + w * 1.1)} ${f(cy - h * 0.95)} ${f(cx + w * 1.15)} ${f(cy + h * 0.2)} ${f(cx)} ${f(cy + h * 0.92)} Z`,
        startX: cx,
        startY: cy - h * 0.28,
        arrowX: cx + w * 0.34,
        arrowY: cy - h * 0.56,
      };
    }
    case 'star':
    default: {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? r * 1.02 : r * 0.46;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
      const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${f(x)} ${f(y)}`).join(' ') + ' Z';
      return {
        d,
        startX: pts[0][0],
        startY: pts[0][1],
        arrowX: pts[0][0] + (pts[1][0] - pts[0][0]) * 0.58,
        arrowY: pts[0][1] + (pts[1][1] - pts[0][1]) * 0.58,
      };
    }
  }
}

function drawMiniArrow(x1: number, y1: number, x2: number, y2: number, color = '#1D4ED8'): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const ah = 10;
  const wing = 6.5;
  return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${color}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M ${f(x2 - ux * ah + px * wing)} ${f(y2 - uy * ah + py * wing)} L ${f(x2)} ${f(y2)} L ${f(x2 - ux * ah - px * wing)} ${f(y2 - uy * ah - py * wing)}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/**
 * 1. Kids Letter / Number / Shape Tracing SVG
 */
export function renderTracingSvg(puzzle: TracingPuzzle, side: 'front' | 'back'): string {
  const font = getFont(puzzle.lang);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 920" direction="ltr" style="width:100%;height:100%;display:block;" stroke-linecap="round" stroke-linejoin="round">`,
  ];

  if (side === 'back') {
    // Free-practice ruled rows + joyful star reward ribbon
    const rowCount = 5;
    for (let r = 0; r < rowCount; r++) {
      const yTop = 34 + r * 144;
      const yMid = yTop + 56;
      const yBot = yTop + 112;
      parts.push(`<rect x="24" y="${yTop}" width="752" height="112" rx="10" fill="#F8FAFC" opacity="0.55"/>`);
      parts.push(`<line x1="24" y1="${yTop}" x2="776" y2="${yTop}" stroke="#CBD5E1" stroke-width="2.5"/>`);
      parts.push(`<line x1="24" y1="${yMid}" x2="776" y2="${yMid}" stroke="#93C5FD" stroke-width="2.5" stroke-dasharray="10 9"/>`);
      parts.push(`<line x1="24" y1="${yBot}" x2="776" y2="${yBot}" stroke="#1E293B" stroke-width="3"/>`);
    }

    // Bottom award ribbon with 5 big colorable stars
    parts.push(`<rect x="70" y="772" width="660" height="122" rx="20" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="3" stroke-dasharray="10 7"/>`);
    const ribbonText = puzzle.lang === 'fa' ? 'آفرین! هر ردیف را کامل کردی یک ستاره رنگ کن' : 'Great job! Color a star for every row you finish!';
    parts.push(`<text x="400" y="806" font-family="${font}" font-size="18" font-weight="700" fill="#1D4ED8" text-anchor="middle">${esc(ribbonText)}</text>`);
    for (let s = 0; s < 5; s++) {
      const cx = 190 + s * 105;
      parts.push(`<polygon points="${smallStarPolygon(cx, 854, 28, 13)}" fill="#FFFFFF" stroke="#111827" stroke-width="3"/>`);
    }

    parts.push('</svg>');
    return parts.join('');
  }

  if (puzzle.category === 'shapes') {
    // 2x2 grid of big framed traceable shapes
    const positions = [
      { x: 18, y: 18 },
      { x: 414, y: 18 },
      { x: 18, y: 468 },
      { x: 414, y: 468 },
    ];
    puzzle.items.slice(0, 4).forEach((item, idx) => {
      const pos = positions[idx];
      const cx = pos.x + 184;
      const cy = pos.y + 186;
      const sh = getTracingShapePath(item.shapeId || 'circle', cx, cy, 118);
      const label = puzzle.lang === 'fa' ? item.labelFa : item.labelEn;

      parts.push(`<rect x="${pos.x}" y="${pos.y}" width="368" height="432" rx="20" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>`);
      parts.push(`<path d="${sh.d}" fill="#F8FAFC" stroke="#64748B" stroke-width="7.5" stroke-dasharray="14 14"/>`);
      parts.push(`<circle cx="${f(sh.startX)}" cy="${f(sh.startY)}" r="10" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2.5"/>`);
      parts.push(drawMiniArrow(sh.startX, sh.startY, sh.arrowX, sh.arrowY, '#1D4ED8'));
      parts.push(`<text x="${cx}" y="${pos.y + 388}" font-family="${font}" font-size="30" font-weight="800" fill="#111827" text-anchor="middle">${esc(label)}</text>`);
    });
    parts.push('</svg>');
    return parts.join('');
  }

  // Letters & Numbers: 4 tall ruled writing rows
  const isFa = puzzle.lang === 'fa';
  const isNumbers = puzzle.category === 'numbers';

  puzzle.items.slice(0, 4).forEach((item, r) => {
    const yTop = 26 + r * 228;
    const h = 178;
    const yMid = yTop + h * 0.5;
    const yBot = yTop + h;

    // Subtle tinted band + ruled lines
    parts.push(`<rect x="20" y="${yTop}" width="760" height="${h}" rx="12" fill="#F8FAFC" opacity="0.7"/>`);
    parts.push(`<line x1="20" y1="${yTop}" x2="780" y2="${yTop}" stroke="#CBD5E1" stroke-width="2.8"/>`);
    parts.push(`<line x1="20" y1="${yMid}" x2="780" y2="${yMid}" stroke="#93C5FD" stroke-width="2.8" stroke-dasharray="10 9"/>`);
    parts.push(`<line x1="20" y1="${yBot}" x2="780" y2="${yBot}" stroke="#1E293B" stroke-width="3.4"/>`);

    const isPair = item.glyph.length > 1 && !isFa;
    const glyphSize = isPair ? 84 : isFa ? 118 : 128;
    const baselineY = yBot - (isFa ? 54 : 30);

    // Solid model glyph on the left
    parts.push(`<text x="${isPair ? 118 : 116}" y="${baselineY}" font-family="${font}" font-size="${glyphSize}" font-weight="800" fill="#111827" text-anchor="middle">${esc(item.glyph)}</text>`);
    // Blue start dot & tiny directional nudge
    parts.push(`<circle cx="116" cy="${yTop + 20}" r="7" fill="#1D4ED8"/>`);
    parts.push(drawMiniArrow(126, yTop + 20, 162, yTop + 20, '#1D4ED8'));

    // For Numbers: small colorable counting stars right below the row
    if (isNumbers && item.count) {
      const cnt = Math.min(10, item.count);
      const startX = 240;
      const gap = 46;
      for (let s = 0; s < cnt; s++) {
        parts.push(`<polygon points="${smallStarPolygon(startX + s * gap, yBot + 24, 14, 6.5)}" fill="#FFFFFF" stroke="#111827" stroke-width="2.2"/>`);
      }
      const countLbl = isFa ? `${formatNumber(cnt, 'fa', puzzle.usePersianDigits)} ستاره رنگ کن` : `Color ${cnt}`;
      parts.push(`<text x="116" y="${yBot + 29}" font-family="${font}" font-size="16" font-weight="700" fill="#1D4ED8" text-anchor="middle">${esc(countLbl)}</text>`);
    }

    // Hollow dashed traceable glyphs across the row
    const colXs = isPair ? [314, 496, 678] : [290, 445, 600, 730];
    for (const cx of colXs) {
      parts.push(`<text x="${cx}" y="${baselineY}" font-family="${font}" font-size="${glyphSize}" font-weight="800" fill="none" stroke="#94A3B8" stroke-width="2.8" stroke-dasharray="6 6" text-anchor="middle">${esc(item.glyph)}</text>`);
    }
  });

  parts.push('</svg>');
  return parts.join('');
}

function shapeScaleTransform(
  vb: [number, number, number, number],
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
): { transform: string; scale: number } {
  const [vx, vy, vw, vh] = vb;
  const pad = 16;
  const sc = Math.min((boxW - pad * 2) / vw, (boxH - pad * 2) / vh);
  const tx = boxX + (boxW - vw * sc) / 2 - vx * sc;
  const ty = boxY + (boxH - vh * sc) / 2 - vy * sc;
  return { transform: `translate(${f(tx)},${f(ty)}) scale(${Number(sc.toFixed(4))})`, scale: sc };
}

/**
 * 2. Kids Shadow Matching SVG (5 pairs)
 */
export function renderShadowMatchingSvg(
  puzzle: ShadowMatchingPuzzle,
  side: 'front' | 'back',
): string {
  const font = getFont(puzzle.lang);
  const rowCenters = [98, 274, 450, 626, 802];
  const cardW = 196;
  const cardH = 148;
  const leftX = 34;
  const rightX = 570;
  const leftDotX = 258;
  const rightDotX = 542;
  const colors = ['#1D4ED8', '#059669', '#D97706', '#7C3AED', '#E11D48'];

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 920" direction="ltr" style="width:100%;height:100%;display:block;" stroke-linecap="round" stroke-linejoin="round">`,
  ];

  // Solution Bezier lines drawn UNDER cards & dots
  if (side === 'back') {
    puzzle.pairs.forEach((_, leftIdx) => {
      const rightIdx = puzzle.rightOrder.indexOf(leftIdx);
      if (rightIdx === -1) return;
      const y1 = rowCenters[leftIdx];
      const y2 = rowCenters[rightIdx];
      const col = colors[leftIdx % colors.length];
      parts.push(
        `<path d="M ${leftDotX} ${y1} C 365 ${y1}, 435 ${y2}, ${rightDotX} ${y2}" fill="none" stroke="${col}" stroke-width="6.5" stroke-dasharray="14 0"/>`,
      );
    });
  }

  puzzle.pairs.forEach((pair, i) => {
    const cy = rowCenters[i];
    const topY = cy - cardH / 2;

    // Left Card: crisp outline drawing
    parts.push(`<rect x="${leftX}" y="${topY}" width="${cardW}" height="${cardH}" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>`);
    const leftT = shapeScaleTransform(pair.viewBox, leftX, topY, cardW, cardH);
    parts.push(`<g transform="${leftT.transform}">`);
    const mainW = Math.max(4, 3.2 / leftT.scale);
    const detW = Math.max(3, 2.0 / leftT.scale);
    for (const d of pair.dotPaths) {
      parts.push(`<path d="${d}" fill="#FFFFFF" stroke="#111827" stroke-width="${f(mainW)}"/>`);
    }
    for (const d of pair.coloringPaths) {
      parts.push(`<path d="${d}" fill="none" stroke="#111827" stroke-width="${f(detW)}"/>`);
    }
    parts.push('</g>');

    // Left dot (numbered badge on back)
    const leftColor = side === 'back' ? colors[i % colors.length] : '#1D4ED8';
    parts.push(`<circle cx="${leftDotX}" cy="${cy}" r="${side === 'back' ? 16 : 11}" fill="${leftColor}" stroke="#FFFFFF" stroke-width="3"/>`);
    if (side === 'back') {
      const nStr = formatNumber(i + 1, puzzle.lang, puzzle.usePersianDigits);
      parts.push(`<text x="${leftDotX}" y="${cy + 6}" font-family="${font}" font-size="16" font-weight="800" fill="#FFFFFF" text-anchor="middle">${esc(nStr)}</text>`);
    }

    // Right Card: solid dark silhouette from rightOrder[i]
    const matchOrigIdx = puzzle.rightOrder[i];
    const shPair = puzzle.pairs[matchOrigIdx];
    parts.push(`<rect x="${rightX}" y="${topY}" width="${cardW}" height="${cardH}" rx="18" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="3"/>`);
    const rightT = shapeScaleTransform(shPair.viewBox, rightX, topY, cardW, cardH);
    parts.push(`<g transform="${rightT.transform}">`);
    const silW = Math.max(4, 3.2 / rightT.scale);
    for (const d of shPair.dotPaths) {
      parts.push(`<path d="${d}" fill="#1E293B" stroke="#1E293B" stroke-width="${f(silW)}"/>`);
    }
    parts.push('</g>');

    // Right dot
    const rightColor = side === 'back' ? colors[matchOrigIdx % colors.length] : '#111827';
    parts.push(`<circle cx="${rightDotX}" cy="${cy}" r="${side === 'back' ? 16 : 11}" fill="${rightColor}" stroke="#FFFFFF" stroke-width="3"/>`);
    if (side === 'back') {
      const nStr = formatNumber(matchOrigIdx + 1, puzzle.lang, puzzle.usePersianDigits);
      parts.push(`<text x="${rightDotX}" y="${cy + 6}" font-family="${font}" font-size="16" font-weight="800" fill="#FFFFFF" text-anchor="middle">${esc(nStr)}</text>`);
    }
  });

  parts.push('</svg>');
  return parts.join('');
}

/**
 * 3. Kids Spot-the-Difference Procedural Vector Scenes (800x360)
 */
function renderParkScene(diffs: Set<string>): string {
  const parts: string[] = [
    `<rect x="0" y="0" width="800" height="360" fill="#E0F2FE"/>`,
    `<path d="M 0 245 Q 200 198 420 238 Q 620 202 800 242 L 800 360 L 0 360 Z" fill="#BBF7D0" stroke="#111827" stroke-width="3"/>`,
    `<ellipse cx="515" cy="306" rx="108" ry="34" fill="#93C5FD" stroke="#111827" stroke-width="3"/>`,
    // Sun
    `<circle cx="112" cy="76" r="36" fill="#FDE047" stroke="#111827" stroke-width="3"/>`,
    `<circle cx="101" cy="70" r="3.5" fill="#111827"/>`,
    `<circle cx="123" cy="70" r="3.5" fill="#111827"/>`,
    // Base cloud
    `<path d="M 248 92 C 232 92 224 76 238 66 C 242 48 268 46 276 60 C 292 54 312 68 304 86 C 304 92 296 92 248 92 Z" fill="#FFFFFF" stroke="#111827" stroke-width="2.6"/>`,
    // Big tree
    `<rect x="166" y="218" width="28" height="72" rx="4" fill="#D97706" stroke="#111827" stroke-width="3"/>`,
    `<circle cx="180" cy="182" r="56" fill="#4ADE80" stroke="#111827" stroke-width="3"/>`,
    // House
    `<rect x="618" y="182" width="108" height="86" fill="#FEF3C7" stroke="#111827" stroke-width="3"/>`,
    `<polygon points="602,184 672,126 742,184" fill="#F87171" stroke="#111827" stroke-width="3"/>`,
    `<rect x="656" y="226" width="32" height="42" fill="#93C5FD" stroke="#111827" stroke-width="2.6"/>`,
    // Base flowers
    `<circle cx="272" cy="300" r="10" fill="#F472B6" stroke="#111827" stroke-width="2.2"/>`,
    `<circle cx="272" cy="300" r="4" fill="#FDE047"/>`,
    `<line x1="272" y1="310" x2="272" y2="332" stroke="#15803D" stroke-width="3"/>`,
  ];

  if (diffs.has('sun-rays')) {
    parts.push(`<path d="M 97 84 Q 112 98 127 84" fill="none" stroke="#111827" stroke-width="3.2"/>`);
  }
  if (diffs.has('bird')) {
    parts.push(`<path d="M 404 90 Q 418 68 432 86 Q 446 68 460 90" fill="none" stroke="#111827" stroke-width="3.8"/>`);
  }
  if (diffs.has('cloud-small')) {
    parts.push(`<path d="M 616 96 C 602 96 596 80 610 72 C 614 56 640 54 648 68 C 664 62 680 76 672 92 C 670 96 664 96 616 96 Z" fill="#FFFFFF" stroke="#111827" stroke-width="2.6"/>`);
  }
  if (diffs.has('tree-apple')) {
    parts.push(`<circle cx="185" cy="182" r="12" fill="#EF4444" stroke="#111827" stroke-width="2.5"/>`);
    parts.push(`<path d="M 185 170 Q 192 160 198 166" fill="none" stroke="#15803D" stroke-width="2.5"/>`);
  }
  if (diffs.has('kite')) {
    parts.push(`<polygon points="528,136 550,164 528,194 506,164" fill="#A78BFA" stroke="#111827" stroke-width="2.6"/>`);
    parts.push(`<line x1="528" y1="194" x2="512" y2="230" stroke="#111827" stroke-width="2"/>`);
    parts.push(`<circle cx="520" cy="212" r="4" fill="#FDE047" stroke="#111827" stroke-width="1.8"/>`);
  }
  if (diffs.has('house-window')) {
    parts.push(`<circle cx="672" cy="160" r="12" fill="#BAE6FD" stroke="#111827" stroke-width="2.5"/>`);
  }
  if (diffs.has('flower-pink')) {
    parts.push(`<line x1="342" y1="306" x2="342" y2="332" stroke="#15803D" stroke-width="3"/>`);
    parts.push(`<circle cx="342" cy="296" r="12" fill="#FDBA74" stroke="#111827" stroke-width="2.4"/>`);
    parts.push(`<circle cx="342" cy="296" r="5" fill="#FDE047"/>`);
  }
  if (diffs.has('pond-duck')) {
    parts.push(`<ellipse cx="520" cy="312" rx="18" ry="11" fill="#FDE047" stroke="#111827" stroke-width="2.5"/>`);
    parts.push(`<circle cx="534" cy="297" r="9" fill="#FDE047" stroke="#111827" stroke-width="2.5"/>`);
    parts.push(`<polygon points="542,295 552,298 542,302" fill="#F97316" stroke="#111827" stroke-width="1.8"/>`);
    parts.push(`<circle cx="536" cy="295" r="2" fill="#111827"/>`);
  }
  return parts.join('');
}

function renderOceanScene(diffs: Set<string>): string {
  const parts: string[] = [
    `<rect x="0" y="0" width="800" height="360" fill="#BAE6FD"/>`,
    `<path d="M 0 72 Q 100 54 200 72 T 400 72 T 600 72 T 800 72 L 800 360 L 0 360 Z" fill="#38BDF8" stroke="#111827" stroke-width="2.8"/>`,
    `<path d="M 0 282 Q 200 264 400 284 Q 600 302 800 278 L 800 360 L 0 360 Z" fill="#FDE68A" stroke="#111827" stroke-width="3"/>`,
    // Boat on top
    `<path d="M 276 62 L 388 62 L 372 86 L 292 86 Z" fill="#F87171" stroke="#111827" stroke-width="2.8"/>`,
    `<line x1="332" y1="62" x2="332" y2="28" stroke="#111827" stroke-width="3"/>`,
    // Big friendly fish
    `<path d="M 412 152 C 446 106 512 110 534 150 L 570 124 L 560 152 L 570 180 L 534 154 C 512 194 446 198 412 152 Z" fill="#FB923C" stroke="#111827" stroke-width="3"/>`,
    `<circle cx="448" cy="144" r="5" fill="#111827"/>`,
    // Clam shell
    `<path d="M 192 310 C 192 268 268 268 268 310 Z" fill="#FBCFE8" stroke="#111827" stroke-width="2.8"/>`,
    // Base seaweed
    `<path d="M 64 286 Q 52 252 68 220 Q 82 192 68 172" fill="none" stroke="#15803D" stroke-width="8"/>`,
  ];

  if (diffs.has('bubbles')) {
    parts.push(`<circle cx="196" cy="116" r="10" fill="#E0F2FE" stroke="#111827" stroke-width="2.2"/>`);
    parts.push(`<circle cx="182" cy="92" r="7" fill="#E0F2FE" stroke="#111827" stroke-width="2.2"/>`);
    parts.push(`<circle cx="208" cy="80" r="12" fill="#E0F2FE" stroke="#111827" stroke-width="2.2"/>`);
  }
  if (diffs.has('fish-hat')) {
    parts.push(`<polygon points="${smallStarPolygon(470, 128, 13, 6)}" fill="#FDE047" stroke="#111827" stroke-width="2.2"/>`);
  }
  if (diffs.has('jelly')) {
    parts.push(`<path d="M 652 126 C 652 88 712 88 712 126 Z" fill="#E9D5FF" stroke="#111827" stroke-width="2.6"/>`);
    parts.push(`<path d="M 664 126 Q 658 148 666 164 M 682 126 Q 682 150 680 168 M 700 126 Q 706 146 698 164" fill="none" stroke="#7C3AED" stroke-width="3.2"/>`);
  }
  if (diffs.has('boat-flag')) {
    parts.push(`<polygon points="332,30 364,42 332,54" fill="#FDE047" stroke="#111827" stroke-width="2.2"/>`);
  }
  if (diffs.has('pearl')) {
    parts.push(`<circle cx="230" cy="296" r="11" fill="#FFFFFF" stroke="#111827" stroke-width="2.4"/>`);
  }
  if (diffs.has('starfish')) {
    parts.push(`<polygon points="${smallStarPolygon(422, 304, 22, 9)}" fill="#F97316" stroke="#111827" stroke-width="2.5"/>`);
  }
  if (diffs.has('crab')) {
    parts.push(`<ellipse cx="616" cy="302" rx="22" ry="14" fill="#EF4444" stroke="#111827" stroke-width="2.6"/>`);
    parts.push(`<circle cx="607" cy="284" r="4" fill="#111827"/><circle cx="625" cy="284" r="4" fill="#111827"/>`);
    parts.push(`<path d="M 594 298 L 580 286 M 638 298 L 652 286" stroke="#EF4444" stroke-width="5"/>`);
  }
  if (diffs.has('seaweed-leaf')) {
    parts.push(`<path d="M 96 286 Q 112 246 94 206 Q 82 182 96 164" fill="none" stroke="#16A34A" stroke-width="8"/>`);
  }
  return parts.join('');
}

function renderSpaceScene(diffs: Set<string>): string {
  const parts: string[] = [
    `<rect x="0" y="0" width="800" height="360" fill="#1E293B"/>`,
    // Small background stars
    `<circle cx="60" cy="210" r="2.5" fill="#FFFFFF"/><circle cx="310" cy="48" r="2.5" fill="#FFFFFF"/><circle cx="748" cy="180" r="2.5" fill="#FFFFFF"/><circle cx="150" cy="60" r="2" fill="#FFFFFF"/><circle cx="570" cy="42" r="2.5" fill="#FFFFFF"/>`,
    // Moon ground
    `<path d="M 0 264 Q 200 226 420 262 Q 620 228 800 260 L 800 360 L 0 360 Z" fill="#CBD5E1" stroke="#0F172A" stroke-width="3"/>`,
    // Planet
    `<circle cx="660" cy="98" r="36" fill="#FB923C" stroke="#FFFFFF" stroke-width="2.5"/>`,
    // Rocket
    `<path d="M 205 110 C 234 148 238 202 232 232 L 178 232 C 172 202 176 148 205 110 Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="3"/>`,
    `<path d="M 178 198 L 154 238 L 178 232 Z M 232 198 L 256 238 L 232 232 Z" fill="#EF4444" stroke="#0F172A" stroke-width="2.5"/>`,
    `<circle cx="205" cy="156" r="14" fill="#38BDF8" stroke="#0F172A" stroke-width="2.5"/>`,
    `<path d="M 190 232 L 205 262 L 220 232" fill="#FDE047" stroke="#F97316" stroke-width="2.5"/>`,
    // Base crater
    `<ellipse cx="268" cy="306" rx="34" ry="12" fill="#94A3B8" stroke="#475569" stroke-width="2"/>`,
  ];

  if (diffs.has('ring-moon')) {
    parts.push(`<ellipse cx="660" cy="98" rx="64" ry="15" transform="rotate(-18 660 98)" fill="none" stroke="#FDE047" stroke-width="6"/>`);
  }
  if (diffs.has('shooting-star')) {
    parts.push(`<line x1="378" y1="90" x2="432" y2="62" stroke="#FDE047" stroke-width="5"/>`);
    parts.push(`<polygon points="${smallStarPolygon(438, 60, 14, 6)}" fill="#FDE047"/>`);
  }
  if (diffs.has('rocket-window')) {
    parts.push(`<circle cx="205" cy="196" r="12" fill="#A78BFA" stroke="#0F172A" stroke-width="2.5"/>`);
  }
  if (diffs.has('ufo')) {
    parts.push(`<ellipse cx="525" cy="198" rx="34" ry="12" fill="#4ADE80" stroke="#0F172A" stroke-width="2.6"/>`);
    parts.push(`<path d="M 505 194 C 505 170 545 170 545 194 Z" fill="#BAE6FD" stroke="#0F172A" stroke-width="2.2"/>`);
  }
  if (diffs.has('star-big')) {
    parts.push(`<polygon points="${smallStarPolygon(96, 92, 22, 9)}" fill="#FDE047" stroke="#FFFFFF" stroke-width="2"/>`);
  }
  if (diffs.has('crater')) {
    parts.push(`<ellipse cx="374" cy="294" rx="28" ry="11" fill="#64748B" stroke="#334155" stroke-width="2.2"/>`);
  }
  if (diffs.has('flag')) {
    parts.push(`<line x1="544" y1="262" x2="544" y2="314" stroke="#0F172A" stroke-width="4"/>`);
    parts.push(`<rect x="544" y="262" width="38" height="24" fill="#3B82F6" stroke="#0F172A" stroke-width="2.2"/>`);
  }
  if (diffs.has('antenna')) {
    parts.push(`<rect x="692" y="232" width="28" height="32" rx="8" fill="#4ADE80" stroke="#0F172A" stroke-width="2.4"/>`);
    parts.push(`<circle cx="700" cy="244" r="3" fill="#0F172A"/><circle cx="712" cy="244" r="3" fill="#0F172A"/>`);
    parts.push(`<line x1="706" y1="232" x2="706" y2="218" stroke="#0F172A" stroke-width="2.5"/><circle cx="706" cy="215" r="4" fill="#FDE047"/>`);
  }
  return parts.join('');
}

function renderFarmScene(diffs: Set<string>): string {
  const parts: string[] = [
    `<rect x="0" y="0" width="800" height="360" fill="#E0F2FE"/>`,
    `<path d="M 0 242 Q 240 212 460 246 Q 660 216 800 240 L 800 360 L 0 360 Z" fill="#86EFAC" stroke="#111827" stroke-width="3"/>`,
    // Sun
    `<circle cx="678" cy="78" r="34" fill="#FDE047" stroke="#111827" stroke-width="3"/>`,
    // Barn
    `<rect x="172" y="158" width="146" height="118" fill="#EF4444" stroke="#111827" stroke-width="3"/>`,
    `<polygon points="154,160 245,94 336,160" fill="#991B1B" stroke="#111827" stroke-width="3"/>`,
    `<rect x="210" y="206" width="70" height="70" fill="#FFFFFF" stroke="#111827" stroke-width="3"/>`,
    `<line x1="210" y1="206" x2="280" y2="276" stroke="#111827" stroke-width="2.5"/>`,
    `<line x1="280" y1="206" x2="210" y2="276" stroke="#111827" stroke-width="2.5"/>`,
    // Wooden fence
    `<line x1="360" y1="242" x2="588" y2="242" stroke="#92400E" stroke-width="7"/>`,
    `<line x1="360" y1="264" x2="588" y2="264" stroke="#92400E" stroke-width="7"/>`,
    `<rect x="380" y="226" width="12" height="58" fill="#B45309" stroke="#111827" stroke-width="2"/>`,
    `<rect x="466" y="226" width="12" height="58" fill="#B45309" stroke="#111827" stroke-width="2"/>`,
    `<rect x="552" y="226" width="12" height="58" fill="#B45309" stroke="#111827" stroke-width="2"/>`,
    // Cloud
    `<path d="M 102 90 C 86 90 80 74 96 66 C 102 48 128 48 136 64 C 154 58 170 72 162 86 C 160 90 152 90 102 90 Z" fill="#FFFFFF" stroke="#111827" stroke-width="2.5"/>`,
  ];

  if (diffs.has('barn-star')) {
    parts.push(`<polygon points="${smallStarPolygon(245, 146, 16, 7)}" fill="#FDE047" stroke="#111827" stroke-width="2"/>`);
  }
  if (diffs.has('weather-vane')) {
    parts.push(`<line x1="245" y1="94" x2="245" y2="62" stroke="#111827" stroke-width="3.2"/>`);
    parts.push(`<polygon points="245,62 276,72 245,82" fill="#3B82F6" stroke="#111827" stroke-width="2"/>`);
  }
  if (diffs.has('sun-glasses')) {
    parts.push(`<circle cx="668" cy="74" r="3.5" fill="#111827"/>`);
    parts.push(`<path d="M 684 74 Q 689 69 694 74" fill="none" stroke="#111827" stroke-width="2.8"/>`);
    parts.push(`<path d="M 664 88 Q 678 100 692 88" fill="none" stroke="#111827" stroke-width="2.8"/>`);
  }
  if (diffs.has('bird-fence')) {
    parts.push(`<ellipse cx="472" cy="218" rx="13" ry="10" fill="#38BDF8" stroke="#111827" stroke-width="2.2"/>`);
    parts.push(`<polygon points="484,216 493,219 484,222" fill="#F97316" stroke="#111827" stroke-width="1.6"/>`);
  }
  if (diffs.has('extra-sheep')) {
    parts.push(`<circle cx="642" cy="282" r="16" fill="#FDE047" stroke="#111827" stroke-width="2.5"/>`);
    parts.push(`<circle cx="654" cy="264" r="10" fill="#FDE047" stroke="#111827" stroke-width="2.5"/>`);
    parts.push(`<polygon points="663,263 672,266 663,269" fill="#F97316" stroke="#111827" stroke-width="1.6"/>`);
  }
  if (diffs.has('cloud-bird')) {
    parts.push(`<path d="M 416 90 C 402 90 396 74 412 66 C 416 50 442 50 450 64 C 466 58 482 72 474 86 C 472 90 464 90 416 90 Z" fill="#FFFFFF" stroke="#111827" stroke-width="2.5"/>`);
  }
  if (diffs.has('flower-barn')) {
    parts.push(`<line x1="112" y1="302" x2="112" y2="334" stroke="#15803D" stroke-width="3.5"/>`);
    parts.push(`<circle cx="112" cy="296" r="16" fill="#FDE047" stroke="#111827" stroke-width="2.4"/>`);
    parts.push(`<circle cx="112" cy="296" r="7" fill="#92400E"/>`);
  }
  if (diffs.has('tractor-smoke')) {
    parts.push(`<line x1="485" y1="176" x2="485" y2="210" stroke="#111827" stroke-width="2"/>`);
    parts.push(`<ellipse cx="485" cy="154" rx="16" ry="20" fill="#F472B6" stroke="#111827" stroke-width="2.5"/>`);
  }
  return parts.join('');
}

function renderScene(sceneId: SpotSceneId, diffs: Set<string>): string {
  switch (sceneId) {
    case 'ocean':
      return renderOceanScene(diffs);
    case 'space':
      return renderSpaceScene(diffs);
    case 'farm':
      return renderFarmScene(diffs);
    case 'park':
    default:
      return renderParkScene(diffs);
  }
}

export function renderSpotDifferenceSvg(
  puzzle: SpotDifferencePuzzle,
  side: 'front' | 'back',
): string {
  const font = getFont(puzzle.lang);
  const diffSet = new Set(puzzle.activeDiffIds);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 920" direction="ltr" style="width:100%;height:100%;display:block;" stroke-linecap="round" stroke-linejoin="round">`,
  ];

  if (side === 'front') {
    const badgeA = puzzle.lang === 'fa' ? 'الف' : 'A';
    const badgeB = puzzle.lang === 'fa' ? 'ب' : 'B';

    // Picture A (original)
    parts.push(`<g transform="translate(0, 12)">`);
    parts.push(`<clipPath id="spotClipA"><rect x="0" y="0" width="800" height="360" rx="18"/></clipPath>`);
    parts.push(`<g clip-path="url(#spotClipA)">${renderScene(puzzle.sceneId, new Set())}</g>`);
    parts.push(`<rect x="1.5" y="1.5" width="797" height="357" rx="18" fill="none" stroke="#111827" stroke-width="3.5"/>`);
    parts.push(`<circle cx="38" cy="38" r="22" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="3.5"/>`);
    parts.push(`<text x="38" y="45" font-family="${font}" font-size="22" font-weight="800" fill="#1D4ED8" text-anchor="middle">${badgeA}</text>`);
    parts.push('</g>');

    // Picture B (with 5 differences)
    parts.push(`<g transform="translate(0, 412)">`);
    parts.push(`<clipPath id="spotClipB"><rect x="0" y="0" width="800" height="360" rx="18"/></clipPath>`);
    parts.push(`<g clip-path="url(#spotClipB)">${renderScene(puzzle.sceneId, diffSet)}</g>`);
    parts.push(`<rect x="1.5" y="1.5" width="797" height="357" rx="18" fill="none" stroke="#111827" stroke-width="3.5"/>`);
    parts.push(`<circle cx="38" cy="38" r="22" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="3.5"/>`);
    parts.push(`<text x="38" y="45" font-family="${font}" font-size="22" font-weight="800" fill="#1D4ED8" text-anchor="middle">${badgeB}</text>`);
    parts.push('</g>');

    // Bottom 5-star checklist strip
    parts.push(`<rect x="90" y="806" width="620" height="90" rx="20" fill="#EFF6FF" stroke="#93C5FD" stroke-width="3" stroke-dasharray="10 8"/>`);
    const prompt = puzzle.lang === 'fa' ? 'هر تفاوتی پیدا کردی یک ستاره رنگ کن:' : 'Color a star for each difference you find:';
    parts.push(`<text x="400" y="836" font-family="${font}" font-size="16" font-weight="700" fill="#1D4ED8" text-anchor="middle">${esc(prompt)}</text>`);
    for (let i = 0; i < puzzle.diffCount; i++) {
      parts.push(`<polygon points="${smallStarPolygon(240 + i * 80, 868, 20, 9)}" fill="#FFFFFF" stroke="#111827" stroke-width="2.6"/>`);
    }
  } else {
    // Back Answer Key: large Picture B with numbered dashed circles + 2-column legend
    parts.push(`<g transform="translate(0, 24)">`);
    parts.push(`<clipPath id="spotClipAns"><rect x="0" y="0" width="800" height="360" rx="18"/></clipPath>`);
    parts.push(`<g clip-path="url(#spotClipAns)">${renderScene(puzzle.sceneId, diffSet)}</g>`);
    parts.push(`<rect x="1.5" y="1.5" width="797" height="357" rx="18" fill="none" stroke="#111827" stroke-width="3.5"/>`);
    puzzle.differences.forEach((d, i) => {
      const nStr = formatNumber(i + 1, puzzle.lang, puzzle.usePersianDigits);
      parts.push(`<circle cx="${d.cx}" cy="${d.cy}" r="${d.r}" fill="none" stroke="#DC2626" stroke-width="5.5" stroke-dasharray="10 6"/>`);
      parts.push(`<circle cx="${d.cx + d.r * 0.7}" cy="${d.cy - d.r * 0.7}" r="16" fill="#DC2626" stroke="#FFFFFF" stroke-width="2.5"/>`);
      parts.push(`<text x="${d.cx + d.r * 0.7}" y="${d.cy - d.r * 0.7 + 6}" font-family="${font}" font-size="16" font-weight="800" fill="#FFFFFF" text-anchor="middle">${esc(nStr)}</text>`);
    });
    parts.push('</g>');

    const legendTitle = puzzle.lang === 'fa' ? 'پنج تفاوت در تصویر ب:' : 'All 5 Differences in Picture B:';
    parts.push(`<text x="400" y="456" font-family="${font}" font-size="24" font-weight="800" fill="#111827" text-anchor="middle">${esc(legendTitle)}</text>`);
    puzzle.differences.forEach((d, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 56 + col * 364;
      const by = 496 + row * 116;
      const label = puzzle.lang === 'fa' ? d.labelFa : d.labelEn;
      const nStr = formatNumber(i + 1, puzzle.lang, puzzle.usePersianDigits);
      parts.push(`<rect x="${bx}" y="${by}" width="324" height="86" rx="16" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2.6"/>`);
      parts.push(`<circle cx="${bx + 44}" cy="${by + 43}" r="22" fill="#DC2626"/>`);
      parts.push(`<text x="${bx + 44}" y="${by + 51}" font-family="${font}" font-size="22" font-weight="800" fill="#FFFFFF" text-anchor="middle">${esc(nStr)}</text>`);
      parts.push(`<text x="${bx + 190}" y="${by + 50}" font-family="${font}" font-size="22" font-weight="700" fill="#111827" text-anchor="middle">${esc(label)}</text>`);
    });
  }

  parts.push('</svg>');
  return parts.join('');
}

/**
 * 4. Kids Icons & Count-and-Color / Cut-and-Paste SVG
 */
function renderKidsIcon(iconId: string, cx: number, cy: number, size: number, filled: boolean): string {
  const s = size / 60;
  const gStart = `<g transform="translate(${f(cx)},${f(cy)}) scale(${f(s)})">`;
  const stroke = '#111827';
  const sw = 3.2;
  switch (iconId) {
    case 'star':
      return `${gStart}<polygon points="${smallStarPolygon(0, 0, 24, 11)}" fill="${filled ? '#FDE047' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/></g>`;
    case 'apple':
      return `${gStart}
        <path d="M 0 -16 C -18 -20 -24 6 -12 20 C -6 26 0 22 0 22 C 0 22 6 26 12 20 C 24 6 18 -20 0 -16 Z" fill="${filled ? '#FCA5A5' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/>
        <path d="M 0 -16 Q 2 -26 6 -27" fill="none" stroke="#92400E" stroke-width="3.2"/>
        <ellipse cx="9" cy="-21" rx="8" ry="4.5" transform="rotate(-24 9 -21)" fill="${filled ? '#86EFAC' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.4"/>
      </g>`;
    case 'heart':
      return `${gStart}<path d="M 0 22 C -26 4 -24 -22 -10 -22 C -3 -22 0 -14 0 -14 C 0 -14 3 -22 10 -22 C 24 -22 26 4 0 22 Z" fill="${filled ? '#F9A8D4' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/></g>`;
    case 'flower':
      return `${gStart}
        <circle cx="0" cy="-14" r="9" fill="${filled ? '#BFDBFE' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <circle cx="13" cy="-4" r="9" fill="${filled ? '#BFDBFE' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <circle cx="8" cy="11" r="9" fill="${filled ? '#BFDBFE' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <circle cx="-8" cy="11" r="9" fill="${filled ? '#BFDBFE' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <circle cx="-13" cy="-4" r="9" fill="${filled ? '#BFDBFE' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <circle cx="0" cy="0" r="8" fill="${filled ? '#FDE047' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
      </g>`;
    case 'fish':
      return `${gStart}
        <path d="M -22 0 C -12 -16 8 -14 14 -3 L 24 -12 L 21 0 L 24 12 L 14 3 C 8 14 -12 16 -22 0 Z" fill="${filled ? '#93C5FD' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/>
        <circle cx="-10" cy="-3" r="2.6" fill="#111827"/>
      </g>`;
    case 'butterfly':
      return `${gStart}
        <ellipse cx="-12" cy="-8" rx="11" ry="12" fill="${filled ? '#DDD6FE' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <ellipse cx="12" cy="-8" rx="11" ry="12" fill="${filled ? '#DDD6FE' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <ellipse cx="-10" cy="10" rx="8" ry="10" fill="${filled ? '#FBCFE8' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <ellipse cx="10" cy="10" rx="8" ry="10" fill="${filled ? '#FBCFE8' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.8"/>
        <rect x="-3.5" y="-14" width="7" height="30" rx="3.5" fill="${filled ? '#111827' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.6"/>
      </g>`;
    case 'sun':
      return `${gStart}
        <circle cx="0" cy="0" r="14" fill="${filled ? '#FDE047' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/>
        <path d="M 0 -24 V -18 M 0 18 V 24 M -24 0 H -18 M 18 0 H 24 M -17 -17 L -13 -13 M 13 13 L 17 17 M 17 -17 L 13 -13 M -13 13 L -17 17" stroke="${stroke}" stroke-width="3"/>
      </g>`;
    case 'cupcake':
      return `${gStart}
        <polygon points="-14,4 14,4 10,24 -10,24" fill="${filled ? '#FDBA74' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/>
        <path d="M -18 4 C -18 -14 18 -14 18 4 Z" fill="${filled ? '#F9A8D4' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/>
        <circle cx="0" cy="-14" r="5" fill="${filled ? '#EF4444' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.6"/>
      </g>`;
    case 'balloon':
      return `${gStart}
        <ellipse cx="0" cy="-6" rx="15" ry="19" fill="${filled ? '#A5F3FC' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/>
        <polygon points="-4,13 4,13 0,18" fill="${filled ? '#A5F3FC' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.2"/>
        <path d="M 0 18 Q -5 24 2 28" fill="none" stroke="${stroke}" stroke-width="2.4"/>
      </g>`;
    case 'paw':
    default:
      return `${gStart}
        <ellipse cx="0" cy="8" rx="13" ry="10" fill="${filled ? '#CBD5E1' : '#FFFFFF'}" stroke="${stroke}" stroke-width="${sw}"/>
        <circle cx="-13" cy="-8" r="5.5" fill="${filled ? '#CBD5E1' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.6"/>
        <circle cx="-4" cy="-15" r="5.5" fill="${filled ? '#CBD5E1' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.6"/>
        <circle cx="5" cy="-15" r="5.5" fill="${filled ? '#CBD5E1' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.6"/>
        <circle cx="14" cy="-8" r="5.5" fill="${filled ? '#CBD5E1' : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.6"/>
      </g>`;
  }
}

export function renderCountColorSvg(
  puzzle: CountColorPuzzle,
  side: 'front' | 'back',
): string {
  const font = getFont(puzzle.lang);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 920" direction="ltr" style="width:100%;height:100%;display:block;" stroke-linecap="round" stroke-linejoin="round">`,
  ];

  if (puzzle.activityMode === 'count' && puzzle.countRows) {
    puzzle.countRows.forEach((row, r) => {
      const y = 24 + r * 224;
      const h = 198;
      parts.push(`<rect x="20" y="${y}" width="760" height="${h}" rx="20" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>`);

      // Place up to 8 icons neatly inside [44..590]
      const cols = row.count <= 4 ? row.count : Math.ceil(row.count / 2);
      const rowsNeeded = row.count <= 4 ? 1 : 2;
      const iconSize = rowsNeeded === 1 ? 84 : 68;
      const xStart = 96;
      const xStep = cols === 1 ? 0 : Math.min(126, 440 / Math.max(1, cols - 1));

      for (let i = 0; i < row.count; i++) {
        const rr = rowsNeeded === 1 ? 0 : Math.floor(i / cols);
        const cc = rowsNeeded === 1 ? i : i % cols;
        const cx = xStart + cc * xStep;
        const cy = rowsNeeded === 1 ? y + h / 2 - 4 : y + 58 + rr * 82;
        parts.push(renderKidsIcon(row.iconId, cx, cy, iconSize, side === 'back'));
        if (side === 'back') {
          const nStr = formatNumber(i + 1, puzzle.lang, puzzle.usePersianDigits);
          parts.push(`<text x="${f(cx)}" y="${f(cy + (rowsNeeded === 1 ? 56 : 42))}" font-family="${font}" font-size="16" font-weight="800" fill="#1D4ED8" text-anchor="middle">${esc(nStr)}</text>`);
        }
      }

      // Dashed answer box on right
      const bx = 626;
      const by = y + (h - 118) / 2;
      parts.push(`<rect x="${bx}" y="${by}" width="118" height="118" rx="18" fill="${side === 'back' ? '#EFF6FF' : '#F8FAFC'}" stroke="#1D4ED8" stroke-width="4" stroke-dasharray="10 8"/>`);
      if (side === 'back') {
        const ans = formatNumber(row.count, puzzle.lang, puzzle.usePersianDigits);
        parts.push(`<text x="${bx + 59}" y="${by + 80}" font-family="${font}" font-size="60" font-weight="800" fill="#1D4ED8" text-anchor="middle">${esc(ans)}</text>`);
      }
    });
    parts.push('</svg>');
    return parts.join('');
  }

  // Cut & Paste Pattern Strips Mode
  const pRows = puzzle.patternRows || [];
  const cTiles = puzzle.cutTiles || [];

  pRows.forEach((row, r) => {
    const y = 30 + r * 156;
    const boxSize = 110;
    const gap = 16;
    const startX = 32;

    row.sequence.forEach((iconId, i) => {
      const bx = startX + i * (boxSize + gap);
      parts.push(`<rect x="${bx}" y="${y}" width="${boxSize}" height="${boxSize}" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>`);
      parts.push(renderKidsIcon(iconId, bx + boxSize / 2, y + boxSize / 2, 74, true));
    });

    // 6th slot: glue target box
    const gx = startX + 5 * (boxSize + gap);
    parts.push(`<rect x="${gx}" y="${y}" width="${boxSize}" height="${boxSize}" rx="16" fill="${side === 'back' ? '#EFF6FF' : '#F8FAFC'}" stroke="#1D4ED8" stroke-width="4" stroke-dasharray="10 8"/>`);
    if (side === 'back') {
      parts.push(renderKidsIcon(row.answerIcon, gx + boxSize / 2, y + boxSize / 2, 76, true));
    } else {
      parts.push(`<text x="${gx + boxSize / 2}" y="${y + 72}" font-family="${font}" font-size="52" font-weight="800" fill="#93C5FD" text-anchor="middle">?</text>`);
    }
  });

  if (side === 'front') {
    // Dashed cut line with scissors vector icon
    parts.push(`<line x1="20" y1="680" x2="780" y2="680" stroke="#475569" stroke-width="3.5" stroke-dasharray="14 10"/>`);
    parts.push(`<g transform="translate(56,680)">
      <circle cx="-12" cy="-9" r="7.5" fill="#FFFFFF" stroke="#111827" stroke-width="3"/>
      <circle cx="-12" cy="9" r="7.5" fill="#FFFFFF" stroke="#111827" stroke-width="3"/>
      <line x1="-6" y1="-5" x2="20" y2="8" stroke="#111827" stroke-width="3.2"/>
      <line x1="-6" y1="5" x2="20" y2="-8" stroke="#111827" stroke-width="3.2"/>
    </g>`);
    const cutLabel = puzzle.lang === 'fa' ? 'از روی خط‌چین ببر و بالا بچسبان' : 'Cut along the line and glue into the matching box above';
    parts.push(`<text x="415" y="716" font-family="${font}" font-size="18" font-weight="700" fill="#475569" text-anchor="middle">${esc(cutLabel)}</text>`);

    cTiles.slice(0, 4).forEach((tile, i) => {
      const tx = 58 + i * 184;
      const ty = 746;
      parts.push(`<rect x="${tx}" y="${ty}" width="132" height="132" rx="18" fill="#FFFFFF" stroke="#111827" stroke-width="3.2" stroke-dasharray="10 7"/>`);
      parts.push(renderKidsIcon(tile.iconId, tx + 66, ty + 66, 86, true));
    });
  } else {
    const doneTxt = puzzle.lang === 'fa' ? 'الگوهای کامل‌شده در ردیف‌های بالا نمایش داده شده‌اند' : 'Completed pattern answers are highlighted in the blue boxes above';
    parts.push(`<rect x="74" y="716" width="652" height="106" rx="20" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="3" stroke-dasharray="10 7"/>`);
    parts.push(`<text x="400" y="776" font-family="${font}" font-size="22" font-weight="700" fill="#1D4ED8" text-anchor="middle">${esc(doneTxt)}</text>`);
  }

  parts.push('</svg>');
  return parts.join('');
}
