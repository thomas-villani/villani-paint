/**
 * Pure shape-point generators, ported verbatim from the prototype (pixie-studio.html
 * L268–273). Engine-independent and unit-tested — they feed both the shape tools and
 * the starter stamps.
 */

export interface Pt {
  x: number;
  y: number;
}

export function makeRectPts(x: number, y: number, w: number, h: number): Pt[] {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

export function makeEllipsePts(cx: number, cy: number, rx: number, ry: number, n = 48): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    p.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return p;
}

/**
 * Regular polygon (pentagon, hexagon, octagon, …). `rot` is the angle of the first
 * vertex; defaults to straight up (-90°) so shapes sit point-up like a kid expects.
 */
export function makePolygonPts(cx: number, cy: number, r: number, n: number, rot = -Math.PI / 2): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i * Math.PI * 2) / n;
    p.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return p;
}

export function makeStarPts(cx: number, cy: number, R: number, r: number, n = 5): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rad = i % 2 ? r : R;
    p.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
  }
  return p;
}

export function makeHeartPts(cx: number, cy: number, s: number): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i < 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y =
      13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    p.push({ x: cx + x * s, y: cy - y * s });
  }
  return p;
}
