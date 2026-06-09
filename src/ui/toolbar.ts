import { TOOL_DEFS, setActiveTool } from '../tools';

/** Build the left tool rail from TOOL_DEFS. */
export function buildToolbar(): void {
  const el = document.getElementById('tools')!;
  el.innerHTML = '';
  for (const def of TOOL_DEFS) {
    if (def.hidden) continue;
    const b = document.createElement('button');
    b.className = 'tool';
    b.dataset.t = def.name;
    b.innerHTML = `<svg viewBox="0 0 34 34">${def.icon}</svg><span>${def.label}</span>`;
    b.addEventListener('click', () => setActiveTool(def.name));
    el.appendChild(b);
  }
}
