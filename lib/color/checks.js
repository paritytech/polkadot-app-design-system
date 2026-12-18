// Checks a palette against color/pairing.json.
//
// Every contrast is measured on the final 8-bit hex values, composited the
// way the platforms draw them, never on unrounded math (PLAN.md §5.3).

import { contrast, apca, composite, parseHex, tone, hueDistance } from './math.js';

const isTranslucent = (hex) => parseHex(hex).alpha < 1;

/** Every (bg, fg, target) pair a rule allows, expanded. */
export const expandRules = (pairing) =>
  pairing.rules.flatMap((rule) => {
    const pairs = rule.pairs ?? rule.bg.flatMap((bg) => rule.fg.map((fg) => [bg, fg]));
    const unders = rule.over ?? [null];
    return pairs.flatMap(([bg, fg]) => unders.map((over) => ({ rule: rule.name, bg, fg, over, target: rule.target })));
  });

/**
 * Measures one pair. Returns null when the palette lacks one of the roles
 * (used when checking today's palette, which has fewer roles).
 */
export const measurePair = (tokens, pair, pairing) => {
  const bgToken = tokens[pair.bg];
  const fgToken = tokens[pair.fg];
  if (!bgToken || !fgToken) return null;
  let bg = bgToken.hex;
  if (isTranslucent(bg)) {
    if (!pair.over) throw new Error(`Translucent background ${pair.bg} needs "over" in rule "${pair.rule}"`);
    bg = composite(bg, pair.over);
  } else bg = bg.slice(0, 7);
  const fg = isTranslucent(fgToken.hex) ? composite(fgToken.hex, bg) : fgToken.hex.slice(0, 7);
  const ratio = contrast(fg, bg);
  const min = pairing.targets[pair.target].min;
  return { ...pair, bgHex: bg, fgHex: fg, ratio, min, pass: ratio >= min - 1e-9, apca: apca(fg, bg) };
};

export const checkSeparation = (tokens, pairing) =>
  pairing.separation.pairs
    .filter((p) => tokens[p.a] && tokens[p.b])
    .map((p) => {
      const gap = Math.abs(tone(tokens[p.a].hex.slice(0, 7)) - tone(tokens[p.b].hex.slice(0, 7)));
      return { ...p, gap, pass: gap >= p.minTone - 0.25 };
    });

/** Roles that lost more chroma to the sRGB gamut than the warning threshold allows. */
export const chromaLoss = (tokens, pairing) => {
  const { chromaLossRatio, chromaLossMinRequested, chromaLossRoles } = pairing.warnings;
  return Object.entries(tokens)
    .filter(([role]) => chromaLossRoles.includes(role))
    .filter(([, t]) => t.chromaRequested >= chromaLossMinRequested && t.chromaAchieved / t.chromaRequested < chromaLossRatio)
    .map(([role, t]) => ({ role, requested: t.chromaRequested, achieved: t.chromaAchieved, kept: t.chromaAchieved / t.chromaRequested }));
};

/** Seeds whose hues are close enough to be confused: accent or primary against status, accent against primary. */
export const hueClashes = (config, theme, accent) => {
  const { hueClashDegrees, hueClashMinChroma } = config.pairing.warnings;
  const t = config.seeds.themes[theme];
  const a = config.seeds.accents[accent];
  const named = [
    ['primary', t.primary],
    ['accent', a],
  ];
  const others = [...Object.entries(config.seeds.status).map(([k, v]) => [`status ${k}`, v]), ['primary', t.primary]];
  const out = [];
  for (const [name, seed] of named) {
    for (const [otherName, other] of others) {
      if (name === otherName) continue;
      if (name === 'primary' && otherName === 'primary') continue;
      if (seed.components[1] < hueClashMinChroma || other.components[1] < hueClashMinChroma) continue;
      const d = hueDistance(seed.components[2], other.components[2]);
      if (d < hueClashDegrees) out.push({ seed: name, other: otherName, degrees: d });
    }
  }
  return out;
};

/** All checks for one palette. */
export const checkPalette = (config, palette) => {
  const pairs = expandRules(config.pairing)
    .map((p) => measurePair(palette.tokens, p, config.pairing))
    .filter(Boolean);
  const separation = checkSeparation(palette.tokens, config.pairing);
  return {
    pairs,
    separation,
    failures: pairs.filter((p) => !p.pass).length + separation.filter((s) => !s.pass).length,
    warnings: {
      chromaLoss: chromaLoss(palette.tokens, config.pairing),
      hueClashes: hueClashes(config, palette.theme, palette.accent),
    },
  };
};
