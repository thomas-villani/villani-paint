import paper from 'paper';
import { pushHistory } from '../history';
import { topItemAt, clearSelection } from '../selection';

/**
 * Kid-simple object eraser: rub over a thing and it's gone (one undo restores the
 * whole gesture). Vector subtract-from-path is a deliberate later stretch.
 */
export function createEraserTool(): paper.Tool {
  const tool = new paper.Tool();
  let pushed = false;

  const eraseAt = (point: paper.Point) => {
    const item = topItemAt(point);
    if (item) {
      if (!pushed) {
        pushHistory();
        pushed = true;
      }
      item.remove();
      paper.view.update();
    }
  };

  tool.onMouseDown = (e: paper.ToolEvent) => {
    pushed = false;
    clearSelection();
    eraseAt(e.point);
  };
  tool.onMouseDrag = (e: paper.ToolEvent) => eraseAt(e.point);
  tool.onMouseUp = () => {
    pushed = false;
  };

  return tool;
}
