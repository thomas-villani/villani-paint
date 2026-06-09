import paper from 'paper';
import { state } from '../app';
import { pushHistory } from '../history';
import { selected, redrawOverlay } from '../selection';
import { setActiveTool } from '../tools';

/**
 * Color palette with two explicit targets — **Outline** and **Fill** — so it's clear
 * which one a color change touches (Phil's note: "how to change fill vs outline? not
 * clear"). Tap a chip to choose the target, then tap a color. The Fill chip doubles as
 * the no-fill control. The eyedropper lives here too, next to the swatches.
 */

const BASE_COLORS = [
  '#FF6B6B', '#FFC93C', '#2EC4B6', '#3651A6', '#6C4AB6',
  '#2E9E5B', '#F38BB0', '#8B5A2B', '#1a1a1a', '#ffffff',
];
const LS_KEY = 'villani-paint:custom-colors';
const MAX_CUSTOM = 12;

const EYEDROPPER_ICON =
  '<svg viewBox="0 0 34 34" width="20" height="20"><path d="M20 6 a3 3 0 0 1 5 5 L13 23 L8 25 L10 20 Z" fill="none" stroke="#33304a" stroke-width="2" stroke-linejoin="round"/></svg>';

let custom: string[] = loadCustom();
let rainbow: HTMLInputElement | null = null;
let outlineChip: HTMLButtonElement;
let fillChip: HTMLButtonElement;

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

/** The color currently being edited (outline = stroke, fill = fill). */
function targetColor(): string {
  return state.colorTarget === 'fill' ? state.fillColor : state.strokeColor;
}

export function buildPalette(): void {
  const el = document.getElementById('palette')!;
  el.innerHTML = '';

  outlineChip = makeChip('Outline', () => selectTarget('stroke'));
  fillChip = makeChip('Fill', () => selectTarget('fill'));
  el.appendChild(outlineChip);
  el.appendChild(fillChip);

  const sep = document.createElement('span');
  sep.className = 'sep';
  el.appendChild(sep);

  // "no fill" — only meaningful for the Fill target; turns the inside transparent.
  const none = document.createElement('button');
  none.className = 'swatch nofill';
  none.title = 'No fill (outline only)';
  none.addEventListener('click', () => {
    state.colorTarget = 'fill';
    state.fillEnabled = false;
    applyToSelection();
    renderChips();
    renderSwatches();
  });
  el.appendChild(none);

  rainbow = document.createElement('input');
  rainbow.type = 'color';
  rainbow.className = 'swatch';
  rainbow.title = 'Any color';
  rainbow.value = targetColor();
  rainbow.addEventListener('input', () => setActiveColor(rainbow!.value)); // live preview
  rainbow.addEventListener('change', () => {
    setActiveColor(rainbow!.value, { addToPalette: true });
    applyToSelection();
  });
  el.appendChild(rainbow);

  const eye = document.createElement('button');
  eye.className = 'eyedropBtn';
  eye.title = 'Pick a color off your picture';
  eye.innerHTML = EYEDROPPER_ICON;
  eye.addEventListener('click', () => setActiveTool('eyedropper'));
  el.appendChild(eye);

  renderChips();
  renderSwatches();
}

function makeChip(label: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = 'colorChip';
  b.innerHTML = `<span class="disc"></span><span>${label}</span>`;
  b.addEventListener('click', onClick);
  return b;
}

function selectTarget(target: 'stroke' | 'fill'): void {
  state.colorTarget = target;
  if (rainbow) rainbow.value = targetColor();
  renderChips();
  renderSwatches();
}

/** Set the active target's color (used by swatches, rainbow, and the eyedropper). */
export function setActiveColor(color: string, opts: { addToPalette?: boolean } = {}): void {
  if (state.colorTarget === 'fill') {
    state.fillColor = color;
    state.fillEnabled = true;
  } else {
    state.strokeColor = color;
  }
  if (opts.addToPalette && !BASE_COLORS.includes(color) && !custom.includes(color)) {
    custom.push(color);
    if (custom.length > MAX_CUSTOM) custom.shift();
    saveCustom();
  }
  if (rainbow) rainbow.value = color;
  renderChips();
  renderSwatches();
}

/** Apply the active target's current color to the selection's matching property. */
function applyToSelection(): void {
  if (!selected.size) return;
  pushHistory();
  for (const item of selected) recolor(item);
  redrawOverlay();
  paper.view.update();
}

function recolor(item: paper.Item): void {
  if (item instanceof paper.Group) {
    item.children.forEach(recolor);
    return;
  }
  if (item instanceof paper.PointText) {
    item.fillColor = new paper.Color(state.fillColor); // text color is its fill
    return;
  }
  if (state.colorTarget === 'fill') {
    item.fillColor = state.fillEnabled ? new paper.Color(state.fillColor) : null;
  } else {
    item.strokeColor = new paper.Color(state.strokeColor);
  }
}

function renderChips(): void {
  if (!outlineChip || !fillChip) return;
  outlineChip.classList.toggle('sel', state.colorTarget === 'stroke');
  fillChip.classList.toggle('sel', state.colorTarget === 'fill');
  (outlineChip.querySelector('.disc') as HTMLElement).style.background = state.strokeColor;
  const fillDisc = fillChip.querySelector('.disc') as HTMLElement;
  fillChip.classList.toggle('off', !state.fillEnabled);
  fillDisc.style.background = state.fillEnabled ? state.fillColor : '';
}

function renderSwatches(): void {
  const el = document.getElementById('palette')!;
  el.querySelectorAll('.swatch.color').forEach((n) => n.remove());
  const active = targetColor();
  const all = [...BASE_COLORS, ...custom];
  for (const c of all) {
    const b = document.createElement('button');
    b.className = 'swatch color' + (c === active && !(state.colorTarget === 'fill' && !state.fillEnabled) ? ' sel' : '');
    b.style.background = c;
    b.dataset.c = c;
    b.addEventListener('click', () => {
      setActiveColor(c);
      applyToSelection();
    });
    el.insertBefore(b, rainbow);
  }
}
