import { state, board, setStatus } from '../app';
import { clearSelection } from '../selection';
import { createSelectTool } from './select';
import { createPenTool } from './pen';
import { createShapeTool } from './shapes';
import { createTextTool } from './text';
import { createBucketTool } from './bucket';
import { createEraserTool } from './eraser';
import { createEyedropperTool } from './eyedropper';

export interface ToolDef {
  name: string;
  label: string;
  icon: string;
  hint: string;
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
  },
];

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
  tools.text = createTextTool();
  tools.bucket = createBucketTool();
  tools.eraser = createEraserTool();
  tools.eyedropper = createEyedropperTool();
  for (const def of TOOL_DEFS) hintByName[def.name] = def.hint;
}

export function setActiveTool(name: string): void {
  const tool = tools[name];
  if (!tool) return;
  state.tool = name;
  tool.activate();
  board.setAttribute('data-cursor', name);

  if (name !== 'select') clearSelection();

  document.querySelectorAll<HTMLElement>('#tools .tool').forEach((b) => {
    b.classList.toggle('sel', b.dataset.t === name);
  });

  setStatus(hintByName[name] ?? '');
}
