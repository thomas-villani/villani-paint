import { describe, it, expect } from 'vitest';
import { makeRectPts, makeEllipsePts, makeStarPts, makeHeartPts } from './geometry';

describe('shape point generators', () => {
  it('makeRectPts gives the four corners clockwise', () => {
    expect(makeRectPts(0, 0, 10, 20)).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 20 },
      { x: 0, y: 20 },
    ]);
  });

  it('makeEllipsePts returns n points, all on the ellipse', () => {
    const pts = makeEllipsePts(0, 0, 5, 3, 16);
    expect(pts).toHaveLength(16);
    for (const p of pts) {
      expect((p.x / 5) ** 2 + (p.y / 3) ** 2).toBeCloseTo(1, 6);
    }
  });

  it('makeStarPts alternates outer/inner radius for n*2 points', () => {
    const cx = 0;
    const cy = 0;
    const R = 10;
    const r = 4;
    const pts = makeStarPts(cx, cy, R, r, 5);
    expect(pts).toHaveLength(10);
    pts.forEach((p, i) => {
      const dist = Math.hypot(p.x - cx, p.y - cy);
      expect(dist).toBeCloseTo(i % 2 ? r : R, 6);
    });
  });

  it('makeHeartPts returns 60 points centered near the anchor', () => {
    const pts = makeHeartPts(100, 100, 1.5);
    expect(pts).toHaveLength(60);
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    expect(cx).toBeCloseTo(100, 6); // symmetric in x about the center
  });
});
