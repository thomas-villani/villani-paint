import './style.css';
import { setupPaper } from './app';
import { registerTools, setActiveTool } from './tools';
import { buildToolbar } from './ui/toolbar';
import { buildPalette } from './ui/palette';
import { buildThickness } from './ui/thickness';
import { buildStampDrawer, initSaveStamp } from './ui/stampDrawer';
import { wireTopbar } from './ui/topbar';
import { initTextEditing } from './tools/text';
import { undo, redo } from './history';
import {
  deleteSelection,
  groupSelection,
  ungroupSelection,
  copySelection,
  pasteSelection,
  hasClipboard,
} from './arrange';
import { selected } from './selection';

const canvas = document.getElementById('c') as HTMLCanvasElement;
setupPaper(canvas);
registerTools();

buildToolbar();
buildPalette();
buildThickness();
buildStampDrawer();
initSaveStamp();
wireTopbar();
initTextEditing();
initKeyboard();

setActiveTool('pen');

function initKeyboard(): void {
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return; // leave the text editor alone
    const mod = e.ctrlKey || e.metaKey;
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected.size) {
      e.preventDefault();
      deleteSelection();
    } else if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
    } else if (mod && e.key.toLowerCase() === 'g') {
      e.preventDefault();
      if (e.shiftKey) ungroupSelection();
      else groupSelection();
    } else if (mod && e.key.toLowerCase() === 'c' && selected.size) {
      e.preventDefault();
      copySelection();
    } else if (mod && e.key.toLowerCase() === 'v' && hasClipboard()) {
      e.preventDefault();
      pasteSelection();
    }
  });
}
