import { setStatus } from '../app';
import { STARTER_STAMPS, getMyStamps, addStampFromSelection, placeStamp, renderStampThumb } from '../scene/stamps';

/** Render the stamp drawer grid and wire the Save-my-stamp button. */
export function buildStampDrawer(): void {
  const grid = document.getElementById('stampGrid')!;
  grid.innerHTML = '';
  const all = [...STARTER_STAMPS, ...getMyStamps()];
  for (const st of all) {
    const d = document.createElement('div');
    d.className = 'stamp';
    d.title = st.name;
    const tc = document.createElement('canvas');
    tc.width = 120;
    tc.height = 120;
    d.appendChild(tc);
    grid.appendChild(d);
    renderStampThumb(tc, st.parts);
    d.addEventListener('click', () => placeStamp(st));
  }
}

export function initSaveStamp(): void {
  const btn = document.getElementById('saveStamp')!;
  btn.addEventListener('click', () => {
    const name = prompt('Name your stamp:', 'My stamp ' + (getMyStamps().length + 1));
    if (name === null) return;
    if (addStampFromSelection(name || 'My stamp')) {
      buildStampDrawer();
      setStatus(`Saved "${name}" to your drawer! ⭐`);
    } else {
      setStatus('Pick some things first, then save them as a stamp!');
    }
  });
}
