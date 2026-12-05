// "How it works": the live parts. The gap slider, the gamut plane of a seed,
// and every text pair of the palette the page wears.

import { dataReady, placeHighlights } from './app.js';
import { composite, contrast, fromLinear, hexToOklch, luminanceOfTone, oklchToLinear, tone } from './math.js';

const root = document.documentElement;
const W = JSON.parse(document.getElementById('w-data').textContent);
const $ = (id) => document.getElementById(id);
let data = null;

// --- step 3: the gap slider ---------------------------------------------------------

const { chart: C } = W;
const gx = (g) => C.l + (g / 100) * (C.w - C.l - C.r);
const gy = (ratio) => C.t + (1 - Math.log(ratio) / Math.log(21)) * (C.h - C.t - C.b);

const renderGap = () => {
  const g = +$('w-gap').value;
  const [worst, best] = W.gaps[g];
  const cursor = $('w-cursor');
  cursor.querySelector('line').setAttribute('x1', gx(g));
  cursor.querySelector('line').setAttribute('x2', gx(g));
  const dot = cursor.querySelector('circle');
  dot.setAttribute('cx', gx(g));
  dot.setAttribute('cy', gy(worst));
  const verdict = worst >= 4.5 ? 'enough for text' : worst >= 3 ? 'enough for icons' : 'not enough for either';
  $('w-readout').textContent =
    g === 0
      ? 'A gap of 0 tones is the same lightness twice: 1:1, whatever the hues.'
      : `A gap of ${g} tones gives at least ${worst.toFixed(2)}:1 and at most ${best.toFixed(2)}:1. The worst case is ${verdict}.`;
};

// --- step 4: the gamut plane -------------------------------------------------------

/** How much chroma the plane shows: enough to hold the seed with room to spare. */
const plane = { cMax: 0.32 };
let seedKey = 'primary';

/** The seed's [C, H, hex] in the palette worn. */
const seedOf = (key) => {
  const { theme, accent } = root.dataset;
  if (key === 'primary' || key === 'neutral') return W.themes[theme][key];
  if (key === 'accent') return W.accents[accent];
  return W.status[key];
};

/** The color of tone `t` and chroma `c` at hue `h`, or null when sRGB can't show it. */
const colorAt = (t, c, h) => {
  const Y = luminanceOfTone(t);
  let lo = 0;
  let hi = 1;
  let rgb = null;
  for (let i = 0; i < 22; i++) {
    const L = (lo + hi) / 2;
    rgb = oklchToLinear(L, c, h);
    const y = 0.2126729 * rgb[0] + 0.7151522 * rgb[1] + 0.072175 * rgb[2];
    if (y < Y) lo = L;
    else hi = L;
  }
  return rgb.every((v) => v >= -1e-5 && v <= 1 + 1e-5) ? rgb.map((v) => Math.round(fromLinear(Math.min(1, Math.max(0, v))) * 255)) : null;
};

/** The most chroma sRGB can show at tone `t` and hue `h`. */
const maxChromaAt = (t, h) => {
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 16; i++) {
    const c = (lo + hi) / 2;
    if (colorAt(t, c, h)) lo = c;
    else hi = c;
  }
  return lo;
};

// The colors change smoothly, so a small texture scaled up with smoothing holds
// them; the gamut's edge is drawn as a path at the canvas's own resolution.
const TEXTURE = 128;
let field = null;

const buildField = (h) => {
  const edge = Array.from({ length: 401 }, (_, i) => maxChromaAt(i / 4, h));
  const texture = new OffscreenCanvas(TEXTURE, TEXTURE);
  const img = texture.getContext('2d').createImageData(TEXTURE, TEXTURE);
  for (let y = 0; y < TEXTURE; y++) {
    const t = 100 - ((y + 0.5) / TEXTURE) * 100;
    // Past the edge, the last color inside it, so smoothing never bleeds in blank.
    let inside = colorAt(t, 0, h);
    for (let x = 0; x < TEXTURE; x++) {
      inside = colorAt(t, ((x + 0.5) / TEXTURE) * plane.cMax, h) ?? inside;
      img.data.set([...inside, 255], (y * TEXTURE + x) * 4);
    }
  }
  texture.getContext('2d').putImageData(img, 0, 0);
  return { edge, texture };
};

