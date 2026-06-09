import { describe, it, expect } from 'vitest';
import { perpDist, dp, mooreTrace } from './trace';
import { floodMask } from './floodfill';

describe('Douglas–Peucker simplify', () => {
  it('perpDist is zero for a point on the segment', () => {
    expect(perpDist({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(0, 9);
  });

  it('perpDist measures the perpendicular offset', () => {
    expect(perpDist({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(3, 9);
  });

  it('collapses near-collinear points to the two endpoints', () => {
    const line = [
      { x: 0, y: 0 },
      { x: 1, y: 0.01 },
      { x: 2, y: -0.01 },
      { x: 3, y: 0 },
      { x: 10, y: 0 },
    ];
    expect(dp(line, 1)).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ]);
  });

  it('keeps a point that juts out beyond epsilon', () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 5, y: 8 },
      { x: 10, y: 0 },
    ];
    expect(dp(pts, 1)).toHaveLength(3);
  });
});

describe('Moore-neighbor boundary trace', () => {
  it('traces the border of a filled square region', () => {
    const W = 8;
    const H = 8;
    const mask = new Uint8Array(W * H);
    for (let y = 2; y <= 5; y++) {
      for (let x = 2; x <= 5; x++) mask[y * W + x] = 1;
    }
    const contour = mooreTrace(mask, W, H);
    expect(contour.length).toBeGreaterThan(3);
    // every traced point sits on a filled cell
    for (const p of contour) {
      expect(mask[p.y * W + p.x]).toBe(1);
    }
    // starts at the top-left-most filled cell
    expect(contour[0]).toEqual({ x: 2, y: 2 });
  });
});

describe('flood fill', () => {
  it('fills a same-colored region bounded by a different color', () => {
    const W = 5;
    const H = 5;
    // all white, with a vertical black divider at x=2
    const data = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = 255;
    }
    for (let y = 0; y < H; y++) {
      const i = (y * W + 2) * 4;
      data[i] = data[i + 1] = data[i + 2] = 0;
    }
    const { mask, count } = floodMask(data, W, H, 0, 0);
    expect(count).toBe(H * 2); // only the left two columns
    expect(mask[0 * W + 3]).toBe(0); // right side not reached
  });
});
