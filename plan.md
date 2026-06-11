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
- **Where we are:** Milestone 0 ✅ done. **Milestone 1 ✅ closed** — fill-joins-shape (recolor),
  forward/backward z-order, background free/unset + hide/show all landed this session. Milestone 5
  🚧 started early — bundled SVG stamp pack (OpenMoji + Commons) with a categorized, searchable
  browser, **plus the dedicated map coloring-page flow** (World + 6 continents + US states; one
  colorable path per region — see M5). *Next candidates:* M2 (stamps fully alive) or the
  persistence backlog. (USA-flag bug is fixed — see Known bugs.)
- **Reference prototype:** `pixie-studio.html` (kept in repo; source of the ported algorithms).

Legend: ✅ done · 🚧 in progress · ⬜ not started · ⛔ deliberately deferred · 🔒 blocked on deployment rework

### 🔒 Blocked on deployment rework (needs secrets / a backend)

We deploy as a **static** site on GitHub Pages, so there is **no server to hold API keys**.
Anything that calls a keyed third-party API (serper.dev image search, Gemini image
generation, any future moderated/web search) cannot ship until we **rework the deployment**
to add a key-holding proxy — a Cloudflare Worker / Vercel function (keeps the site static)
or a small companion server (Tellu's model). Until then these are **🔒 deferred**, *not*
cancelled. Affected: M5 *Live moderated search + caching*, any Gemini-gen coloring-page /
photo→outline path. (Client-side-only CV approaches to photo→outline are *not* blocked.)

**Design notes captured for when we revisit (from the 2026-06-11 spike on Tellu's recipe):**
- Tellu's proven-safe pattern: `POST google.serper.dev/images` with `safe:'active'`, then a
  **server-side domain blocklist** (shopping / stock-photo / social) takes the top few; the
  search query is **LLM-authored** (specific, + keywords) rather than raw kid text. Gemini
  (`gemini-3.1-flash-image-preview`, kid-friendly **style prefix**, base64 PNG back). **All
  keyed calls go through the proxy** — the browser never sees a key.
- **Likely inversion for a *paint* app:** Gemini-generated **coloring-book line art**
  ("make a coloring page of…") is probably the *primary* path (it yields colorable outlines
  directly + serves the photo→outline ask), with photo search *secondary* (drop-as-stamp /
  trace). Decide modality lead via a manual quality test once the proxy exists.

### Known bugs (triage first)

- ✅ **USA flag stamp — stars rendered fill-less** — fixed. Root cause: the Commons SVG drew
  the 50 stars as `<use xlink:href="#s">` clones of a fill-less path that inherited `fill="#FFF"`
  from an ancestor `<g>`; paper.js `importSVG` drops that inheritance *through the `<use>` clone*,
  so the stars came out unfilled. Replaced `public/stamps/flags/united-states.svg` with a
  self-contained flag — explicit rects + 50 star `<path>`s each carrying their own
  `fill="#FFFFFF"`, no `<use>`. (Generated geometry; fetch script skips existing files so it
  won't be re-overwritten.) *Brazil/Mexico use `<use>` too but their clones carry their own
  fills, so they were unaffected* — left as-is.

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
- ✅ **Z-order** — *to-front / to-back* **and** *forward / backward* now all wired to rail
  buttons (`bringForward`/`sendBackward` in `src/arrange.ts`; `#forward`/`#backward` in
  `index.html`, wired in `topbar.ts`)
- ✅ **Outline vs. fill** — independent fill + "no fill" toggle (`src/ui/thickness.ts`,
  `src/tools/style.ts`); shapes no longer force white fill
- ✅ **Eraser** — object eraser (`src/tools/eraser.ts`); vector subtract-from-path ⛔ later
- ✅ **Eyedropper + saved palettes** — pick color off canvas; custom colors persist to
  `localStorage` (`src/tools/eyedropper.ts`, `src/ui/palette.ts`)
- ✅ **Per-tool cursors** — `#board[data-cursor]` CSS (`src/style.css`, `setActiveTool`)
- ✅ **Background affordance** — explicit *set* (`setBackground`) and *free/unset*
  (`freeBackground`) verbs, split out of the old one-way `toggleBackground` (Tom: it was
  effectively one-way). Free makes the bg editable, visible, and selected so it can be
  moved/deleted. Buttons `#setBg` / `#freeBg` (`arrange.ts`, `topbar.ts`).
- ✅ **Hide / show** (`notes.md` #5) — `hideSelection` hides the selection (or toggles the
  background's visibility when nothing's picked); `showAll` is the recovery path. Hidden items
  are no longer marquee-selectable (`itemsInRect` now checks `visible`). Buttons `#hide`/`#showAll`.
- ✅ **More basic shapes** — pentagon / hexagon / octagon + 6- & 7-point star drawable tools
  (`makePolygonPts` in `geometry.ts`; the shared shape tool keys off `state.tool` via
  `POLY_SIDES` / `STAR_POINTS`). Eyedropper left the rail (now in the palette) to make room.
- ✅ **Line back on the rail + new Polygon tool** — **Line** returned to the main rail (was an
  oversight in the Shapes-flyout move). Added a click-to-place **Polygon/polyline** tool
  (`src/tools/polyline.ts`): click to drop corners with a live rubber-band; hover the start dot
  (≥3 pts) to snap-close into a filled polygon; click the last dot again or press Enter to finish
  an open line; Backspace removes a point; Esc cancels. `cancelPolyline()` is called from
  `setActiveTool` so switching tools mid-draw cleans up.
- ✅ **Fill vs. outline clarity** (`notes.md` #15/#16) — palette now has explicit **Outline**
  and **Fill** target chips (tap one, then a color); Fill chip doubles as the no-fill control;
  eyedropper moved into the palette. (`src/ui/palette.ts`; fill toggle removed from `thickness.ts`.)
- ✅ **File actions top-right** (`notes.md` #17) — save/open/export/clear are a right-aligned
  cluster (`#fileActions.right`). *Note: the "move toolbar down" half is unconfirmed — ask Phil/Tom.*
- ✅ **Fill joins the shape** (`notes.md` #4) — **recolor approach** (chosen over unite/attach):
  `fillAt()` first checks `shapeToRecolor(point)` — the top-most closed, non-background path the
  click lands inside — and just sets that path's `fillColor` instead of dropping a standalone
  region. Clicking the bare background still traces a region (the "unless it was over the
  background" carve-out). Groups/rasters/open paths are skipped so a flag group can't be wrecked.
  *Known tradeoff:* with a shape on top carving out a sub-region, the whole host recolors (not
  just the visible gap) — accepted; the odd-gap case is rare for a 5yo. (`src/tools/bucket.ts`.)

**Milestone 1 ✅ closed.** All of Phil's first-test spec has landed. Remaining fill *quality*
work (gap-closing, threshold knob) lives in M6 / the backlog, not M1.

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
- *Note:* if any amplify feature is implemented via a **keyed API** (vs. client-side
  geometry/ML), it inherits the 🔒 deployment-rework blocker (see Status snapshot).

---

## Milestone 5 — Curated import  (design.md Phase 4, P5 walled garden) 🚧

- ✅ **Bundled SVG stamp pack** — build-time fetcher pulls a *curated* list into `public/stamps/`
  and regenerates `src/scene/stampManifest.json` + `CREDITS.md`. Sources: **OpenMoji**
  (CC BY-SA — animals/food/vehicles/plants) and **Wikimedia Commons** (flags + blank maps).
  Edit `scripts/stamp-sources.json`, then `npm run stamps:fetch` (incremental, retries Commons'
  429s with backoff). Placement uses `paper.importSVG` → real editable groups (`stampLibrary.ts`).
- ✅ **Stamp browser** — drawer now has category tabs + a name search over the *bundled* set
  (no live web queries — that's the walled garden). Two thumbnail kinds: poly (canvas) + SVG (`<img>`).
- 🚧 **Better selector/browser UI** — current tabs+search is the v1; richer browsing (bigger
  previews, recents, favorites) is wanted (user note).
- ✅ **Maps as coloring pages, not stamps** — shipped as a dedicated **coloring-page flow**
  (replaced the heavy map *stamps*). Build-time generator `scripts/build-coloring-pages.mjs`
  (d3-geo + topojson-client + world-atlas/us-atlas) projects TopoJSON → `public/coloring/*.svg`,
  one `<path data-name>` per region, + `src/scene/coloringManifest.json`; `npm run coloring:build`.
  Pages: World, 6 continents, US states (continent grouping from `scripts/country-continents.json`).
  `scene/coloringPages.ts` drops a page scale-to-fill as an editable group (`kind:'coloring'`);
  the bucket (`bucket.ts` `regionInGroup`) drills in so a tap recolors ONE country/state
  edge-to-edge. Headless paper+jsdom regression test (`scene/coloringPages.test.ts`). *Antarctica
  dropped; Oceania sparse at 110m.*
- ✅ **Line-art coloring pages (broad subjects)** — 14 curated **CC0** outline drawings from
  **PublicDomainVectors** (animals / vehicles / sea & space / dinosaurs), fetched by
  `scripts/fetch-coloring-art.mjs` from `scripts/coloring-art-sources.json` →
  `public/coloring-art/`, manifest `src/scene/coloringArtManifest.json`; `npm run coloring-art:fetch`
  (outputs committed, CI never re-fetches — PDV is dev-only). These are single-outline drawings,
  *not* per-region, so `scene/coloringArt.ts` drops them `kind:'lineart'`, which the bucket does
  **not** special-case → a tap **flood-fills** the white area up to the lines (the classic
  coloring-book bucket, M0). Surfaced in the drawer's new **"Coloring"** tab. *Curate more by
  appending PDV ids + re-running. Other CC0 sources rejected for scripting: OpenClipart (dead API),
  freesvg.org (JS-gated downloads).* Follow-ups (photo→outline) stay in backlog.
- 🔒 **Live moderated / AI search + caching** — kid-facing search (serper.dev image search +
  Gemini line-art generation, Tellu's child-safe recipe), results cached (IndexedDB / service
  worker). **Blocked on deployment rework** — needs a key-holding proxy (no server today; see the
  🔒 callout in Status snapshot for the full design notes). Tracks `notes.md` "Eventually: web
  search for templates / clipart". Deliberately *after* the bundle regardless.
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

## Backlog — editor QoL & persistence (from `notes.md`, not yet milestoned)

Practical asks from Phil/Tom that don't belong to a design-phase milestone but are real work.
Grouped by theme; pull from here when picking a session's task.

**Persistence & files** (`notes.md` #27–28, #34, #38)
- ⬜ **Save to localStorage as well as to file** — autosave the current picture to
  `localStorage` (restore on reload) in addition to explicit Save. *New feedback.*
- ⬜ **Persist custom stamps + palettes more** — "leverage localStorage more" for the things
  he creates (saved stamps already? palettes already do — audit what's volatile vs. saved).
- ⬜ **Name a picture** + **Save-as `.vif`** ("villani-image-format") — prompt for a name on
  save; `.vif` is effectively today's `.pixie` rebranded. Pairs with the dialog item below.
- ⬜ **Sweetalert for dialogs** — replace `prompt()`/`confirm()` with SweetAlert2 (name-on-save,
  clear-confirm, etc.). Prereq for the naming/save flow feeling kid-friendly.

**Editing power** (`notes.md` #18–21, #23, #31)
- ⬜ **Copy / paste / duplicate within canvas** — clone a selected shape or group. Overlaps the
  Milestone 2 *Duplicate* item (he'll stamp a flag many times); do them together.
- ⬜ **Paste from clipboard** — raster paste already works (M0); SVG-off-clipboard tracked in M5.
- ⬜ **Opacity** — per-item alpha control (slider in the style/thickness UI).
- ⬜ **Font selector** — a few kid-friendly fonts for the Words tool.
- ⬜ **Rotate control** — rotation handle on the selection transform overlay (`selection.ts`).
- ⬜ **Magic wand selector** *(eventually)* — select by region/color.

**Canvas & view** (`notes.md` #33)
- ⬜ **Zoom** (and likely pan) the canvas — note: bucket/eyedropper/text assume 1:1 project↔board
  coords (`hidpi="off"`, see M6 DPR); zoom must keep sample coords correct.

**Content / outlines** (`notes.md` #13, #37)
- 🚧 **Better outline stock** — a stronger library of coloring/outline art. *New feedback.*
  First pass done: 14 CC0 line-art pages bundled under M5's "Line-art coloring pages". Remaining:
  grow the curated set (append PDV ids) and/or build the **photo → outlined image** pipeline.

**Fill tuning** (`notes.md` #30) — also partly in M6
- ⬜ **Flood-fill threshold control** — expose tolerance to the user (M6 lists the morphological
  gap-close; this is the simpler "let him turn a knob" version).

**Effects** (`notes.md`, future) — bigger, lower-priority
- ⬜ **Image effects** — blur, outline, threshold, mosaic. Threshold/outline overlap the
  "photo → outlined image" coloring-page ask.
- ⬜ **Color effects** — gradients, glow, etc.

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
  scene/             serialize.ts (.pixie/PNG/SVG) · stamps.ts (poly) ·
                     stampLibrary.ts (SVG pack, importSVG) · stampManifest.json (generated)
  ui/                toolbar · palette (outline/fill chips) · thickness ·
                     stampDrawer (tabs + search) · topbar
scripts/             fetch-stamps.mjs + stamp-sources.json  (npm run stamps:fetch)
public/stamps/       bundled SVG art + CREDITS.md (downloaded, committed)
```

## How to work

- `npm run dev` — local dev server (hot reload)
- `npm test` — Vitest (pure functions); `npm run build` — typecheck + production build
- `npm run stamps:fetch` — (re)download the curated SVG stamp pack into `public/stamps/`
  and regenerate the manifest + credits (incremental; edit `scripts/stamp-sources.json` first)
- Push to `main` → GitHub Actions builds, tests, and publishes to Pages
- **Validate against Phil** after each milestone (design.md Phase 0 loop): have him rebuild
  a flag-map, log the first 3–5 stomp-offs. *That list re-prioritizes this file.*