const paintPlane = () => {
  const canvas = $('w-canvas');
  const box = canvas.getBoundingClientRect();
  const scale = devicePixelRatio || 1;
  canvas.width = Math.round(box.width * scale);
  canvas.height = Math.round(box.height * scale);
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  if (!field || !w) return;
  ctx.save();
  ctx.beginPath();
  // Down the gray axis, then back up along the edge from tone 0 to tone 100.
  ctx.moveTo(0, 0);
  ctx.lineTo(0, h);
  field.edge.forEach((c, i) => ctx.lineTo(Math.min(1, c / plane.cMax) * w, (1 - i / 400) * h));
  ctx.closePath();
  ctx.clip();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(field.texture, 0, 0, w, h);
  ctx.restore();
};

const placeDot = (cls, t, c, hex, label) => {
  const el = document.createElement('span');
  el.className = cls;
  el.style.left = `${Math.min(1, c / plane.cMax) * 100}%`;
  el.style.top = `${100 - t}%`;
  el.style.background = hex;
  if (label) el.title = label;
  return el;
};

// The roles leave the seed for their tones, nearest first: the step the
// paragraph beside the plane describes. Played when the plane first comes into
// view and on each seed picked; a palette switch just moves them.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let planeSeen = false;
let emanatePending = true;

const emanate = () => {
  const dots = $('w-dots');
  const roles = [...dots.querySelectorAll('.w-role-dot')];
  if (!roles.length) return;
  emanatePending = false;
  dots.classList.remove('waiting');
  const seed = dots.querySelector('.w-seed-dot').getBoundingClientRect();
  const centre = (r) => [r.x + r.width / 2, r.y + r.height / 2];
  const [sx, sy] = centre(seed);
  roles
    .map((el) => {
      const [x, y] = centre(el.getBoundingClientRect());
      return { el, dx: sx - x, dy: sy - y };
    })
    .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
    .forEach(({ el, dx, dy }, i, all) => {
      const keyframes = calm.matches
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ transform: `translate(${dx}px, ${dy}px) scale(0.6)`, opacity: 0 }, { transform: 'none', opacity: 1 }];
      el.animate(keyframes, {
        duration: calm.matches ? 200 : 460,
        delay: calm.matches ? 0 : Math.round(260 * (i / all.length) ** 0.7),
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        fill: 'backwards',
      });
    });
};

let planeHue = null;
const renderPlane = (fromSeed = false) => {
  const [C0, H, seedHex] = seedOf(seedKey);
  if (planeHue !== `${seedKey}${H}`) {
    plane.cMax = Math.min(0.37, Math.max(0.06, C0 * 2));
    field = buildField(H);
    paintPlane();
    planeHue = `${seedKey}${H}`;
  }
  const dots = $('w-dots');
  dots.replaceChildren(placeDot('w-seed-dot', tone(seedHex), C0, seedHex, 'The seed'));
  const tokens = data && data.detail[paletteId()];
  const roles = W.roles[seedKey] ?? [];
  if (tokens) for (const name of roles) {
    const hex = tokens[name]?.[0].slice(0, 7);
    if (!hex) continue;
    const [, c] = hexToOklch(hex);
    dots.append(placeDot('w-role-dot', tone(hex), c, hex, name));
  }
  const word = seedKey[0].toUpperCase() + seedKey.slice(1);
  $('w-plane-caption').textContent = `Every color sRGB can show at the ${word.toLowerCase()} seed's hue: tone up, chroma right. The ringed dot is the seed; the ${roles.length} small ones are the roles made from it, each at its exact tone.`;
  if (planeSeen && (fromSeed || emanatePending)) emanate();
};

$('w-seed').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  seedKey = button.dataset.value;
  for (const b of $('w-seed').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
  placeHighlights();
  renderPlane(true);
});

new ResizeObserver(paintPlane).observe($('w-canvas'));
$('w-dots').classList.add('waiting');
new IntersectionObserver(
  ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    planeSeen = true;
    emanate();
  },
  { threshold: 0.4 },
).observe($('w-dots'));

// --- step 5: every text pair ---------------------------------------------------------

const paletteId = () => {
  const { theme, mode, contrast: level, accent } = root.dataset;
  return `${theme}-${mode}-${level}-${accent}`;
};

