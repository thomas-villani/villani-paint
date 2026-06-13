import { setStatus } from '../app';
import { STARTER_STAMPS, getMyStamps, addStampFromSelection, placeStamp, renderStampThumb } from '../scene/stamps';
import { SVG_STAMPS, placeSvgStamp } from '../scene/stampLibrary';
import { COLORING_PAGES, placeColoringPage } from '../scene/coloringPages';
import { COLORING_ART, placeColoringArt } from '../scene/coloringArt';
import { promptKid } from './dialogs';

/**
 * The stamp browser: category tabs + a name search over the whole bundled set, with
 * two thumbnail kinds — hand-coded poly stamps (canvas) and the SVG pack (<img>).
 * Search filters the curated, bundled set only (no live web queries — design.md P5).
 */

interface DrawerItem {
  category: string;
  name: string;
  makeThumb: () => HTMLElement;
  place: () => void;
}

/** Preferred tab order; anything else falls in after, alphabetically. */
const CATEGORY_ORDER = ['Mine', 'Shapes', 'Flags', 'Animals', 'Food', 'Vehicles', 'Plants', 'Coloring', 'Maps'];

let activeCat = 'Shapes';
let query = '';
let tabsEl: HTMLElement;
let gridEl: HTMLElement;
let searchEl: HTMLInputElement;

function buildItems(): DrawerItem[] {
  const items: DrawerItem[] = [];

  for (const st of STARTER_STAMPS) {
    items.push({
      category: st.category ?? 'Shapes',
      name: st.name,
      makeThumb: () => {
        const c = document.createElement('canvas');
        c.width = 120;
        c.height = 120;
        renderStampThumb(c, st.parts);
        return c;
      },
      place: () => placeStamp(st),
    });
  }

  for (const st of SVG_STAMPS) {
    items.push({
      category: st.category,
      name: st.name,
      makeThumb: () => {
        const img = document.createElement('img');
        img.src = st.url;
        img.loading = 'lazy';
        img.alt = st.name;
        img.draggable = false;
        return img;
      },
      place: () => placeSvgStamp(st),
    });
  }

  for (const pg of COLORING_PAGES) {
    items.push({
      category: pg.category, // 'Maps'
      name: pg.name,
      makeThumb: () => {
        const img = document.createElement('img');
        img.src = pg.url;
        img.loading = 'lazy';
        img.alt = pg.name;
        img.draggable = false;
        return img;
      },
      place: () => placeColoringPage(pg),
    });
  }

  for (const pg of COLORING_ART) {
    items.push({
      category: pg.category, // 'Coloring'
      name: pg.name,
      makeThumb: () => {
        const img = document.createElement('img');
        img.src = pg.url;
        img.loading = 'lazy';
        img.alt = pg.name;
        img.draggable = false;
        return img;
      },
      place: () => placeColoringArt(pg),
    });
  }

  for (const st of getMyStamps()) {
    items.push({
      category: 'Mine',
      name: st.name,
      makeThumb: () => {
        const c = document.createElement('canvas');
        c.width = 120;
        c.height = 120;
        renderStampThumb(c, st.parts);
        return c;
      },
      place: () => placeStamp(st),
    });
  }

  return items;
}

function orderedCategories(items: DrawerItem[]): string[] {
  const present = [...new Set(items.map((i) => i.category))];
  return present.sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });
}

function render(): void {
  const items = buildItems();
  const cats = orderedCategories(items);
  if (!cats.includes(activeCat)) activeCat = cats[0] ?? 'Shapes';
  const q = query.trim().toLowerCase();

  tabsEl.innerHTML = '';
  for (const cat of cats) {
    const b = document.createElement('button');
    b.className = 'stab' + (cat === activeCat && !q ? ' sel' : '');
    b.textContent = cat;
    b.addEventListener('click', () => {
      activeCat = cat;
      query = '';
      searchEl.value = '';
      render();
    });
    tabsEl.appendChild(b);
  }

  const shown = q
    ? items.filter((i) => i.name.toLowerCase().includes(q))
    : items.filter((i) => i.category === activeCat);

  gridEl.innerHTML = '';
  if (!shown.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = q ? `No stamps match "${query}".` : 'Nothing here yet.';
    gridEl.appendChild(p);
    return;
  }
  for (const it of shown) {
    const d = document.createElement('div');
    d.className = 'stamp';
    d.title = it.name;
    d.appendChild(it.makeThumb());
    d.addEventListener('click', () => it.place());
    gridEl.appendChild(d);
  }
}

/** Re-render the drawer (e.g. after saving a new stamp). */
export function refreshDrawer(): void {
  render();
}

export function buildStampDrawer(): void {
  tabsEl = document.getElementById('stampTabs')!;
  gridEl = document.getElementById('stampGrid')!;
  searchEl = document.getElementById('stampSearch') as HTMLInputElement;
  searchEl.addEventListener('input', () => {
    query = searchEl.value;
    render();
  });
  render();
}

export function initSaveStamp(): void {
  const btn = document.getElementById('saveStamp')!;
  btn.addEventListener('click', async () => {
    const name = await promptKid({
      title: 'Name your stamp',
      value: 'My stamp ' + (getMyStamps().length + 1),
    });
    if (name === null) return;
    if (addStampFromSelection(name || 'My stamp')) {
      activeCat = 'Mine';
      query = '';
      searchEl.value = '';
      refreshDrawer();
      setStatus(`Saved "${name}" to your drawer! ⭐`);
    } else {
      setStatus('Pick some things first, then save them as a stamp!');
    }
  });
}
