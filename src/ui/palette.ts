import paper from 'paper';
import { state } from '../app';
import { pushHistory } from '../history';
import { selected, redrawOverlay } from '../selection';

/**
 * Color palette: a kid swatch set + custom colors saved to localStorage + a rainbow
 * picker. Tapping a color sets the active ink and recolors the current selection.
 */

const BASE_COLORS = [
  '#FF6B6B', '#FFC93C', '#2EC4B6', '#3651A6', '#6C4AB6',
  '#2E9E5B', '#F38BB0', '#8B5A2B', '#1a1a1a', '#ffffff',
];
const LS_KEY = 'villani-paint:custom-colors';
const MAX_CUSTOM = 12;

let custom: string[] = loadCustom();
let rainbow: HTMLInputElement | null = null;

function loadCustom(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function saveCustom(): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(custom));
  } catch {
    /* storage may be unavailable; non-fatal */
  }
}

export function buildPalette(): void {
  const el = document.getElementById('palette')!;
  rainbow = document.createElement('input');
  rainbow.type = 'color';
  rainbow.className = 'swatch';
  rainbow.title = 'Any color';
  rainbow.value = state.fillColor;
  // live preview while dragging (no history); commit + save on close
  rainbow.addEventListener('input', () => setActiveColor(rainbow!.value));
  rainbow.addEventListener('change', () => {
    setActiveColor(rainbow!.value, { addToPalette: true });
    applyToSelection(rainbow!.value);
  });
  el.appendChild(rainbow);
  renderSwatches();
}

/** Set the active drawing color (used by swatches and the eyedropper). */
export function setActiveColor(color: string, opts: { addToPalette?: boolean } = {}): void {
  state.strokeColor = color;
  state.fillColor = color;
  if (opts.addToPalette && !BASE_COLORS.includes(color) && !custom.includes(color)) {
    custom.push(color);
    if (custom.length > MAX_CUSTOM) custom.shift();
    saveCustom();
  }
  if (rainbow) rainbow.value = color;
  renderSwatches();
}

function applyToSelection(color: string): void {
  if (!selected.size) return;
  pushHistory();
  for (const item of selected) recolor(item, new paper.Color(color));
  redrawOverlay();
  paper.view.update();
}

function recolor(item: paper.Item, c: paper.Color): void {
  if (item instanceof paper.PointText) {
    item.fillColor = c;
  } else if (item instanceof paper.Group) {
    item.children.forEach((ch) => recolor(ch, c));
  } else if (item.fillColor) {
    item.fillColor = c;
  } else {
    item.strokeColor = c;
  }
}

function renderSwatches(): void {
  const el = document.getElementById('palette')!;
  el.querySelectorAll('.swatch:not([type="color"])').forEach((n) => n.remove());
  const all = [...BASE_COLORS, ...custom];
  for (const c of all) {
    const b = document.createElement('button');
    b.className = 'swatch' + (c === state.fillColor ? ' sel' : '');
    b.style.background = c;
    b.dataset.c = c;
    b.addEventListener('click', () => {
      setActiveColor(c);
      applyToSelection(c);
    });
    el.insertBefore(b, rainbow);
  }
}