const SVG = 'http://www.w3.org/2000/svg';
const el = (name, attrs) => {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
};

const renderPairs = () => {
  const tokens = data && data.detail[paletteId()];
  if (!tokens) return;
  const pairs = W.textPairs
    .filter(([bg, fg]) => tokens[bg] && tokens[fg])
    .map(([bg, fg]) => {
      const bgHex = tokens[bg][0].slice(0, 7);
      const fgHex = tokens[fg][0].length > 7 ? composite(tokens[fg][0], bgHex) : tokens[fg][0];
      return { bg, fg, bgHex, fgHex, bgT: tone(bgHex), fgT: tone(fgHex), ratio: contrast(fgHex, bgHex) };
    })
    .sort((a, b) => Math.abs(a.fgT - a.bgT) - Math.abs(b.fgT - b.bgT));

  // Drawn at the box's own size, so the labels stay the size of the page's text.
  const box = $('w-pairs');
  const w = box.clientWidth - 2 * parseFloat(getComputedStyle(box).paddingLeft);
  const h = box.clientHeight - 2 * parseFloat(getComputedStyle(box).paddingTop);
  const pad = { l: 34, r: 4, t: 8, b: 8 };
  const col = (w - pad.l - pad.r) / pairs.length;
  const y = (g) => pad.t + (1 - g / 100) * (h - pad.t - pad.b);
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'w-pairs-chart', role: 'img' });
  for (const g of [0, 100]) {
    svg.append(el('line', { class: 'w-grid', x1: pad.l, x2: w - pad.r, y1: y(g), y2: y(g) }));
    const label = el('text', { class: 'w-tick', x: pad.l - 8, y: y(g) + 4, 'text-anchor': 'end' });
    label.textContent = g;
    svg.append(label);
  }
  pairs.forEach((p, i) => {
    const gap = Math.abs(p.fgT - p.bgT);
    const x = pad.l + i * col + Math.min(1, col * 0.12);
    const width = Math.max(1, col - 2 * Math.min(1, col * 0.12));
    const g = el('g', {});
    const title = el('title', {});
    title.textContent = `${p.fg} on ${p.bg}: ${gap.toFixed(1)} tones apart, ${p.ratio.toFixed(2)}:1`;
    g.append(title);
    g.append(el('rect', { class: 'w-pair-bar', x, width, y: y(gap), height: y(0) - y(gap), rx: Math.min(4, width / 2), fill: p.bgHex }));
    g.append(el('rect', { x, width, y: y(gap), height: Math.min(8, y(0) - y(gap)), rx: Math.min(4, width / 2), fill: p.fgHex }));
    svg.append(g);
  });
  svg.append(el('line', { class: 'w-threshold', x1: pad.l, x2: w - pad.r, y1: y(51), y2: y(51) }));
  const label = el('text', { class: 'w-threshold-label', x: pad.l - 8, y: y(51) + 4, 'text-anchor': 'end' });
  label.textContent = '51';
  svg.append(label);
  const closest = pairs[0];
  const lowest = pairs.reduce((a, b) => (b.ratio < a.ratio ? b : a));
  svg.setAttribute('aria-label', `${pairs.length} text pairs by how many tones apart they sit, closest first.`);
  box.replaceChildren(svg);
  $('w-pairs-summary').textContent = `All ${pairs.length} text pairs in the palette this page wears, each drawn in its own colors, as tall as the tones between text and background. The dashed line is 51 tones, 4.5:1 wherever a pair sits. The closest pair is ${Math.abs(closest.fgT - closest.bgT).toFixed(1)} tones apart. The lowest contrast of them all is ${lowest.ratio.toFixed(2)}:1, and text needs 4.5.`;
};

// --- wiring ------------------------------------------------------------------------

const renderPalette = () => {
  renderPlane();
  renderPairs();
};

$('w-gap').addEventListener('input', renderGap);
let width = 0;
new ResizeObserver(([entry]) => {
  if (entry.contentRect.width === width) return;
  width = entry.contentRect.width;
  renderPairs();
}).observe($('w-pairs'));
document.addEventListener('palettechange', renderPalette);
dataReady.then((d) => {
  data = d;
  renderPalette();
});

renderGap();
renderPlane();
placeHighlights();
