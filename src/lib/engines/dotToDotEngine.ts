import type {
  AgeGroup,
  DotDensity,
  DotNumberingStyle,
  DotPoint,
  DotShapeDefinition,
  DotToDotPuzzle,
  KidsDotLevel,
  Language,
  Point2D,
} from '@/lib/types';
import { getDotShapeById, getDotShapes } from '@/lib/data/registry';
import { createRng, pickRandom, seededShuffle } from '@/lib/engines/prng';
import {
  parseSvgPathToSubpaths,
  resampleSubpathToDots,
  type SampledSubpath,
} from '@/lib/engines/svgPathSampler';

export interface DotToDotOptions {
  lang: Language;
  ageGroup: AgeGroup;
  seed: number;
  shapeId?: string;
  dotDensity?: DotDensity;
  numberingStyle?: DotNumberingStyle;
  showAdultHints?: boolean;
  kidsDotLevel?: KidsDotLevel;
  showKidsGuide?: boolean;
  usePersianDigits?: boolean;
}

function estimateLabelSize(index: number, fontSize: number): { w: number; h: number } {
  const digits = String(index).length;
  return {
    w: fontSize * (0.76 * digits + 0.36),
    h: fontSize * 1.18,
  };
}

function pointToSegDistSq(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const px = a.x + t * dx;
  const py = a.y + t * dy;
  return (p.x - px) ** 2 + (p.y - py) ** 2;
}

function placeLabelsWithoutOverlap(
  rawDots: Array<{
    index: number;
    displayNumber: number;
    pathIndex: number;
    localIndex: number;
    x: number;
    y: number;
    nx: number;
    ny: number;
    isSegmentStart: boolean;
    isSegmentEnd?: boolean;
    isClosedSegmentEnd?: boolean;
    closeToX?: number;
    closeToY?: number;
  }>,
  isKids: boolean,
  viewBox: [number, number, number, number],
  totalCount: number,
): DotPoint[] {
  const [, , vw, vh] = viewBox;
  const isUltra = !isKids && totalCount > 180;
  const isDense = !isKids && totalCount > 140;
  const fontSize = isKids ? 44 : isUltra ? 12.2 : isDense ? 14.2 : 18.5;
  const baseOffset = isKids ? 44 : isUltra ? 15.5 : isDense ? 18 : 19;
  const dotRadius = isKids ? 15 : isUltra ? 2.6 : isDense ? 3.4 : 4.8;
  const pad = isKids ? 38 : isUltra ? 16 : isDense ? 20 : 24;

  const placedBoxes: Array<{ cx: number; cy: number; hw: number; hh: number }> = [];

  const candidateAngles = [
    0,
    Math.PI / 6,
    -Math.PI / 6,
    Math.PI / 3,
    -Math.PI / 3,
    Math.PI / 2,
    -Math.PI / 2,
    (2 * Math.PI) / 3,
    (-2 * Math.PI) / 3,
    (5 * Math.PI) / 6,
    (-5 * Math.PI) / 6,
    Math.PI,
  ];
  const radii = isUltra
    ? [baseOffset, baseOffset * 1.55, baseOffset * 2.15, baseOffset * 2.8]
    : isDense
      ? [baseOffset, baseOffset * 1.55, baseOffset * 2.15, baseOffset * 2.8]
      : [baseOffset, baseOffset * 1.38, baseOffset * 1.8];

  return rawDots.map((dot, idx) => {
    const { w, h } = estimateLabelSize(dot.displayNumber, fontSize);
    const hw = w / 2;
    const hh = h / 2;
    const baseAngle = Math.atan2(dot.ny, dot.nx);

    let bestX = dot.x + dot.nx * baseOffset;
    let bestY = dot.y + dot.ny * baseOffset;
    let bestPenalty = Infinity;

    for (const r of radii) {
      for (const da of candidateAngles) {
        const ang = baseAngle + da;
        const cx = dot.x + Math.cos(ang) * r;
        const cy = dot.y + Math.sin(ang) * r;
        let penalty = 0;

        // Slight preference for outward normal & closer radius
        penalty += Math.abs(da) * 18 + (r - baseOffset) * 1.4;

        // Stay comfortably inside viewBox
        if (cx - hw < pad || cx + hw > vw - pad || cy - hh < pad || cy + hh > vh - pad) {
          penalty += 50000;
        }

        // Avoid colliding with previously placed label boxes
        for (const box of placedBoxes) {
          const ox = Math.max(0, hw + box.hw + 7 - Math.abs(cx - box.cx));
          const oy = Math.max(0, hh + box.hh + 6 - Math.abs(cy - box.cy));
          if (ox > 0 && oy > 0) {
            penalty += ox * oy * 14 + 3200;
          }
        }

        // Avoid sitting directly on top of ANY dot
        const minDotClear = dotRadius + Math.max(hw, hh) * 0.65;
        for (let j = 0; j < rawDots.length; j++) {
          const other = rawDots[j];
          const dSq = (cx - other.x) ** 2 + (cy - other.y) ** 2;
          if (dSq < minDotClear * minDotClear) {
            penalty += (minDotClear * minDotClear - dSq) * 2.5 + (j === idx ? 900 : 1400);
          }
        }

        // Mildly avoid sitting directly on top of segment between neighboring dots
        const prev = idx > 0 && rawDots[idx - 1].pathIndex === dot.pathIndex ? rawDots[idx - 1] : null;
        if (prev) {
          const segSq = pointToSegDistSq({ x: cx, y: cy }, prev, dot);
          if (segSq < (fontSize * 0.55) ** 2) penalty += 220;
        }
        const next = idx + 1 < rawDots.length && rawDots[idx + 1].pathIndex === dot.pathIndex ? rawDots[idx + 1] : null;
        if (next) {
          const segSq = pointToSegDistSq({ x: cx, y: cy }, dot, next);
          if (segSq < (fontSize * 0.55) ** 2) penalty += 220;
        }

        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestX = cx;
          bestY = cy;
        }
      }
    }

    placedBoxes.push({ cx: bestX, cy: bestY, hw, hh });

    return {
      index: dot.index,
      displayNumber: dot.displayNumber,
      pathIndex: dot.pathIndex,
      localIndex: dot.localIndex,
      x: dot.x,
      y: dot.y,
      labelX: bestX,
      labelY: bestY,
      isSegmentStart: dot.isSegmentStart,
      isSegmentEnd: dot.isSegmentEnd,
      isClosedSegmentEnd: dot.isClosedSegmentEnd,
      closeToX: dot.closeToX,
      closeToY: dot.closeToY,
    };
  });
}

