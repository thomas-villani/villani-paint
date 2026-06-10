import { state, board, setStatus } from '../app';
import { clearSelection } from '../selection';
import { createSelectTool } from './select';
import { createPenTool } from './pen';
import { createShapeTool } from './shapes';
import { createTextTool } from './text';
import { createBucketTool } from './bucket';
import { createEraserTool } from './eraser';
import { createEyedropperTool } from './eyedropper';
import { createPolylineTool, cancelPolyline } from './polyline';

export interface ToolDef {
  name: string;
  label: string;
  icon: string;
  hint: string;
  /** Skip this tool in the left rail (it lives elsewhere, e.g. eyedropper in the palette). */
  hidden?: boolean;
  /** Lives in the "Shapes" flyout off the rail instead of as its own rail button. */
  shapeDrawer?: boolean;
}

const STROKE = 'stroke="#33304a"';

/** Toolbar definitions (icon SVGs ported from the prototype). */
export const TOOL_DEFS: ToolDef[] = [
  {
    name: 'select',
    label: 'Pick',
    hint: 'Pick: grab anything to move or resize it.',
    icon: `<polygon class="fillme" points="6,4 26,16 17,18 22,27 18,29 13,20 6,26" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/>`,
  },
  {
    name: 'pen',
    label: 'Draw',
    hint: 'Draw: hold and drag to make a line.',
    icon: `<path d="M6 26 L20 12 L24 16 L10 30 L5 31 Z" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/><path d="M20 12 L24 8 L28 12 L24 16" fill="none" ${STROKE} stroke-width="2"/>`,
  },
  {
    name: 'line',
    label: 'Line',
    hint: 'Line: drag from here to there.',
    icon: `<line x1="6" y1="26" x2="28" y2="8" ${STROKE} stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    name: 'polyline',
    label: 'Polygon',
    hint: 'Polygon: click to drop corners; click the first dot to close it (or press Enter for an open line).',
    icon: `<polyline points="6,25 13,8 22,18 28,7" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="6" cy="25" r="2.6" fill="#33304a"/><circle cx="28" cy="7" r="2.6" fill="#33304a"/>`,
  },
  {
    name: 'rect',
    label: 'Box',
    hint: 'Box: drag to make a rectangle.',
    icon: `<rect x="6" y="9" width="22" height="16" rx="2" fill="none" ${STROKE} stroke-width="2.5"/>`,
  },
  {
    name: 'ellipse',
    label: 'Circle',
    hint: 'Circle: drag to make a circle.',
    icon: `<ellipse cx="17" cy="17" rx="12" ry="9" fill="none" ${STROKE} stroke-width="2.5"/>`,
  },
  {
    name: 'star',
    label: 'Star',
    hint: 'Star: drag to make a star.',
    icon: `<polygon points="17,4 21,13 31,13 23,19 26,29 17,23 8,29 11,19 3,13 13,13" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/>`,
  },
  {
    name: 'pentagon',
    label: 'Pentagon',
    hint: 'Pentagon: drag to make a 5-sided shape.',
    icon: `<polygon points="17,5 28,13 24,27 10,27 6,13" fill="none" ${STROKE} stroke-width="2.2" stroke-linejoin="round"/>`,
  },
  {
    name: 'hexagon',
    label: 'Hexagon',
    hint: 'Hexagon: drag to make a 6-sided shape.',
    icon: `<polygon points="17,5 27,12 27,23 17,29 7,23 7,12" fill="none" ${STROKE} stroke-width="2.2" stroke-linejoin="round"/>`,
  },
  {
    name: 'octagon',
    label: 'Octagon',
    hint: 'Octagon: drag to make an 8-sided shape.',
    icon: `<polygon points="22,6 27,12 27,22 22,28 12,28 7,22 7,12 12,6" fill="none" ${STROKE} stroke-width="2.2" stroke-linejoin="round"/>`,
  },
  {
    name: 'star6',
    label: 'Star 6',
    hint: 'Star 6: drag to make a six-pointed star.',
    icon: `<polygon points="17,4 20,12 28,11 22,17 28,24 20,22 17,30 14,22 6,24 12,17 6,11 14,12" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/>`,
  },
  {
    name: 'star7',
    label: 'Star 7',
    hint: 'Star 7: drag to make a seven-pointed star.',
    icon: `<polygon points="17,4 19,12 27,9 22,16 30,20 21,20 23,29 17,23 11,29 13,20 4,20 12,16 7,9 15,12" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/>`,
  },
  {
    name: 'text',
    label: 'Words',
    hint: 'Words: click, then type. Double-click later to fix it!',
    icon: `<path d="M8 8 H26 M17 8 V28 M12 28 H22" ${STROKE} stroke-width="2.6" stroke-linecap="round"/>`,
  },
  {
    name: 'bucket',
    label: 'Fill',
    hint: 'Fill: click inside an area to color it in.',
    icon: `<path d="M9 6 L22 19 L14 27 L4 17 Z" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/><path d="M26 20 c3 4 3 7 0 7 c-3 0 -3 -3 0 -7Z" fill="#33304a"/>`,
  },
  {
    name: 'eraser',
    label: 'Erase',
    hint: 'Erase: rub over a thing to make it disappear.',
    icon: `<path d="M5 22 L17 10 L26 19 L19 26 H12 Z" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/><line x1="12" y1="26" x2="26" y2="26" ${STROKE} stroke-width="2" stroke-linecap="round"/>`,
  },
  {
    name: 'eyedropper',
    label: 'Pick color',
    hint: 'Pick color: click anything to grab its color.',
    icon: `<path d="M20 6 a3 3 0 0 1 5 5 L13 23 L8 25 L10 20 Z" fill="none" ${STROKE} stroke-width="2" stroke-linejoin="round"/>`,
    hidden: true, // lives in the color palette up top, not the tool rail
  },
];

/** Shape tools that live in the "Shapes" flyout, not the rail (the polygon & star family). */
export const SHAPE_DRAWER = new Set(['star', 'pentagon', 'hexagon', 'octagon', 'star6', 'star7']);
for (const def of TOOL_DEFS) {
  if (SHAPE_DRAWER.has(def.name)) {
    def.hidden = true;
    def.shapeDrawer = true;
  }
}

interface ActivatableTool {
  activate(): void;
}
const tools: Record<string, ActivatableTool> = {};
const hintByName: Record<string, string> = {};

export function registerTools(): void {
  const shapeTool = createShapeTool();
  tools.select = createSelectTool();
  tools.pen = createPenTool();
  tools.line = shapeTool;
  tools.rect = shapeTool;
  tools.ellipse = shapeTool;
  tools.star = shapeTool;
  tools.pentagon = shapeTool;
  tools.hexagon = shapeTool;
  tools.octagon = shapeTool;
  tools.star6 = shapeTool;
  tools.star7 = shapeTool;
  tools.text = createTextTool();
  tools.polyline = createPolylineTool();
  tools.bucket = createBucketTool();
  tools.eraser = createEraserTool();
  tools.eyedropper = createEyedropperTool();
  for (const def of TOOL_DEFS) hintByName[def.name] = def.hint;
}

export function setActiveTool(name: string): void {
  const tool = tools[name];
  if (!tool) return;
  if (state.tool === 'polyline' && name !== 'polyline') cancelPolyline(); // drop any in-progress points
  state.tool = name;
  tool.activate();
  board.setAttribute('data-cursor', name);

  if (name !== 'select') clearSelection();

  document.querySelectorAll<HTMLElement>('#tools .tool').forEach((b) => {
    b.classList.toggle('sel', b.dataset.t === name);
  });

  // The "Shapes" rail button stands in for the whole flyout: highlight it and show the
  // active shape's icon when one of the drawer shapes is selected.
  const shapesBtn = document.getElementById('shapesDrawerBtn');
  if (shapesBtn) {
    const inDrawer = SHAPE_DRAWER.has(name);
    shapesBtn.classList.toggle('sel', inDrawer);
    if (inDrawer) {
      const def = TOOL_DEFS.find((d) => d.name === name);
      const svg = shapesBtn.querySelector('svg');
      if (def && svg) svg.innerHTML = def.icon;
    }
  }

  setStatus(hintByName[name] ?? '');
}
