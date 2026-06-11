Phil's first-test feedback (the real spec). Completion tracked here; details in plan.md.

- [ ] When drawing, need to be able to add more strokes to the same "group", and group separate strokes together. _(grouping done; per-stroke drill-in/append pending)_

- [~] Pre-built "coloring pages" - we can find a collection. E.g. maps, pictures, etc. _(maps shipped as a dedicated **coloring-page flow**: World + 6 continents + US states under the drawer's "Maps" tab, generated from world-atlas/us-atlas via `npm run coloring:build`. Each region is its own path, so a bucket tap colors one country/state edge-to-edge; placed scale-to-fill as an editable group. Map **stamps** removed. Still pending: broad non-map line-art (animals/vehicles/etc.) and photo→outline.)_
- [ ] Way to turn a photo into an outlined image for coloring
- [ ] Mode to snap to edges/points, snap linear, etc.
- [ ] Need copy/paste shapes/groups within canvas
- [ ] Paste from clipboard?
- [ ] Allow opacity!
- [ ] Need font selector with a few basic choices

- [ ] Eventually: magic wand selector
- [ ] Eventually: web search for templates / images / clipart to bring in
- [ ] Future: image effects (blur, outlines, thresholding, mosaic, etc)
- [ ] Future: color effects - gradients, glowing, etc.

- [ ] Allow naming a picture (which then populates filename)
- [ ] Save as ".vif" for villani-image-format - need to ask for the name?
- [ ] Add sweetalert for dialogs
- [ ] A way to control threshold for flood fill?
- [ ] Need rotate control

- [ ] Way to zoom in canvas
- [ ] How are we persisting the custom stamps and whatnot? Perhaps we can leverage localstorage more

- [x] USA flag not working (color not working?) _(stars were fill-less via `<use>` inheritance paper.js drops; replaced with a self-contained flag SVG. Removed duplicate hand-made Italy/France/Germany/Japan flags too)_
- [~] Need better outline stock images _(added 14 CC0 line-art coloring pages from PublicDomainVectors — animals/vehicles/sea+space/dinosaurs — under the drawer's "Coloring" tab; `scripts/coloring-art-sources.json` + `npm run coloring-art:fetch`. These are single-outline drawings (not per-region), so a bucket tap **flood-fills** one white area up to the lines, vs. the maps' per-region recolor. Curate more by appending PDV ids. Still want non-outline → broader subjects + photo→outline.)_
- [ ] Some flag SVGs still not rendering properly - e.g. spain, and some have super narrow lines
- [ ] Need to save to localstorage as well as to file - what are the limits
- [ ] Need a "clipper" -- way to delete from existing images, like scissors or something that would also clip a grouping

---
## Completed
- [x] The fill works pretty good, but it should probably join the shape (unless it was over the background) _(bucket now recolors the shape you click inside, edge-to-edge; bare-background clicks still trace a region)_
- [x] Need clearer way to select / hide background, layers, groupings, etc. _(background set + free/unset, group, z-order, and Hide / Show-all all done)_

- [x] Need to be able to re-order Z (move forward, move behind, move to back, move to front) _(Front / Forward / Backward / Back all wired)_

- [x] Need more basic shapes to draw other than box, circle, star. Pentagon, hexagon, octagon, six pointed star, seven pointed star, etc. More shapes! _(pentagon/hexagon/octagon + 6- & 7-point star tools added)_

- [x] More pre-built stamps _(OpenMoji + Wikimedia Commons SVG pack — animals, food, vehicles, plants, flags, maps; categorized + searchable; placed as editable groups via importSVG)_
- [x] How to change fill-color vs. outline color? Not clear from UI _(separate Outline / Fill chips in the palette — tap one, then a color)_
- [x] Eyedropper tool should be in color palette on top. _(moved out of the tool rail into the palette next to the swatches)_
- [x] Move top tool bar down and "save/open/export" to top right _(save/open/export/clear now a right-aligned cluster; "move toolbar down" interpretation still open)_

- [x] Allow custom defined color palettes too (save the colors he changes them to, and need an eyedropper too)
- [x] Need to show different mouse cursors for different tools.

- [x] Need some kind of eraser too

- [x] Shapes all draw with white fill - need to be able to draw outline only too and set fill color.

- [x] Need to be able to select multiple objects
