import paper from 'paper';
import { contentLayer, overlayLayer, isBackground } from './app';

/**
 * Selection state + the kid-facing transform overlay (dashed box + 8 grab handles),
 * backed by Paper matrix transforms. This replaces the prototype's brittle hand-rolled
 * scaleObj/translateObj — Paper does the math, robustly, for every item type.
 */

export const selected = new Set<paper.Item>();

const GRAPE = '#6C4AB6';
const HANDLE_HIT = 10;

export type HandleKey = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate';

interface Handle {
  key: HandleKey;
  point: paper.Point;
}

const ROTATE_OFFSET = 28; // how far the rotate knob floats above the box's top edge

/** Where the rotate knob sits, given the (already expanded) selection box. */
function rotateKnobPoint(box: paper.Rectangle): paper.Point {
  return new paper.Point((box.left + box.right) / 2, box.top - ROTATE_OFFSET);
}

/** Union bounds of the current selection, or null when nothing is selected. */
export function selectionBounds(): paper.Rectangle | null {
  let bounds: paper.Rectangle | null = null;
  for (const item of selected) {
    if (!item || !item.parent) continue; // skip stale refs
    bounds = bounds ? bounds.unite(item.bounds) : item.bounds.clone();
  }
  return bounds;
}

function handlePoints(b: paper.Rectangle): Handle[] {
  const { left: L, right: R, top: T, bottom: B } = b;
  const MX = (L + R) / 2;
  const MY = (T + B) / 2;
  return [
    { key: 'nw', point: new paper.Point(L, T) },
    { key: 'n', point: new paper.Point(MX, T) },
    { key: 'ne', point: new paper.Point(R, T) },
    { key: 'e', point: new paper.Point(R, MY) },
    { key: 'se', point: new paper.Point(R, B) },
    { key: 's', point: new paper.Point(MX, B) },
    { key: 'sw', point: new paper.Point(L, B) },
    { key: 'w', point: new paper.Point(L, MY) },
  ];
}

/** Redraw the selection box + handles on the overlay layer. */
export function redrawOverlay(): void {
  overlayLayer.removeChildren();
  const b = selectionBounds();
  if (!b) {
    paper.view.update();
    return;
  }
  overlayLayer.activate();
  const box = b.expand(8);
  const frame = new paper.Path.Rectangle(box);
  frame.strokeColor = new paper.Color(GRAPE);
  frame.strokeWidth = 1.5;
  frame.dashArray = [6, 4];
  for (const h of handlePoints(box)) {
    const sq = new paper.Path.Rectangle(h.point.subtract(6), new paper.Size(12, 12));
    sq.fillColor = new paper.Color('#fff');
    sq.strokeColor = new paper.Color(GRAPE);
    sq.strokeWidth = 2;
  }
  // Rotate knob: a round handle floating above the box on a short stem.
  const knob = rotateKnobPoint(box);
  const topMid = new paper.Point((box.left + box.right) / 2, box.top);
  const stem = new paper.Path.Line(topMid, knob);
  stem.strokeColor = new paper.Color(GRAPE);
  stem.strokeWidth = 1.5;
  const dot = new paper.Path.Circle(knob, 7);
  dot.fillColor = new paper.Color('#fff');
  dot.strokeColor = new paper.Color(GRAPE);
  dot.strokeWidth = 2;
  contentLayer.activate();
  paper.view.update();
}

/** Handle under a point (in project coords), or null. */
export function handleAt(point: paper.Point): HandleKey | null {
  const b = selectionBounds();
  if (!b) return null;
  const box = b.expand(8);
  if (rotateKnobPoint(box).getDistance(point) <= HANDLE_HIT) return 'rotate';
  for (const h of handlePoints(box)) {
    if (h.point.getDistance(point) <= HANDLE_HIT) return h.key;
  }
  return null;
}

