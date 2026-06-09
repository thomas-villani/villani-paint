import paper from 'paper';
import { contentLayer, setStatus, type ItemData } from '../app';
import { pushHistory } from '../history';
import { setSelection } from '../selection';
import manifest from './stampManifest.json';

/**
 * The bundled SVG stamp pack (OpenMoji + Wikimedia Commons). The art lives in
 * `public/stamps/`, downloaded by `scripts/fetch-stamps.mjs`; `stampManifest.json` is
 * the generated index. Placement uses Paper's `importSVG`, so a dropped stamp is a real
 * editable group — Phil can ungroup it and recolor a piece (design.md P2). See CREDITS.md.
 */

export interface SvgStamp {
  kind: 'svg';
  category: string;
  name: string;
  /** Resolved URL under the deploy base (works on GitHub Pages subpaths). */
  url: string;
}

interface ManifestEntry {
  category: string;
  name: string;
  file: string;
}

const BASE = import.meta.env.BASE_URL; // '/' in dev, './' for the Pages build

export const SVG_STAMPS: SvgStamp[] = (manifest as ManifestEntry[]).map((m) => ({
  kind: 'svg',
  category: m.category,
  name: m.name,
  url: BASE + m.file,
}));

/** Largest dimension (px) a freshly dropped stamp is scaled to fit. */
const TARGET_SIZE = 180;

/** Drop an SVG stamp on the canvas as a grab-friendly, editable group. */
export function placeSvgStamp(stamp: SvgStamp): void {
  setStatus(`Loading ${stamp.name}…`);
  paper.project.importSVG(stamp.url, {
    expandShapes: true, // convert Shape items to Paths so every piece is editable
    insert: false,
    onLoad: (item: paper.Item) => {
      if (!item) {
        setStatus("Couldn't read that stamp — try another!");
        return;
      }
      pushHistory();
      contentLayer.activate();
      contentLayer.addChild(item);
      (item.data as ItemData).kind = 'stamp';
      (item.data as ItemData).stampName = stamp.name;

      const b = item.bounds;
      const maxDim = Math.max(b.width, b.height) || 1;
      item.scale(TARGET_SIZE / maxDim);
      item.position = paper.view.center;

      setSelection([item]);
      setStatus(`Dropped ${stamp.name}! Drag it where you want.`);
    },
    onError: () => setStatus("Couldn't load that stamp — try another!"),
  });
}
