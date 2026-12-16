// The generator: config → resolved palettes. Pure and deterministic.
//
// A palette is one combination of theme × mode × contrast level × accent.
// Every role in color/roles.json resolves to a hex value plus a record of how
// it was derived, so the site and the reports can explain each color.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { solve, parseHex, formatHex, withAlpha, contrast, tone, hexToOklch, oklchToLinear, fromLinear } from './math.js';

export const MODES = ['light', 'dark'];
export const CONTRASTS = ['standard', 'high'];
const MODE_INDEX = { light: 0, dark: 1 };

const readJson = (root, file) => JSON.parse(readFileSync(join(root, 'color', file), 'utf8'));

const NEUTRAL_DISPLAY_L = 0.7;
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * A theme is one seed, its primary. Its neutral seed takes the primary's hue
 * with the chroma capped by seeds.themeRules.neutralMaxChroma, so any primary
 * makes a whole theme. Lightness is only used for the display hex.
 */
export const neutralOf = (seeds, theme) => {
  const [, C, H] = theme.primary.components;
  const c = Math.min(C, seeds.themeRules.neutralMaxChroma);
  const [r, g, b] = oklchToLinear(NEUTRAL_DISPLAY_L, c, H).map((x) => fromLinear(clamp01(x)));
  return { colorSpace: 'oklch', components: [NEUTRAL_DISPLAY_L, c, H], alpha: 1, hex: formatHex({ r, g, b }) };
};

/** A primary with less chroma than seeds.themeRules.greyBelow makes a grey theme. */
export const isGreyTheme = (seeds, theme) => theme.primary.components[1] < seeds.themeRules.greyBelow;

export const loadConfig = (root) => {
  const seeds = readJson(root, 'seeds.json');
  for (const [id, theme] of Object.entries(seeds.themes)) {
    for (const key of ['neutral', 'tones'])
      if (key in theme) throw new Error(`seeds.json themes.${id}.${key}: a theme is one primary seed; seeds.themeRules derives the rest`);
    // Filled in for display (site, reports); the generator derives it itself.
    theme.neutral = neutralOf(seeds, theme);
  }
  return {
    seeds,
    roles: readJson(root, 'roles.json').roles,
    pairing: readJson(root, 'pairing.json'),
    overrides: readJson(root, 'overrides.json').overrides,
  };
};

/** Every palette the system defines, accents included. */
export const allCombinations = (config, { accents = 'all' } = {}) => {
  const accentIds = Object.entries(config.seeds.accents)
    .filter(([, a]) => accents === 'all' || (accents === 'vetted' && a.vetted))
    .map(([id]) => id);
  const out = [];
  for (const theme of Object.keys(config.seeds.themes))
    for (const mode of MODES)
      for (const contrastLevel of CONTRASTS)
        for (const accent of accentIds) out.push({ theme, mode, contrast: contrastLevel, accent });
  return out;
};

/** The palettes shipped by default: each theme with its own default accent. */
export const defaultCombinations = (config) =>
  Object.entries(config.seeds.themes).flatMap(([theme, t]) =>
    MODES.flatMap((mode) => CONTRASTS.map((c) => ({ theme, mode, contrast: c, accent: t.defaultAccent }))),
  );

export const paletteId = ({ theme, mode, contrast: c, accent }) => `${theme}-${mode}-${c}-${accent}`;

const seedOf = (config, combo, name) => {
  const { themes, accents, status, avatars } = config.seeds;
  const theme = themes[combo.theme];
  let seed;
  if (name === 'primary') seed = theme.primary;
  else if (name === 'neutral') seed = neutralOf(config.seeds, theme);
  else if (name === 'accent') seed = accents[combo.accent];
  else if (name in status) seed = status[name];
  else if (name === 'highlight') seed = config.seeds.highlight;
  else if (name.startsWith('avatar.')) seed = avatars[name.slice('avatar.'.length)];
  if (!seed) throw new Error(`Unknown seed "${name}" for ${paletteId(combo)}`);
  return seed;
};

const pick = (pair, mode) => (Array.isArray(pair) ? pair[MODE_INDEX[mode]] : pair?.[mode]);

/** The tone a role asks for: grey-theme tone, then high-contrast table, then base table. */
const toneOf = (config, combo, name, role) => {
  if (isGreyTheme(config.seeds, config.seeds.themes[combo.theme])) {
    const grey = pick(role.greyTone, combo.mode);
    if (grey !== undefined && grey !== null) return { tone: grey, from: 'grey' };
  }
  if (combo.contrast === 'high') {
    const high = pick(role.high, combo.mode);
    if (high !== undefined) return { tone: high, from: 'high' };
  }
  return { tone: pick(role.tone, combo.mode), from: 'table' };
};

const ON_FILL_LIGHT = '#ffffff';
const ON_FILL_DARK_TONE = 10;

