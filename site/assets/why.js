// "How it works": the live parts. The lightness trap, the chart you drag, the
// gamut plane of a seed, every text pair of the palette the page wears, and
// the checks, run again on a palette the reader bends.

import { boop, dataReady, placeHighlights } from './app.js';
import { expandRules, measurePair } from './checks.js';
import { composite, contrast, formatHex, fromLinear, hexToOklch, luminanceOfTone, oklchToLinear, solve, tone } from './math.js';

const root = document.documentElement;
const W = JSON.parse(document.getElementById('w-data').textContent);
const $ = (id) => document.getElementById(id);
let data = null;

/** A switch that only this page reads: presses it, slides its highlight, returns the value. */
const pick = (seg, onPick) =>
  seg.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    for (const b of seg.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
    placeHighlights();
    onPick(button.dataset.value);
  });

/** The count changed: a small boop, the same one the landing's verdicts use. */
const setCount = (el, value) => {
  if (el.textContent === String(value)) return;
  el.textContent = value;
  boop(el);
};

// --- step 2: the trap ----------------------------------------------------------------

const hslHex = (h, s, l) => {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return formatHex({ r: f(0), g: f(8), b: f(4) });
};

let space = 'hsl';
const renderTrap = () => {
  const v = +$('w-light').value;
  const hexes = W.hues.map((h) => (space === 'hsl' ? hslHex(h, 1, v / 100) : solve(v, 0.2, h).hex));
  const ratios = hexes.map((hex) => contrast('#ffffff', hex));
  [...$('w-trap').children].forEach((el, i) => {
    el.style.background = hexes[i];
    el.dataset.pass = String(ratios[i] >= 4.5);
    el.lastElementChild.textContent = ratios[i].toFixed(2);
  });
  setCount($('w-count'), ratios.filter((r) => r >= 4.5).length);
  $('w-light-label').textContent = space === 'hsl' ? `Lightness ${v}%` : `Tone ${v}`;
  const [lo, hi] = [Math.min(...ratios).toFixed(2), Math.max(...ratios).toFixed(2)];
  $('w-trap-note').textContent =
    space === 'hsl'
      ? `One HSL lightness, and white text runs from ${lo} to ${hi}:1. The hues turn readable one by one.`
      : `One tone, and white text stays between ${lo} and ${hi}:1. Every hue turns readable at once, just under tone 50.`;
};
$('w-light').addEventListener('input', renderTrap);
pick($('w-space'), (value) => {
  space = value;
  renderTrap();
});

// --- step 3: the chart you drag --------------------------------------------------------

const { chart: C } = W;
const gx = (g) => C.l + (g / 100) * (C.w - C.l - C.r);
const gy = (ratio) => C.t + (1 - Math.log(ratio) / Math.log(21)) * (C.h - C.t - C.b);
/** Where a dragged gap catches: the icon and the text thresholds. */
const DETENTS = [40, 51];
const VERDICTS = { pass: 'Text passes', warn: 'Icons only', fail: 'Fails' };
let liveVerdict = null;

