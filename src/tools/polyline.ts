import paper from 'paper';
import { contentLayer, overlayLayer, state, setStatus, type ItemData } from '../app';
import { pushHistory } from '../history';
import { setSelection } from '../selection';
import { applyDrawStyle } from './style';

/**
 * Generic polygon / polyline tool: click to drop corner points with a live rubber-band to
 * the cursor. Hover near the first point (once there are >=3) to snap and close into a
 * filled polygon. Click the last point again (or press Enter) to finish an open line;
 * Backspace removes the last point; Esc cancels.
 */

const SNAP = 12; // px to a point that counts as "snap to it"
const GRAPE = '#6C4AB6';

let pts: paper.Point[] = [];

function near(a: paper.Point, b: paper.Point): boolean {
  return a.getDistance(b) <= SNAP;
}

/** Draw the in-progress polyline + vertex dots + rubber-band on the overlay layer. */
function drawPreview(cursor: paper.Point | null): void {
  overlayLayer.removeChildren();
  if (!pts.length) {
    paper.view.update();
    return;
  }
  overlayLayer.activate();
  const snapping = !!cursor && pts.length >= 3 && near(cursor, pts[0]);

  if (pts.length >= 2) {
    const line = new paper.Path({ segments: pts.map((p) => [p.x, p.y]) });
    line.strokeColor = new paper.Color(GRAPE);
    line.strokeWidth = 1.5;
  }

  if (cursor) {
    const band = new paper.Path.Line(pts[pts.length - 1], snapping ? pts[0] : cursor);
    band.strokeColor = new paper.Color(GRAPE);
    band.strokeWidth = 1.5;
    band.dashArray = [5, 4];
  }

  pts.forEach((p, i) => {
    const isStartSnap = i === 0 && snapping;
    const dot = new paper.Path.Circle(p, isStartSnap ? 7 : 4);
    dot.strokeColor = new paper.Color(GRAPE);
    dot.strokeWidth = 2;
    dot.fillColor = new paper.Color(isStartSnap ? GRAPE : '#fff');
  });

  contentLayer.activate();
  paper.view.update();
}

/** Commit the in-progress points as a real path (closed = filled polygon, else open line). */
function commit(closed: boolean): void {
  const made = pts.slice();
  reset();
  if (made.length < 2) return;
  pushHistory();
  contentLayer.activate();
  const path = new paper.Path({ segments: made.map((p) => [p.x, p.y]), closed });
  applyDrawStyle(path, { fill: closed });
  (path.data as ItemData).kind = closed ? 'shape' : 'line';
  (path.data as ItemData).dash = state.dashOn;
  setSelection([path]);
  paper.view.update();
  setStatus(closed ? 'Closed it into a shape!' : 'Made a line — tap Pick to grab it.');
}

function reset(): void {
  pts = [];
  overlayLayer.removeChildren();
}

/** Abandon any in-progress polyline and clear the preview (e.g. when switching tools). */
export function cancelPolyline(): void {
  reset();
  paper.view.update();
}

export function createPolylineTool(): paper.Tool {
  const tool = new paper.Tool();

  tool.onMouseDown = (e: paper.ToolEvent) => {
    if (pts.length >= 3 && near(e.point, pts[0])) {
      commit(true); // snapped back to the start → close the polygon
      return;
    }
    if (pts.length >= 2 && near(e.point, pts[pts.length - 1])) {
      commit(false); // clicked the last point again (e.g. double-click) → finish open
      return;
    }
    pts.push(e.point.clone());
    drawPreview(e.point);
  };

  tool.onMouseMove = (e: paper.ToolEvent) => {
    if (pts.length) drawPreview(e.point);
  };

  tool.onKeyDown = (e: paper.KeyEvent) => {
    if (e.key === 'enter') {
      commit(false);
      e.preventDefault();
    } else if (e.key === 'escape') {
      cancelPolyline();
      e.preventDefault();
    } else if (e.key === 'backspace' && pts.length) {
      pts.pop();
      drawPreview(null);
      e.preventDefault();
    }
  };

  return tool;
}
