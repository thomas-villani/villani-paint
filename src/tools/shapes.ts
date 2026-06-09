import paper from 'paper';
import { contentLayer, state, type ItemData } from '../app';
import { pushHistory } from '../history';
import { applyDrawStyle } from './style';
import { makeStarPts, makePolygonPts } from '../geometry';

/** Regular polygons keyed by tool name → side count. */
const POLY_SIDES: Record<string, number> = { pentagon: 5, hexagon: 6, octagon: 8 };
/** N-pointed stars keyed by tool name → point count. */
const STAR_POINTS: Record<string, number> = { star: 5, star6: 6, star7: 7 };

/**
 * Shared drag-to-make tool for line / rect / ellipse and the polygon & star family.
 * The active shape is read from state.tool, so every shape button activates this one
 * Paper tool.
 */
export function createShapeTool(): paper.Tool {
  const tool = new paper.Tool();
  let start: paper.Point | null = null;
  let preview: paper.Path | null = null;

  function build(shape: string, a: paper.Point, b: paper.Point): paper.Path {
    const rect = new paper.Rectangle(a, b);
    let path: paper.Path;
    if (shape === 'line') {
      path = new paper.Path.Line(a, b);
      applyDrawStyle(path, { fill: false });
      (path.data as ItemData).kind = 'line';
      return path;
    }
    if (shape === 'ellipse') {
      path = new paper.Path.Ellipse(rect);
    } else if (shape in STAR_POINTS) {
      const R = Math.max(rect.width, rect.height) / 2;
      const pts = makeStarPts(rect.center.x, rect.center.y, R, R / 2, STAR_POINTS[shape]);
      path = new paper.Path({ segments: pts.map((p) => [p.x, p.y]), closed: true });
    } else if (shape in POLY_SIDES) {
      const r = Math.max(rect.width, rect.height) / 2;
      const pts = makePolygonPts(rect.center.x, rect.center.y, r, POLY_SIDES[shape]);
      path = new paper.Path({ segments: pts.map((p) => [p.x, p.y]), closed: true });
    } else {
      path = new paper.Path.Rectangle(rect); // 'rect' default
    }
    applyDrawStyle(path, { fill: true });
    (path.data as ItemData).kind = 'shape';
    (path.data as ItemData).dash = state.dashOn;
    return path;
  }

  tool.onMouseDown = (e: paper.ToolEvent) => {
    pushHistory();
    contentLayer.activate();
    start = e.point;
    preview = null;
  };

  tool.onMouseDrag = (e: paper.ToolEvent) => {
    if (!start) return;
    preview?.remove();
    contentLayer.activate();
    preview = build(state.tool, start, e.point);
  };

  tool.onMouseUp = () => {
    if (preview) {
      const b = preview.bounds;
      if (b.width + b.height < 6) preview.remove(); // too small — discard
    }
    start = null;
    preview = null;
  };

  return tool;
}
