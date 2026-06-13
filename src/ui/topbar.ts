import paper from 'paper';
import { contentLayer, setStatus, type ItemData } from '../app';
import { pushHistory, undo, redo } from '../history';
import { clearSelection, setSelection } from '../selection';
import {
  bringToFront,
  bringForward,
  sendBackward,
  sendToBack,
  groupSelection,
  ungroupSelection,
  setBackground,
  freeBackground,
  hideSelection,
  showAll,
  copySelection,
  pasteSelection,
  hasClipboard,
} from '../arrange';
import { setActiveTool } from '../tools';
import { saveProject, openProjectFile, exportPNG, exportSVG } from '../scene/serialize';
import { confirmKid } from './dialogs';

function on(id: string, handler: () => void): void {
  document.getElementById(id)?.addEventListener('click', handler);
}

/** Add a raster image (paste / file import) — stays pixels in a grabbable box. */
function addImageFromSrc(src: string): void {
  pushHistory();
  contentLayer.activate();
  const raster = new paper.Raster({ source: src });
  (raster.data as ItemData).kind = 'image';
  raster.onLoad = () => {
    const maxW = paper.view.size.width * 0.6;
    const maxH = paper.view.size.height * 0.6;
    if (raster.width > maxW || raster.height > maxH) {
      raster.scale(Math.min(maxW / raster.width, maxH / raster.height));
    }
    raster.position = paper.view.center;
    setSelection([raster]);
    setActiveTool('select');
    setStatus('Picture added — drag the corners to resize.');
  };
}

function readFileAsDataURL(file: File): void {
  const fr = new FileReader();
  fr.onload = () => addImageFromSrc(fr.result as string);
  fr.readAsDataURL(file);
}

export function wireTopbar(): void {
  on('undo', undo);
  on('redo', redo);

  on('toFront', bringToFront);
  on('forward', bringForward);
  on('backward', sendBackward);
  on('toBack', sendToBack);
  on('group', groupSelection);
  on('ungroup', ungroupSelection);
  on('copy', copySelection);

  on('save', saveProject);
  on('png', exportPNG);
  on('svg', exportSVG);
  on('setBg', setBackground);
  on('freeBg', freeBackground);
  on('hide', hideSelection);
  on('showAll', showAll);

  on('open', () => document.getElementById('fileOpen')!.click());
  document.getElementById('fileOpen')!.addEventListener('change', (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) openProjectFile(f);
    (e.target as HTMLInputElement).value = '';
  });

  on('addImg', () => document.getElementById('fileImg')!.click());
  document.getElementById('fileImg')!.addEventListener('change', (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) readFileAsDataURL(f);
    (e.target as HTMLInputElement).value = '';
  });

  on('paste', async () => {
    if (hasClipboard()) {
      pasteSelection(); // shapes you copied in-app take priority over the OS clipboard
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const it of items) {
        const type = it.types.find((t) => t.startsWith('image/'));
        if (type) {
          const blob = await it.getType(type);
          readFileAsDataURL(new File([blob], 'pasted'));
          return;
        }
      }
      setStatus('Nothing to paste — copy a picture first, then tap Paste.');
    } catch {
      setStatus("Couldn't read the clipboard here — try the Add picture button.");
    }
  });
  window.addEventListener('paste', (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const it of items) {
      if (it.type.startsWith('image/')) {
        const file = it.getAsFile();
        if (file) readFileAsDataURL(file);
      }
    }
  });

  on('clear', async () => {
    const ok = await confirmKid({
      title: 'Start a brand new picture?',
      text: "Everything on the paper will be cleared.",
      confirm: 'Yes, fresh paper',
      cancel: 'Keep drawing',
    });
    if (ok) {
      pushHistory();
      contentLayer.removeChildren();
      clearSelection();
      paper.view.update();
      setStatus('Fresh paper!');
    }
  });
}
