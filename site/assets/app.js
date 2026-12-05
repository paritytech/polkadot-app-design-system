// Controls, URL state, and the pages that render from data (tokens, matrix).

import { contrast, composite, apca, parseHex } from './math.js';
import { matrixHtml, tokensTable, unavailable } from './render.js';

const KEYS = ['theme', 'mode', 'contrast', 'accent', 'palette', 'view', 'media'];
// The palette the page itself wears; the shell sets it before the first paint.
const WORN = ['theme', 'mode', 'accent'];
const PREFS_KEY = 'polkadot-app-colors';
const page = location.pathname.split('/').pop() || 'index.html';
const root = document.documentElement;
const DEFAULTS = {
  theme: 'berlin',
  mode: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  contrast: 'standard',
  accent: 'blue',
  palette: ['mockups.html', 'edges.html'].includes(page) ? 'compare' : 'generated',
  view: 'single',
  media: 'snow',
};

const params = new URLSearchParams(location.search);
const state = Object.fromEntries(KEYS.map((k) => [k, WORN.includes(k) ? root.dataset[k] : (params.get(k) ?? DEFAULTS[k])]));
// A control a page does not offer must not filter what it shows.
const offered = new Set([...document.querySelectorAll('[data-control]')].map((c) => c.dataset.control));
for (const k of KEYS) if (!offered.has(k) && !WORN.includes(k)) state[k] = DEFAULTS[k];
if (!offered.has('palette')) state.palette = 'generated';

const remember = () => {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(Object.fromEntries(WORN.map((k) => [k, state[k]]))));
  } catch {
    // Private windows and blocked storage: the choice just isn't kept.
  }
};

let data = null;
export const dataReady = fetch('data/site.json')
  .then((r) => r.json())
  .then((d) => (data = d));

const todayKey = (theme, mode) => `${theme}-${mode}`;

const apply = () => {
  document.body.dataset.show = state.palette;
  document.body.dataset.view = state.view;

  for (const el of document.querySelectorAll('[data-follow]')) {
    const follow = el.dataset.follow.split(' ');
    for (const k of ['theme', 'mode', 'contrast', 'accent']) if (follow.includes(k)) el.dataset[k] = state[k];
    if (el.dataset.palette === 'today' && data) el.dataset.missing = String(!data.today[todayKey(el.dataset.theme, el.dataset.mode)]);
  }
  for (const el of document.querySelectorAll('.m-viewer-img, .m-media-msg')) el.style.backgroundImage = `url(assets/media/${state.media}.svg)`;

  for (const control of document.querySelectorAll('[data-control]'))
    for (const b of control.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.value === state[control.dataset.control]));

  const q = new URLSearchParams();
  for (const k of KEYS) if (offered.has(k) && state[k] !== DEFAULTS[k]) q.set(k, state[k]);
  history.replaceState(null, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`);

  if (data) {
    renderTokens();
    renderMatrix();
  }
  placeHighlights();
  paintChrome();
  document.dispatchEvent(new CustomEvent('palettechange'));
};

/** The status bar and browser chrome take the page's own background, in whatever palette it wears. */
const paintChrome = () => {
  const color = getComputedStyle(root).getPropertyValue('--bg-surface-main').trim();
  if (!color) return;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.removeAttribute('media');
    meta.content = color;
  }
};

// --- switches and whimsy -------------------------------------------------------

/** Moves each switch's one highlight under its pressed option. */
export const placeHighlights = () => {
  for (const seg of document.querySelectorAll('.seg')) {
    const on = seg.querySelector('[aria-pressed="true"]');
    const hl = seg.querySelector('.seg-hl');
    if (!hl) continue;
    hl.hidden = !on;
    if (!on) continue;
    // The highlight covers the whole switch and is clipped to the pressed option,
    // so moving it animates clip-path alone and never lays anything out.
    const [w, h] = [seg.scrollWidth, seg.scrollHeight];
    hl.style.width = `${w}px`;
    hl.style.height = `${h}px`;
    const right = w - on.offsetLeft - on.offsetWidth;
    const bottom = h - on.offsetTop - on.offsetHeight;
    hl.firstElementChild.style.clipPath = `inset(${on.offsetTop}px ${right}px ${bottom}px ${on.offsetLeft}px round 999px)`;
    seg.classList.add('placed');
    // A switch that scrolls sideways keeps its choice in view.
    if (seg.scrollWidth > seg.clientWidth) seg.scrollLeft = on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2;
  }
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** A short spring burst on something the user just changed. A new boop replaces a running one. */
export const boop = (el, keyframes = { scale: [1, 1.14, 1] }, duration = 340) => {
  if (calm.matches || !el) return;
  el.boop?.cancel();
  el.boop = el.animate(keyframes, { duration, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
};

// The brand's wheel turns a notch per theme change (see .brand-dot in site.css).
let turns = 0;
const turnWheel = () => {
  turns += 1;
  document.querySelector('.brand-dot').style.rotate = `${turns * 90}deg`;
};

// Controls marked data-reveal recolor the page with a circle that grows from
// the press. A new press skips a running reveal, and clicks pass through it.
// With reduced motion the new palette fades in instead (site.css).
const reveal = (button, e, update) => {
  if (!document.startViewTransition) return update();
  if (calm.matches) return document.startViewTransition(update);
  const box = button.getBoundingClientRect();
  const x = e.detail ? e.clientX : box.left + box.width / 2;
  const y = e.detail ? e.clientY : box.top + box.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(update);
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 400, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {});
};

document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-control] button');
  if (!button) return;
  const control = button.closest('[data-control]');
  const key = control.dataset.control;
  if (state[key] === button.dataset.value) return;
  state[key] = button.dataset.value;
  if (WORN.includes(key)) remember();
  if (key === 'theme') turnWheel();
  if (control.hasAttribute('data-reveal')) reveal(button, e, apply);
  else apply();
});

// The header is clear at the top and turns into a material once the page scrolls.
const header = document.querySelector('.site-header');
const onScroll = () => header.toggleAttribute('data-scrolled', scrollY > 4);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// --- data pages -----------------------------------------------------------------

const math = { contrast, composite, apca, parseHex };

/** The palette the controls select: { name -> [hex, tone, derivation?] }, or null. */
const selected = () => {
  if (state.palette === 'today') return data.today[todayKey(state.theme, state.mode)]?.tokens ?? null;
  return data.detail[`${state.theme}-${state.mode}-${state.contrast}-${state.accent}`] ?? null;
};

function renderTokens() {
  const host = document.getElementById('tokens-table');
  if (!host) return;
  const tokens = selected();
  host.innerHTML = tokens ? tokensTable({ uses: data.uses, tokens, today: state.palette === 'today' }) : unavailable(state.mode);
}

function renderMatrix() {
  const host = document.getElementById('matrix');
  if (!host) return;
  const tokens = selected();
  host.innerHTML = tokens ? matrixHtml({ pairing: data.pairing, tokens, math }) : unavailable(state.mode);
}

apply();
dataReady.then(apply);
addEventListener('resize', placeHighlights);
document.fonts?.ready.then(placeHighlights);
// Highlights slide only once they are in place, so nothing flies in from a corner.
requestAnimationFrame(() => document.body.classList.add('ready'));
