import paper from 'paper';
import { contentLayer, state, type ItemData } from '../app';
import { pushHistory } from '../history';

/**
 * Words tool. Click to place text and type into a DOM input overlay; double-click
 * existing text later to fix it — the direct answer to Phil's misspelling pain.
 * Canvas is hidpi-off and unscaled, so project coords map 1:1 to board pixels.
 */

let editing: paper.PointText | null = null;

function inputEl(): HTMLInputElement {
  return document.getElementById('textEdit') as HTMLInputElement;
}

function openEditor(t: paper.PointText, at: paper.Point): void {
  editing = t;
  const size = t.fontSize as number;
  const topLeft = t.content ? t.bounds.topLeft : new paper.Point(at.x, at.y - size);
  const el = inputEl();
  el.style.display = 'block';
  el.style.left = `${topLeft.x}px`;
  el.style.top = `${topLeft.y}px`;
  el.style.fontSize = `${size}px`;
  el.style.color = (t.fillColor as paper.Color).toCSS(true);
  el.value = t.content;
  el.focus();
}

function closeEditor(): void {
  if (!editing) return;
  if (!editing.content) editing.remove();
  editing = null;
  inputEl().style.display = 'none';
  paper.view.update();
}

export function createTextTool(): paper.Tool {
  const tool = new paper.Tool();
  tool.onMouseDown = (e: paper.ToolEvent) => {
    pushHistory();
    contentLayer.activate();
    const t = new paper.PointText({
      point: e.point,
      content: '',
      fillColor: new paper.Color(state.fillColor),
      fontFamily: 'Fredoka, sans-serif',
      fontWeight: 600,
      fontSize: Math.max(22, state.thickness * 5),
    });
    (t.data as ItemData).kind = 'text';
    openEditor(t, e.point);
  };
  return tool;
}

/** Wire up the DOM input + double-click-to-edit. Call once at startup. */
export function initTextEditing(): void {
  const el = inputEl();
  el.addEventListener('input', () => {
    if (editing) {
      editing.content = el.value;
      paper.view.update();
    }
  });
  el.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      el.blur();
    }
    if (e.key === 'Escape') el.blur();
  });
  el.addEventListener('blur', closeEditor);

  const cv = document.getElementById('c') as HTMLCanvasElement;
  cv.addEventListener('dblclick', (ev: MouseEvent) => {
    const r = cv.getBoundingClientRect();
    const pt = new paper.Point(ev.clientX - r.left, ev.clientY - r.top);
    const children = contentLayer.children;
    for (let i = children.length - 1; i >= 0; i--) {
      const it = children[i];
      if (it instanceof paper.PointText && it.bounds.contains(pt)) {
        pushHistory();
        openEditor(it, it.bounds.topLeft);
        return;
      }
    }
  });
}