const renderGap = () => {
  const g = +$('w-gap').value;
  const at = $('w-at');
  at.max = String(100 - g);
  const lo = Math.min(+at.value, 100 - g);
  const [worst, best] = W.gaps[g];

  // The pair itself, in the worn theme's hue: text at the low tone, background at the high one.
  const [, H] = W.themes[root.dataset.theme].primary;
  const bg = solve(lo + g, 0.03, H).hex;
  const fg = solve(lo, 0.14, H).hex;
  const ratio = contrast(fg, bg);
  const live = $('w-live');
  live.style.background = bg;
  live.style.color = fg;
  $('w-live-ratio').textContent = `${ratio.toFixed(2)}:1`;
  $('w-live-tones').textContent = `Text at tone ${lo}, background at ${lo + g}`;
  const verdict = ratio >= 4.5 ? 'pass' : ratio >= 3 ? 'warn' : 'fail';
  const badge = $('w-live-badge');
  badge.className = `badge ${verdict}`;
  badge.textContent = VERDICTS[verdict];
  if (liveVerdict && liveVerdict !== verdict) boop(badge);
  liveVerdict = verdict;

  const cursor = $('w-cursor');
  for (const k of ['x1', 'x2']) cursor.querySelector('line').setAttribute(k, gx(g));
  cursor.querySelector('.w-cursor-dot').setAttribute('cx', gx(g));
  cursor.querySelector('.w-cursor-dot').setAttribute('cy', gy(worst));
  $('w-at-dot').setAttribute('cx', gx(g));
  $('w-at-dot').setAttribute('cy', gy(Math.max(1, ratio)));
  const enough = worst >= 4.5 ? 'enough for text' : worst >= 3 ? 'enough for icons' : 'not enough for either';
  $('w-readout').textContent =
    g === 0
      ? 'A gap of 0 tones is the same lightness twice: 1:1, whatever the hues.'
      : `A gap of ${g} tones gives at least ${worst.toFixed(2)}:1 and at most ${best.toFixed(2)}:1, ${enough}.`;
};

// Drag or tap the chart itself to pick a gap.
const chart = document.querySelector('.w-chart');
const gapAt = (e) => {
  const box = chart.getBoundingClientRect();
  const raw = ((((e.clientX - box.left) / box.width) * C.w - C.l) / (C.w - C.l - C.r)) * 100;
  const caught = DETENTS.find((d) => Math.abs(raw - d) <= 1.5);
  return caught ?? Math.max(0, Math.min(100, Math.round(raw)));
};
const dragGap = (e) => {
  const g = gapAt(e);
  if (+$('w-gap').value === g) return;
  $('w-gap').value = String(g);
  renderGap();
};
chart.addEventListener('pointerdown', (e) => {
  chart.setPointerCapture(e.pointerId);
  dragGap(e);
});
chart.addEventListener('pointermove', (e) => {
  if (chart.hasPointerCapture(e.pointerId)) dragGap(e);
});
$('w-gap').addEventListener('input', renderGap);
$('w-at').addEventListener('input', renderGap);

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
// Each hue's field is built once, and only while the plane is near the screen,
// so a palette switch elsewhere on the page never waits for it.
const fields = new Map();
let planeNear = false;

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
      const at = (y * TEXTURE + x) * 4;
      img.data[at] = inside[0];
      img.data[at + 1] = inside[1];
      img.data[at + 2] = inside[2];
      img.data[at + 3] = 255;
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
  plane.cMax = Math.min(0.37, Math.max(0.06, C0 * 2));
  if (planeNear && planeHue !== `${plane.cMax} ${H}`) {
    planeHue = `${plane.cMax} ${H}`;
    if (!fields.has(planeHue)) fields.set(planeHue, buildField(H));
    field = fields.get(planeHue);
    paintPlane();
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
new IntersectionObserver(
  ([entry]) => {
    planeNear = entry.isIntersecting;
    if (planeNear) renderPlane();
  },
  { rootMargin: '50% 0px' },
).observe($('w-canvas'));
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

let pairs = [];
let pairPick = 0;
let pairGeometry = null;

const showPair = (i) => {
  if (!pairs.length) return;
  pairPick = Math.max(0, Math.min(pairs.length - 1, i));
  const p = pairs[pairPick];
  const gap = Math.abs(p.fgT - p.bgT);
  $('w-pair-detail').innerHTML = `<span class="w-pair-sample" style="background:${p.bgHex};color:${p.fgHex}">Aa</span><span><span><code>${p.fg}</code> on <code>${p.bg}</code></span><b>${gap.toFixed(1)} tones apart · ${p.ratio.toFixed(2)}:1</b></span>`;
  const { x, width } = pairGeometry(pairPick);
  const mark = $('w-pairs').querySelector('.w-pair-pick');
  mark.setAttribute('x', x - 3);
  mark.setAttribute('width', width + 6);
};

const renderPairs = () => {
  const tokens = data && data.detail[paletteId()];
  if (!tokens) return;
  pairs = W.textPairs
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
  pairGeometry = (i) => ({ x: pad.l + i * col + Math.min(1, col * 0.12), width: Math.max(1, col - 2 * Math.min(1, col * 0.12)) });
  svg.append(el('rect', { class: 'w-pair-pick', y: 2, height: h - 4, rx: 6 }));
  pairs.forEach((p, i) => {
    const gap = Math.abs(p.fgT - p.bgT);
    const { x, width } = pairGeometry(i);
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
  svg.setAttribute('aria-label', `${pairs.length} text pairs by how many tones apart they sit, closest first.`);
  box.replaceChildren(svg);
  box.pad = pad;
  box.col = col;
  showPair(pairPick);
};

// Scrub the bars: the nearest one is picked and shown in its own colors above them.
const pairsBox = $('w-pairs');
const pairAt = (e) => {
  const rect = pairsBox.getBoundingClientRect();
  const x = e.clientX - rect.left - parseFloat(getComputedStyle(pairsBox).paddingLeft);
  return Math.floor((x - pairsBox.pad.l) / pairsBox.col);
};
pairsBox.addEventListener('pointerdown', (e) => {
  pairsBox.setPointerCapture(e.pointerId);
  showPair(pairAt(e));
});
pairsBox.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' || pairsBox.hasPointerCapture(e.pointerId)) showPair(pairAt(e));
});
pairsBox.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[e.key];
  if (step === undefined) return;
  e.preventDefault();
  showPair(Number.isFinite(step) ? pairPick + step : step < 0 ? 0 : pairs.length - 1);
});

