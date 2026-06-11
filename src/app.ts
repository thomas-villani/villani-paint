import paper from 'paper';

/**
 * The central app hub: owns the Paper.js scope, the two layers (content + overlay),
 * and the shared, mutable drawing state every tool reads from.
 *
 * Layer model:
 *   layers[0] = content  -> the artwork (everything that gets saved)
 *   layers[1] = overlay  -> transient selection handles & marquee (never serialized)
 *
 * Per-object metadata lives on `item.data` (see ItemData) so the whole scene stays
 * isomorphic to SVG / Paper JSON with no parallel bookkeeping.
 */

export type Hex = string;

export interface ItemData {
  /** What kind of thing this is, for behavior & serialization. */
  kind?: 'stroke' | 'shape' | 'line' | 'text' | 'image' | 'fill' | 'stamp' | 'coloring' | 'lineart';
  /** Dashed stroke (kid "dotted line" toggle). */
  dash?: boolean;
  /** Pinned-to-bottom background: skips hit-testing until freed. */
  background?: boolean;
  /** Display name for saved stamps. */
  stampName?: string;
  /** Display name for a placed coloring page. */
  pageName?: string;
}

export interface AppState {
  strokeColor: Hex;
  /** Fill color for shapes & the bucket. */
  fillColor: Hex;
  /** When false, new shapes are outline-only (no fill). */
  fillEnabled: boolean;
  thickness: number;
  dashOn: boolean;
  /** Which palette slot the next color pick edits ('stroke' | 'fill'). */
  colorTarget: 'stroke' | 'fill';
  tool: string;
}

export const state: AppState = {
  strokeColor: '#FF6B6B',
  fillColor: '#FF6B6B',
  fillEnabled: true,
  thickness: 6,
  dashOn: false,
  colorTarget: 'stroke',
  tool: 'pen',
};

export let contentLayer: paper.Layer;
export let overlayLayer: paper.Layer;
export let board: HTMLElement;

let statusEl: HTMLElement | null = null;

export function setupPaper(canvas: HTMLCanvasElement): void {
  paper.setup(canvas);
  // The layer Paper created during setup becomes our content layer.
  contentLayer = paper.project.activeLayer;
  overlayLayer = new paper.Layer();
  contentLayer.activate();
  board = document.getElementById('board')!;
  statusEl = document.getElementById('status');
}

/** Re-bind layer references after a full project import (undo/redo, open). */
export function reacquireLayers(): void {
  contentLayer = paper.project.layers[0];
  overlayLayer = paper.project.layers[1] ?? new paper.Layer();
  contentLayer.activate();
}

export function setStatus(msg: string): void {
  if (statusEl) statusEl.textContent = msg;
}

/** True for items that should not be picked up by tools (locked background). */
export function isBackground(item: paper.Item): boolean {
  return !!(item.data as ItemData)?.background;
}
