import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runColor, buildColor, validateOverrides, ROOT } from '../lib/color/build.js';
import { generatePalette, allCombinations, accentRoles, loadConfig, neutralOf } from '../lib/color/generate.js';
import { cssVar, FIGMA_THEME_MODES } from '../lib/color/emit.js';
import { checkPalette } from '../lib/color/checks.js';

const run = runColor();
const { config } = run;

test('every vetted palette passes every pairing rule and separation check', () => {
  const failures = run.results
    .filter((r) => r.vetted)
    .flatMap((r) => [
      ...r.checks.pairs.filter((p) => !p.pass).map((p) => `${r.palette.id}: ${p.fg} on ${p.bg}${p.over ? ` over ${p.over}` : ''} = ${p.ratio.toFixed(2)} < ${p.min}`),
      ...r.checks.separation.filter((s) => !s.pass).map((s) => `${r.palette.id}: ${s.a} vs ${s.b} tone gap ${s.gap.toFixed(1)} < ${s.minTone}`),
    ]);
  assert.deepEqual(failures, []);
});

test('every pairing rule names roles that exist', () => {
  for (const rule of config.pairing.rules) {
    const names = rule.pairs ? rule.pairs.flat() : [...rule.bg, ...rule.fg];
    for (const n of names) assert.ok(config.roles[n], `rule "${rule.name}" names unknown role ${n}`);
  }
});

test('translucent backgrounds in the pairing matrix say what they are tested over', () => {
  const palette = run.results[0].palette;
  for (const rule of config.pairing.rules) {
    const bgs = rule.pairs ? rule.pairs.map(([bg]) => bg) : rule.bg;
    for (const bg of bgs) if (palette.tokens[bg].hex.length === 9) assert.ok(rule.over, `${bg} is translucent; rule "${rule.name}" needs "over"`);
  }
});

test('generation is deterministic', () => {
  const again = loadConfig(ROOT);
  for (const combo of allCombinations(config).slice(0, 12)) {
    const a = generatePalette(config, combo);
    const b = generatePalette(again, combo);
    assert.deepEqual(a.tokens, b.tokens);
  }
});

test('chroma and maxChroma can differ between light and dark', () => {
  const role = { seed: 'primary', chroma: [1, 0.5], maxChroma: [null, 0.01], tone: [50, 50] };
  const withRole = { ...config, roles: { ...config.roles, 'test.per-mode': role } };
  const seedC = config.seeds.themes.malta.primary.components[1];
  const at = (mode) => generatePalette(withRole, { theme: 'malta', mode, contrast: 'standard', accent: 'blue' }).tokens['test.per-mode'];
  assert.equal(at('light').chromaRequested, seedC);
  assert.equal(at('dark').chromaRequested, Math.min(seedC * 0.5, 0.01));
});

const oklchSeed = (C, H) => ({ colorSpace: 'oklch', components: [0.6, C, H], alpha: 1, hex: '#000000' });

test('any seed works: themes around the hue wheel pass every check, and their nights stay grey', () => {
  // A theme is one primary seed and the role table has no per-theme settings.
  const seed = oklchSeed;
  const themes = { grey: { name: 'grey', primary: seed(0, 0), defaultAccent: 'blue' } };
  for (let H = 0; H < 360; H += 30)
    for (const C of [0.01, 0.03, 0.08, 0.24]) themes[`h${H}-c${C}`] = { name: `h${H}`, primary: seed(C, H), defaultAccent: 'blue' };
  const synthetic = { ...config, seeds: { ...config.seeds, themes } };
  const failures = [];
  for (const theme of Object.keys(themes))
    for (const mode of ['light', 'dark'])
      for (const contrast of ['standard', 'high']) {
        const palette = generatePalette(synthetic, { theme, mode, contrast, accent: 'blue' });
        const r = checkPalette(synthetic, palette);
        failures.push(...r.pairs.filter((p) => !p.pass).map((p) => `${palette.id}: ${p.fg} on ${p.bg} = ${p.ratio.toFixed(2)}`));
        failures.push(...r.separation.filter((s) => !s.pass).map((s) => `${palette.id}: ${s.a} vs ${s.b}`));
        if (mode === 'dark')
          for (const name of ['bg.surface.main', 'bg.surface.container', 'fg.primary', 'fg.secondary'])
            if (palette.tokens[name].chromaRequested > 0.0121) failures.push(`${palette.id}: ${name} asks for chroma ${palette.tokens[name].chromaRequested.toFixed(3)} at night`);
      }
  assert.deepEqual(failures, []);
});