/** Top-most content item under a point, skipping background/locked items. */
export function topItemAt(point: paper.Point): paper.Item | null {
  const children = contentLayer.children;
  for (let i = children.length - 1; i >= 0; i--) {
    const item = children[i];
    if (isBackground(item) || item.locked) continue;
    if (
      item.hitTest(point, {
        fill: true,
        stroke: true,
        segments: true,
        tolerance: 6,
      })
    ) {
      return item;
    }
  }
  return null;
}

export function clearSelection(): void {
  selected.clear();
  redrawOverlay();
}

export function setSelection(items: paper.Item[]): void {
  selected.clear();
  for (const it of items) selected.add(it);
  redrawOverlay();
}

export function toggle(item: paper.Item): void {
  if (selected.has(item)) selected.delete(item);
  else selected.add(item);
  redrawOverlay();
}

export function moveSelection(delta: paper.Point): void {
  for (const item of selected) item.translate(delta);
  redrawOverlay();
}

/** Items wholly inside a rectangle (marquee). */
export function itemsInRect(rect: paper.Rectangle): paper.Item[] {
  return contentLayer.children.filter(
    (item) =>
      item.visible && !isBackground(item) && !item.locked && rect.contains(item.bounds),
  );
}

// ---- resize ---------------------------------------------------------------
// Incremental scaling around a fixed anchor (the opposite corner/edge of the
// selection box at drag start). We track the total applied scale so each move
// applies only the delta factor — stable for multi-item selections.

interface ResizeSession {
  key: HandleKey;
  anchor: paper.Point;
  startBounds: paper.Rectangle;
  appliedX: number;
  appliedY: number;
}

export function beginResize(key: HandleKey): ResizeSession | null {
  const b = selectionBounds();
  if (!b) return null;
  const anchorX = key.includes('w') ? b.right : b.left;
  const anchorY = key.includes('n') ? b.bottom : b.top;
  return {
    key,
    anchor: new paper.Point(anchorX, anchorY),
    startBounds: b.clone(),
    appliedX: 1,
    appliedY: 1,
  };
}

export function updateResize(session: ResizeSession, point: paper.Point): void {
  const { key, anchor, startBounds: sb } = session;
  const w = sb.width || 1;
  const h = sb.height || 1;

  let targetX = 1;
  let targetY = 1;
  if (key.includes('e')) targetX = (point.x - anchor.x) / w;
  if (key.includes('w')) targetX = (anchor.x - point.x) / w;
  if (key.includes('s')) targetY = (point.y - anchor.y) / h;
  if (key.includes('n')) targetY = (anchor.y - point.y) / h;
  if (key === 'n' || key === 's') targetX = session.appliedX; // lock x on vertical edges
  if (key === 'e' || key === 'w') targetY = session.appliedY; // lock y on horizontal edges

  targetX = Math.max(0.05, Math.abs(targetX));
  targetY = Math.max(0.05, Math.abs(targetY));

  const fx = targetX / session.appliedX;
  const fy = targetY / session.appliedY;
  for (const item of selected) item.scale(fx, fy, anchor);
  session.appliedX = targetX;
  session.appliedY = targetY;
  redrawOverlay();
}

// ---- rotate ---------------------------------------------------------------
// Spin every selected item around a single fixed center (the selection box
// center at drag start). We rotate by the delta angle each move so the spin
// tracks the pointer without drift as the axis-aligned bounds change.

interface RotateSession {
  center: paper.Point;
  lastAngle: number;
}

export function beginRotate(): RotateSession | null {
  const b = selectionBounds();
  if (!b) return null;
  return { center: b.center.clone(), lastAngle: NaN };
}

export function updateRotate(session: RotateSession, point: paper.Point): void {
  const v = point.subtract(session.center);
  if (v.length < 1) return; // pointer on top of the center — angle is meaningless
  const angle = v.angle; // degrees, Paper convention, in (-180, 180]
  if (!Number.isNaN(session.lastAngle)) {
    let delta = angle - session.lastAngle;
    if (delta > 180) delta -= 360; // unwrap across the ±180 seam so we don't whip around
    else if (delta < -180) delta += 360;
    for (const item of selected) item.rotate(delta, session.center);
  }
  session.lastAngle = angle;
  redrawOverlay();
}
