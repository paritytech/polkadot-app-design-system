// Dev-only build: the real site in site/dist, and the same site built from the
// worst-case seeds in site/dist/worst, each with a toggle between the two.
// Never deployed: CI runs `npm run site`, which has no toggle.
//
//   node site/dev.js

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../lib/color/build.js';
import { buildSite } from './build.js';
import { worstSeeds } from './fixtures/worst-case.js';

const { dist } = buildSite({ dataset: 'demo' });

const root = mkdtempSync(join(tmpdir(), 'colors-worst-'));
try {
  for (const dir of ['color', 'source']) cpSync(join(ROOT, dir), join(root, dir), { recursive: true });
  const file = join(root, 'color', 'seeds.json');
  writeFileSync(file, JSON.stringify(worstSeeds(JSON.parse(readFileSync(file, 'utf8'))), null, 2));
  buildSite({ root, dist: join(dist, 'worst'), outDir: join(root, 'out', 'color'), dataset: 'worst' });
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log(`Site built in ${dist}, worst case in ${join(dist, 'worst')}`);
