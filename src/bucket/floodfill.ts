/**
 * Scanline flood fill into a mask, ported verbatim from the prototype
 * (pixie-studio.html `bucketFill` L287–311). Pure: takes rendered RGBA pixels,
 * returns the filled region as a bitmask + its pixel count.
 */

export interface FloodResult {
  mask: Uint8Array;
  count: number;
}

export function floodMask(
  data: Uint8ClampedArray,
  W: number,
  H: number,
  px: number,
  py: number,
  tol = 90,
): FloodResult {
  const mask = new Uint8Array(W * H);
  if (px < 0 || py < 0 || px >= W || py >= H) return { mask, count: 0 };

  const ti = (py * W + px) * 4;
  const target = [data[ti], data[ti + 1], data[ti + 2]];
  const match = (i: number): boolean =>
    Math.abs(data[i] - target[0]) +
      Math.abs(data[i + 1] - target[1]) +
      Math.abs(data[i + 2] - target[2]) <=
    tol;

  const stack: Array<[number, number]> = [[px, py]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    const i = (y * W + x) * 4;
    if (mask[y * W + x] || !match(i)) continue;
    let xl = x;
    while (xl > 0 && !mask[y * W + (xl - 1)] && match((y * W + (xl - 1)) * 4)) xl--;
    let xr = x;
    while (xr < W - 1 && !mask[y * W + (xr + 1)] && match((y * W + (xr + 1)) * 4)) xr++;
    for (let xx = xl; xx <= xr; xx++) {
      mask[y * W + xx] = 1;
      if (y > 0 && !mask[(y - 1) * W + xx] && match(((y - 1) * W + xx) * 4)) {
        stack.push([xx, y - 1]);
      }
      if (y < H - 1 && !mask[(y + 1) * W + xx] && match(((y + 1) * W + xx) * 4)) {
        stack.push([xx, y + 1]);
      }
    }
  }

  let count = 0;
  for (let i = 0; i < mask.length; i++) count += mask[i];
  return { mask, count };
}
