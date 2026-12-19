import type {
  AdultMazeDifficulty,
  AgeGroup,
  ArcSegment,
  Difficulty,
  KidsMazeIconPairId,
  Language,
  MazeGeometry,
  MazePuzzle,
  Point2D,
  WallSegment,
} from '@/lib/types';
import { createRng, seededShuffle } from '@/lib/engines/prng';

export interface MazeOptions {
  lang: Language;
  ageGroup: AgeGroup;
  seed: number;
  kidsDifficulty?: Difficulty;
  adultDifficulty?: AdultMazeDifficulty;
  geometry?: MazeGeometry;
  iconPairId?: KidsMazeIconPairId;
  usePersianDigits?: boolean;
}

const KIDS_ICON_PAIRS: KidsMazeIconPairId[] = [
  'bunny-carrot',
  'rocket-star',
  'bee-flower',
  'cat-fish',
  'boat-island',
  'car-house',
];

function bfsShortestPath(
  neighbors: number[][],
  start: number,
  goal: number,
): number[] {
  const prev = new Int32Array(neighbors.length).fill(-1);
  const visited = new Uint8Array(neighbors.length);
  const queue: number[] = [start];
  visited[start] = 1;

  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    if (u === goal) break;
    for (const v of neighbors[u]) {
      if (!visited[v]) {
        visited[v] = 1;
        prev[v] = u;
        queue.push(v);
      }
    }
  }

  const path: number[] = [];
  let cur = goal;
  while (cur !== -1) {
    path.push(cur);
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

function bfsFarthest(neighbors: number[][], start: number): { node: number; dist: number } {
  const dist = new Int32Array(neighbors.length).fill(-1);
  const queue: number[] = [start];
  dist[start] = 0;
  let farNode = start;
  let farDist = 0;

  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    for (const v of neighbors[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1;
        queue.push(v);
        if (dist[v] > farDist) {
          farDist = dist[v];
          farNode = v;
        }
      }
    }
  }
  return { node: farNode, dist: farDist };
}

