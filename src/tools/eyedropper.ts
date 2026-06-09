import paper from 'paper';
import { setStatus } from '../app';
import { topItemAt } from '../selection';
import { setActiveColor } from '../ui/palette';

/**
 * Eyedropper: pick a color off the canvas to draw with. Prefers a hit item's own
 * color; falls back to sampling the rendered pixel (works on raster images too).
 */
export function createEyedropperTool(): paper.Tool {
  const tool = new paper.Tool();
  tool.onMouseDown = (e: paper.ToolEvent) => {
    const color = pickColorAt(e.point);
    if (color) {
      setActiveColor(color, { addToPalette: true });
      setStatus(`Picked ${color} — now you're drawing with it!`);
    }
  };
  return tool;
}

function pickColorAt(point: paper.Point): string | null {
  const item = topItemAt(point);
  if (item) {
    const c = (item.fillColor as paper.Color | null) ?? (item.strokeColor as paper.Color | null);
    if (c) return c.toCSS(true);
  }
  return samplePixel(Math.round(point.x), Math.round(point.y));
}

function samplePixel(px: number, py: number): string | null {
  const cv = document.getElementById('c') as HTMLCanvasElement;
  const W = cv.width;
  const H = cv.height;
  if (px < 0 || py < 0 || px >= W || py >= H) return null;
  paper.view.update();
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d')!;
  octx.fillStyle = '#fff';
  octx.fillRect(0, 0, W, H);
  octx.drawImage(cv, 0, 0, W, H);
  const d = octx.getImageData(px, py, 1, 1).data;
  const hex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${hex(d[0])}${hex(d[1])}${hex(d[2])}`;
}
