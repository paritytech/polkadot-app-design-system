// Builds every color output into out/color/ and checks every palette.
//
//   node lib/color/build.js          build, print a summary, exit 1 on failures
//
// This runs alongside the existing Style Dictionary build and does not touch
// out/android or out/ios (shadow mode, PLAN.md §9 phase 1).

import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadConfig,
  allCombinations,
  defaultCombinations,
  generatePalette,
  paletteId,
  accentRoles,
} from './generate.js';
import { checkPalette, expandRules, measurePair } from './checks.js';
import { loadToday, todayMapping } from './today.js';
import { toDtcg, toCss, figmaCollections, figmaThemeCollection, figmaPluginData } from './emit.js';
import { stringify } from './json.js';
import { zip } from './zip.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(HERE, '..', '..');

export const validateOverrides = (config) => {
  const errors = [];
  const ids = new Set();
  for (const o of config.overrides) {
    for (const k of ['id', 'role', 'value', 'reason', 'approvedBy', 'date'])
      if (!o[k]) errors.push(`Override ${o.id ?? '(no id)'} is missing "${k}"`);
    if (o.role && !config.roles[o.role]) errors.push(`Override ${o.id} names unknown role "${o.role}"`);
    if (o.value && !/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(o.value)) errors.push(`Override ${o.id} value is not a hex color`);
    if (ids.has(o.id)) errors.push(`Override id ${o.id} is used twice`);
    ids.add(o.id);
  }
  return errors;
};

/** Generates and checks everything in memory. */
export const runColor = (root = ROOT) => {
  const config = loadConfig(root);
  const cache = new Map();
  const generate = (combo) => {
    const id = paletteId(combo);
    if (!cache.has(id)) cache.set(id, generatePalette(config, combo));
    return cache.get(id);
  };
  const results = allCombinations(config).map((combo) => {
    const palette = generate(combo);
    return { palette, vetted: config.seeds.accents[combo.accent].vetted, checks: checkPalette(config, palette) };
  });

  const today = loadToday(root);
  const comparison = todayMapping(config).map(({ name, combo }) => {
    const before = today[name];
    const after = generate(combo);
    const pairs = expandRules(config.pairing)
      .map((p) => ({ before: measurePair(before.tokens, p, config.pairing), after: measurePair(after.tokens, p, config.pairing) }))
      .filter((x) => x.before && x.after);
    return { name, combo, before, after, pairs };
  });

  return { config, generate, results, comparison, overrideErrors: validateOverrides(config) };
};

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

const fmt = (x) => x.toFixed(2);

export const reportMarkdown = ({ results, comparison, config }) => {
  const vetted = results.filter((r) => r.vetted);
  const probes = results.filter((r) => !r.vetted);
  const fails = (rs) => rs.reduce((n, r) => n + r.checks.failures, 0);
  const pairCount = (rs) => rs.reduce((n, r) => n + r.checks.pairs.length, 0);
  const clashes = new Map();
  const losses = new Map();
  for (const r of vetted) {
    for (const h of r.checks.warnings.hueClashes) clashes.set(`${r.palette.theme} · ${h.seed} (${r.palette.accent}) vs ${h.other}`, h.degrees);
    for (const l of r.checks.warnings.chromaLoss)
      losses.set(`${r.palette.theme} · ${r.palette.mode} · ${l.role}${l.role.includes('accent') || l.role === 'fg.link' ? ` (${r.palette.accent})` : ''}`, l.kept);
  }
  const lines = [
    '# Color report',
    '',
    `Generated from \`color/\`. ${Object.keys(config.seeds.themes).length} themes × 2 modes × 2 contrast levels × ${Object.keys(config.seeds.accents).length} accents = ${results.length} palettes.`,
    '',
    '| | Palettes | Pairs checked | Failures |',
    '|---|---|---|---|',
    `| Vetted accents | ${vetted.length} | ${pairCount(vetted)} | **${fails(vetted)}** |`,
    `| Probe accents (stress tests, not shipped) | ${probes.length} | ${pairCount(probes)} | ${fails(probes)} |`,
    '',
    '## Today compared with generated',
    '',
    'The same pairing rules, applied to the hand-picked palette in `source/` and to its generated replacement. Pairs that use roles today\'s palette does not have are skipped.',
    '',
    '| Today\'s theme | Generated as | Pairs | Failing today | Failing generated |',
    '|---|---|---|---|---|',
    ...comparison.map(
      (c) =>
        `| ${c.name} | ${paletteId(c.combo)} | ${c.pairs.length} | ${c.pairs.filter((p) => !p.before.pass).length} | ${c.pairs.filter((p) => !p.after.pass).length} |`,
    ),
    '',
    '### Pairs that fail today',
    '',
    '| Theme | Background | Foreground | Target | Today | Generated |',
    '|---|---|---|---|---|---|',
  ];
  for (const c of comparison)
    for (const p of c.pairs.filter((x) => !x.before.pass))
      lines.push(`| ${c.name} | ${p.before.bg} | ${p.before.fg} | ${p.before.min} | ${fmt(p.before.ratio)} | ${fmt(p.after.ratio)} |`);
  lines.push('', '## Warnings', '', 'Warnings do not fail the build. They point a designer at something to look at on the showcase site.', '');
  lines.push('### Hue clashes', '', 'A seed whose hue is within ' + config.pairing.warnings.hueClashDegrees + '° of another, so the two can be confused (for example a brand color that reads as an error).', '');
  for (const [k, d] of clashes) lines.push(`- ${k}: ${d.toFixed(0)}°`);
  lines.push('', '### Chroma lost to the sRGB gamut', '', 'Roles that keep less than half of their seed\'s chroma at their tone, so they look duller than the seed.', '');
  for (const [k, kept] of losses) lines.push(`- ${k}: keeps ${Math.round(kept * 100)}%`);
  lines.push('');
  return lines.join('\n');
};