function generateRectMaze(
  cols: number,
  rows: number,
  rng: () => number,
  isKids: boolean,
  branchChance: number,
): {
  walls: WallSegment[];
  solutionPath: Point2D[];
  startPoint: Point2D;
  endPoint: Point2D;
  viewBox: [number, number, number, number];
  outerFrame?: { type: 'rect'; x: number; y: number; width: number; height: number; rx: number };
  outerWalls?: WallSegment[];
  entryArrow?: WallSegment;
  exitArrow?: WallSegment;
  wallStrokeWidth: number;
  solutionStrokeWidth: number;
  startMarkerRadius: number;
} {
  const total = cols * rows;
  const idx = (r: number, c: number) => r * cols + c;
  const visited = new Uint8Array(total);
  // passages[u] holds neighbor indices connected without wall
  const adj: number[][] = Array.from({ length: total }, () => []);
  const carved = new Set<string>();
  const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  // Recursive backtracker (with optional Prim-style jump for branching dead-ends in adult mazes)
  const stack: number[] = [0];
  visited[0] = 1;

  while (stack.length > 0) {
    const pickIdx =
      !isKids && branchChance > 0 && rng() < branchChance
        ? Math.floor(rng() * stack.length)
        : stack.length - 1;
    const u = stack[pickIdx];
    const r = Math.floor(u / cols);
    const c = u % cols;

    const dirs = seededShuffle(
      [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ],
      rng,
    );

    let moved = false;
    for (const [nr, nc] of dirs) {
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        const v = idx(nr, nc);
        if (!visited[v]) {
          visited[v] = 1;
          adj[u].push(v);
          adj[v].push(u);
          carved.add(edgeKey(u, v));
          stack.push(v);
          moved = true;
          break;
        }
      }
    }
    if (!moved) {
      stack.splice(pickIdx, 1);
    }
  }

  let startNode = 0;
  let endNode = total - 1;

  if (!isKids) {
    // Pick two opposite outer-border nodes via 2-pass BFS tree diameter for a long, rewarding solve
    const pass1 = bfsFarthest(adj, 0);
    const pass2 = bfsFarthest(adj, pass1.node);
    startNode = pass1.node;
    endNode = pass2.node;
  }

  const nodePath = bfsShortestPath(adj, startNode, endNode);

  // Coordinate space fits cleanly in 1000x1000 box
  const pad = isKids ? 128 : 56;
  const availW = 1000 - pad * 2;
  const availH = 1000 - pad * 2;
  const cell = Math.min(availW / cols, availH / rows);
  const boardW = cell * cols;
  const boardH = cell * rows;
  const ox = (1000 - boardW) / 2;
  const oy = (1000 - boardH) / 2;

  const walls: WallSegment[] = [];

  // Internal horizontal walls
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols; c++) {
      const a = idx(r, c);
      const b = idx(r + 1, c);
      if (!carved.has(edgeKey(a, b))) {
        walls.push({
          x1: ox + c * cell,
          y1: oy + (r + 1) * cell,
          x2: ox + (c + 1) * cell,
          y2: oy + (r + 1) * cell,
        });
      }
    }
  }

  // Internal vertical walls
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = idx(r, c);
      const b = idx(r, c + 1);
      if (!carved.has(edgeKey(a, b))) {
        walls.push({
          x1: ox + (c + 1) * cell,
          y1: oy + r * cell,
          x2: ox + (c + 1) * cell,
          y2: oy + (r + 1) * cell,
        });
      }
    }
  }

  const centerOf = (node: number): Point2D => {
    const r = Math.floor(node / cols);
    const c = node % cols;
    return {
      x: ox + (c + 0.5) * cell,
      y: oy + (r + 0.5) * cell,
    };
  };

  const wallStrokeWidth = isKids ? Math.max(9, cell * 0.085) : Math.max(2.6, Math.min(4.8, cell * 0.14));
  const solutionStrokeWidth = isKids ? Math.max(10, cell * 0.11) : Math.max(3.2, Math.min(6, cell * 0.28));

  const coreSolutionPath = nodePath.map(centerOf);

  if (isKids) {
    const gateInX = ox + 0.5 * cell;
    const gateOutX = ox + (cols - 0.5) * cell;
    const outerWalls: WallSegment[] = [
      { x1: ox, y1: oy, x2: ox, y2: oy + boardH }, // Left wall
      { x1: ox, y1: oy + boardH, x2: ox + (cols - 1) * cell, y2: oy + boardH }, // Bottom closed wall
      { x1: ox + cell, y1: oy, x2: ox + boardW, y2: oy }, // Top closed wall
      { x1: ox + boardW, y1: oy, x2: ox + boardW, y2: oy + boardH }, // Right wall
    ];
    return {
      walls,
      solutionPath: [
        { x: gateInX, y: 96 },
        ...coreSolutionPath,
        { x: gateOutX, y: 904 },
      ],
      startPoint: { x: gateInX, y: 52 },
      endPoint: { x: gateOutX, y: 948 },
      viewBox: [0, 0, 1000, 1000],
      outerWalls,
      entryArrow: { x1: gateInX, y1: 92, x2: gateInX, y2: 140 },
      exitArrow: { x1: gateOutX, y1: 860, x2: gateOutX, y2: 908 },
      wallStrokeWidth,
      solutionStrokeWidth,
      startMarkerRadius: 46,
    };
  }

  return {
    walls,
    solutionPath: coreSolutionPath,
    startPoint: centerOf(startNode),
    endPoint: centerOf(endNode),
    viewBox: [0, 0, 1000, 1000],
    outerFrame: {
      type: 'rect',
      x: ox,
      y: oy,
      width: boardW,
      height: boardH,
      rx: 6,
    },
    wallStrokeWidth,
    solutionStrokeWidth,
    startMarkerRadius: Math.max(6, cell * 0.36),
  };
}

interface PolarCell {
  id: number;
  ring: number;
  idxInRing: number;
  countInRing: number;
  inward?: number;
  outward: number[];
  cw: number;
  ccw: number;
}

