import paper from 'paper';
import { contentLayer, type ItemData } from './app';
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

export function deleteSelection(): void {
  if (!selected.size) return;
  pushHistory();
  for (const i of selected) i.remove();
  clearSelection();
  paper.view.update();
}

/** Toggle: lock the selection as background, or free existing backgrounds to edit. */
export function toggleBackground(): void {
  if (selected.size) {
    pushHistory();
    for (const i of selected) {
      (i.data as ItemData).background = true;
      i.locked = true;
      i.sendToBack();
    }
    pinBackgrounds();
    clearSelection();
  } else {
    const bg = contentLayer.children.filter(isBg);
    if (!bg.length) return;
    pushHistory();
    for (const b of bg) {
      (b.data as ItemData).background = false;
      b.locked = false;
    }
    setSelection(bg);
  }
  paper.view.update();
}
