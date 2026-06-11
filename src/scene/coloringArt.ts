import paper from 'paper';
import { contentLayer, setStatus, type ItemData } from '../app';
import { pushHistory } from '../history';
import { setSelection } from '../selection';
import manifest from './coloringArtManifest.json';

/**
 * Bundled line-art "coloring pages" (animals, vehicles, sea & space, dinosaurs) — CC0 outline
 * art from PublicDomainVectors, fetched by scripts/fetch-coloring-art.mjs. See CREDITS.md.
 *
 * Unlike the generated MAP pages (src/scene/coloringPages.ts, kind:'coloring'), these are NOT
 * decomposed into per-region paths — they're a single black outline drawing where the white
 * areas are holes, not shapes. So we deliberately mark them kind:'lineart', which the bucket
 * (src/tools/bucket.ts shapeToRecolor) does NOT special-case: a tap therefore falls through to
 * the classic flood-fill-then-trace, filling the one white area up to the surrounding lines —
 * exactly the coloring-book behavior. The page stays a grabbable group (design.md P2).
 */

export interface ColoringArtPage {
  kind: 'lineart';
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

export const COLORING_ART: ColoringArtPage[] = (manifest as ManifestEntry[]).map((m) => ({
  kind: 'lineart',
  category: m.category,
  name: m.name,
  url: BASE + m.file,
}));

/** Fraction of the board a freshly dropped page fills (a little margin around the art). */
const FILL = 0.9;

/** Drop a line-art coloring page, scaled to fill the board, as a grabbable group. */
export function placeColoringArt(page: ColoringArtPage): void {
  setStatus(`Loading ${page.name}…`);
  paper.project.importSVG(page.url, {
    expandShapes: true,
    insert: false,
    onLoad: (item: paper.Item) => {
      if (!item) {
        setStatus("Couldn't open that page — try another!");
        return;
      }
      pushHistory();
      contentLayer.activate();
      contentLayer.addChild(item);
      // kind:'lineart' (not 'coloring') so the bucket flood-fills inside the lines.
      (item.data as ItemData).kind = 'lineart';
      (item.data as ItemData).pageName = page.name;

      const b = item.bounds;
      const scale = Math.min(
        (paper.view.size.width * FILL) / (b.width || 1),
        (paper.view.size.height * FILL) / (b.height || 1),
      );
      item.scale(scale);
      item.position = paper.view.center;

      setSelection([item]);
      setStatus(`${page.name} ready — tap an empty part with the bucket to color it in! 🎨`);
    },
    onError: () => setStatus("Couldn't load that page — try another!"),
  });
}