/** Generates one palette. */
export const generatePalette = (config, combo) => {
  const tokens = {};
  const visiting = new Set();

  const resolve = (name) => {
    if (tokens[name]) return tokens[name];
    const role = config.roles[name];
    if (!role) throw new Error(`Unknown role "${name}"`);
    if (visiting.has(name)) throw new Error(`Role cycle at "${name}"`);
    visiting.add(name);
    const token = derive(name, role);
    visiting.delete(name);
    tokens[name] = token;
    return token;
  };

  // chroma and maxChroma are a number for both modes or [light, dark].
  const perMode = (v) => (Array.isArray(v) ? pick(v, combo.mode) : v);

  const fromSeed = (seedName, targetTone, role) => {
    const seed = seedOf(config, combo, seedName);
    const [, seedC, H] = seed.components;
    let C = seedC * (perMode(role.chroma) ?? 1);
    const cap = perMode(role.maxChroma);
    if (cap !== undefined && cap !== null) C = Math.min(C, cap);
    const s = solve(targetTone, C, H);
    return { hex: s.hex, seed: seedName, toneTarget: targetTone, hue: H, chromaRequested: C, chromaAchieved: s.oklch[1] };
  };

  const derive = (name, role) => {
    if (role.fixed) return { hex: role.fixed.toLowerCase(), kind: 'fixed' };
    if (role.alias) return { ...resolve(role.alias), kind: 'alias', alias: role.alias };
    if (role.from && role.alpha !== undefined) {
      const base = resolve(role.from);
      const alpha = Array.isArray(role.alpha) ? pick(role.alpha, combo.mode) : role.alpha;
      return { hex: withAlpha(base.hex.slice(0, 7), alpha), kind: 'alpha', from: role.from, alpha, seed: base.seed };
    }
    if (role.from && role.shift) {
      const base = resolve(role.from);
      if (base.toneTarget === undefined) throw new Error(`"${name}" shifts "${role.from}", which has no tone`);
      const shift = pick(role.shift, combo.mode);
      const baseRole = config.roles[role.from];
      const t = fromSeed(base.seed, base.toneTarget + shift, { chroma: baseRole.chroma, maxChroma: baseRole.maxChroma });
      return { ...t, kind: 'shift', from: role.from, shift };
    }
    if (role.onFill) {
      // Text on a fill: white when it passes text contrast, otherwise a dark
      // tone of the fill's own hue. Tests then check the chosen value.
      const fill = resolve(role.onFill);
      if (contrast(ON_FILL_LIGHT, fill.hex.slice(0, 7)) >= config.pairing.targets.text.min)
        return { hex: ON_FILL_LIGHT, kind: 'onFill', onFill: role.onFill, choice: 'light' };
      const [, , H] = hexToOklch(fill.hex.slice(0, 7));
      const s = solve(ON_FILL_DARK_TONE, 0.03, H);
      return { hex: s.hex, kind: 'onFill', onFill: role.onFill, choice: 'dark', toneTarget: ON_FILL_DARK_TONE };
    }
    if (role.seed) {
      const t = toneOf(config, combo, name, role);
      return { ...fromSeed(role.seed, t.tone, role), kind: 'seed', toneFrom: t.from };
    }
    throw new Error(`Role "${name}" has no derivation`);
  };

  for (const name of Object.keys(config.roles)) resolve(name);

  // Approved exceptions replace generated values; tests still run on them.
  for (const o of config.overrides) {
    const matches = ['theme', 'mode', 'contrast', 'accent'].every((k) => o[k] === undefined || o[k] === '*' || o[k] === combo[k]);
    if (matches && tokens[o.role]) tokens[o.role] = { ...tokens[o.role], hex: o.value.toLowerCase(), generated: tokens[o.role].hex, override: o.id };
  }

  for (const t of Object.values(tokens)) {
    const { alpha } = parseHex(t.hex);
    t.tone = alpha === 1 ? tone(t.hex) : undefined;
    t.oklch = hexToOklch(t.hex.slice(0, 7));
  }

  return { id: paletteId(combo), ...combo, isDark: combo.mode === 'dark', tokens };
};

/** Roles whose value depends on the accent seed. */
export const accentRoles = (config) => {
  const memo = {};
  const depends = (name) => {
    if (name in memo) return memo[name];
    const r = config.roles[name];
    memo[name] = false;
    memo[name] = r.seed === 'accent' || [r.alias, r.from, r.onFill].some((n) => n && depends(n));
    return memo[name];
  };
  return Object.keys(config.roles).filter(depends);
};

/** Channels of a hex value in the form DTCG 2025.10 and Figma expect. */
export const srgbComponents = (hex) => {
  const { r, g, b, alpha } = parseHex(hex);
  const round = (x) => Math.round(x * 10000) / 10000;
  return { colorSpace: 'srgb', components: [round(r), round(g), round(b)], alpha: round(alpha), hex: formatHex({ r, g, b }) };
};
