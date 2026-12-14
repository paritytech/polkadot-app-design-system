// Emitters: resolved palettes → DTCG JSON, CSS, Figma variables, flat JSON.

import { srgbComponents } from './generate.js';

const VENDOR = 'io.parity.polkadot-app';
const SOURCE_NOTE = 'Generated. Do not edit by hand: change color/ in paritytech/polkadot-app-design-system.';

export const MODE_NAMES = { light: 'Light', dark: 'Dark' };
export const contrastSuffix = (c) => (c === 'high' ? ' (high contrast)' : '');
export const modeName = (mode, c) => `${MODE_NAMES[mode]}${contrastSuffix(c)}`;

const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

/** One line on how a token was derived. */
export const derivation = (t) => {
  if (t.override) return `Approved exception ${t.override} (generated value was ${t.generated}).`;
  switch (t.kind) {
    case 'fixed':
      return 'Fixed value, the same in every theme.';
    case 'alias':
      return `Same as ${t.alias}.`;
    case 'alpha':
      return `${t.from} at ${Math.round(t.alpha * 100)}% opacity.`;
    case 'shift':
      return `${t.from} moved ${signed(t.shift)} in tone (tone ${t.toneTarget}).`;
    case 'onFill':
      return t.choice === 'light'
        ? `White, because it passes 4.5:1 on ${t.onFill}.`
        : `Dark tone of ${t.onFill}'s hue, because white does not pass 4.5:1 on it.`;
    case 'seed':
      return `${t.seed} seed at tone ${t.toneTarget}${t.toneFrom === 'theme' ? ' (set by the theme)' : t.toneFrom === 'high' ? ' (high contrast table)' : ''}.`;
    default:
      return '';
  }
};

const setPath = (tree, path, leaf) => {
  const keys = path.split('.');
  let node = tree;
  for (const k of keys.slice(0, -1)) node = node[k] ??= {};
  node[keys.at(-1)] = leaf;
};

const r4 = (x) => Math.round(x * 10000) / 10000;

// --- DTCG 2025.10 ------------------------------------------------------------

/** A resolved palette as a DTCG 2025.10 token tree (sRGB color objects). */
export const toDtcg = (palette, roles, names) => {
  const tree = {};
  for (const name of names) {
    const t = palette.tokens[name];
    setPath(tree, name, {
      $type: 'color',
      $value: srgbComponents(t.hex),
      ...(roles[name].use ? { $description: roles[name].use } : {}),
      $extensions: {
        [VENDOR]: {
          derivation: derivation(t),
          ...(t.tone !== undefined ? { tone: r4(t.tone) } : {}),
          oklch: t.oklch.map(r4),
        },
      },
    });
  }
  return tree;
};

// --- CSS -----------------------------------------------------------------------

export const cssVar = (name) => `--${name.replace(/\./g, '-')}`;

/**
 * Custom properties per theme, mode and contrast level, plus accent blocks that
 * override the theme's default accent. Values are hex: contrast is verified on
 * the rounded sRGB value, and an oklch() string of it would be the same color.
 */
export const toCss = ({ palettes, accentPalettes, accentNames, header }) => {
  const lines = [`/* ${header} */`, '/* Set data-theme, data-mode (light|dark) and data-contrast (standard|high) on an ancestor; optionally data-accent. */', ''];
  const block = (selector, scheme, entries) => {
    lines.push(`${selector} {`);
    if (scheme) lines.push(`  color-scheme: ${scheme};`);
    for (const [name, t] of entries) lines.push(`  ${cssVar(name)}: ${t.hex};`);
    lines.push('}', '');
  };
  for (const p of palettes)
    block(`[data-theme="${p.theme}"][data-mode="${p.mode}"][data-contrast="${p.contrast}"]`, p.mode, Object.entries(p.tokens));
  for (const p of accentPalettes)
    block(
      `[data-accent="${p.accent}"][data-mode="${p.mode}"][data-contrast="${p.contrast}"]`,
      null,
      accentNames.map((n) => [n, p.tokens[n]]),
    );
  return lines.join('\n');
};

// --- Figma ---------------------------------------------------------------------

