import paper from 'paper';
import { overlayLayer, reacquireLayers, setStatus } from '../app';
import { clearSelection } from '../selection';
import { getMyStamps, setMyStamps, type Stamp } from './stamps';
import { buildStampDrawer } from '../ui/stampDrawer';

/**
 * Persistence: .pixie project files (Paper JSON + custom stamps), plus PNG (print)
 * and SVG (editable) export. The model is SVG-isomorphic, so SVG export is nearly free.
 */

function download(href: string, name: string): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
}

function canvas(): HTMLCanvasElement {
  return document.getElementById('c') as HTMLCanvasElement;
}

export function saveProject(): void {
  clearSelection();
  overlayLayer.removeChildren();
  const data = {
    scene: paper.project.exportJSON({ asString: true }),
    stamps: getMyStamps(),
  };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  download(URL.createObjectURL(blob), 'my-picture.pixie');
  setStatus('Saved! Open it again later to keep working.');
}

export function openProjectFile(file: File): void {
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const d = JSON.parse(fr.result as string);
      paper.project.clear();
      paper.project.importJSON(d.scene);
      reacquireLayers();
      setMyStamps((d.stamps as Stamp[]) || []);
      buildStampDrawer();
      clearSelection();
      paper.view.update();
      setStatus('Opened your picture!');
    } catch {
      setStatus("Hmm, couldn't open that file.");
    }
  };
  fr.readAsText(file);
}

export function exportPNG(): void {
  clearSelection();
  overlayLayer.removeChildren();
  paper.view.update();
  const cv = canvas();
  const off = document.createElement('canvas');
  off.width = cv.width;
  off.height = cv.height;
  const octx = off.getContext('2d')!;
  octx.fillStyle = '#fff';
  octx.fillRect(0, 0, off.width, off.height);
  octx.drawImage(cv, 0, 0);
  download(off.toDataURL('image/png'), 'my-picture.png');
  setStatus('Saved a picture you can print!');
}

export function exportSVG(): void {
  clearSelection();
  overlayLayer.removeChildren();
  const svg = paper.project.exportSVG({ asString: true, bounds: 'view' }) as string;
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  download(URL.createObjectURL(blob), 'my-picture.svg');
  setStatus('Saved an editable SVG!');
}
