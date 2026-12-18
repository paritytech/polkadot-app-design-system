// Reads today's hand-picked palette from source/ so it can be compared with the
// generated one, using the same role names and the same checks.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseHex, tone, hexToOklch } from './math.js';

const walk = (node, path, visit) => {
  for (const [key, value] of Object.entries(node)) {
    if (key.startsWith('$')) continue;
    if (value && typeof value === 'object' && '$value' in value) visit([...path, key].join('.'), value.$value);
    else if (value && typeof value === 'object') walk(value, [...path, key], visit);
  }
};

const normalizeHex = (hex) => {
  const h = hex.toLowerCase();
  return h.length === 9 && h.endsWith('ff') ? h.slice(0, 7) : h;
};

/** { 'Berlin Night': { tokens: { 'bg.surface.main': { hex, tone, oklch } } }, ... } */
export const loadToday = (root) => {
  const primitives = JSON.parse(readFileSync(join(root, 'source', 'Color Primitives', 'Values.json'), 'utf8'));
  const resolve = (value) => {
    if (typeof value !== 'string' || !value.startsWith('{')) return value;
    let node = primitives;
    for (const key of value.slice(1, -1).split('.')) node = node?.[key];
    if (!node) throw new Error(`Unresolved reference ${value}`);
    return resolve(node.$value);
  };
  const themeDir = join(root, 'source', 'Theme');
  const out = {};
  for (const file of readdirSync(themeDir).filter((f) => f.endsWith('.json')).sort()) {
    const name = file.replace(/\.json$/, '');
    const tokens = {};
    walk(JSON.parse(readFileSync(join(themeDir, file), 'utf8')), [], (path, value) => {
      const hex = normalizeHex(resolve(value));
      parseHex(hex);
      tokens[path] = { hex, tone: hex.length === 7 ? tone(hex) : undefined, oklch: hexToOklch(hex.slice(0, 7)) };
    });
    out[name] = { name, tokens };
  }
  return out;
};

/** Which generated combination replaces each of today's themes. */
export const todayMapping = (config) =>
  Object.entries(config.seeds.themes).flatMap(([theme, t]) =>
    Object.entries(t.today ?? {}).map(([mode, name]) => ({ name, combo: { theme, mode, contrast: 'standard', accent: t.defaultAccent } })),
  );
