# Villani Paint — Roadmap & Worklog

A vector-first art program for Phil (5). The "why" lives in **`design.md`** (philosophy —
read P1–P5 first); Phil's real test feedback is in **`notes.md`** (the actual spec). This
file tracks *what we're building and in what order*, across sessions.

Guiding stars, when a decision is ambiguous: **P2** (everything stays grabbable) and **P4**
(amplify the kid's making, never replace it).

---

## Status snapshot

- **Foundation:** Vite + TypeScript + **Paper.js**, deployed to **GitHub Pages**
  (`.github/workflows/deploy.yml`, relative `base`). Repo: `thomas-villani/villani-paint`.
- **Where we are:** Milestone 0 ✅ done. Milestone 1 ✅ done except *fill-joins-shape* and a
  couple of small affordances (see below). Milestones 2+ not started.
- **Reference prototype:** `pixie-studio.html` (kept in repo; source of the ported algorithms).

Legend: ✅ done · 🚧 in progress · ⬜ not started · ⛔ deliberately deferred

---

## Milestone 0 — Foundation ✅

Rebuild the prototype on a real toolchain + engine, at feature parity.

- ✅ Vite + TS + Paper.js scaffold, kid visual identity ported (`src/style.css`)
- ✅ Layer model (content + transient overlay), per-item metadata on `item.data`
- ✅ Tools at parity: Pick (move/resize/marquee), Draw (pen), Line/Box/Circle/Star,
  Words (double-click to edit), Fill (flood-fill-then-trace ported verbatim)
- ✅ Snapshot undo/redo, Save/Open `.pixie`, **PNG + SVG** export, raster paste/import,
  lock-as-background, starter flag stamps + Save-my-stamp
- ✅ Unit tests (Vitest, 10) for the pure geometry/flood-fill/trace functions
- ✅ GitHub Pages deploy workflow

---

## Milestone 1 — Phil's editing fundamentals (`notes.md`) 🚧

The real spec from his first test. Mostly landed; a few seams remain.

- ✅ **Multi-select** — shift-click + marquee (`src/selection.ts`, `src/tools/select.ts`)
- ✅ **Grouping** — Group / Ungroup (`src/arrange.ts`; keyboard Ctrl+G / Ctrl+Shift+G)
- ✅ **Z-order** — *to-front / to-back* exposed as buttons; *forward / backward* step
  functions exist (`bringForward`/`sendBackward` in `src/arrange.ts`) but are **not wired
  to UI yet** ⬜
- ✅ **Outline vs. fill** — independent fill + "no fill" toggle (`src/ui/thickness.ts`,
  `src/tools/style.ts`); shapes no longer force white fill
- ✅ **Eraser** — object eraser (`src/tools/eraser.ts`); vector subtract-from-path ⛔ later
- ✅ **Eyedropper + saved palettes** — pick color off canvas; custom colors persist to
  `localStorage` (`src/tools/eyedropper.ts`, `src/ui/palette.ts`)
- ✅ **Per-tool cursors** — `#board[data-cursor]` CSS (`src/style.css`, `setActiveTool`)
- ✅ **Background affordance** — lock-as-background + free-to-edit toggle (`toggleBackground`)
- ⬜ **Background hide/show** — `notes.md` #4 also wants *hide*; not implemented yet
- ⬜ **More basic shapes** — pentagon, hexagon, octagon, n-pointed stars, etc. Generalize
  the polygon maker (`makeStarPts` already takes a point count) and add toolbar entries
- ⛔ **Fill should join the shape** (`notes.md` #3) — **deferred, highest-priority gap.**
  Today the bucket emits a standalone region. Want: after tracing, if the new region sits
  on/inside an existing closed path (and it isn't `background`), `unite()` with it (or
  recolor that path) instead of dropping a separate blob. Hook point: end of `fillAt()` in
  `src/tools/bucket.ts`; Paper gives `Path.unite()`.

**To close Milestone 1:** wire forward/backward z-order buttons, add background hide/show,
add the extra shapes, and implement fill-joins-shape.

---

## Milestone 2 — Stamps fully alive  (design.md Phase 1) ⬜

Highest-value gap per design.md; most aligned with Phil's flag obsession.

- ⬜ **Ungroup already works**, but add **double-click drill-in**: edit a single stripe of a
  saved flag without permanently ungrouping (enter/exit group-edit mode)
- ⬜ **Duplicate** (he'll stamp the same flag many times) — also listed in Phase 2
- ⬜ Make Save-my-stamp round-trip richer (currently flattens to vector polys only; text /
  raster parts are dropped — revisit if he wants them)

---

## Milestone 3 — Direct-manipulation power moves  (design.md Phase 2) ⬜

- ⬜ **"Put inside shape"** clip / cookie-cutter masking — drag an image onto a shape →
  clips to it. Expose the *verb*, never the mask (P3). Paper: clipped `Group`.
- ⬜ **Snap / align helpers** for clean stripes & tidy layouts
- ⬜ (SVG export already done in M0 — design.md had it here)

---

## Milestone 4 — AI amplify  (design.md Phase 3, strictly P4) ⬜

Amplify his own marks; **no open generation**.

- ⬜ **Tidy-my-scribble** — wobbly path → clean primitive (circle/rect/star)
- ⬜ **Neaten-this-shape** — straighten borders, even out a hand-drawn star
- ⬜ **Color-inside-my-lines** — the bucket, but AI-assisted on loose scribbles
- Keep every feature on the *amplify* side of the line.

---

## Milestone 5 — Curated import  (design.md Phase 4, P5 walled garden) ⬜

- ⬜ Wire in Tom's moderated search tool (from Tellu) for clip-art + coloring-page outlines
- ⬜ Bundle real blank **map outlines** as stamps/backgrounds
- ⬜ Capture **SVG off the clipboard** when present (PowerPoint copies arrive editable)

---

## Milestone 6 — Polish & infra  (design.md Phase 5) ⬜

- ⬜ **DPR / retina** — currently `hidpi="off"` so project coords map 1:1 to board pixels
  (bucket/eyedropper/text depend on this). Adding DPR means decoupling sample coords from
  the backing store.
- ⬜ **Gap-closing on fill** — morphological "close" pass on the mask before tracing, so
  loose scribbles with small gaps don't leak; consider exposing tolerance
- ⬜ Pixel-accurate hit-testing where it helps; autosave; keyboard/accessibility

---

## Later — earns-its-keep AI/CV ⬜

- ⬜ **Map region detection** — tap a country in an imported outline → fill/stamp snaps to
  that region. The genuinely hard contour-arrangement problem; where heavier ML/CV is justified.

---

## Architecture map (where things live)

```
src/
  main.ts            entry: setup, wire UI, keyboard, initial tool
  app.ts             Paper scope, layers, shared state, item metadata
  history.ts         snapshot undo/redo (exportJSON)
  selection.ts       selection set + transform overlay (move/resize/marquee)
  arrange.ts         group/ungroup, z-order, delete, background
  geometry.ts        pure shape-point makers (+ .test.ts)
  bucket/            floodfill.ts, trace.ts (pure, ported, + trace.test.ts)
  tools/             index.ts (registry/cursors) · select · pen · shapes ·
                     text · bucket · eraser · eyedropper · style.ts
  scene/             serialize.ts (.pixie/PNG/SVG) · stamps.ts
  ui/                toolbar · palette · thickness · stampDrawer · topbar
```

## How to work

- `npm run dev` — local dev server (hot reload)
- `npm test` — Vitest (pure functions); `npm run build` — typecheck + production build
- Push to `main` → GitHub Actions builds, tests, and publishes to Pages
- **Validate against Phil** after each milestone (design.md Phase 0 loop): have him rebuild
  a flag-map, log the first 3–5 stomp-offs. *That list re-prioritizes this file.*
