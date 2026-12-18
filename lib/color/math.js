// Color math: sRGB, OKLab/OKLCH, tone (CIELAB L*), WCAG 2 contrast and APCA.
//
// Tone is the lightness axis of the whole system. WCAG contrast depends only
// on relative luminance Y, and tone is a function of Y alone, so a gap in tone
// guarantees a minimum contrast whatever the hue (docs/color-system/PLAN.md §3).
// Hue and chroma come from OKLCH, which keeps hue stable as tone changes.

const clamp01 = (x) => Math.min(1, Math.max(0, x));

// --- sRGB transfer ---------------------------------------------------------

export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const fromLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

// --- hex -------------------------------------------------------------------

/** '#rrggbb' or '#rrggbbaa' → { r, g, b, alpha } with channels in 0..1. */
export const parseHex = (hex) => {
  const h = hex.replace('#', '');
  if (!/^([0-9a-f]{6}|[0-9a-f]{8})$/i.test(h)) throw new Error(`Not a hex color: ${hex}`);
  const n = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), alpha: h.length === 8 ? n(6) : 1 };
};

const byte = (x) => Math.round(clamp01(x) * 255);
const hex2 = (x) => byte(x).toString(16).padStart(2, '0');

/** Channels in 0..1 → '#rrggbb', or '#rrggbbaa' when alpha < 1. */
export const formatHex = ({ r, g, b, alpha = 1 }) =>
  `#${hex2(r)}${hex2(g)}${hex2(b)}${byte(alpha) < 255 ? hex2(alpha) : ''}`;

// --- OKLab / OKLCH (Björn Ottosson) ------------------------------------------

export const linearToOklab = (r, g, b) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

export const oklabToLinear = (L, a, b) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

export const oklchToLinear = (L, C, H) => {
  const h = (H * Math.PI) / 180;
  return oklabToLinear(L, C * Math.cos(h), C * Math.sin(h));
};

/** '#rrggbb' → [L, C, H] in OKLCH. Hue is 0 for achromatic colors. */
export const hexToOklch = (hex) => {
  const { r, g, b } = parseHex(hex);
  const [L, a, bb] = linearToOklab(toLinear(r), toLinear(g), toLinear(b));
  const C = Math.hypot(a, bb);
  const H = C < 1e-4 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return [L, C, H];
};

const EPS = 1e-6;
const inGamut = ([r, g, b]) => r >= -EPS && r <= 1 + EPS && g >= -EPS && g <= 1 + EPS && b >= -EPS && b <= 1 + EPS;

// --- luminance, tone, contrast ---------------------------------------------

const luminanceOfLinear = ([r, g, b]) => 0.2126729 * r + 0.7151522 * g + 0.072175 * b;

/** WCAG relative luminance of a hex color (alpha ignored). */
export const luminance = (hex) => {
  const { r, g, b } = parseHex(hex);
  return luminanceOfLinear([toLinear(r), toLinear(g), toLinear(b)]);
};

export const toneOfLuminance = (Y) => (Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : (24389 / 27) * Y);
export const luminanceOfTone = (T) => {
  const f = (T + 16) / 116;
  return f ** 3 > 216 / 24389 ? f ** 3 : T / (24389 / 27);
};

/** CIELAB L* of a hex color. */
export const tone = (hex) => toneOfLuminance(luminance(hex));

/** WCAG 2 contrast ratio between two opaque hex colors. */
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Worst-case WCAG contrast for a tone gap, for any hue. */
export const contrastOfToneGap = (gap) => {
  let worst = Infinity;
  for (let t = 0; t + gap <= 100; t += 0.1) {
    const hi = luminanceOfTone(t + gap);
    const lo = luminanceOfTone(t);
    worst = Math.min(worst, (hi + 0.05) / (lo + 0.05));
  }
  return worst;
};

/**
 * APCA Lc (APCA-W3 0.0.98G-4g), text on background. Informational only:
 * WCAG 2 is the compliance floor (PLAN.md §8.8). Positive for dark text on a
 * light background, negative for light text on dark.
 */
