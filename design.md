# Pixie Studio — Design Notes & Development Handoff

*A vector-first art program for kids. Written for Phil (5, reads early, very good with a mouse), who makes flags, maps, and all kinds of pictures and keeps hitting the walls in TuxPaint.*

This document captures the design reasoning behind the prototype and is meant to be handed to Claude Code (or any developer) to continue from. Read the **Design Philosophy** section first — most implementation questions answer themselves once those principles are internalized. The decisions here were argued through deliberately; the rationale matters more than the rules.

---

## 1. The core insight

Phil's frustration with TuxPaint is **not** "missing tools." It's that *nothing he makes stays alive* — he places a thing, and a second later it's baked into pixels he can't grab again. Every specific complaint (can't fix a misspelling, can't tweak a flag, can't reuse a shape) is the same complaint: **I can't pick my own stuff back up.** That's also why PowerPoint felt right to him: in PowerPoint everything stays a thing.

So this is not a paint program with extra features. It's closer to "PowerPoint with a kid's face" plus two superpowers PowerPoint lacks (kid-made stamps, and bucket-fill that produces editable objects).

## 2. Design philosophy (the load-bearing principles)

**P1 — Vector-first, not paint-first.** Phil's content (flags = fields/stripes/stars, maps = regions/borders/labels) is inherently *geometric*. Pixels are the awkward fit. So the program is vector at its core; raster/paint is the messy-fun mode you drop *into*, not the foundation.

**P2 — Everything is a re-grabbable object.** This single invariant *is* the product. It simultaneously delivers: layers (objects stack), editability (double-click to fix), reuse (copy/stamp), and persistence (save the object list). Even brush strokes are objects, not stains. The kid never hears the words "layer" or "object" — he just learns that in *this* program, your stuff never dies. A 5-year-old internalizes that in ~90 seconds.

**P3 — Advanced features must appear as direct-manipulation verbs, never as adult UI.** The underlying ideas (layers, masking) aren't hard for a kid; the *adult panels* are. Run every "advanced" capability through one filter: *what is the physical gesture that produces this outcome without naming it?*
- Layers → "pick it up, put it on top, hide it behind" (stickers; he already gets this).
- Masking → "put this picture **inside** this shape" (a cookie-cutter). Never expose a mask; expose the verb.
- Background → a locked thing at the bottom you draw on top of.

**P4 — AI amplifies the making; it never replaces it.** There's a hard line here:
- ✅ *Amplify the kid's own marks*: clean up a wobbly scribble into a neat circle, straighten a border, "make a star like the one I drew but neater," color inside his lines. This removes motor-skill friction that frustrates a mind ahead of its hands — exactly Phil's situation.
- ❌ *Replace the making*: type "pirate ship" → finished ship appears. This quietly turns a maker into a requester, and at 5 that habit forms fast. The joy is in the *act* of building the map.
Build heavily toward amplify; be skeptical and deliberate about anything generative.

**P5 — Imports are a walled garden.** Web/clip-art search must go through Tom's moderated search tool (the one from Tellu), never open image search. The flag-maker wants a star and a crescent, not the internet. Coloring-page outlines to fill in are the ideal import.

## 3. Key architectural decisions (with rationale)

| Decision | Choice | Why |
|---|---|---|
| Stroke representation | Sample mouse points → Douglas-Peucker simplify → vector polyline. **Constant width**, with selectable line style (solid/dashed). | Makes strokes grabbable objects, scales without blur, makes undo trivial. We explicitly **rejected** speed-varying "paintbrush" width — it forces filled-outline polygons that complicate erase/edit, and Phil doesn't need it; line-style selection is enough. |
| Bucket fill | **Flood-fill-then-trace** (the "fancy" version), not simple shape recolor. | Two distinct operations hide here. Recoloring *one closed shape* is trivial (set its fill attribute). But the thing Phil actually does — scribble a few rough lines, bucket the blob *between* them — is not any single object, and basic fill would do nothing or fill the whole canvas (i.e. feel broken in the exact TuxPaint way we're escaping). So: composite scene → bounded flood fill from the click → trace the region boundary → simplify → emit a **closed vector region object**, discard the raster. Bonus: the same code colors in an imported raster coloring page. |
| Raster images | Clipboard paste / file import stay **raster** ("pixels in a box") — grabbable, movable, resizable, (future) clippable. | Honest split: *drawn* marks vectorize; *imported* pictures stay pixels. Sometimes he genuinely wants a photo. Opportunistically grab **SVG** off the clipboard when present (he copies from PowerPoint) so it arrives fully editable — *not yet implemented*. |
| Background | A **locked object pinned to the bottom**; skips hit-testing until unlocked. | Same primitive serves three asks at once: background, imported map outline to draw flags on, imported coloring page to color in. One concept, three features. |
| Stamps | "**Save my stamp**" = group the selection, name it, drop it in his drawer. Ship a starter library aimed at his current obsession. | This is the killer feature — he constantly wants *new* stamps. A stamp *factory* beats a stamp *library*. Starter set = country flags as **editable** vector stamps (so he can pull one apart to see how it's made) + blank map outlines. |
| Map intelligence | Ship the **cheap version**: manual place + resize of editable stamps (what he already does, but the pieces stay alive). Defer auto-snap. | "Tap a country, drop a flag, it snaps to fit" requires real contour/region detection on arbitrary outlines (CV work). The manual version is already a massive upgrade over today and is basically free. Region-snapping is where AI/CV *earns* its keep later. |
| Underlying model | A JSON scene of ordered objects, isomorphic to SVG. | If the backbone is "SVG-shaped," the whole feature list collapses into one mechanism: save = serialize the scene; a stamp = a saved group; layers/reuse/persistence = the same object, same format, no special cases. The app is a friendly SVG scene editor in a kid costume. |
| Input device | Mouse. | Phil is shockingly good with a mouse for 5. This shaped the whole interaction language (a touch/pen design would look completely different). |

## 4. What the prototype (`pixie-studio.html`) implements

Single self-contained HTML file, `<canvas>` + vanilla JS, no build step.

- **The all-objects invariant**, fully. Everything drawn or placed can be re-grabbed, moved, resized (8 handles), recolored, deleted.
- **Tools:** Pick (select/move/resize), Draw (vector pen), Line, Box, Circle, Star, Words (click-type; **double-click to edit later** → fixes the misspelling pain directly), Fill (the real flood-fill-then-trace).
- **Color:** 10-swatch kid palette + custom color picker. Tapping a color while something is selected **recolors** it.
- **Line:** three thicknesses + dashed toggle.
- **Stamp drawer:** starter flags (Italy, France, Germany, Japan) + star/heart/circle/square, all editable vector groups; **Save my stamp** button.
- **Import/export:** Paste (clipboard image), Add picture (file), Background (lock selection to bottom), Export PNG (for printing), Save/Open `.pixie` project files (JSON, includes custom stamps), Clear.
- **History:** Undo/Redo (buttons + Ctrl+Z / Ctrl+Y).

### Data model
```
scene = { objects: [ ... ] }      // ordered bottom → top (draw + z-order)

poly  { id, type:'poly', points:[{x,y}], closed, fill, stroke, strokeWidth, dash, locked? }
text  { id, type:'text', x, y, text, size, color, locked? }
image { id, type:'image', x, y, w, h, src(dataURL), locked? }   // raster
group { id, type:'group', children:[ ...objects ] }             // stamps; children in absolute coords
```
`poly` is the workhorse: freehand strokes, lines, rects, ellipses, stars, and traced fill regions are all polys (open/closed, filled/stroked). Hit-testing is **bounding-box** based. `translateObj` / `scaleObj` apply uniformly across types (images & rects transform two corners; text scales its size).

### Algorithms
- **Douglas-Peucker** path simplification (strokes and traced contours).
- **Scanline flood fill** with a color-distance tolerance, into a mask.
- **Moore-neighbor boundary tracing** of the mask → ordered contour, with a bounding-box fallback if tracing fails.

## 5. Known limitations & deliberate cuts

These are the seams to validate against Phil's real drawings before building further.

1. **Stamps place as a group with no ungroup / no drill-in editing.** You can move/resize/recolor a stamp as a whole, but can't yet double-click *into* it to fix a single stripe. **Most likely frustration point.** Add ungroup and/or group drill-in early.
2. **Recolor gesture is adult-discoverable.** "Select object, tap color" works but a 5-year-old may not find it unaided. Consider a more obvious affordance.
3. **Hit-testing is bbox, not pixel-precise.** Thin diagonal lines have a generous grab zone — probably *correct* for kid hands, but watch it.
4. **Fill is tuned by feel, not against his real scribbles.** Tolerance and simplify-epsilon were guessed. On loose scribbles with gaps the trace may leak (gap in outline) or look lumpy. Likely fix: a small morphological "close gaps" pass on the mask before tracing, plus exposing tolerance.
5. **No retina/DPR handling** — canvas buffer = CSS size, so slightly soft on hi-dpi. Add DPR scaling when polishing.
6. **No real map outlines shipped** (no geodata bundled) — only flags so far.
7. **No SVG clipboard capture** (PowerPoint copies arrive as raster, not editable vector).
8. **No SVG export** — only PNG, despite the model being SVG-isomorphic. SVG export is nearly free and worth adding.
9. **No AI features yet.** None of the amplify-marks capabilities (P4) exist.
10. **No walled-garden import** (P5) — Tom's moderated search tool isn't wired in.
11. **No "put inside shape" clip/cookie-cutter masking** (P3) yet.

## 6. Suggested roadmap

**Phase 0 — Validate (do before building).** Sit Phil down, have him rebuild a flag-map, log the first 3-5 places he stomps off. *That list is the real spec.* Strong prior: #1 above ("fix one stripe in a stamp") and #4 ("filling my scribble looks weird") top it.

**Phase 1 — Make stamps fully alive.** Ungroup + double-click drill-in so a saved flag is editable down to the stripe. This is the highest-value gap and most aligned with his current obsession.

**Phase 2 — Direct-manipulation power moves.** "Put inside shape" clip/masking (drag image onto a shape → clips to it). Duplicate (he'll want to stamp the same flag many times). Snap/align helpers for clean stripes. SVG export.

**Phase 3 — AI amplify (strictly P4).** Tidy-my-scribble (wobbly path → clean primitive), neaten-this-shape, color-inside-my-lines. Keep every feature on the *amplify* side of the line; no open generation.

**Phase 4 — Curated import (P5).** Wire in the moderated search tool for clip-art and coloring-page outlines. Bundle real blank map outlines as stamps/backgrounds. Capture SVG from the clipboard when available.

**Phase 5 — Polish & infra.** DPR/retina, gap-closing on fill, pixel-accurate hit-testing where it helps, accessibility/keyboard, autosave.

**Later / earns-its-keep AI-CV.** Map region detection: tap a country in an imported outline → fill/stamp snaps to that region. This is the genuinely hard contour-arrangement problem and the place where heavier ML/CV is justified.

## 7. Reference worth studying

The **Scratch paint editor** (MIT) is the closest existing dual-mode (vector + bitmap) editor aimed at this exact age band. Study where it succeeds and where it confuses kids before reinventing those lessons.

---

*Prototype file: `pixie-studio.html`. This doc: the design rationale behind it. When in doubt, return to P2 (everything stays grabbable) and P4 (amplify, don't replace) — they resolve most ambiguities.*
