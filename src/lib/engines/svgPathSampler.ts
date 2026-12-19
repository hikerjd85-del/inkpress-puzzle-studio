import type { Point2D } from '@/lib/types';

export interface SampledSubpath {
  points: Point2D[];
  closed: boolean;
  totalLength: number;
}

const TOKEN_RE = /[MmLlHhVvCcQqZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function quadPoint(p0: Point2D, p1: Point2D, p2: Point2D, t: number): Point2D {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function cubicPoint(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D, t: number): Point2D {
  const mt = 1 - t;
  return {
    x: mt ** 3 * p0.x + 3 * mt ** 2 * t * p1.x + 3 * mt * t ** 2 * p2.x + t ** 3 * p3.x,
    y: mt ** 3 * p0.y + 3 * mt ** 2 * t * p1.y + 3 * mt * t ** 2 * p2.y + t ** 3 * p3.y,
  };
}

function computeLength(pts: Point2D[], closed: boolean): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist(pts[i - 1], pts[i]);
  }
  if (closed && pts.length > 2) {
    len += dist(pts[pts.length - 1], pts[0]);
  }
  return len;
}

function dedupeNearby(pts: Point2D[], eps = 0.5): Point2D[] {
  const out: Point2D[] = [];
  for (const p of pts) {
    if (out.length === 0 || dist(out[out.length - 1], p) > eps) {
      out.push(p);
    }
  }
  if (out.length > 2 && dist(out[0], out[out.length - 1]) <= eps) {
    out.pop();
  }
  return out;
}

/**
 * Parses an SVG path containing M, L, H, V, C, Q, Z commands (absolute or relative)
 * into a dense ordered list of polyline vertices for accurate arc-length dot resampling.
 */
