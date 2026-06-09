import type { Pt } from '../geometry';

/**
 * Boundary tracing + path simplification, ported verbatim from the prototype:
 *   - Douglas–Peucker simplify (`dp`/`perpDist`, pixie-studio.html L276–284)
 *   - Moore-neighbor boundary trace (`mooreTrace`, L327–347)
 * Pure and unit-tested; the bucket tool turns the result into a Paper path.
 */

export function perpDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  return Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / l;
}

export function dp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts.slice();
  let dmax = 0;
  let idx = 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpDist(pts[i], a, b);
    if (d > dmax) {
      dmax = d;
      idx = i;
    }
  }
  if (dmax > eps) {
    const l = dp(pts.slice(0, idx + 1), eps);
    const r = dp(pts.slice(idx), eps);
    return l.slice(0, -1).concat(r);
  }
  return [a, b];
}

export function mooreTrace(mask: Uint8Array, W: number, H: number): Pt[] {
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;

  let start: Pt | null = null;
  outer: for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (inside(x, y)) {
        start = { x, y };
        break outer;
      }
    }
  }
  if (!start) return [];

  // 8-neighborhood, clockwise (y points down)
  const dirs = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];
  const contour: Pt[] = [];
  let p: Pt = { x: start.x, y: start.y };
  let b: Pt = { x: start.x - 1, y: start.y };
  const maxIter = W * H * 4;
  let it = 0;
  do {
    contour.push({ x: p.x, y: p.y });
    let bi = 0;
    for (let i = 0; i < 8; i++) {
      if (p.x + dirs[i][0] === b.x && p.y + dirs[i][1] === b.y) {
        bi = i;
        break;
      }
    }
    let found: Pt | null = null;
    let lastBg: Pt = b;
    for (let k = 1; k <= 8; k++) {
      const i = (bi + k) % 8;
      const nx = p.x + dirs[i][0];
      const ny = p.y + dirs[i][1];
      if (inside(nx, ny)) {
        found = { x: nx, y: ny };
        const pj = (i + 7) % 8;
        lastBg = { x: p.x + dirs[pj][0], y: p.y + dirs[pj][1] };
        break;
      }
      lastBg = { x: nx, y: ny };
    }
    if (!found) break;
    b = lastBg;
    p = found;
    it++;
  } while (!(p.x === start.x && p.y === start.y) && it < maxIter);
  return contour;
}