function generateCircularMaze(
  rings: number,
  rng: () => number,
): {
  walls: WallSegment[];
  arcs: ArcSegment[];
  solutionPath: Point2D[];
  startPoint: Point2D;
  endPoint: Point2D;
  viewBox: [number, number, number, number];
  wallStrokeWidth: number;
  solutionStrokeWidth: number;
  startMarkerRadius: number;
} {
  const cx = 500;
  const cy = 500;
  const outerRadius = 450;
  const ringStep = outerRadius / (rings + 0.7);
  const centerRadius = ringStep * 1.1;

  const ringCounts: number[] = [1]; // ring 0 = center chamber
  let curCount = 8;
  for (let r = 1; r <= rings; r++) {
    const circumference = 2 * Math.PI * (centerRadius + (r - 0.5) * ringStep);
    if (r > 1 && circumference / curCount > ringStep * 1.85) {
      curCount *= 2;
    }
    ringCounts.push(curCount);
  }

  const cells: PolarCell[] = [];
  const ringOffsets: number[] = [];

  for (let r = 0; r <= rings; r++) {
    ringOffsets.push(cells.length);
    const count = ringCounts[r];
    for (let i = 0; i < count; i++) {
      cells.push({
        id: cells.length,
        ring: r,
        idxInRing: i,
        countInRing: count,
        outward: [],
        cw: -1,
        ccw: -1,
      });
    }
  }

  // Link neighbors
  for (let r = 1; r <= rings; r++) {
    const count = ringCounts[r];
    const off = ringOffsets[r];
    for (let i = 0; i < count; i++) {
      const cell = cells[off + i];
      cell.cw = off + ((i + 1) % count);
      cell.ccw = off + ((i - 1 + count) % count);

      if (r === 1) {
        cell.inward = 0;
        cells[0].outward.push(cell.id);
      } else {
        const parentCount = ringCounts[r - 1];
        const ratio = count / parentCount;
        const pIdx = Math.floor(i / ratio);
        const parentId = ringOffsets[r - 1] + pIdx;
        cell.inward = parentId;
        cells[parentId].outward.push(cell.id);
      }
    }
  }

  // Carve spanning tree using Recursive Backtracker with light branching
  const total = cells.length;
  const visited = new Uint8Array(total);
  const adj: number[][] = Array.from({ length: total }, () => []);
  const carved = new Set<string>();
  const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  const stack: number[] = [0];
  visited[0] = 1;

  while (stack.length > 0) {
    const pickIdx = rng() < 0.16 ? Math.floor(rng() * stack.length) : stack.length - 1;
    const u = stack[pickIdx];
    const cell = cells[u];
    const candidates: number[] = [];
    if (cell.ring > 0) {
      candidates.push(cell.cw, cell.ccw);
      if (cell.inward !== undefined) candidates.push(cell.inward);
    }
    candidates.push(...cell.outward);

    let moved = false;
    for (const v of seededShuffle(candidates, rng)) {
      if (!visited[v]) {
        visited[v] = 1;
        adj[u].push(v);
        adj[v].push(u);
        carved.add(edgeKey(u, v));
        stack.push(v);
        moved = true;
        break;
      }
    }
    if (!moved) {
      stack.splice(pickIdx, 1);
    }
  }

  const outerStart = ringOffsets[rings];
  const outerCount = ringCounts[rings];
  const entranceIdx = Math.floor(rng() * outerCount);
  const entranceId = outerStart + entranceIdx;
  const nodePath = bfsShortestPath(adj, entranceId, 0);

  const innerR = (r: number) => (r === 0 ? 0 : centerRadius + (r - 1) * ringStep);
  const outerR = (r: number) => (r === 0 ? centerRadius : centerRadius + r * ringStep);

  const walls: WallSegment[] = [];
  const arcs: ArcSegment[] = [];

  for (let r = 1; r <= rings; r++) {
    const count = ringCounts[r];
    const off = ringOffsets[r];
    const stepAngle = (2 * Math.PI) / count;
    const rIn = innerR(r);
    const rOut = outerR(r);

    for (let i = 0; i < count; i++) {
      const cell = cells[off + i];
      const theta0 = i * stepAngle - Math.PI / 2;
      const theta1 = (i + 1) * stepAngle - Math.PI / 2;

      // Inward arc wall
      if (cell.inward !== undefined && !carved.has(edgeKey(cell.id, cell.inward))) {
        arcs.push({ r: rIn, startAngle: theta0, endAngle: theta1 });
      }

      // Clockwise radial spoke wall
      if (!carved.has(edgeKey(cell.id, cell.cw))) {
        walls.push({
          x1: cx + rIn * Math.cos(theta1),
          y1: cy + rIn * Math.sin(theta1),
          x2: cx + rOut * Math.cos(theta1),
          y2: cy + rOut * Math.sin(theta1),
        });
      }

      // Outer boundary ring (leave entrance open!)
      if (r === rings && i !== entranceIdx) {
        arcs.push({ r: rOut, startAngle: theta0, endAngle: theta1 });
      }
    }
  }

  const cellCenter = (id: number): Point2D => {
    const cell = cells[id];
    if (cell.ring === 0) return { x: cx, y: cy };
    const midR = (innerR(cell.ring) + outerR(cell.ring)) / 2;
    const stepAngle = (2 * Math.PI) / cell.countInRing;
    const theta = (cell.idxInRing + 0.5) * stepAngle - Math.PI / 2;
    return { x: cx + midR * Math.cos(theta), y: cy + midR * Math.sin(theta) };
  };

  // Build smooth solution path respecting circular arcs
  const solutionPath: Point2D[] = [];
  const entTheta = (entranceIdx + 0.5) * ((2 * Math.PI) / outerCount) - Math.PI / 2;
  const entryOuter: Point2D = {
    x: cx + (outerR(rings) + 18) * Math.cos(entTheta),
    y: cy + (outerR(rings) + 18) * Math.sin(entTheta),
  };
  solutionPath.push(entryOuter);

  for (let i = 0; i < nodePath.length; i++) {
    const cur = cells[nodePath[i]];
    if (i > 0) {
      const prev = cells[nodePath[i - 1]];
      if (prev.ring === cur.ring && cur.ring > 0) {
        const midR = (innerR(cur.ring) + outerR(cur.ring)) / 2;
        const stepAngle = (2 * Math.PI) / cur.countInRing;
        const a0 = (prev.idxInRing + 0.5) * stepAngle - Math.PI / 2;
        let a1 = (cur.idxInRing + 0.5) * stepAngle - Math.PI / 2;
        if (a1 - a0 > Math.PI) a1 -= 2 * Math.PI;
        if (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
        for (let s = 1; s <= 3; s++) {
          const a = a0 + ((a1 - a0) * s) / 4;
          solutionPath.push({ x: cx + midR * Math.cos(a), y: cy + midR * Math.sin(a) });
        }
      }
    }
    solutionPath.push(cellCenter(cur.id));
  }

  return {
    walls,
    arcs,
    solutionPath,
    startPoint: entryOuter,
    endPoint: { x: cx, y: cy },
    viewBox: [0, 0, 1000, 1000],
    wallStrokeWidth: Math.max(2.6, Math.min(4.2, ringStep * 0.12)),
    solutionStrokeWidth: Math.max(3.6, Math.min(5.8, ringStep * 0.24)),
    startMarkerRadius: Math.max(8, ringStep * 0.28),
  };
}

interface HexCell {
  id: number;
  q: number;
  r: number;
  cx: number;
  cy: number;
}

function generateHexMaze(
  radius: number,
  rng: () => number,
): {
  walls: WallSegment[];
  solutionPath: Point2D[];
  startPoint: Point2D;
  endPoint: Point2D;
  viewBox: [number, number, number, number];
  wallStrokeWidth: number;
  solutionStrokeWidth: number;
  startMarkerRadius: number;
} {
  // Axial flat-top hexagon directions matching vertex edges
  const DIRS: Array<[number, number]> = [
    [1, 0], // edge 5->0
    [1, -1], // edge 4->5
    [0, -1], // edge 3->4
    [-1, 0], // edge 2->3
    [-1, 1], // edge 1->2
    [0, 1], // edge 0->1
  ];

  // Match flat-top hex corner pairs for each direction index above
  const EDGE_CORNERS: Array<[number, number]> = [
    [5, 0], // +q (east-ish down: angle -60..0)
    [4, 5], // +q,-r (NE: angle -120..-60)
    [3, 4], // -r (N: angle -180..-120)
    [2, 3], // -q (NW: angle 120..180)
    [1, 2], // -q,+r (SW: angle 60..120)
    [0, 1], // +r (S: angle 0..60)
  ];

  const coordMap = new Map<string, number>();
  const cells: HexCell[] = [];
  const key = (q: number, r: number) => `${q},${r}`;

  // Wait: compute accurate angle matching for flat-top hex:
  // Corner angles: 0, 60, 120, 180, 240, 300 degrees (in SVG y-down).
  // Vector from (0,0) to neighbor (dq, dr):
  // x = size * 1.5 * dq
  // y = size * sqrt(3) * (dr + dq / 2)
  // Edge midpoints:
  //   0->1 (30°):   (+x, +y) => (1, 0)
  //   1->2 (90°):   (0, +y)  => (0, 1)
  //   2->3 (150°):  (-x, +y) => (-1, 1)
  //   3->4 (210°):  (-x, -y) => (-1, 0)
  //   4->5 (270°):  (0, -y)  => (0, -1)
  //   5->0 (330°):  (+x, -y) => (1, -1)
  const EXACT_DIRS: Array<[number, number]> = [
    [1, 0], // edge 0->1
    [0, 1], // edge 1->2
    [-1, 1], // edge 2->3
    [-1, 0], // edge 3->4
    [0, -1], // edge 4->5
    [1, -1], // edge 5->0
  ];
  const EXACT_EDGE_CORNERS: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
  ];
  void DIRS;
  void EDGE_CORNERS;

  const boardR = 450;
  const hexSize = boardR / ((radius + 0.5) * Math.sqrt(3));
  const originX = 500;
  const originY = 500;

  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      const id = cells.length;
      const cx = originX + hexSize * 1.5 * q;
      const cy = originY + hexSize * Math.sqrt(3) * (r + q / 2);
      coordMap.set(key(q, r), id);
      cells.push({ id, q, r, cx, cy });
    }
  }

  const total = cells.length;
  const visited = new Uint8Array(total);
  const adj: number[][] = Array.from({ length: total }, () => []);
  const carved = new Set<string>();
  const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  const stack: number[] = [Math.floor(total / 2)];
  visited[stack[0]] = 1;

  while (stack.length > 0) {
    const pickIdx = rng() < 0.14 ? Math.floor(rng() * stack.length) : stack.length - 1;
    const u = stack[pickIdx];
    const { q, r } = cells[u];
    const order = seededShuffle([0, 1, 2, 3, 4, 5], rng);
    let moved = false;
    for (const d of order) {
      const nId = coordMap.get(key(q + EXACT_DIRS[d][0], r + EXACT_DIRS[d][1]));
      if (nId !== undefined && !visited[nId]) {
        visited[nId] = 1;
        adj[u].push(nId);
        adj[nId].push(u);
        carved.add(edgeKey(u, nId));
        stack.push(nId);
        moved = true;
        break;
      }
    }
    if (!moved) {
      stack.splice(pickIdx, 1);
    }
  }

  // Far endpoints across the honeycomb
  const pass1 = bfsFarthest(adj, 0);
  const pass2 = bfsFarthest(adj, pass1.node);
  const startNode = pass1.node;
  const endNode = pass2.node;
  const nodePath = bfsShortestPath(adj, startNode, endNode);

  const corner = (cell: HexCell, cIdx: number): Point2D => {
    const rad = ((60 * cIdx) * Math.PI) / 180;
    return {
      x: cell.cx + hexSize * Math.cos(rad),
      y: cell.cy + hexSize * Math.sin(rad),
    };
  };

  const walls: WallSegment[] = [];
  for (const cell of cells) {
    for (let d = 0; d < 6; d++) {
      const nId = coordMap.get(key(cell.q + EXACT_DIRS[d][0], cell.r + EXACT_DIRS[d][1]));
      if (nId === undefined || (cell.id < nId && !carved.has(edgeKey(cell.id, nId)))) {
        const [c1, c2] = EXACT_EDGE_CORNERS[d];
        const p1 = corner(cell, c1);
        const p2 = corner(cell, c2);
        walls.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
      }
    }
  }

  return {
    walls,
    solutionPath: nodePath.map((id) => ({ x: cells[id].cx, y: cells[id].cy })),
    startPoint: { x: cells[startNode].cx, y: cells[startNode].cy },
    endPoint: { x: cells[endNode].cx, y: cells[endNode].cy },
    viewBox: [0, 0, 1000, 1000],
    wallStrokeWidth: Math.max(2.6, Math.min(4.6, hexSize * 0.12)),
    solutionStrokeWidth: Math.max(3.6, Math.min(6, hexSize * 0.25)),
    startMarkerRadius: Math.max(8, hexSize * 0.42),
  };
}

