import paper from 'paper';
import { state } from '../app';

/** Apply the current stroke/fill/thickness/dash state to a freshly made path. */
export function applyDrawStyle(path: paper.Path, opts: { fill: boolean }): void {
  path.strokeColor = new paper.Color(state.strokeColor);
  path.strokeWidth = state.thickness;
  path.strokeCap = 'round';
  path.strokeJoin = 'round';
  path.dashArray = state.dashOn ? [state.thickness * 2.4, state.thickness * 2] : [];
  path.fillColor = opts.fill && state.fillEnabled ? new paper.Color(state.fillColor) : null;
}
