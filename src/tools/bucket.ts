import paper from 'paper';
import { contentLayer, state, setStatus, type ItemData } from '../app';
import { pushHistory } from '../history';
import { setSelection } from '../selection';
import { floodMask } from '../bucket/floodfill';
import { mooreTrace, dp } from '../bucket/trace';
import { makeRectPts, type Pt } from '../geometry';

/**
 * The signature bucket: composite the scene → bounded flood fill from the click →
 * trace the region boundary → simplify → emit a closed vector region. The raster is
 * thrown away; you get back a grabbable object (design.md decision table).
 */
export function createBucketTool(): paper.Tool {
  const tool = new paper.Tool();
  tool.onMouseDown = (e: paper.ToolEvent) => fillAt(e.point);
  return tool;
}

/** Deepest region path inside a group (e.g. one country of a coloring page) at the point. */
function regionInGroup(group: paper.Group, point: paper.Point): paper.PathItem | null {
  const kids = group.children;
  for (let i = kids.length - 1; i >= 0; i--) {
    const it = kids[i];
    if (!it.visible) continue;
    if (it instanceof paper.Group) {
      const r = regionInGroup(it, point);
      if (r) return r;
    } else if (it instanceof paper.PathItem && it.contains(point)) {
      return it; // Path or CompoundPath (countries with islands) — both recolor cleanly
    }
  }
  return null;
}

/**
 * Top-most closed, non-background path the click lands inside — the shape to "join"
 * (recolor) instead of dropping a standalone blob. Coloring-page groups are special-cased:
 * we drill in to recolor the single region (country/state) clicked. Other groups/rasters/open
 * paths are skipped (recoloring a flag group would wreck it); clicking the bare background
 * returns null so we fall back to a traced region ("unless it was over the background" — notes.md #4).
 */
function shapeToRecolor(point: paper.Point): paper.PathItem | null {
  const kids = contentLayer.children;
  for (let i = kids.length - 1; i >= 0; i--) {
    const it = kids[i];
    if (!it.visible) continue;
    if ((it.data as ItemData).background) continue;
    if (it instanceof paper.Group && (it.data as ItemData).kind === 'coloring') {
      const r = regionInGroup(it, point);
      if (r) return r;
      continue; // clicked off the page's regions — let lower items have a turn
    }
    if (it instanceof paper.Path && it.closed && it.contains(point)) return it;
  }
  return null;
}

function fillAt(point: paper.Point): void {
  // Fill-joins-shape: if the click is inside an existing shape, just recolor that shape
  // edge-to-edge rather than leaving a separate fill that can drift off (notes.md #4).
  const host = shapeToRecolor(point);
  if (host) {
    pushHistory();
    host.fillColor = new paper.Color(state.fillColor);
    setSelection([host]);
    setStatus('Colored it in! 🎨');
    return;
  }

  const cv = document.getElementById('c') as HTMLCanvasElement;
  const W = cv.width;
  const H = cv.height;
  const px = Math.round(point.x);
  const py = Math.round(point.y);
  if (px < 0 || py < 0 || px >= W || py >= H) return;

  // Composite the current artwork over white (matches the prototype's fill basis).
  paper.view.update();
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d')!;
  octx.fillStyle = '#fff';
  octx.fillRect(0, 0, W, H);
  octx.drawImage(cv, 0, 0, W, H);
  const data = octx.getImageData(0, 0, W, H).data;

  const { mask, count } = floodMask(data, W, H, px, py);
  if (count < 6) {
    setStatus('Nothing to fill there — try inside a shape!');
    return;
  }

  let contour: Pt[] = mooreTrace(mask, W, H);
  if (contour.length < 4) {
    let minx = W;
    let miny = H;
    let maxx = 0;
    let maxy = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (mask[y * W + x]) {
          minx = Math.min(minx, x);
          miny = Math.min(miny, y);
          maxx = Math.max(maxx, x);
          maxy = Math.max(maxy, y);
        }
      }
    }
    contour = makeRectPts(minx, miny, maxx - minx, maxy - miny);
  } else {
    contour = dp(contour, 1.6);
  }

  pushHistory();
  contentLayer.activate();
  const region = new paper.Path({
    segments: contour.map((p) => [p.x, p.y]),
    closed: true,
    fillColor: new paper.Color(state.fillColor),
  });
  (region.data as ItemData).kind = 'fill';
  setSelection([region]);
  setStatus('Filled! You can still grab it and move it.');
}