export function generateMaze(opts: MazeOptions): MazePuzzle {
  const {
    lang,
    ageGroup,
    seed,
    kidsDifficulty = 'easy',
    adultDifficulty = 'medium',
    geometry = 'rect',
    iconPairId,
    usePersianDigits = lang === 'fa',
  } = opts;

  const rng = createRng(seed);
  const resolvedIconPair =
    iconPairId || KIDS_ICON_PAIRS[Math.floor(rng() * KIDS_ICON_PAIRS.length)];

  if (ageGroup === 'kids') {
    const dim = kidsDifficulty === 'easy' ? 5 : kidsDifficulty === 'medium' ? 6 : 8;
    const diffLabel =
      lang === 'fa'
        ? kidsDifficulty === 'easy'
          ? 'آسان'
          : kidsDifficulty === 'medium'
            ? 'متوسط'
            : 'کمی سخت‌تر'
        : kidsDifficulty === 'easy'
          ? 'Easy'
          : kidsDifficulty === 'medium'
            ? 'Medium'
            : 'Challenge';

    const data = generateRectMaze(dim, dim, rng, true, 0);
    return {
      kind: 'maze',
      id: `maze-kids-${dim}-${seed}`,
      seed,
      lang,
      ageGroup: 'kids',
      geometry: 'rect',
      difficultyLabel: diffLabel,
      difficultyKey: kidsDifficulty,
      iconPairId: resolvedIconPair,
      viewBox: data.viewBox,
      walls: data.walls,
      arcs: [],
      outerFrame: data.outerFrame,
      outerWalls: data.outerWalls,
      entryArrow: data.entryArrow,
      exitArrow: data.exitArrow,
      solutionPath: data.solutionPath,
      startPoint: data.startPoint,
      endPoint: data.endPoint,
      startMarkerRadius: data.startMarkerRadius,
      wallStrokeWidth: data.wallStrokeWidth,
      solutionStrokeWidth: data.solutionStrokeWidth,
      cols: dim,
      rows: dim,
      usePersianDigits,
    };
  }

  // Adults 30+
  const diffLabel =
    lang === 'fa'
      ? adultDifficulty === 'medium'
        ? 'متوسط'
        : adultDifficulty === 'hard'
          ? 'سخت'
          : 'حرفه‌ای'
      : adultDifficulty === 'medium'
        ? 'Medium'
        : adultDifficulty === 'hard'
          ? 'Hard'
          : 'Expert';

  if (geometry === 'circle') {
    const rings = adultDifficulty === 'medium' ? 8 : adultDifficulty === 'hard' ? 11 : 14;
    const data = generateCircularMaze(rings, rng);
    return {
      kind: 'maze',
      id: `maze-circle-${rings}-${seed}`,
      seed,
      lang,
      ageGroup: 'adults',
      geometry: 'circle',
      difficultyLabel: diffLabel,
      difficultyKey: adultDifficulty,
      iconPairId: resolvedIconPair,
      viewBox: data.viewBox,
      walls: data.walls,
      arcs: data.arcs,
      solutionPath: data.solutionPath,
      startPoint: data.startPoint,
      endPoint: data.endPoint,
      startMarkerRadius: data.startMarkerRadius,
      wallStrokeWidth: data.wallStrokeWidth,
      solutionStrokeWidth: data.solutionStrokeWidth,
      rings,
      usePersianDigits,
    };
  }

  if (geometry === 'hex') {
    const radius = adultDifficulty === 'medium' ? 6 : adultDifficulty === 'hard' ? 8 : 10;
    const data = generateHexMaze(radius, rng);
    return {
      kind: 'maze',
      id: `maze-hex-${radius}-${seed}`,
      seed,
      lang,
      ageGroup: 'adults',
      geometry: 'hex',
      difficultyLabel: diffLabel,
      difficultyKey: adultDifficulty,
      iconPairId: resolvedIconPair,
      viewBox: data.viewBox,
      walls: data.walls,
      arcs: [],
      solutionPath: data.solutionPath,
      startPoint: data.startPoint,
      endPoint: data.endPoint,
      startMarkerRadius: data.startMarkerRadius,
      wallStrokeWidth: data.wallStrokeWidth,
      solutionStrokeWidth: data.solutionStrokeWidth,
      cols: radius * 2 + 1,
      usePersianDigits,
    };
  }

  // Rectangular adult maze
  const dim = adultDifficulty === 'medium' ? 20 : adultDifficulty === 'hard' ? 26 : 32;
  const branchChance = adultDifficulty === 'medium' ? 0.12 : adultDifficulty === 'hard' ? 0.2 : 0.28;
  const data = generateRectMaze(dim, dim, rng, false, branchChance);

  return {
    kind: 'maze',
    id: `maze-rect-${dim}-${seed}`,
    seed,
    lang,
    ageGroup: 'adults',
    geometry: 'rect',
    difficultyLabel: diffLabel,
    difficultyKey: adultDifficulty,
    iconPairId: resolvedIconPair,
    viewBox: data.viewBox,
    walls: data.walls,
    arcs: [],
    outerFrame: data.outerFrame,
    solutionPath: data.solutionPath,
    startPoint: data.startPoint,
    endPoint: data.endPoint,
    startMarkerRadius: data.startMarkerRadius,
    wallStrokeWidth: data.wallStrokeWidth,
    solutionStrokeWidth: data.solutionStrokeWidth,
    cols: dim,
    rows: dim,
    usePersianDigits,
  };
}