export function parseSvgPathToSubpaths(d: string): SampledSubpath[] {
  const tokens = d.match(TOKEN_RE);
  if (!tokens) return [];

  const subpaths: SampledSubpath[] = [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let current: Point2D[] = [];
  let currentClosed = false;

  const isCommand = (t: string) => /^[MmLlHhVvCcQqZz]$/.test(t);
  const readNum = () => parseFloat(tokens[i++]);

  const flush = (closed: boolean) => {
    const cleaned = dedupeNearby(current, 0.75);
    if (cleaned.length >= 2) {
      subpaths.push({
        points: cleaned,
        closed,
        totalLength: computeLength(cleaned, closed),
      });
    }
    current = [];
    currentClosed = false;
  };

  while (i < tokens.length) {
    if (isCommand(tokens[i])) {
      cmd = tokens[i++];
    }

    switch (cmd) {
      case 'M':
      case 'm': {
        if (current.length > 0) flush(currentClosed);
        const x = readNum() + (cmd === 'm' ? cx : 0);
        const y = readNum() + (cmd === 'm' ? cy : 0);
        cx = x;
        cy = y;
        sx = x;
        sy = y;
        current.push({ x, y });
        cmd = cmd === 'M' ? 'L' : 'l';
        break;
      }
      case 'L':
      case 'l': {
        const x = readNum() + (cmd === 'l' ? cx : 0);
        const y = readNum() + (cmd === 'l' ? cy : 0);
        cx = x;
        cy = y;
        current.push({ x, y });
        break;
      }
      case 'H':
      case 'h': {
        const x = readNum() + (cmd === 'h' ? cx : 0);
        cx = x;
        current.push({ x: cx, y: cy });
        break;
      }
      case 'V':
      case 'v': {
        const y = readNum() + (cmd === 'v' ? cy : 0);
        cy = y;
        current.push({ x: cx, y: cy });
        break;
      }
      case 'Q':
      case 'q': {
        const ox = cmd === 'q' ? cx : 0;
        const oy = cmd === 'q' ? cy : 0;
        const x1 = readNum() + ox;
        const y1 = readNum() + oy;
        const x = readNum() + ox;
        const y = readNum() + oy;
        const p0 = { x: cx, y: cy };
        const p1 = { x: x1, y: y1 };
        const p2 = { x, y };
        const steps = 18;
        for (let s = 1; s <= steps; s++) {
          current.push(quadPoint(p0, p1, p2, s / steps));
        }
        cx = x;
        cy = y;
        break;
      }
      case 'C':
      case 'c': {
        const ox = cmd === 'c' ? cx : 0;
        const oy = cmd === 'c' ? cy : 0;
        const x1 = readNum() + ox;
        const y1 = readNum() + oy;
        const x2 = readNum() + ox;
        const y2 = readNum() + oy;
        const x = readNum() + ox;
        const y = readNum() + oy;
        const p0 = { x: cx, y: cy };
        const p1 = { x: x1, y: y1 };
        const p2 = { x: x2, y: y2 };
        const p3 = { x, y };
        const steps = 24;
        for (let s = 1; s <= steps; s++) {
          current.push(cubicPoint(p0, p1, p2, p3, s / steps));
        }
        cx = x;
        cy = y;
        break;
      }
      case 'Z':
      case 'z': {
        cx = sx;
        cy = sy;
        currentClosed = true;
        flush(true);
        cmd = '';
        break;
      }
      default:
        i++;
        break;
    }
  }

  if (current.length > 0) flush(currentClosed);
  return subpaths;
}

/**
 * Computes sharp corner turn angles in degrees so polygonal tips (stars, crowns,
 * houses, rooftops, beaks, antlers) are always preserved as dots.
 */
function turnAngleDeg(prev: Point2D, cur: Point2D, next: Point2D): number {
  const vx1 = cur.x - prev.x;
  const vy1 = cur.y - prev.y;
  const vx2 = next.x - cur.x;
  const vy2 = next.y - cur.y;
  const l1 = Math.hypot(vx1, vy1);
  const l2 = Math.hypot(vx2, vy2);
  if (l1 < 1e-6 || l2 < 1e-6) return 0;
  const cos = Math.max(-1, Math.min(1, (vx1 * vx2 + vy1 * vy2) / (l1 * l2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Resamples a subpath into approximately `targetCount` points preserving sharp corners.
 * For kids shapes where targetCount matches the polygon vertex count, returns crisp vertices.
 */
export function resampleSubpathToDots(
  sub: SampledSubpath,
  targetCount: number,
  preserveCorners = true,
): Point2D[] {
  const pts = sub.points;
  if (pts.length <= 2) return pts.slice();

  // If the subpath is a clean low-vertex polygon and matches closely, use vertices directly!
  if (preserveCorners && pts.length <= targetCount + 1 && pts.length >= Math.max(4, targetCount - 3)) {
    return pts.slice();
  }

  // Build cumulative arc-length array
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  }
  const totalLen = sub.closed ? cum[cum.length - 1] + dist(pts[pts.length - 1], pts[0]) : cum[cum.length - 1];
  if (totalLen < 1e-3) return [pts[0]];

  // Detect sharp corners on the dense polyline
  const cornerArcs: Array<{ s: number; p: Point2D; angle: number }> = [];
  if (preserveCorners) {
    const n = pts.length;
    const minSpacing = Math.max(12, totalLen / Math.max(8, targetCount * 1.4));
    for (let i = 0; i < n; i++) {
      if (!sub.closed && (i === 0 || i === n - 1)) continue;
      const prev = pts[(i - 1 + n) % n];
      const cur = pts[i];
      const next = pts[(i + 1) % n];
      const ang = turnAngleDeg(prev, cur, next);
      if (ang >= 34) {
        const last = cornerArcs[cornerArcs.length - 1];
        if (!last || cum[i] - last.s > minSpacing) {
          cornerArcs.push({ s: cum[i], p: cur, angle: ang });
        } else if (ang > last.angle) {
          cornerArcs[cornerArcs.length - 1] = { s: cum[i], p: cur, angle: ang };
        }
      }
    }
  }

  const pointAtS = (s: number): Point2D => {
    const clamped = Math.max(0, Math.min(totalLen, s));
    if (clamped >= cum[cum.length - 1]) {
      if (sub.closed && totalLen > cum[cum.length - 1]) {
        const segLen = totalLen - cum[cum.length - 1];
        const t = (clamped - cum[cum.length - 1]) / segLen;
        const a = pts[pts.length - 1];
        const b = pts[0];
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      return pts[pts.length - 1];
    }
    let lo = 0;
    let hi = cum.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= clamped) lo = mid;
      else hi = mid;
    }
    const segLen = cum[hi] - cum[lo];
    const t = segLen > 1e-6 ? (clamped - cum[lo]) / segLen : 0;
    return {
      x: pts[lo].x + (pts[hi].x - pts[lo].x) * t,
      y: pts[lo].y + (pts[hi].y - pts[lo].y) * t,
    };
  };

  // Start anchor always at s = 0; fill spans evenly between preserved corners
  const anchors: Array<{ s: number; p: Point2D }> = [];
  if (preserveCorners && cornerArcs.length > 0 && cornerArcs.length <= targetCount) {
    // Keep s = 0 if no corner is right on top of it
    const firstCorner = cornerArcs[0];
    if (firstCorner.s > totalLen / Math.max(8, targetCount * 2)) {
      anchors.push({ s: 0, p: pts[0] });
    }
    for (const c of cornerArcs) {
      anchors.push({ s: c.s, p: c.p });
    }

    const remaining = Math.max(0, targetCount - anchors.length);
    if (remaining === 0) {
      return anchors.map((a) => a.p);
    }

    // Build segments between anchors
    const spans: Array<{ startS: number; endS: number; len: number }> = [];
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i].s;
      const b = i + 1 < anchors.length ? anchors[i + 1].s : sub.closed ? totalLen + anchors[0].s : totalLen;
      if (b - a > 1) spans.push({ startS: a, endS: b, len: b - a });
    }
    const totalSpanLen = spans.reduce((sum, sp) => sum + sp.len, 0);

    // Proportional integer allocation of extra dots to longer curves
    const extras = spans.map((sp) => (remaining * sp.len) / totalSpanLen);
    const counts = extras.map((e) => Math.floor(e));
    let left = remaining - counts.reduce((a, b) => a + b, 0);
    const order = extras
      .map((e, i) => ({ i, frac: e - counts[i] }))
      .sort((a, b) => b.frac - a.frac);
    for (let k = 0; k < left; k++) {
      counts[order[k % order.length].i]++;
    }

    const result: Point2D[] = [];
    for (let i = 0; i < spans.length; i++) {
      result.push(anchors[i].p);
      const extra = counts[i];
      for (let e = 1; e <= extra; e++) {
        const sVal = (spans[i].startS + (spans[i].len * e) / (extra + 1)) % totalLen;
        result.push(pointAtS(sVal));
      }
    }
    return result;
  }

  // Pure uniform arc-length resampling
  const count = Math.max(3, targetCount);
  const result: Point2D[] = [];
  for (let i = 0; i < count; i++) {
    const s = sub.closed ? (totalLen * i) / count : (totalLen * i) / (count - 1);
    result.push(pointAtS(s));
  }
  return result;
}
