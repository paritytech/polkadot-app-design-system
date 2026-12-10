// The landing page's live parts: tone ladders and seeds for the chosen theme,
// measured ratios, and the contrast lab.

import { boop, dataReady, placeHighlights } from './app.js';
import { contrast, solve } from './math.js';

const root = document.documentElement;
const seeds = JSON.parse(document.getElementById('l-seeds').textContent);
const $ = (id) => document.getElementById(id);
let data = null;

const ink = (hex) => (contrast(hex, '#ffffff') >= contrast(hex, '#000000') ? '#ffffff' : '#000000');
const position = (t) => `${((t / 10 + 0.5) / 11) * 100}%`;

const paintLadder = (el, C, H) => {
  for (const [i, cell] of [...el.children].entries()) {
    const { hex } = solve(i * 10, C, H);
    cell.style.background = hex;
    cell.style.color = ink(hex);
  }
};

// --- the chosen theme ----------------------------------------------------------

// The page and its text, pinned on the hero ladder at their tones. A theme
// leaves them where they are; a mode moves them to the table's other column.
const pinAt = (el, t) => {
  const at = parseFloat(position(t));
  el.style.transform = `translateX(${at}%)`;
  el.dataset.edge = at < 14 ? 'start' : at > 86 ? 'end' : '';
};
const placePins = (tokens) => {
  const pins = $('l-hero-pins');
  const [bg, fg] = ['bg.surface.main', 'fg.primary'].map((role) => tokens[role]);
  for (const el of pins.querySelectorAll('[data-pin]')) pinAt(el, tokens[el.dataset.pin][1]);
  const [lo, hi] = [bg[1], fg[1]].sort((a, b) => a - b).map((t) => parseFloat(position(t)));
  pins.querySelector('.l-pin-span').style.clipPath = `inset(0 ${100 - hi}% 0 ${lo}%)`;
  const gap = pins.querySelector('.l-pin-gap');
  pinAt(gap, (bg[1] + fg[1]) / 2);
  gap.dataset.edge = '';
  gap.firstElementChild.textContent = `${Math.round(Math.abs(fg[1] - bg[1]))} tones · ${contrast(fg[0].slice(0, 7), bg[0].slice(0, 7)).toFixed(1)}:1`;
  // The first placement lands still; after it, mode switches glide.
  if (!pins.classList.contains('placed')) requestAnimationFrame(() => pins.classList.add('placed'));
};

const renderTheme = () => {
  const { theme, mode, contrast: level, accent } = root.dataset;
  const t = seeds.themes[theme];
  paintLadder($('l-hero-ladder'), t.primary[0], t.primary[1]);
  $('l-hero-caption').textContent = `${t.name}'s primary seed from tone 0 to 100, with the page and its text pinned at their tones. Switch the mode.`;

  // A seed that changed lands with a little squash, one after another.
  const hexes = { neutral: t.neutral[2], primary: t.primary[2], accent: seeds.accents[accent].seed[2] };
  let landed = 0;
  for (const el of document.querySelectorAll('[data-seed]')) {
    const hex = hexes[el.dataset.seed];
    if (el.dataset.hex === hex) continue;
    const first = !el.dataset.hex;
    el.dataset.hex = hex;
    el.style.background = hex;
    if (!first) setTimeout(() => boop(el, { scale: [1, 1.18, 0.96, 1] }, 420), 50 * landed++);
  }

  const tokens = data?.detail[`${theme}-${mode}-${level}-${accent}`];
  if (!tokens) return;
  placePins(tokens);
  for (const el of document.querySelectorAll('[data-tone]')) el.textContent = `tone ${Math.round(tokens[el.dataset.tone][1])}`;
  for (const el of document.querySelectorAll('[data-ratio]')) {
    const [fg, bg] = el.dataset.ratio.split('|');
    el.textContent = `${contrast(tokens[fg][0].slice(0, 7), tokens[bg][0].slice(0, 7)).toFixed(2)}:1`;
  }
};

// --- the contrast lab ------------------------------------------------------------

const LAB = { bg: 0.035, fg: 0.16 };
let gap = 51;
let verdict = null;
/** The lowest ratio the reader has found at this gap: the dare's scoreboard. */
let lowest = Infinity;

const renderLab = () => {
  const hue = +$('l-hue').value;
  const bgInput = $('l-bg');
  bgInput.min = gap;
  const bgTone = Math.max(gap, +bgInput.value);
  const fgTone = bgTone - gap;
  const bg = solve(bgTone, LAB.bg, hue).hex;
  const fg = solve(fgTone, LAB.fg, hue).hex;
  const ratio = contrast(fg, bg);

  const sample = $('l-lab-sample');
  sample.style.background = bg;
  sample.style.color = fg;
  $('l-hue').style.setProperty('--thumb', fg);
  $('l-lab-ratio').textContent = `${ratio.toFixed(2)}:1`;
  const [cls, text] = ratio >= 4.5 ? ['pass', 'Text passes'] : ratio >= 3 ? ['warn', 'Icons only'] : ['fail', 'Fails'];
  const badge = $('l-lab-badge');
  badge.className = `badge ${cls}`;
  badge.textContent = text;
  // The verdict boops when it flips, not on every step of the slider.
  if (verdict && verdict !== cls) boop(badge);
  verdict = cls;
  if (ratio < lowest) {
    lowest = ratio;
    $('l-lab-low').textContent = `Lowest you've found at a ${gap}-tone gap: ${lowest.toFixed(2)}:1${lowest >= 4.5 ? ', still readable.' : '.'}`;
  }
  $('l-lab-tones').textContent = `Text at tone ${fgTone}, background at ${bgTone}`;

  const ladder = $('l-lab-ladder');
  paintLadder(ladder, LAB.fg, hue);
  ladder.style.setProperty('--fg-at', position(fgTone));
  ladder.style.setProperty('--bg-at', position(bgTone));
};

const hueTrack = () => {
  const stops = Array.from({ length: 13 }, (_, i) => solve(65, LAB.fg, i * 30).hex);
  $('l-hue').style.setProperty('--track', `linear-gradient(90deg, ${stops.join(', ')})`);
};

$('l-hue').addEventListener('input', renderLab);
$('l-bg').addEventListener('input', renderLab);
$('l-gap').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  gap = +button.dataset.value;
  lowest = Infinity;
  for (const b of $('l-gap').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
  placeHighlights();
  renderLab();
});

// The one easter egg: the zero shakes its head when poked. Nothing fails.
$('l-zero').addEventListener('click', (e) => boop(e.currentTarget, { rotate: ['0deg', '-9deg', '7deg', '-4deg', '0deg'] }, 520));

document.addEventListener('palettechange', renderTheme);
dataReady.then((d) => {
  data = d;
  renderTheme();
});

hueTrack();
renderLab();
renderTheme();
placeHighlights();
