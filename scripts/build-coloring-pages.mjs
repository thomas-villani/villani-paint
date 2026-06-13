// Build-time coloring-page generator.
//
// Projects bundled TopoJSON (world-atlas + us-atlas, both Natural Earth / public domain)
// into clean SVG "coloring pages" where EVERY region is its own closed <path data-name>.
// That per-region split is what lets the app's bucket recolor one country/state edge-to-edge
// (see src/scene/coloringPages.ts + the kind:'coloring' branch in src/tools/bucket.ts).
//
// Emits:
//   - public/coloring/<slug>.svg        (one file per page)
//   - src/scene/coloringManifest.json   ({name, file} list the app loads)
//   - public/coloring/CREDITS.md        (attribution)
//
// Re-runnable: always regenerates from the bundled atlases (no network). The continent
// grouping comes from scripts/country-continents.json (extracted from world-explorer.html,
// keyed by ISO-3166 numeric id — the same ids world-atlas uses).
//
// Usage: npm run coloring:build   (Node 18+)

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { geoNaturalEarth1, geoIdentity, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const OUT_DIR = join(root, 'public', 'coloring');
const MANIFEST_OUT = join(root, 'src', 'scene', 'coloringManifest.json');
const CREDITS_OUT = join(OUT_DIR, 'CREDITS.md');

// Page canvas (matches the app's ~980x660 board aspect). Pages scale-to-fit at runtime,
// so this is just the coordinate space the paths live in; the inset keeps a tidy margin.
const W = 1000;
const H = 660;
const PAD = 24;
const EXTENT = [[PAD, PAD], [W - PAD, H - PAD]];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// Shrink path data: round every number to 1 decimal place.
const tidy = (d) => d.replace(/-?\d+\.?\d*/g, (n) => String(Math.round(parseFloat(n) * 10) / 10));

function svgDoc(features, projection) {
  const path = geoPath(projection);
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">`,
    `<rect width="${W}" height="${H}" fill="#ffffff"/>`,
  ];
  for (const f of features) {
    const d = path(f);
    if (!d) continue;
    const name = f.properties?.name ?? f.properties?.NAME ?? '';
    parts.push(
      `<path d="${tidy(d)}" data-name="${esc(name)}" fill="#ffffff" stroke="#2b2b2b" ` +
        `stroke-width="1" stroke-linejoin="round"/>`,
    );
  }
  parts.push('</svg>');
  return parts.join('\n') + '\n';
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const continents = JSON.parse(await readFile(join(here, 'country-continents.json'), 'utf8'));
  const worldTopo = require('world-atlas/countries-110m.json');
  const usTopo = require('us-atlas/states-albers-10m.json');

  // world-atlas ids are zero-padded strings ("076"); country-continents.json keys are
  // unpadded ("76"). Normalize via Number(...) so the continent lookup below matches.
  const cid = (f) => String(Number(f.id));
  const countries = feature(worldTopo, worldTopo.objects.countries).features
    // Antarctica is a giant distracting slab on a kid coloring page — drop it.
    .filter((f) => cid(f) !== '10' && f.properties?.name !== 'Antarctica');
  const states = feature(usTopo, usTopo.objects.states).features;

  const CONTINENTS = [
    { slug: 'africa', name: 'Africa', key: 'africa' },
    { slug: 'europe', name: 'Europe', key: 'europe' },
    { slug: 'asia', name: 'Asia', key: 'asia' },
    { slug: 'north-america', name: 'North America', key: 'northAmerica' },
    { slug: 'south-america', name: 'South America', key: 'southAmerica' },
    { slug: 'oceania', name: 'Oceania', key: 'oceania' },
  ];

  const manifest = [];
  const write = async (name, fileSlug, features, projection) => {
    const doc = svgDoc(features, projection);
    const rel = `coloring/${fileSlug}.svg`;
    await writeFile(join(OUT_DIR, `${fileSlug}.svg`), doc, 'utf8');
    manifest.push({ category: 'Maps', name, file: rel });
    console.log(`  ✓ ${name.padEnd(16)} ${features.length} regions, ${(doc.length / 1024).toFixed(0)} KB`);
  };

  // World — whole-globe Natural Earth projection.
  await write('World', 'world', countries, geoNaturalEarth1().fitExtent(EXTENT, { type: 'FeatureCollection', features: countries }));

  // Continents — same projection, fit to just that continent's countries.
  for (const c of CONTINENTS) {
    const subset = countries.filter((f) => continents[cid(f)] === c.key);
    if (!subset.length) {
      console.log(`  ! ${c.name}: no countries matched`);
      continue;
    }
    const proj = geoNaturalEarth1().fitExtent(EXTENT, { type: 'FeatureCollection', features: subset });
    await write(c.name, c.slug, subset, proj);
  }

  // United States — states-albers is pre-projected (AK/HI insets placed), so use identity.
  const usProj = geoIdentity().reflectY(false).fitExtent(EXTENT, { type: 'FeatureCollection', features: states });
  await write('United States', 'united-states', states, usProj);

  await writeFile(MANIFEST_OUT, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  const credits =
    '# Coloring page credits\n\n' +
    'Generated by `scripts/build-coloring-pages.mjs` from bundled TopoJSON. Each region is a\n' +
    'separate `<path>` so it can be colored individually.\n\n' +
    '- **world-atlas** & **us-atlas** (npm) — derived from **Natural Earth**, public domain\n' +
    '  (https://www.naturalearthdata.com). No usage restrictions.\n';
  await writeFile(CREDITS_OUT, credits, 'utf8');

  console.log(`\ncoloring: ${manifest.length} pages written to public/coloring/.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
