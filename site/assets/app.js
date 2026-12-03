// Controls, URL state, and the pages that render from data (tokens, matrix).

import { contrast, composite, apca, parseHex } from './math.js';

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
  document.dispatchEvent(new CustomEvent('palettechange'));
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
    hl.style.width = `${on.offsetWidth}px`;
    hl.style.height = `${on.offsetHeight}px`;
    hl.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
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
const reveal = (button, e, update) => {
  if (!document.startViewTransition || calm.matches) return update();
  const box = button.getBoundingClientRect();
  const x = e.detail ? e.clientX : box.left + box.width / 2;
  const y = e.detail ? e.clientY : box.top + box.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(update);
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::view-transition-new(root)' },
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

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const swatch = (hex) => `<span class="swatch" style="--c:${hex}"></span>`;

/** The palette the controls select: { name -> [hex, tone, derivation?] }, or null. */
const selected = () => {
  if (state.palette === 'today') return data.today[todayKey(state.theme, state.mode)]?.tokens ?? null;
  return data.detail[`${state.theme}-${state.mode}-${state.contrast}-${state.accent}`] ?? null;
};

const unavailable = () =>
  `<p style="padding:16px">Today's palette has no ${esc(state.mode)} version of this theme. Switch to "Generated" to see the one the system produces.</p>`;

function renderTokens() {
  const host = document.getElementById('tokens-table');
  if (!host) return;
  const tokens = selected();
  if (!tokens) {
    host.innerHTML = unavailable();
    return;
  }
  const today = state.palette === 'today';
  const rows = Object.keys(data.uses)
    .map((name) => {
      const t = tokens[name];
      if (!t) return `<tr><td></td><td><code>${name}</code></td><td colspan="3"><span class="badge na">new role</span> <span class="muted">${esc(data.uses[name])}</span></td></tr>`;
      return `<tr><td>${swatch(t[0])}</td><td><code>${name}</code></td><td class="mono">${t[0]}</td><td class="ratio">${t[1] ?? '—'}</td><td>${today ? '' : `${esc(t[2])} `}<span class="muted">${esc(data.uses[name])}</span></td></tr>`;
    })
    .join('');
  host.innerHTML = `<table class="data"><thead><tr><th></th><th>Role</th><th>Hex</th><th>Tone</th><th>${today ? 'Use' : 'Derivation and use'}</th></tr></thead><tbody>${rows}</tbody></table>`;
}

const expand = (pairing) =>
  pairing.rules.map((rule) => {
    const pairs = rule.pairs ?? rule.bg.flatMap((bg) => rule.fg.map((fg) => [bg, fg]));
    const over = rule.over ?? [null];
    return { rule, items: pairs.flatMap(([bg, fg]) => over.map((o) => ({ bg, fg, over: o }))) };
  });

function renderMatrix() {
  const host = document.getElementById('matrix');
  if (!host) return;
  const tokens = selected();
  if (!tokens) {
    host.innerHTML = unavailable();
    return;
  }
  let total = 0;
  let failing = 0;
  let skipped = 0;
  const sections = expand(data.pairing).map(({ rule, items }) => {
    const min = data.pairing.targets[rule.target].min;
    const rows = items
      .map(({ bg, fg, over }) => {
        if (!tokens[bg] || !tokens[fg]) {
          skipped++;
          return `<tr><td colspan="2"><code>${fg}</code> on <code>${bg}</code></td><td colspan="3"><span class="badge na">role does not exist today</span></td></tr>`;
        }
        let b = tokens[bg][0];
        if (parseHex(b).alpha < 1) b = composite(b, over ?? '#ffffff');
        else b = b.slice(0, 7);
        const f = parseHex(tokens[fg][0]).alpha < 1 ? composite(tokens[fg][0], b) : tokens[fg][0].slice(0, 7);
        const ratio = contrast(f, b);
        const pass = ratio >= min - 1e-9;
        total++;
        if (!pass) failing++;
        return `<tr><td><span class="pair-sample" style="background:${b};color:${f}">Aa ●</span></td><td><code>${fg}</code> on <code>${bg}</code>${over ? ` <span class="muted">over ${over}</span>` : ''}</td><td class="ratio">${ratio.toFixed(2)}:1</td><td><span class="badge ${pass ? 'pass' : 'fail'}">${pass ? 'pass' : 'fail'}</span></td><td class="ratio muted">Lc ${apca(f, b).toFixed(0)}</td></tr>`;
      })
      .join('');
    return `<div class="matrix-rule"><h3>${esc(rule.name)} <span class="muted" style="font-weight:400">· at least ${min}:1 (${esc(data.pairing.targets[rule.target].label.toLowerCase())})</span></h3>${rule.note ? `<p class="muted">${esc(rule.note)}</p>` : ''}<div class="table-wrap"><table class="data"><thead><tr><th>Sample</th><th>Pair</th><th>WCAG 2</th><th>Result</th><th>APCA</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  });
  const summary = `<div class="stats"><div class="stat"><b>${total}</b><span>pairs measured</span></div><div class="stat"><b>${failing}</b><span>below their target</span></div>${skipped ? `<div class="stat"><b>${skipped}</b><span>skipped: the role does not exist today</span></div>` : ''}</div>`;
  host.innerHTML = summary + sections.join('');
}

apply();
dataReady.then(apply);
addEventListener('resize', placeHighlights);
document.fonts?.ready.then(placeHighlights);
// Highlights slide only once they are in place, so nothing flies in from a corner.
requestAnimationFrame(() => document.body.classList.add('ready'));
