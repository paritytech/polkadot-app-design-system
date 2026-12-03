// The landing page's live parts: tone ladders and seeds for the chosen theme,
// measured ratios, the contrast lab, and the sliding highlight of each switch.

import { dataReady } from './app.js';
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

const seedDot = (label, hex) => `<span class="l-seed"><i style="background:${hex}"></i>${label}</span>`;

const renderTheme = () => {
  const { theme, mode, contrast: level, accent } = root.dataset;
  const t = seeds.themes[theme];
  paintLadder($('l-hero-ladder'), t.primary[0], t.primary[1]);
  $('l-hero-caption').textContent = `${t.name}'s primary seed, from tone 0 to 100.`;
  $('l-seeds-view').innerHTML =
    seedDot('Neutral', t.neutral[2]) + seedDot('Primary', t.primary[2]) + seedDot('Accent', seeds.accents[accent].seed[2]);

  const tokens = data?.detail[`${theme}-${mode}-${level}-${accent}`];
  if (!tokens) return;
  for (const el of document.querySelectorAll('[data-tone]')) el.textContent = `tone ${Math.round(tokens[el.dataset.tone][1])}`;
  for (const el of document.querySelectorAll('[data-ratio]')) {
    const [fg, bg] = el.dataset.ratio.split('|');
    el.textContent = `${contrast(tokens[fg][0].slice(0, 7), tokens[bg][0].slice(0, 7)).toFixed(2)}:1`;
  }
};

// --- the contrast lab ------------------------------------------------------------

const LAB = { bg: 0.035, fg: 0.16 };
let gap = 51;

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
  $('l-lab-ratio').textContent = `${ratio.toFixed(2)}:1`;
  const badge = $('l-lab-badge');
  const [cls, text] = ratio >= 4.5 ? ['pass', 'Text passes'] : ratio >= 3 ? ['warn', 'Icons only'] : ['fail', 'Fails'];
  badge.className = `badge ${cls}`;
  badge.textContent = text;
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
  for (const b of $('l-gap').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
  placeHighlights();
  renderLab();
});

// --- switches: one highlight that slides to the chosen option ---------------------

const placeHighlights = () => {
  for (const seg of document.querySelectorAll('.l-seg')) {
    const on = seg.querySelector('[aria-pressed="true"]');
    const hl = seg.querySelector('.l-seg-hl');
    if (!on || !hl) continue;
    hl.style.width = `${on.offsetWidth}px`;
    hl.style.height = `${on.offsetHeight}px`;
    hl.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
  }
};

const update = () => {
  renderTheme();
  placeHighlights();
};

document.addEventListener('palettechange', update);
addEventListener('resize', placeHighlights);
document.fonts?.ready.then(placeHighlights);
dataReady.then((d) => {
  data = d;
  renderTheme();
});

hueTrack();
renderLab();
update();
// Only slide once the first position is set, so nothing animates in from the corner.
requestAnimationFrame(() => document.body.classList.add('l-ready'));