function outwardNormal(pts: Point2D[], i: number, closed: boolean, centroid: Point2D): Point2D {
  const n = pts.length;
  const prev = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
  const next = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
  const tx = next.x - prev.x;
  const ty = next.y - prev.y;
  const len = Math.hypot(tx, ty) || 1;
  let nx = -ty / len;
  let ny = tx / len;

  // Pick whichever normal points outward away from the shape centroid
  const toCx = pts[i].x - centroid.x;
  const toCy = pts[i].y - centroid.y;
  if (nx * toCx + ny * toCy < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: nx, y: ny };
}

export function generateDotToDot(opts: DotToDotOptions): DotToDotPuzzle {
  const {
    lang,
    ageGroup,
    seed,
    shapeId,
    dotDensity = 'extreme',
    numberingStyle = 'sequential',
    showAdultHints = false,
    kidsDotLevel = 'normal',
    showKidsGuide,
    usePersianDigits = lang === 'fa',
  } = opts;

  const isKids = ageGroup === 'kids';
  const resolvedShowGuide = showKidsGuide ?? isKids;
  const resolvedShowAdultHints = isKids ? true : showAdultHints;
  const resolvedNumbering: DotNumberingStyle = isKids ? 'sequential' : numberingStyle;
  const rng = createRng(seed);
  const pool = getDotShapes(ageGroup);
  const shape: DotShapeDefinition =
    (shapeId ? getDotShapeById(ageGroup, shapeId) : undefined) || pickRandom(pool, rng);

  // Build subpaths:
  // - Kids: single clean outer contour so tracing is friendly and unmistakable
  // - Adults: Full-Page Portrait Mystery Constellation combining outer dotPaths + up to 16 substantial
  //           interior contours, uniformly scaled into 94% of an 840x1000 portrait Letter canvas!
  let subpaths: SampledSubpath[] = [];
  let outputViewBox: [number, number, number, number] = shape.viewBox;
  let fitTransform: { scale: number; tx: number; ty: number } | undefined;

  if (isKids) {
    for (const d of shape.dotPaths) {
      subpaths.push(...parseSvgPathToSubpaths(d));
    }
  } else {
    const outerSubs: SampledSubpath[] = [];
    for (const d of shape.dotPaths) {
      outerSubs.push(...parseSvgPathToSubpaths(d));
    }
    const interiorSubs: SampledSubpath[] = [];
    for (const d of shape.coloringPaths) {
      for (const s of parseSvgPathToSubpaths(d)) {
        if (s.totalLength >= 55) {
          interiorSubs.push(s);
        }
      }
    }
    interiorSubs.sort((a, b) => b.totalLength - a.totalLength);
    const pickedInterior = interiorSubs.slice(0, 16);
    const combined = [...outerSubs, ...pickedInterior];

    // Compute tight bounding box across ALL artwork contours (dotPaths + coloringPaths)
    // so Front dot cloud & Back coloring sheet share the exact same full-page transform!
    const allBoundsPts = [
      ...outerSubs.flatMap((s) => s.points),
      ...shape.coloringPaths.flatMap((d) => parseSvgPathToSubpaths(d).flatMap((s) => s.points)),
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of allBoundsPts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    outputViewBox = [0, 0, 840, 1000];
    const targetW = 792; // 94% of 840 ([24..816])
    const targetH = 952; // 95% of 1000 ([24..976])
    const spanW = Math.max(1, maxX - minX);
    const spanH = Math.max(1, maxY - minY);
    const scale = Math.min(targetW / spanW, targetH / spanH);
    const tx = 420 - ((minX + maxX) / 2) * scale;
    const ty = 500 - ((minY + maxY) / 2) * scale;
    fitTransform = { scale, tx, ty };

    // Transform combined subpaths into portrait [0..840, 0..1000] space
    const transformed: SampledSubpath[] = combined.map((sub) => ({
      closed: sub.closed,
      totalLength: sub.totalLength * scale,
      points: sub.points.map((p) => ({
        x: p.x * scale + tx,
        y: p.y * scale + ty,
      })),
    }));
    subpaths = seededShuffle(transformed, rng);
  }

  const totalLen = subpaths.reduce((sum, s) => sum + s.totalLength, 0) || 1;

  // Target dot count
  let targetDots = shape.defaultDots;
  if (isKids) {
    targetDots =
      kidsDotLevel === 'simple'
        ? Math.min(13, Math.max(8, Math.round(shape.defaultDots * 0.68)))
        : Math.min(22, shape.defaultDots);
  } else {
    // Rich full-page portrait Mystery Constellation (~220-295 dots)
    targetDots = Math.min(295, Math.max(220, Math.round(totalLen / 28)));
  }

  // Allocate dots proportionally across subpaths, capped so tiny segments never crowd dots
  const rawAlloc = subpaths.map((s) => {
    const proportional = Math.round((targetDots * s.totalLength) / totalLen);
    if (isKids) return Math.max(5, proportional);
    const cap = Math.max(4, Math.floor(s.totalLength / 20));
    return Math.min(cap, Math.max(4, proportional));
  });

  const rawDots: Array<{
    index: number;
    displayNumber: number;
    pathIndex: number;
    localIndex: number;
    x: number;
    y: number;
    nx: number;
    ny: number;
    isSegmentStart: boolean;
    isSegmentEnd?: boolean;
    isClosedSegmentEnd?: boolean;
    closeToX?: number;
    closeToY?: number;
  }> = [];

  const closedPathFlags: boolean[] = [];
  let globalIdx = 1;

  // Overall centroid for outward normals
  const allSamplePts = subpaths.flatMap((s) => s.points);
  const centroid: Point2D = {
    x: allSamplePts.reduce((sum, p) => sum + p.x, 0) / Math.max(1, allSamplePts.length),
    y: allSamplePts.reduce((sum, p) => sum + p.y, 0) / Math.max(1, allSamplePts.length),
  };

  for (let pIdx = 0; pIdx < subpaths.length; pIdx++) {
    const sub = subpaths[pIdx];
    closedPathFlags.push(sub.closed);
    const desired = subpaths.length === 1 ? targetDots : rawAlloc[pIdx];
    const sampled = resampleSubpathToDots(sub, desired, true);

    for (let li = 0; li < sampled.length; li++) {
      const p = sampled[li];
      const n = outwardNormal(sampled, li, sub.closed, centroid);
      const isClosedEnd = sub.closed && li === sampled.length - 1;
      const isSegEnd =
        !isKids &&
        subpaths.length > 1 &&
        pIdx < subpaths.length - 1 &&
        li === sampled.length - 1;
      rawDots.push({
        index: globalIdx,
        displayNumber: globalIdx,
        pathIndex: pIdx,
        localIndex: li,
        x: p.x,
        y: p.y,
        nx: n.x,
        ny: n.y,
        isSegmentStart: li === 0,
        isSegmentEnd: isSegEnd,
        isClosedSegmentEnd: isClosedEnd,
        closeToX: isClosedEnd ? sampled[0].x : undefined,
        closeToY: isClosedEnd ? sampled[0].y : undefined,
      });
      globalIdx++;
    }
  }

  const totalCount = rawDots.length;
  for (const d of rawDots) {
    d.displayNumber =
      resolvedNumbering === 'skip2'
        ? d.index * 2
        : resolvedNumbering === 'reverse'
          ? totalCount - d.index + 1
          : d.index;
  }

  const placedDots = placeLabelsWithoutOverlap(rawDots, isKids, outputViewBox, totalCount);

  return {
    kind: 'dot-to-dot',
    id: `d2d-${shape.id}-${isKids ? kidsDotLevel : 'mystery'}-${resolvedNumbering}-${seed}`,
    seed,
    lang,
    ageGroup,
    shapeId: shape.id,
    titleEn: shape.titleEn,
    titleFa: shape.titleFa,
    categoryEn: shape.categoryEn,
    categoryFa: shape.categoryFa,
    dotDensity: isKids ? 'standard' : dotDensity,
    numberingStyle: resolvedNumbering,
    showAdultHints: resolvedShowAdultHints,
    kidsDotLevel: isKids ? kidsDotLevel : undefined,
    showKidsGuide: isKids ? resolvedShowGuide : false,
    targetDots,
    totalDots: placedDots.length,
    viewBox: outputViewBox,
    fitTransform,
    dots: placedDots,
    dotPaths: shape.dotPaths,
    hintPaths: shape.hintPaths,
    coloringPaths: shape.coloringPaths,
    usePersianDigits,
    closedPathFlags,
  };
}
