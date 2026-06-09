import paper from 'paper';
import { contentLayer, state, type ItemData } from '../app';
import { pushHistory } from '../history';
import { applyDrawStyle } from './style';

/** Freehand vector pen: samples points, then Paper smooths to a clean curve. */
export function createPenTool(): paper.Tool {
  const tool = new paper.Tool();
  tool.minDistance = 2.5;
  let path: paper.Path | null = null;

  tool.onMouseDown = (e: paper.ToolEvent) => {
    pushHistory(); // before adding the stroke, so undo removes the whole thing
    contentLayer.activate();
    path = new paper.Path({ segments: [e.point] });
    applyDrawStyle(path, { fill: false });
    (path.data as ItemData).kind = 'stroke';
    (path.data as ItemData).dash = state.dashOn;
  };

  tool.onMouseDrag = (e: paper.ToolEvent) => {
    path?.add(e.point);
  };

  tool.onMouseUp = () => {
    if (!path) return;
    if (path.segments.length > 1) {
      path.simplify(2.5); // fit a smooth bezier — nicer than raw DP for freehand
    } else {
      path.remove();
    }
    path = null;
  };

  return tool;
}