export const apca = (text, background) => {
  const ys = (hex) => {
    const { r, g, b } = parseHex(hex);
    return 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
  };
  const soft = (y) => (y < 0.022 ? y + (0.022 - y) ** 1.414 : y);
  const yt = soft(ys(text));
  const yb = soft(ys(background));
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) {
    const s = (yb ** 0.56 - yt ** 0.57) * 1.14;
    return s < 0.1 ? 0 : (s - 0.027) * 100;
  }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
};

// --- compositing -------------------------------------------------------------

/** Paints a translucent '#rrggbbaa' over an opaque hex, in sRGB like the platforms do. */
export const composite = (top, under) => {
  const t = parseHex(top);
  const u = parseHex(under);
  const mix = (x, y) => x * t.alpha + y * (1 - t.alpha);
  return formatHex({ r: mix(t.r, u.r), g: mix(t.g, u.g), b: mix(t.b, u.b) });
};

/** '#rrggbb' + alpha in 0..1 → '#rrggbbaa'. */
export const withAlpha = (hex, alpha) => formatHex({ ...parseHex(hex), alpha });

// --- generation --------------------------------------------------------------

/** Largest chroma ≤ max that keeps oklch(L, C, H) inside sRGB. */
export const maxChroma = (L, H, max = 0.4) => {
  if (inGamut(oklchToLinear(L, max, H))) return max;
  let lo = 0;
  let hi = max;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLinear(L, mid, H))) lo = mid;
    else hi = mid;
  }
  return lo;
};

/**
 * The color with exactly `targetTone`, OKLCH hue `H`, and as much of chroma
 * `C` as fits in sRGB. Returns the rounded hex plus what was achieved.
 */
export const solve = (targetTone, C, H) => {
  const at = (L) => {
    const c = maxChroma(L, H, C);
    return { c, y: luminanceOfLinear(oklchToLinear(L, c, H)) };
  };
  const targetY = luminanceOfTone(Math.min(100, Math.max(0, targetTone)));
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid).y < targetY) lo = mid;
    else hi = mid;
  }
  const L = (lo + hi) / 2;
  const { c } = at(L);
  const [r, g, b] = oklchToLinear(L, c, H).map((x) => fromLinear(clamp01(x)));
  const hex = closestTone([r, g, b], targetTone, H, c);
  return { hex, oklch: [L, c, H], requestedChroma: C, tone: tone(hex) };
};

// Rounding to 8-bit hex can move a tone by about 0.15, and two roles a fixed
// gap apart can both move toward each other. When plain rounding misses the
// tone by more than TONE_ROUNDING, round each channel up or down instead and
// keep the result closest in tone that moves the hue no more than plain
// rounding or HUE_ROUNDING degrees (checked only where there is chroma to see).
const TONE_ROUNDING = 0.1;
const HUE_ROUNDING = 2;
const toHex = (ch) => '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
const closestTone = (rgb, target, H, chroma) => {
  const plain = formatHex({ r: rgb[0], g: rgb[1], b: rgb[2] });
  const plainErr = Math.abs(tone(plain) - target);
  if (plainErr <= TONE_ROUNDING) return plain;
  const hueOff = (hex) => hueDistance(hexToOklch(hex)[2], H);
  const hueLimit = Math.max(HUE_ROUNDING, hueOff(plain));
  const hueOk = (hex) => chroma < 0.02 || hueOff(hex) <= hueLimit;
  const scaled = rgb.map((v) => clamp01(v) * 255);
  let best = plain;
  let bestErr = plainErr;
  for (let mask = 0; mask < 8; mask++) {
    const cand = toHex(scaled.map((v, i) => Math.min(255, (mask >> i) & 1 ? Math.ceil(v) : Math.floor(v))));
    const err = Math.abs(tone(cand) - target);
    if (err < bestErr - 1e-9 && hueOk(cand)) [best, bestErr] = [cand, err];
  }
  return best;
};

/** Smallest angle between two hues, in degrees. */
export const hueDistance = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};
