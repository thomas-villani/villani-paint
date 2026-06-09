import paper from 'paper';
import { contentLayer, setStatus, type ItemData } from '../app';
import { pushHistory } from '../history';
import { selected, setSelection } from '../selection';
import { makeRectPts, makeEllipsePts, makeStarPts, makeHeartPts, makePolygonPts, type Pt } from '../geometry';

/**
 * Stamps are saved vector groups (design.md: a stamp *factory*, not just a library).
 * Stored as plain data so thumbnails render with a 2D canvas and placement rebuilds
 * editable Paper paths the kid can pull apart.
 */

export interface StampPart {
  points: Pt[];
  closed: boolean;
  fill: string | null;
  stroke: string | null;
  strokeWidth: number;
}
export interface Stamp {
  name: string;
  /** Drawer category (defaults to 'Shapes' for the canonical built-ins). */
  category?: string;
  parts: StampPart[];
}

const LS_KEY = 'villani-paint:my-stamps';

function poly(points: Pt[], fill: string | null, stroke: string | null = null): StampPart {
  return { points, closed: true, fill, stroke, strokeWidth: stroke ? 2 : 0 };
}

export const STARTER_STAMPS: Stamp[] = [
  // Canonical shapes — instant, no fetch, the always-there basics.
  { name: 'Star', category: 'Shapes', parts: [poly(makeStarPts(45, 30, 28, 12), '#FFC93C', '#E0A700')] },
  { name: 'Heart', category: 'Shapes', parts: [poly(makeHeartPts(45, 30, 1.6), '#FF6B6B', '#d94f4f')] },
  { name: 'Circle', category: 'Shapes', parts: [poly(makeEllipsePts(45, 30, 26, 26), '#2EC4B6', '#1f9488')] },
  { name: 'Square', category: 'Shapes', parts: [poly(makeRectPts(18, 4, 54, 54), '#6C4AB6', '#553a91')] },
  { name: 'Triangle', category: 'Shapes', parts: [poly(makePolygonPts(45, 32, 28, 3), '#FF8C42', '#d96f25')] },
  { name: 'Pentagon', category: 'Shapes', parts: [poly(makePolygonPts(45, 30, 27, 5), '#3DB2FF', '#2a8fd6')] },
  { name: 'Hexagon', category: 'Shapes', parts: [poly(makePolygonPts(45, 30, 27, 6), '#2EC4B6', '#1f9488')] },
  { name: 'Diamond', category: 'Shapes', parts: [poly(makePolygonPts(45, 30, 27, 4), '#F38BB0', '#d96f97')] },
  // Lightweight built-in flags (Commons has more under the Flags tab).
  { name: 'Italy', category: 'Flags', parts: [poly(makeRectPts(0, 0, 30, 60), '#2E9E5B'), poly(makeRectPts(30, 0, 30, 60), '#fff', '#ddd'), poly(makeRectPts(60, 0, 30, 60), '#E04A4A')] },
  { name: 'France', category: 'Flags', parts: [poly(makeRectPts(0, 0, 30, 60), '#3651A6'), poly(makeRectPts(30, 0, 30, 60), '#fff', '#ddd'), poly(makeRectPts(60, 0, 30, 60), '#E04A4A')] },
  { name: 'Germany', category: 'Flags', parts: [poly(makeRectPts(0, 0, 90, 20), '#1a1a1a'), poly(makeRectPts(0, 20, 90, 20), '#E04A4A'), poly(makeRectPts(0, 40, 90, 20), '#FFC93C')] },
  { name: 'Japan', category: 'Flags', parts: [poly(makeRectPts(0, 0, 90, 60), '#fff', '#ddd'), poly(makeEllipsePts(45, 30, 16, 16), '#D8362F')] },
];

let myStamps: Stamp[] = loadMyStamps();

function loadMyStamps(): Stamp[] {
  try {
    const v = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function persist(): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(myStamps));
  } catch {
    /* non-fatal */
  }
}

export function getMyStamps(): Stamp[] {
  return myStamps;
}
export function setMyStamps(stamps: Stamp[]): void {
  myStamps = stamps;
  persist();
}

function buildPart(part: StampPart): paper.Path {
  return new paper.Path({
    segments: part.points.map((p) => [p.x, p.y]),
    closed: part.closed,
    fillColor: part.fill ? new paper.Color(part.fill) : null,
    strokeColor: part.stroke ? new paper.Color(part.stroke) : null,
    strokeWidth: part.strokeWidth,
  });
}

/** Drop a stamp on the canvas: centered, scaled grab-friendly, ready to move. */
export function placeStamp(stamp: Stamp): void {
  pushHistory();
  contentLayer.activate();
  const children = stamp.parts.map(buildPart);
  const g = new paper.Group(children);
  (g.data as ItemData).kind = 'stamp';
  g.position = paper.view.center;
  g.scale(2.4);
  setSelection([g]);
  setStatus('Dropped it! Drag it where you want.');
}

function itemToParts(item: paper.Item, out: StampPart[]): void {
  if (item instanceof paper.Group) {
    item.children.forEach((c) => itemToParts(c, out));
  } else if (item instanceof paper.Path) {
    out.push({
      points: item.segments.map((s) => ({ x: s.point.x, y: s.point.y })),
      closed: item.closed,
      fill: item.fillColor ? item.fillColor.toCSS(true) : null,
      stroke: item.strokeColor ? item.strokeColor.toCSS(true) : null,
      strokeWidth: item.strokeWidth || 0,
    });
  }
}

/** Turn the current selection into a named stamp. Returns false if nothing usable. */
export function addStampFromSelection(name: string): boolean {
  if (!selected.size) return false;
  const parts: StampPart[] = [];
  for (const item of selected) itemToParts(item, parts);
  if (!parts.length) return false;
  myStamps.push({ name, parts });
  persist();
  return true;
}

/** Render a stamp preview into a thumbnail canvas (ported from the prototype). */
export function renderStampThumb(canvas: HTMLCanvasElement, parts: StampPart[]): void {
  const c = canvas.getContext('2d')!;
  const s = canvas.width;
  let minx = Infinity;
  let miny = Infinity;
  let maxx = -Infinity;
  let maxy = -Infinity;
  for (const p of parts) {
    for (const pt of p.points) {
      minx = Math.min(minx, pt.x);
      miny = Math.min(miny, pt.y);
      maxx = Math.max(maxx, pt.x);
      maxy = Math.max(maxy, pt.y);
    }
  }
  const bw = maxx - minx || 1;
  const bh = maxy - miny || 1;
  const pad = 6;
  const sc = Math.min((s - pad * 2) / bw, (s - pad * 2) / bh);
  c.clearRect(0, 0, s, s);
  c.save();
  c.translate(pad, pad);
  c.scale(sc, sc);
  c.translate(-minx, -miny);
  for (const p of parts) {
    c.beginPath();
    p.points.forEach((pt, i) => (i ? c.lineTo(pt.x, pt.y) : c.moveTo(pt.x, pt.y)));
    if (p.closed) c.closePath();
    if (p.fill) {
      c.fillStyle = p.fill;
      c.fill();
    }
    if (p.stroke) {
      c.strokeStyle = p.stroke;
      c.lineWidth = p.strokeWidth || 2;
      c.stroke();
    }
  }
  c.restore();
}
