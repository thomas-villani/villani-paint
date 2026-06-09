import paper from 'paper';
import { state } from '../app';
import { pushHistory } from '../history';
import { selected, redrawOverlay } from '../selection';

/** Line thickness picker + dashed toggle + outline/fill toggle. */
const SIZES: Array<[number, string]> = [
  [3, '8'],
  [6, '14'],
  [12, '20'],
];

export function buildThickness(): void {
  const el = document.getElementById('thickness')!;
  el.innerHTML = '';

  for (const [v, dot] of SIZES) {
    const b = document.createElement('button');
    b.className = 'thick' + (v === state.thickness ? ' sel' : '');
    b.innerHTML = `<span class="dot" style="width:${dot}px;height:${dot}px"></span>`;
    b.addEventListener('click', () => {
      state.thickness = v;
      el.querySelectorAll('.thick').forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      applyToSelection((item) => {
        if (item.strokeColor) item.strokeWidth = v;
      });
    });
    el.appendChild(b);
  }

  const dash = document.createElement('button');
  dash.className = 'thick' + (state.dashOn ? ' sel' : '');
  dash.textContent = '┄';
  dash.title = 'Dotted line on/off';
  dash.addEventListener('click', () => {
    state.dashOn = !state.dashOn;
    dash.classList.toggle('sel', state.dashOn);
    applyToSelection((item) => {
      if (item.strokeColor) {
        item.dashArray = state.dashOn ? [item.strokeWidth * 2.4, item.strokeWidth * 2] : [];
      }
    });
  });
  el.appendChild(dash);

  const fill = document.createElement('button');
  fill.className = 'thick' + (state.fillEnabled ? ' sel' : '');
  fill.textContent = '⬤';
  fill.title = 'Fill on/off (outline only)';
  fill.addEventListener('click', () => {
    state.fillEnabled = !state.fillEnabled;
    fill.classList.toggle('sel', state.fillEnabled);
    applyToSelection((item) => {
      if (item instanceof paper.PointText) return;
      item.fillColor = state.fillEnabled ? new paper.Color(state.fillColor) : null;
    });
  });
  el.appendChild(fill);
}

function applyToSelection(fn: (item: paper.Item) => void): void {
  if (!selected.size) return;
  pushHistory();
  for (const item of selected) {
    if (item instanceof paper.Group) item.children.forEach(fn);
    else fn(item);
  }
  redrawOverlay();
  paper.view.update();
}
