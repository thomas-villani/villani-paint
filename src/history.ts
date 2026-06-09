import paper from 'paper';
import { overlayLayer, reacquireLayers } from './app';
import { clearSelection } from './selection';

/**
 * Snapshot-based undo/redo. Paper has no built-in history, so we serialize the
 * whole project to JSON before each mutation (the prototype's approach, but now
 * Paper's exportJSON handles every item type — strokes, groups, rasters, text).
 *
 * Call pushHistory() *before* mutating the scene.
 */

const undoStack: string[] = [];
const redoStack: string[] = [];
const LIMIT = 80;

function snapshot(): string {
  // Never serialize transient selection handles.
  overlayLayer.removeChildren();
  return paper.project.exportJSON({ asString: true }) as unknown as string;
}

function restore(json: string): void {
  clearSelection();
  paper.project.clear();
  paper.project.importJSON(json);
  reacquireLayers();
}

export function pushHistory(): void {
  undoStack.push(snapshot());
  if (undoStack.length > LIMIT) undoStack.shift();
  redoStack.length = 0;
  updateButtons();
}

export function undo(): void {
  if (!undoStack.length) return;
  redoStack.push(snapshot());
  restore(undoStack.pop()!);
  updateButtons();
}

export function redo(): void {
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  restore(redoStack.pop()!);
  updateButtons();
}

export function canUndo(): boolean {
  return undoStack.length > 0;
}
export function canRedo(): boolean {
  return redoStack.length > 0;
}

function updateButtons(): void {
  const u = document.getElementById('undo') as HTMLButtonElement | null;
  const r = document.getElementById('redo') as HTMLButtonElement | null;
  if (u) u.disabled = !canUndo();
  if (r) r.disabled = !canRedo();
}
