// Builds the showcase site into site/dist from the generated color output.
//
//   node site/build.js

import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { buildColor, ROOT } from '../lib/color/build.js';
import { derivation } from '../lib/color/emit.js';
import { page, PAGES } from './src/layout.js';
import { landing } from './src/landing.js';
import { why } from './src/why.js';
import * as pages from './src/pages.js';

const HERE = dirname(fileURLToPath(import.meta.url));

// Roles the generated palette adds, mapped to what the Android app uses for
// them today, so "today" mockups render the way the app does.
const TODAY_FALLBACKS = {
  'fg.placeholder': 'fg.disabled',
  'fg.on-error': 'fg.primary',
  'fg.on-success': 'fg.primary',
  'fg.on-warning': 'fg.primary',
  'fg.on-accent': 'fg.static-white',
  'fg.on-accent-container': 'fg.primary',
  'bg.accent-hover': 'bg.accent',
  'bg.accent-container': 'bg.action.tertiary',
  'bg.fill.subtle': '#ffffff0f',
  'bg.fill.medium': '#ffffff14',
  'bg.fill.strong': '#ffffff1f',
  'media.backdrop': 'bg.surface.main',
  'media.scrim': 'bg.surface.overlay',
  'media.control-fill': 'bg.surface.overlay',
  'media.fg': 'fg.primary',
  'media.fg-secondary': 'fg.tertiary',
};

const files = (dir) =>
  readdirSync(dir, { recursive: true })
    .map((f) => join(dir, f))
    .filter((f) => statSync(f).isFile());

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

const todayCss = (run) => {
  const lines = ["/* Today's hand-picked palette from source/, for side-by-side comparison only. */", ''];
  for (const { name, combo, before } of run.comparison) {
    const tokens = { ...Object.fromEntries(Object.entries(before.tokens).map(([k, t]) => [k, t.hex])) };
    for (const [role, fallback] of Object.entries(TODAY_FALLBACKS)) tokens[role] ??= fallback.startsWith('#') ? fallback : tokens[fallback];
    lines.push(`/* ${name} */`, `[data-palette="today"][data-theme="${combo.theme}"][data-mode="${combo.mode}"] {`, `  color-scheme: ${combo.mode};`);
    for (const [k, hex] of Object.entries(tokens)) lines.push(`  --${k.replace(/\./g, '-')}: ${hex};`);
    lines.push('}', '');
  }
  return lines.join('\n');
};

// Pages with their own full-bleed layout, styles and scripts.
const LAYOUTS = {
  'index.html': { wide: true, plainTitle: true, css: ['landing.css'], js: ['landing.js'] },
  'why.html': { wide: true, css: ['landing.css', 'why.css'], js: ['why.js'] },
};

const buildInfo = () => {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim();
  } catch {
    return 'a local build';
  }
};

/**
 * Builds the site from the color config under `root` into `dist`. `dataset`
 * ('demo' or 'worst') adds the dev-only data toggle; leave it out for a real build.
 */
export const buildSite = ({ root = ROOT, dist: DIST = join(HERE, 'dist'), outDir, dataset } = {}) => {
  const run = buildColor({ root, ...(outDir ? { outDir } : {}) });
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });

  // Assets and generated CSS.
  cpSync(join(HERE, 'assets'), join(DIST, 'assets'), { recursive: true });
  cpSync(join(ROOT, 'lib', 'color', 'math.js'), join(DIST, 'assets', 'math.js'));
  // The checks run in the browser too, on How it works (assets/why.js).
  cpSync(join(ROOT, 'lib', 'color', 'checks.js'), join(DIST, 'assets', 'checks.js'));
  cpSync(join(run.outDir, 'css', 'colors.css'), join(DIST, 'colors.css'));
  write(join(DIST, 'today.css'), todayCss(run));
  cpSync(run.outDir, join(DIST, 'downloads'), { recursive: true });
  write(join(DIST, '.nojekyll'), '');

  // Data for the pages that render in the browser (tokens, matrix).
  const { config } = run;
  const detail = {};
  for (const { palette, vetted } of run.results) {
    if (!vetted) continue;
    detail[palette.id] = Object.fromEntries(
      Object.entries(palette.tokens).map(([k, t]) => [k, [t.hex, t.tone === undefined ? null : +t.tone.toFixed(1), derivation(t)]]),
    );
  }
  const today = Object.fromEntries(
    run.comparison.map((c) => [
      `${c.combo.theme}-${c.combo.mode}`,
      { name: c.name, tokens: Object.fromEntries(Object.entries(c.before.tokens).map(([k, t]) => [k, [t.hex, t.tone === undefined ? null : +t.tone.toFixed(1)]])) },
    ]),
  );
  const uses = Object.fromEntries(Object.entries(config.roles).map(([k, r]) => [k, r.use ?? '']));
  write(join(DIST, 'data', 'site.json'), JSON.stringify({ detail, today, uses, pairing: config.pairing }));

  // Pages.
  // The data pages draw a first palette at build time; the browser redraws the one the controls pick.
  const ctx = { ...run, site: { detail, uses, pairing: config.pairing, first: 'berlin-light-standard-blue' } };
  const downloadSizes = Object.fromEntries(files(run.outDir).map((f) => [relative(run.outDir, f), statSync(f).size]));
  const rulesMd = readFileSync(join(ROOT, 'docs', 'color-system', 'RULES.md'), 'utf8');
  const bodies = {
    'index.html': ['Overview', 'Every color in the Polkadot App, generated from seeds and checked for contrast.', landing(ctx)],
    'why.html': ['How it works', 'Why colors generated from tones beat colors picked by hand, step by step.', why(ctx)],
    'mockups.html': ['Mockups', 'App screens in every theme, today and generated.', pages.mockups(ctx)],
    'edges.html': ['Edge cases', 'Where palettes break, rendered in every theme.', pages.edges(ctx)],
    'tokens.html': ['Tokens', 'Every role with its value, tone and derivation.', pages.tokens(ctx)],
    'matrix.html': ['Pairing matrix', 'Allowed color pairs and their contrast.', pages.matrix(ctx)],
    'seeds.html': ['Seeds and tones', 'How seeds and tones produce every color.', pages.seeds(ctx)],
    'diff.html': ['Today vs generated', "Today's palette compared with the generated one.", pages.diff(ctx)],
    'rules.html': ['Rules', 'How to use the color roles.', pages.rules(ctx, rulesMd)],
    'downloads.html': ['Downloads', 'Figma variables, CSS and tokens.', pages.downloads(ctx, downloadSizes)],
  };
  const info = buildInfo();
  // The browser chrome's color before the page's own palette is known: Berlin's page background.
  const themeColors = Object.fromEntries(['light', 'dark'].map((m) => [m, detail[`berlin-${m}-standard-blue`]['bg.surface.main'][0]]));
  const ids = {
    theme: Object.keys(config.seeds.themes),
    accent: Object.entries(config.seeds.accents).filter(([, a]) => a.vetted).map(([id]) => id),
  };
  for (const { file } of PAGES) {
    const [title, description, body] = bodies[file];
    write(join(DIST, file), page({ file, title, description, body, buildInfo: info, ids, themeColors, dataset, ...LAYOUTS[file] }));
  }
  return { run, dist: DIST };
};

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { dist } = buildSite();
  console.log(`Site built in ${dist}`);
}