// --- step 6: try to break it ---------------------------------------------------------

let breakRole = 'fg.secondary';
let breakMoved = false;

const renderBreak = () => {
  const tokens = data && data.detail[paletteId()];
  if (!tokens) return;
  const original = tokens[breakRole][0];
  const was = Math.round(tone(original.slice(0, 7)));
  const input = $('w-break-tone');
  if (!breakMoved) input.value = String(was);
  const t = +input.value;
  const [, chroma, hue] = hexToOklch(original.slice(0, 7));
  const palette = Object.fromEntries(Object.entries(tokens).map(([role, [hex]]) => [role, { hex }]));
  if (t !== was) palette[breakRole] = { hex: solve(t, chroma, hue).hex + original.slice(7) };
  const fails = expandRules(data.pairing)
    .map((pair) => measurePair(palette, pair, data.pairing))
    .filter((m) => m && !m.pass)
    .sort((a, b) => a.ratio / a.min - b.ratio / b.min);

  $('w-break-label').textContent = t === was ? `Tone ${t}` : `Tone ${t}, was ${was}`;
  setCount($('w-break-count'), fails.length);
  $('w-break-verdict').textContent = fails.length ? "failing. This palette doesn't ship." : 'failing. This palette ships.';
  $('w-break-reset').hidden = t === was;
  const shown = fails.slice(0, 4).map(
    (m) => `<li><span class="w-pair-sample" style="background:${m.bgHex};color:${m.fgHex}">Aa</span><span><code>${m.fg}</code> on <code>${m.bg}</code></span><b>${m.ratio.toFixed(2)}:1</b></li>`,
  );
  if (fails.length > 4) shown.push(`<li class="w-more">and ${fails.length - 4} more</li>`);
  $('w-break-fails').innerHTML = shown.join('');
};

$('w-break-tone').addEventListener('input', () => {
  breakMoved = true;
  renderBreak();
});
$('w-break-reset').addEventListener('click', () => {
  breakMoved = false;
  renderBreak();
});
pick($('w-break-role'), (role) => {
  breakRole = role;
  breakMoved = false;
  renderBreak();
});


// --- wiring ------------------------------------------------------------------------

const renderPalette = () => {
  renderGap();
  renderPlane();
  renderPairs();
  breakMoved = false;
  renderBreak();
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

renderTrap();
renderGap();
renderPlane();
placeHighlights();
