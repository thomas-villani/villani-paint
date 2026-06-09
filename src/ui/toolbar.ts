import { state } from '../app';
import { TOOL_DEFS, setActiveTool } from '../tools';

/** Composite glyph for the rail's "Shapes" button (before a shape is picked). */
const SHAPES_ICON =
  '<rect x="4" y="12" width="14" height="14" rx="2" fill="none" stroke="#33304a" stroke-width="2"/>' +
  '<circle cx="23" cy="13" r="7" fill="none" stroke="#33304a" stroke-width="2"/>' +
  '<polygon points="17,30 27,30 22,22" fill="none" stroke="#33304a" stroke-width="2" stroke-linejoin="round"/>';

function makeToolButton(name: string, label: string, icon: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = 'tool';
  b.dataset.t = name;
  b.innerHTML = `<svg viewBox="0 0 34 34">${icon}</svg><span>${label}</span>`;
  return b;
}

/** Build the left tool rail from TOOL_DEFS, with the extended shapes tucked in a flyout. */
export function buildToolbar(): void {
  const el = document.getElementById('tools')!;
  el.innerHTML = '';
  document.querySelector('.shapesFlyout')?.remove();

  for (const def of TOOL_DEFS) {
    if (def.hidden) continue;
    const b = makeToolButton(def.name, def.label, def.icon);
    b.addEventListener('click', () => setActiveTool(def.name));
    el.appendChild(b);
    // Drop the "Shapes" flyout button right after Circle.
    if (def.name === 'ellipse') el.appendChild(buildShapesButton());
  }
}

function buildShapesButton(): HTMLElement {
  const extended = TOOL_DEFS.filter((d) => d.shapeDrawer);

  const btn = document.createElement('button');
  btn.className = 'tool';
  btn.id = 'shapesDrawerBtn';
  btn.title = 'More shapes';
  btn.innerHTML = `<svg viewBox="0 0 34 34">${SHAPES_ICON}</svg><span>Shapes</span>`;

  const flyout = document.createElement('div');
  flyout.className = 'shapesFlyout';
  flyout.hidden = true;
  for (const def of extended) {
    const s = makeToolButton(def.name, def.label, def.icon);
    s.addEventListener('click', (e) => {
      e.stopPropagation();
      setActiveTool(def.name);
      close();
    });
    flyout.appendChild(s);
  }
  document.body.appendChild(flyout);

  function onDocMouseDown(e: MouseEvent): void {
    const t = e.target as Node;
    if (!flyout.contains(t) && !btn.contains(t)) close();
  }
  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') close();
  }
  function open(): void {
    // Highlight the currently active shape inside the flyout.
    flyout.querySelectorAll<HTMLElement>('.tool').forEach((b) => {
      b.classList.toggle('sel', b.dataset.t === state.tool);
    });
    flyout.hidden = false;
    const r = btn.getBoundingClientRect();
    const fh = flyout.offsetHeight;
    flyout.style.left = `${r.right + 8}px`;
    flyout.style.top = `${Math.max(8, Math.min(r.top, window.innerHeight - 8 - fh))}px`;
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('keydown', onKey);
  }
  function close(): void {
    flyout.hidden = true;
    document.removeEventListener('mousedown', onDocMouseDown);
    document.removeEventListener('keydown', onKey);
  }

  btn.addEventListener('click', () => {
    if (flyout.hidden) open();
    else close();
  });

  return btn;
}