/** Where Figma's pickers should offer a role (com.figma.scopes). */
export const figmaScopes = (name) => {
  if (name.startsWith('shadow.')) return ['EFFECT_COLOR'];
  if (name.startsWith('stroke.') || name.startsWith('focus.')) return ['STROKE_COLOR'];
  if (name.startsWith('fg.') || name === 'media.fg' || name === 'media.fg-secondary' || name.startsWith('avatar.fg.'))
    return ['TEXT_FILL', 'SHAPE_FILL'];
  return ['FRAME_FILL', 'SHAPE_FILL'];
};

/** One Figma import file (one mode): DTCG with Figma's own extensions. */
export const toFigmaMode = (palette, roles, names) => {
  const tree = {};
  for (const name of names) {
    const t = palette.tokens[name];
    const use = roles[name].use ? `${roles[name].use} ` : '';
    setPath(tree, name, {
      $type: 'color',
      $value: srgbComponents(t.hex),
      $description: `${use}${derivation(t)} ${SOURCE_NOTE}`,
      $extensions: { 'com.figma.scopes': figmaScopes(name), 'com.figma.hiddenFromPublishing': false },
    });
  }
  return tree;
};

/**
 * Figma collections. Lower Figma plans allow 4 modes per collection, so each
 * theme is its own collection (light, dark, and their high contrast levels),
 * and each accent is its own collection with the accent roles.
 */
export const figmaCollections = ({ config, generate, accentNames }) => {
  const themeNames = Object.keys(config.roles).filter((n) => !accentNames.includes(n));
  const modes = ['light', 'dark'].flatMap((mode) => ['standard', 'high'].map((c) => ({ mode, contrast: c })));
  const collections = [];
  for (const [theme, t] of Object.entries(config.seeds.themes))
    collections.push({
      slug: `theme-${theme}`,
      name: `Polkadot ${t.name}`,
      modes: modes.map((m) => {
        const p = generate({ theme, ...m, accent: t.defaultAccent });
        return { name: modeName(m.mode, m.contrast), tokens: toFigmaMode(p, config.roles, themeNames), palette: p, names: themeNames };
      }),
    });
  const anyTheme = Object.keys(config.seeds.themes)[0];
  for (const [accent, a] of Object.entries(config.seeds.accents).filter(([, a]) => a.vetted))
    collections.push({
      slug: `accent-${accent}`,
      name: `Polkadot Accent ${a.name}`,
      modes: modes.map((m) => {
        const p = generate({ theme: anyTheme, ...m, accent });
        return { name: modeName(m.mode, m.contrast), tokens: toFigmaMode(p, config.roles, accentNames), palette: p, names: accentNames };
      }),
    });
  return collections;
};

/**
 * The design team's Figma file keeps every theme in one collection, Theme, with
 * one mode per theme. These are its mode names, in its order.
 */
export const FIGMA_THEME_MODES = [
  ['Berlin Night', 'berlin', 'dark'],
  ['Berlin Day', 'berlin', 'light'],
  ['Tokyo', 'tokyo', 'light'],
  ['Malta', 'malta', 'light'],
  ['Lisbon', 'lisbon', 'light'],
  ['Tokyo Night', 'tokyo', 'dark'],
  ['Malta Night', 'malta', 'dark'],
  ['Lisbon Night', 'lisbon', 'dark'],
];

/**
 * One collection shaped like the design team's Theme: every role under the same
 * names, one mode per theme, at standard contrast with each theme's own accent.
 */
export const figmaThemeCollection = ({ config, generate }) => {
  const names = Object.keys(config.roles);
  return {
    slug: 'theme-generated',
    name: 'Theme (generated)',
    modes: FIGMA_THEME_MODES.map(([name, theme, mode]) => {
      const p = generate({ theme, mode, contrast: 'standard', accent: config.seeds.themes[theme].defaultAccent });
      return { name, tokens: toFigmaMode(p, config.roles, names), palette: p, names };
    }),
  };
};

/** Data embedded in the Figma plugin: every collection, mode and variable. */
export const figmaPluginData = (collections, roles) =>
  collections.map((c) => ({
    name: c.name,
    modes: c.modes.map((m) => m.name),
    variables: c.modes[0].names.map((name) => ({
      name: name.replace(/\./g, '/'),
      scopes: figmaScopes(name),
      description: roles[name].use ?? '',
      values: c.modes.map((m) => {
        const { components, alpha } = srgbComponents(m.palette.tokens[name].hex);
        return [...components, alpha];
      }),
    })),
  }));