test('a theme is one seed: the neutral takes the primary hue with capped chroma', () => {
  const { neutralMaxChroma } = config.seeds.themeRules;
  for (const [C, H] of [[0.2, 30], [0.01, 250]]) {
    const theme = { primary: oklchSeed(C, H) };
    const [, c, h] = neutralOf(config.seeds, theme).components;
    assert.equal(h, H);
    assert.equal(c, Math.min(C, neutralMaxChroma));
  }
  const palette = generatePalette(config, { theme: 'lisbon', mode: 'light', contrast: 'standard', accent: 'blue' });
  assert.equal(palette.tokens['bg.surface.main'].hue, config.seeds.themes.lisbon.primary.components[2]);
});

test('a grey primary gets a near-black primary button, any other primary keeps the table tone', () => {
  const { greyBelow } = config.seeds.themeRules;
  const themes = { grey: { name: 'grey', primary: oklchSeed(greyBelow / 2, 250), defaultAccent: 'blue' }, tinted: { name: 'tinted', primary: oklchSeed(greyBelow * 2, 250), defaultAccent: 'blue' } };
  const synthetic = { ...config, seeds: { ...config.seeds, themes } };
  const button = (theme, mode) => generatePalette(synthetic, { theme, mode, contrast: 'standard', accent: 'blue' }).tokens['bg.action.primary'];
  const role = config.roles['bg.action.primary'];
  assert.equal(button('grey', 'light').toneTarget, role.greyTone[0]);
  assert.equal(button('grey', 'light').toneFrom, 'grey');
  assert.equal(button('grey', 'dark').toneTarget, role.tone[1]);
  assert.equal(button('tinted', 'light').toneTarget, role.tone[0]);
});

