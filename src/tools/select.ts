import paper from 'paper';
import { overlayLayer, contentLayer } from '../app';
import { pushHistory } from '../history';
import {
  selected,
  topItemAt,
  handleAt,
  toggle,
  setSelection,
  clearSelection,
  moveSelection,
  itemsInRect,
  beginResize,
  updateResize,
  beginRotate,
  updateRotate,
  redrawOverlay,
} from '../selection';

type Mode = 'none' | 'move' | 'resize' | 'rotate' | 'marquee';

let mode: Mode = 'none';
let moved = false;
let resizeSession: ReturnType<typeof beginResize> = null;
let rotateSession: ReturnType<typeof beginRotate> = null;
let marqueeStart: paper.Point | null = null;
let marqueeRect: paper.Path | null = null;

export function createSelectTool(): paper.Tool {
  const tool = new paper.Tool();

  tool.onMouseDown = (e: paper.ToolEvent) => {
    moved = false;
    const hk = handleAt(e.point);
    if (hk && selected.size) {
      pushHistory(); // capture before the first transform
      if (hk === 'rotate') {
        rotateSession = beginRotate();
        mode = rotateSession ? 'rotate' : 'none';
      } else {
        resizeSession = beginResize(hk);
        mode = resizeSession ? 'resize' : 'none';
      }
      return;
    }
    const item = topItemAt(e.point);
    if (item) {
      if (e.modifiers.shift) toggle(item);
      else if (!selected.has(item)) setSelection([item]);
      mode = 'move';
    } else {
      if (!e.modifiers.shift) clearSelection();
      marqueeStart = e.point;
      mode = 'marquee';
    }
  };

  tool.onMouseDrag = (e: paper.ToolEvent) => {
    if (mode === 'resize' && resizeSession) {
      updateResize(resizeSession, e.point);
    } else if (mode === 'rotate' && rotateSession) {
      updateRotate(rotateSession, e.point);
    } else if (mode === 'move' && selected.size) {
      if (!moved) {
        pushHistory();
        moved = true;
      }
      moveSelection(e.delta);
    } else if (mode === 'marquee' && marqueeStart) {
      marqueeRect?.remove();
      overlayLayer.activate();
      marqueeRect = new paper.Path.Rectangle(
        new paper.Rectangle(marqueeStart, e.point),
      );
      marqueeRect.strokeColor = new paper.Color('#6C4AB6');
      marqueeRect.strokeWidth = 1.5;
      marqueeRect.dashArray = [5, 4];
      contentLayer.activate();
      paper.view.update();
    }
  };

  tool.onMouseUp = (e: paper.ToolEvent) => {
    if (mode === 'resize' && resizeSession) {
      // history was pushed at resize start
    } else if (mode === 'marquee' && marqueeStart) {
      marqueeRect?.remove();
      marqueeRect = null;
      const rect = new paper.Rectangle(marqueeStart, e.point);
      if (rect.width > 5 || rect.height > 5) {
        const found = itemsInRect(rect);
        if (e.modifiers.shift) setSelection([...selected, ...found]);
        else setSelection(found);
      }
    }
    mode = 'none';
    resizeSession = null;
    rotateSession = null;
    marqueeStart = null;
    redrawOverlay();
  };

  return tool;
}
