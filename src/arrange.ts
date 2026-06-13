import paper from 'paper';
import { contentLayer, setStatus, type ItemData } from './app';
import { pushHistory } from './history';
import { selected, setSelection, clearSelection, redrawOverlay } from './selection';

/**
 * Direct-manipulation "layers" verbs (P3): group/ungroup, z-order, and the
 * lock-as-background affordance. No adult layer panel — just physical verbs.
 */

function isBg(i: paper.Item): boolean {
  return !!(i.data as ItemData).background;
}

/** Keep background items pinned to the very bottom after any z-order change. */
function pinBackgrounds(): void {
  const bg = contentLayer.children.filter(isBg);
  for (let i = bg.length - 1; i >= 0; i--) bg[i].sendToBack();
}

function act(fn: (i: paper.Item) => void): void {
  if (!selected.size) return;
  pushHistory();
  for (const i of selected) fn(i);
  pinBackgrounds();
  redrawOverlay();
  paper.view.update();
}

export function groupSelection(): void {
  if (selected.size < 2) return;
  pushHistory();
  contentLayer.activate();
  const g = new paper.Group([...selected]);
  (g.data as ItemData).kind = 'stamp';
  setSelection([g]);
  paper.view.update();
}

export function ungroupSelection(): void {
  const groups = [...selected].filter((i) => i instanceof paper.Group) as paper.Group[];
  if (!groups.length) return;
  pushHistory();
  const freed: paper.Item[] = [];
  for (const g of groups) {
    for (const child of [...g.children]) {
      g.parent.addChild(child); // groups keep identity matrix (applyMatrix), so geometry is preserved
      freed.push(child);
    }
    g.remove();
  }
  setSelection(freed);
  paper.view.update();
}

export function bringToFront(): void {
  act((i) => i.bringToFront());
}
export function sendToBack(): void {
  act((i) => i.sendToBack());
}
export function bringForward(): void {
  act((i) => {
    if (i.nextSibling) i.insertAbove(i.nextSibling);
  });
}
export function sendBackward(): void {
  act((i) => {
    if (i.previousSibling) i.insertBelow(i.previousSibling);
  });
}

// ---- copy / paste ---------------------------------------------------------
// An in-app clipboard of exported JSON. JSON (not clone()) so the contents
// survive a Clear/undo and keep each item's data.kind through the round-trip.

let clipboard: string[] = [];

/** Whether there's anything on the in-app shape clipboard. */
export function hasClipboard(): boolean {
  return clipboard.length > 0;
}

export function copySelection(): void {
  if (!selected.size) {
    setStatus('Pick something to copy first.');
    return;
  }
  clipboard = [...selected].map((i) => i.exportJSON());
  setStatus(`Copied ${selected.size} thing${selected.size === 1 ? '' : 's'}! Tap Paste to drop a copy.`);
}

export function pasteSelection(): void {
  if (!clipboard.length) {
    setStatus('Copy something first, then paste.');
    return;
  }
  pushHistory();
  contentLayer.activate();
  const fresh: paper.Item[] = [];
  for (const json of clipboard) {
    const it = contentLayer.importJSON(json) as paper.Item | null;
    if (!it) continue;
    if (it.parent !== contentLayer) contentLayer.addChild(it);
    (it.data as ItemData).background = false; // a paste is always free, never the pinned bg
    it.locked = false;
    it.translate(new paper.Point(24, 24)); // offset so the copy is visibly distinct
    fresh.push(it);
  }
  setSelection(fresh);
  paper.view.update();
  setStatus(`Pasted ${fresh.length} thing${fresh.length === 1 ? '' : 's'}!`);
}

export function deleteSelection(): void {
  if (!selected.size) return;
  pushHistory();
  for (const i of selected) i.remove();
  clearSelection();
  paper.view.update();
}

/** Lock the current selection as the background (pinned to the very back, not pickable). */
export function setBackground(): void {
  if (!selected.size) {
    setStatus('Pick a picture first, then tap Background.');
    return;
  }
  pushHistory();
  for (const i of selected) {
    (i.data as ItemData).background = true;
    i.locked = true;
    i.sendToBack();
  }
  pinBackgrounds();
  clearSelection();
  paper.view.update();
}

/**
 * Un-set every background: make it editable again, ensure it's visible, and select it
 * so it can immediately be moved or deleted. The escape hatch from set-as-background.
 */
export function freeBackground(): void {
  const bg = contentLayer.children.filter(isBg);
  if (!bg.length) {
    setStatus('No background to free yet.');
    return;
  }
  pushHistory();
  for (const b of bg) {
    (b.data as ItemData).background = false;
    b.locked = false;
    b.visible = true;
  }
  setSelection(bg);
  paper.view.update();
  setStatus('Background freed — you can move or delete it now.');
}

/**
 * Hide the current selection. With nothing selected, toggle the background's visibility
 * (it can't be picked, so it gets its own no-selection branch). Recover via showAll().
 */
export function hideSelection(): void {
  if (selected.size) {
    pushHistory();
    for (const i of selected) i.visible = false;
    clearSelection();
    paper.view.update();
    setStatus('Hidden — tap "Show all" to bring it back.');
    return;
  }
  const bg = contentLayer.children.filter(isBg);
  if (!bg.length) {
    setStatus('Pick something to hide first.');
    return;
  }
  const anyVisible = bg.some((b) => b.visible);
  pushHistory();
  for (const b of bg) b.visible = !anyVisible;
  paper.view.update();
  setStatus(anyVisible ? 'Background hidden.' : 'Background is back!');
}

/** Reveal every hidden item — the recovery path for Hide. */
export function showAll(): void {
  const hidden = contentLayer.children.filter((i) => !i.visible);
  if (!hidden.length) return;
  pushHistory();
  for (const i of hidden) i.visible = true;
  paper.view.update();
  setStatus('Everything is showing again.');
}
