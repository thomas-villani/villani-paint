// @vitest-environment jsdom
import './canvasStub'; // must precede `paper` — installs a headless 2D-context stub
import { describe, it, expect, beforeAll } from 'vitest';
import paper from 'paper';
import europeSvg from '../../public/coloring/europe.svg?raw';
import usSvg from '../../public/coloring/united-states.svg?raw';

/**
 * Guards the coloring-page pipeline the feature depends on: that a generated page SVG
 * imports as a GROUP of per-region paths, and that a point hit inside one region recolors
 * exactly that region (the contract src/tools/bucket.ts -> regionInGroup relies on).
 * Runs under jsdom so paper's importSVG has a DOM to parse into.
 */

// Mirror of bucket.ts regionInGroup — kept in sync deliberately; this asserts the geometry
// contract rather than importing the app (which needs the full DOM shell).
function regionAt(group: paper.Item, point: paper.Point): paper.PathItem | null {
  const kids = (group as paper.Group).children ?? [];
  for (let i = kids.length - 1; i >= 0; i--) {
    const it = kids[i];
    if (it instanceof paper.Group) {
      const r = regionAt(it, point);
      if (r) return r;
    } else if (it instanceof paper.PathItem && it.contains(point)) {
      return it;
    }
  }
  return null;
}

beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 980;
  canvas.height = 660;
  paper.setup(canvas);
});

describe('coloring pages', () => {
  it('imports a page as a group of many named region paths', () => {
    const item = paper.project.importSVG(europeSvg, { expandShapes: true, insert: true });
    const regions = item.getItems({
      match: (i: paper.Item) => i instanceof paper.PathItem && i.bounds.width > 4 && i.bounds.height > 4,
    }) as paper.PathItem[];
    // Europe page has ~35 countries plus the white backing rect.
    expect(regions.length).toBeGreaterThan(20);
    expect(item.className).toBe('Group');
  });

  it('recolors exactly the region under the point, not its neighbors', () => {
    paper.project.clear();
    const group = paper.project.importSVG(usSvg, { expandShapes: true, insert: true });
    const states = group.getItems({
      match: (i: paper.Item) => i instanceof paper.PathItem && i.bounds.width > 20 && i.bounds.height > 20,
    }) as paper.PathItem[];
    expect(states.length).toBeGreaterThan(10);

    const allRegions = group.getItems({
      match: (i: paper.Item) => i instanceof paper.PathItem,
    }) as paper.PathItem[];

    // Hit a point genuinely inside some region; the drill-in must resolve to one region
    // that actually contains the point, and coloring it must touch only that region.
    const probe = states.find((s) => s.contains(s.bounds.center))!;
    const hit = regionAt(group, probe.bounds.center);
    expect(hit).not.toBeNull();
    expect(hit!.contains(probe.bounds.center)).toBe(true);

    hit!.fillColor = new paper.Color('#ff0000');
    const isRed = (s: paper.PathItem) => !!s.fillColor && s.fillColor.red === 1 && s.fillColor.green === 0 && s.fillColor.blue === 0;
    expect(allRegions.filter(isRed)).toEqual([hit]); // exactly one region colored
  });
});
