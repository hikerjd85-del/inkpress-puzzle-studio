import type { KidsMazeIconPairId, MazePuzzle, Point2D, WallSegment } from '@/lib/types';

function f(n: number): string {
  return Number(n.toFixed(1)).toString();
}

function renderMazeArrow(seg: WallSegment): string {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const ah = 16;
  const wing = 11;
  return `<g fill="none" stroke="#1D4ED8" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
    <line x1="${f(seg.x1)}" y1="${f(seg.y1)}" x2="${f(seg.x2)}" y2="${f(seg.y2)}" />
    <path d="M ${f(seg.x2 - ux * ah + px * wing)} ${f(seg.y2 - uy * ah + py * wing)} L ${f(seg.x2)} ${f(seg.y2)} L ${f(seg.x2 - ux * ah - px * wing)} ${f(seg.y2 - uy * ah - py * wing)}" />
  </g>`;
}

function arcToSvgD(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${f(x1)} ${f(y1)} A ${f(r)} ${f(r)} 0 ${largeArc} 1 ${f(x2)} ${f(y2)}`;
}

function buildPolylineD(pts: Point2D[]): string {
  if (pts.length === 0) return '';
  let d = `M ${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${f(pts[i].x)} ${f(pts[i].y)}`;
  }
  return d;
}

function renderKidsIcon(icon: string, x: number, y: number, r: number): string {
  const s = r * 0.032; // normalized to 60x60 local space centered at (0,0)
  const gStart = `<g transform="translate(${f(x)},${f(y)}) scale(${f(s)})">`;
  switch (icon) {
    case 'bunny':
      return `${gStart}
        <ellipse cx="-8" cy="-16" rx="5" ry="12" fill="#E0E7FF" stroke="#111827" stroke-width="2.4"/>
        <ellipse cx="8" cy="-16" rx="5" ry="12" fill="#E0E7FF" stroke="#111827" stroke-width="2.4"/>
        <circle cx="0" cy="4" r="14" fill="#FFFFFF" stroke="#111827" stroke-width="2.6"/>
        <circle cx="-5" cy="1" r="2" fill="#111827"/>
        <circle cx="5" cy="1" r="2" fill="#111827"/>
        <polygon points="-2.5,6 2.5,6 0,9" fill="#1D4ED8"/>
      </g>`;
    case 'carrot':
      return `${gStart}
        <path d="M -9 -6 L 9 -6 L 0 22 Z" fill="#FDBA74" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M 0 -6 L -8 -18 M 0 -6 L 0 -20 M 0 -6 L 8 -18" stroke="#15803D" stroke-width="3" stroke-linecap="round"/>
        <path d="M -4 3 L 2 3 M -2 10 L 3 10" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/>
      </g>`;
    case 'rocket':
      return `${gStart}
        <path d="M 0 -22 C 9 -10 10 6 8 14 L -8 14 C -10 6 -9 -10 0 -22 Z" fill="#DBEAFE" stroke="#111827" stroke-width="2.4"/>
        <path d="M -8 6 L -15 16 L -8 14 Z M 8 6 L 15 16 L 8 14 Z" fill="#1D4ED8" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="0" cy="-2" r="4.5" fill="#FFFFFF" stroke="#111827" stroke-width="2"/>
        <path d="M -4 14 L 0 23 L 4 14" fill="#F59E0B" stroke="#111827" stroke-width="1.8"/>
      </g>`;
    case 'star':
      return `${gStart}
        <polygon points="0,-21 5.8,-7 20,-7 8.5,2.5 12.8,17 0,8.5 -12.8,17 -8.5,2.5 -20,-7 -5.8,-7" fill="#FDE68A" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
      </g>`;
    case 'bee':
      return `${gStart}
        <ellipse cx="-8" cy="-10" rx="8" ry="6" fill="#E0F2FE" stroke="#111827" stroke-width="2"/>
        <ellipse cx="8" cy="-10" rx="8" ry="6" fill="#E0F2FE" stroke="#111827" stroke-width="2"/>
        <ellipse cx="0" cy="2" rx="14" ry="11" fill="#FDE047" stroke="#111827" stroke-width="2.4"/>
        <line x1="-6" y1="-8" x2="-6" y2="12" stroke="#111827" stroke-width="3"/>
        <line x1="2" y1="-9" x2="2" y2="13" stroke="#111827" stroke-width="3"/>
        <circle cx="9" cy="-1" r="1.8" fill="#111827"/>
      </g>`;
    case 'flower':
      return `${gStart}
        <circle cx="0" cy="-12" r="7" fill="#BFDBFE" stroke="#111827" stroke-width="2"/>
        <circle cx="11" cy="-4" r="7" fill="#BFDBFE" stroke="#111827" stroke-width="2"/>
        <circle cx="7" cy="9" r="7" fill="#BFDBFE" stroke="#111827" stroke-width="2"/>
        <circle cx="-7" cy="9" r="7" fill="#BFDBFE" stroke="#111827" stroke-width="2"/>
        <circle cx="-11" cy="-4" r="7" fill="#BFDBFE" stroke="#111827" stroke-width="2"/>
        <circle cx="0" cy="0" r="6.5" fill="#FDE047" stroke="#111827" stroke-width="2"/>
      </g>`;
    case 'cat':
      return `${gStart}
        <path d="M -14 -4 L -12 -18 L -3 -10 Q 0 -11 3 -10 L 12 -18 L 14 -4 C 16 10 8 16 0 16 C -8 16 -16 10 -14 -4 Z" fill="#FFFFFF" stroke="#111827" stroke-width="2.4"/>
        <circle cx="-5" cy="1" r="2" fill="#111827"/>
        <circle cx="5" cy="1" r="2" fill="#111827"/>
        <path d="M -2.5 6 L 2.5 6 L 0 8.5 Z" fill="#1D4ED8"/>
      </g>`;
    case 'fish':
      return `${gStart}
        <path d="M -16 0 C -10 -12 4 -12 10 -3 L 20 -10 L 17 0 L 20 10 L 10 3 C 4 12 -10 12 -16 0 Z" fill="#BAE6FD" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="-7" cy="-2" r="2.2" fill="#111827"/>
      </g>`;
    case 'boat':
      return `${gStart}
        <path d="M 0 -19 L 15 4 L 2 4 L 2 8 L 18 8 L 12 19 L -12 19 L -18 8 L -2 8 L -2 4 L -11 4 Z" fill="#DBEAFE" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="0" y1="-19" x2="0" y2="8" stroke="#111827" stroke-width="2.4"/>
      </g>`;
    case 'island':
      return `${gStart}
        <path d="M -19 14 Q 0 1 19 14 Z" fill="#FDE68A" stroke="#111827" stroke-width="2.2"/>
        <path d="M -2 6 Q -4 -5 0 -11" stroke="#111827" stroke-width="3" fill="none"/>
        <path d="M 0 -11 Q -12 -16 -16 -8 M 0 -11 Q 10 -18 16 -9 M 0 -11 Q -6 -20 4 -19" stroke="#15803D" stroke-width="3" stroke-linecap="round" fill="none"/>
      </g>`;
    case 'car':
      return `${gStart}
        <path d="M -19 8 L -19 -2 L -11 -4 L -6 -13 L 8 -13 L 13 -4 L 19 -1 L 19 8 Z" fill="#DBEAFE" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="-10" cy="9" r="5" fill="#FFFFFF" stroke="#111827" stroke-width="2.4"/>
        <circle cx="10" cy="9" r="5" fill="#FFFFFF" stroke="#111827" stroke-width="2.4"/>
      </g>`;
    case 'house':
    default:
      return `${gStart}
        <polygon points="0,-19 18,-2 13,-2 13,17 -13,17 -13,-2 -18,-2" fill="#FFFFFF" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="-4" y="4" width="8" height="13" fill="#BFDBFE" stroke="#111827" stroke-width="2"/>
      </g>`;
  }
}

export function getKidsPairIcons(pairId: KidsMazeIconPairId): [string, string] {
  const [a, b] = pairId.split('-');
  return [a, b];
}

export function getKidsPairLabels(pairId: KidsMazeIconPairId, lang: 'en' | 'fa'): [string, string] {
  const map: Record<KidsMazeIconPairId, { en: [string, string]; fa: [string, string] }> = {
    'bunny-carrot': { en: ['Bunny', 'Carrot'], fa: ['خرگوش', 'هویج'] },
    'rocket-star': { en: ['Rocket', 'Star'], fa: ['موشک', 'ستاره'] },
    'bee-flower': { en: ['Bee', 'Flower'], fa: ['زنبور', 'گل'] },
    'cat-fish': { en: ['Cat', 'Fish'], fa: ['گربه', 'ماهی'] },
    'boat-island': { en: ['Boat', 'Island'], fa: ['قایق', 'جزیره'] },
    'car-house': { en: ['Car', 'House'], fa: ['ماشین', 'خانه'] },
  };
  return map[pairId][lang];
}

export function renderMazeSvg(puzzle: MazePuzzle, solved: boolean): string {
  const [vx, vy, vw, vh] = puzzle.viewBox;
  const isKids = puzzle.ageGroup === 'kids';
  const parts: string[] = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" style="width:100%;height:100%;display:block;" stroke-linecap="round" stroke-linejoin="round">`,
  );

  // Solution path UNDER walls or cleanly layered inside corridors
  if (solved && puzzle.solutionPath.length > 1) {
    const solD = buildPolylineD(puzzle.solutionPath);
    parts.push(
      `<path d="${solD}" fill="none" stroke="#1D4ED8" stroke-width="${f(puzzle.solutionStrokeWidth * 1.45)}" opacity="0.28" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
    parts.push(
      `<path d="${solD}" fill="none" stroke="#1D4ED8" stroke-width="${f(puzzle.solutionStrokeWidth * 0.9)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
    parts.push(
      `<path d="${solD}" fill="none" stroke="#FFFFFF" stroke-width="${f(Math.max(1.2, puzzle.solutionStrokeWidth * 0.28))}" stroke-dasharray="${f(puzzle.solutionStrokeWidth * 1.3)} ${f(puzzle.solutionStrokeWidth * 1.4)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
  }

  // Outer boundary: open-gate perimeter segments for kids mazes, closed rounded rect for adult mazes
  if (puzzle.outerWalls && puzzle.outerWalls.length > 0) {
    const outerD = puzzle.outerWalls
      .map((w) => `M ${f(w.x1)} ${f(w.y1)} L ${f(w.x2)} ${f(w.y2)}`)
      .join(' ');
    parts.push(
      `<path d="${outerD}" fill="none" stroke="#111827" stroke-width="${f(puzzle.wallStrokeWidth * 1.18)}"/>`,
    );
  } else if (puzzle.outerFrame) {
    const fr = puzzle.outerFrame;
    parts.push(
      `<rect x="${f(fr.x)}" y="${f(fr.y)}" width="${f(fr.width)}" height="${f(fr.height)}" rx="${f(fr.rx)}" fill="none" stroke="#111827" stroke-width="${f(puzzle.wallStrokeWidth * 1.15)}"/>`,
    );
  }

  // Straight wall segments batched into one path for ultra-compact vector PDF
  if (puzzle.walls.length > 0) {
    const segD = puzzle.walls
      .map((w) => `M ${f(w.x1)} ${f(w.y1)} L ${f(w.x2)} ${f(w.y2)}`)
      .join(' ');
    parts.push(
      `<path d="${segD}" fill="none" stroke="#111827" stroke-width="${f(puzzle.wallStrokeWidth)}"/>`,
    );
  }

  // Arc segments for circular polar mazes
  if (puzzle.arcs.length > 0) {
    const arcD = puzzle.arcs
      .map((a) => arcToSvgD(500, 500, a.r, a.startAngle, a.endAngle))
      .join(' ');
    parts.push(
      `<path d="${arcD}" fill="none" stroke="#111827" stroke-width="${f(puzzle.wallStrokeWidth)}"/>`,
    );
  }

  // Start / Finish directional arrows for Kids front sheet
  if (isKids && !solved) {
    if (puzzle.entryArrow) parts.push(renderMazeArrow(puzzle.entryArrow));
    if (puzzle.exitArrow) parts.push(renderMazeArrow(puzzle.exitArrow));
  }

  // Start / Finish markers
  if (isKids) {
    const [startIcon, endIcon] = getKidsPairIcons(puzzle.iconPairId);
    parts.push(
      renderKidsIcon(startIcon, puzzle.startPoint.x, puzzle.startPoint.y, puzzle.startMarkerRadius),
    );
    parts.push(
      renderKidsIcon(endIcon, puzzle.endPoint.x, puzzle.endPoint.y, puzzle.startMarkerRadius),
    );
  } else {
    const r = Math.max(9, puzzle.startMarkerRadius);
    // Start: solid Cobalt dot with white core ring
    parts.push(
      `<circle cx="${f(puzzle.startPoint.x)}" cy="${f(puzzle.startPoint.y)}" r="${f(r)}" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2.5"/>`,
    );
    // End: crisp target ring
    parts.push(
      `<circle cx="${f(puzzle.endPoint.x)}" cy="${f(puzzle.endPoint.y)}" r="${f(r * 1.1)}" fill="#FFFFFF" stroke="#111827" stroke-width="3"/>`,
    );
    parts.push(
      `<circle cx="${f(puzzle.endPoint.x)}" cy="${f(puzzle.endPoint.y)}" r="${f(r * 0.48)}" fill="#111827"/>`,
    );
  }

  parts.push('</svg>');
  return parts.join('');
}