/** Writes every output under outDir. Returns the run for callers (site, tests). */
export const buildColor = ({ root = ROOT, outDir = join(ROOT, 'out', 'color') } = {}) => {
  const run = runColor(root);
  const { config, generate, results } = run;
  rmSync(outDir, { recursive: true, force: true });
  const accentNames = accentRoles(config);
  const allNames = Object.keys(config.roles);
  const header = 'Generated from color/ in paritytech/polkadot-app-design-system. Do not edit.';

  const defaults = defaultCombinations(config).map(generate);
  const vettedAccents = Object.entries(config.seeds.accents).filter(([, a]) => a.vetted).map(([id]) => id);
  const accentPalettes = vettedAccents.flatMap((accent) =>
    ['light', 'dark'].flatMap((mode) => ['standard', 'high'].map((c) => generate({ theme: 'berlin', mode, contrast: c, accent }))),
  );

  // DTCG
  for (const p of defaults)
    write(join(outDir, 'dtcg', `${p.theme}.${p.mode}.${p.contrast}.tokens.json`), stringify(toDtcg(p, config.roles, allNames)));
  for (const p of accentPalettes)
    write(join(outDir, 'dtcg', `accent-${p.accent}.${p.mode}.${p.contrast}.tokens.json`), stringify(toDtcg(p, config.roles, accentNames)));

  // CSS
  write(join(outDir, 'css', 'colors.css'), toCss({ palettes: defaults, accentPalettes, accentNames, header }));

  // Figma: one file per mode, one folder per collection, plus zips and the plugin.
  // The plugin carries only the collection shaped like the design team's Theme.
  const themeCollection = figmaThemeCollection({ config, generate });
  const collections = [themeCollection, ...figmaCollections({ config, generate, accentNames })];
  const allFigma = [];
  for (const c of collections) {
    const files = c.modes.map((m) => ({ name: `${c.name}/${m.name}.tokens.json`, data: stringify(m.tokens) }));
    for (const f of files) write(join(outDir, 'figma', c.slug, f.name.split('/')[1]), f.data);
    write(join(outDir, 'figma', `${c.slug}.zip`), zip(files));
    allFigma.push(...files);
  }
  write(join(outDir, 'figma', 'all-collections.zip'), zip(allFigma));
  const pluginCode = readFileSync(join(HERE, 'figma-plugin', 'code.js'), 'utf8').replace(
    '/* __DATA__ */ []',
    JSON.stringify(figmaPluginData([themeCollection], config.roles)),
  );
  const manifest = stringify({
    name: 'Polkadot App colors',
    id: 'polkadot-app-colors-import',
    api: '1.0.0',
    main: 'code.js',
    ui: 'ui.html',
    editorType: ['figma'],
    documentAccess: 'dynamic-page',
    networkAccess: { allowedDomains: ['none'] },
  });
  write(
    join(outDir, 'figma', 'polkadot-app-colors-plugin.zip'),
    zip([
      { name: 'polkadot-app-colors/manifest.json', data: manifest },
      { name: 'polkadot-app-colors/code.js', data: pluginCode },
      { name: 'polkadot-app-colors/ui.html', data: readFileSync(join(HERE, 'figma-plugin', 'ui.html'), 'utf8') },
    ]),
  );

  // Flat JSON with every palette, for scripts and for PR diffs.
  const flat = {
    $description: header,
    palettes: Object.fromEntries(
      results.map(({ palette: p, vetted, checks }) => [
        p.id,
        {
          theme: p.theme,
          mode: p.mode,
          contrast: p.contrast,
          accent: p.accent,
          vetted,
          isDark: p.isDark,
          failures: checks.failures,
          colors: Object.fromEntries(Object.entries(p.tokens).map(([k, t]) => [k, t.hex])),
        },
      ]),
    ),
  };
  write(join(outDir, 'palette.json'), stringify(flat));
  write(join(outDir, 'report.md'), reportMarkdown(run));

  return { ...run, defaults, accentPalettes, accentNames, collections, outDir };
};

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const run = buildColor();
  const vettedFailures = run.results.filter((r) => r.vetted).reduce((n, r) => n + r.checks.failures, 0);
  const probeFailures = run.results.filter((r) => !r.vetted).reduce((n, r) => n + r.checks.failures, 0);
  console.log(`Color: ${run.results.length} palettes, ${vettedFailures} failures in vetted palettes, ${probeFailures} in probes. Output in ${run.outDir}`);
  for (const r of run.results.filter((x) => x.vetted && x.checks.failures))
    for (const p of r.checks.pairs.filter((x) => !x.pass)) console.error(`  FAIL ${r.palette.id}: ${p.fg} on ${p.bg} = ${p.ratio.toFixed(2)} < ${p.min}`);
  for (const e of run.overrideErrors) console.error(`  OVERRIDE ${e}`);
  if (vettedFailures || run.overrideErrors.length) process.exit(1);
}