test('seeds.json cannot give a theme its own neutral or tones', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seeds-'));
  try {
    for (const f of ['roles.json', 'pairing.json', 'overrides.json']) {
      mkdirSync(join(dir, 'color'), { recursive: true });
      writeFileSync(join(dir, 'color', f), readFileSync(join(ROOT, 'color', f)));
    }
    const seeds = JSON.parse(readFileSync(join(ROOT, 'color', 'seeds.json'), 'utf8'));
    seeds.themes.malta.neutral = oklchSeed(0.02, 160);
    writeFileSync(join(dir, 'color', 'seeds.json'), JSON.stringify(seeds));
    assert.throws(() => loadConfig(dir), /themes\.malta\.neutral/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('seed roles land on their target tone', () => {
  for (const { palette } of run.results)
    for (const [name, t] of Object.entries(palette.tokens))
      if (t.kind === 'seed' && !t.override) assert.ok(Math.abs(t.tone - t.toneTarget) <= 0.6, `${palette.id} ${name}: tone ${t.tone} for target ${t.toneTarget}`);
});

test('accent roles do not depend on the theme, so Figma can keep them in their own collection', () => {
  const names = accentRoles(config);
  assert.ok(names.includes('bg.accent') && names.includes('fg.link'));
  for (const accent of Object.keys(config.seeds.accents))
    for (const mode of ['light', 'dark'])
      for (const contrast of ['standard', 'high']) {
        const values = Object.keys(config.seeds.themes).map((theme) =>
          names.map((n) => generatePalette(config, { theme, mode, contrast, accent }).tokens[n].hex).join(),
        );
        assert.equal(new Set(values).size, 1, `${accent} ${mode} ${contrast} differs between themes`);
      }
});

test('every theme in source/ is mapped to a generated palette', () => {
  const sourceThemes = readdirSync(join(ROOT, 'source', 'Theme')).map((f) => f.replace(/\.json$/, '')).sort();
  assert.deepEqual(run.comparison.map((c) => c.name).sort(), sourceThemes);
});

test('the generated palette keeps every token name the platforms use today', () => {
  for (const c of run.comparison)
    for (const name of Object.keys(c.before.tokens)) assert.ok(c.after.tokens[name], `${c.name}: ${name} is missing from the generated palette`);
});

test('override validation catches incomplete entries', () => {
  const bad = { ...config, overrides: [{ id: 'X', role: 'bg.nope', value: 'red' }, { id: 'X', role: 'fg.primary', value: '#000000', reason: 'r', approvedBy: 'a', date: 'd' }] };
  const errors = validateOverrides(bad);
  assert.ok(errors.some((e) => e.includes('reason')));
  assert.ok(errors.some((e) => e.includes('unknown role')));
  assert.ok(errors.some((e) => e.includes('not a hex')));
  assert.ok(errors.some((e) => e.includes('used twice')));
  assert.deepEqual(validateOverrides(config), []);
});

test('an override replaces the value and is still checked', () => {
  const withOverride = { ...config, overrides: [{ id: 'T-1', theme: 'lisbon', mode: 'light', role: 'bg.action.primary', value: '#d96c21', reason: 'r', approvedBy: 'a', date: 'd' }] };
  const p = generatePalette(withOverride, { theme: 'lisbon', mode: 'light', contrast: 'standard', accent: 'blue' });
  assert.equal(p.tokens['bg.action.primary'].hex, '#d96c21');
  assert.equal(p.tokens['bg.action.primary'].override, 'T-1');
  const other = generatePalette(withOverride, { theme: 'malta', mode: 'light', contrast: 'standard', accent: 'blue' });
  assert.notEqual(other.tokens['bg.action.primary'].hex, '#d96c21');
});

test('build writes valid outputs', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'color-'));
  try {
    const built = buildColor({ outDir });
    const names = Object.keys(config.roles);
    assert.equal(new Set(names.map(cssVar)).size, names.length, 'CSS variable names are unique');

    const css = readFileSync(join(outDir, 'css', 'colors.css'), 'utf8');
    assert.match(css, /\[data-theme="berlin"\]\[data-mode="dark"\]\[data-contrast="standard"\] \{/);
    assert.match(css, /--bg-surface-main: #[0-9a-f]{6};/);

    // Theme (generated) mirrors the design team's Theme collection, which already
    // has one mode per theme; the per-theme collections fit any plan's 4 modes.
    const [theme, ...perTheme] = built.collections;
    assert.equal(theme.name, 'Theme (generated)');
    assert.deepEqual(theme.modes.map((m) => m.name), FIGMA_THEME_MODES.map(([name]) => name));
    assert.deepEqual(theme.modes[0].names, names, 'Theme (generated) carries every role');
    for (const c of perTheme) assert.ok(c.modes.length <= 4, `${c.name} has more than 4 modes`);

    for (const c of built.collections) {
      const files = readdirSync(join(outDir, 'figma', c.slug));
      assert.equal(files.length, c.modes.length);
      const leaves = (node, path = []) =>
        Object.entries(node).flatMap(([k, v]) => (v.$type ? [[[...path, k].join('/'), v]] : leaves(v, [...path, k])));
      const sets = files.map((f) => leaves(JSON.parse(readFileSync(join(outDir, 'figma', c.slug, f), 'utf8'))));
      for (const set of sets) {
        assert.deepEqual(set.map(([n]) => n), sets[0].map(([n]) => n), `${c.name}: modes have different variables`);
        for (const [n, v] of set) {
          assert.equal(v.$value.colorSpace, 'srgb', n);
          assert.equal(v.$value.components.length, 3, n);
          assert.ok(v.$extensions['com.figma.scopes'].length > 0, n);
        }
      }
    }

    const flat = JSON.parse(readFileSync(join(outDir, 'palette.json'), 'utf8'));
    assert.equal(Object.keys(flat.palettes).length, run.results.length);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('shadow mode: the Kotlin and Swift builds still read source/, not the generator', () => {
  // Remove this test in phase 4 of docs/color-system/PLAN.md, when the platforms switch over.
  const buildJs = readFileSync(join(ROOT, 'build.js'), 'utf8');
  assert.ok(!buildJs.includes('lib/color'), 'build.js must not use the color generator before design sign-off');
  for (const p of ['compose', 'swift']) {
    const colors = readFileSync(join(ROOT, 'platforms', p, 'colors.js'), 'utf8');
    assert.ok(!colors.includes('lib/color'), `platforms/${p}/colors.js must not use the color generator yet`);
  }
});

test('the PR diff lists changed values and failure counts', async () => {
  const { diffPalettes } = await import('../lib/color/diff.js');
  const outDir = mkdtempSync(join(tmpdir(), 'color-diff-'));
  buildColor({ outDir });
  const head = JSON.parse(readFileSync(join(outDir, 'palette.json'), 'utf8'));
  rmSync(outDir, { recursive: true, force: true });
  const base = structuredClone(head);
  base.palettes['lisbon-light-standard-blue'].colors['bg.action.primary'] = '#d96c21';
  base.palettes['lisbon-light-standard-blue'].failures = 1;
  const md = diffPalettes(base, head);
  assert.match(md, /1 of \d+ vetted palettes changed/);
  assert.match(md, /`bg\.action\.primary` \| `#d96c21`/);
  assert.match(md, /failures 1 → 0/);
  assert.match(diffPalettes(head, head), /No color values changed/);
});
