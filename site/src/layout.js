// Page shell, navigation and the control bar.

import { MEDIA } from './screens.js';

export const PAGES = [
  { file: 'index.html', nav: null },
  { file: 'why.html', nav: 'How it works' },
  { file: 'mockups.html', nav: 'Mockups' },
  { file: 'edges.html', nav: 'Edge cases' },
  { file: 'tokens.html', nav: 'Tokens' },
  { file: 'matrix.html', nav: 'Matrix' },
  { file: 'seeds.html', nav: 'Seeds' },
  { file: 'diff.html', nav: 'Today vs new' },
  { file: 'rules.html', nav: 'Rules' },
  { file: 'downloads.html', nav: 'Downloads' },
];

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** The place the visitor's choice of theme, mode and accent is kept between pages. */
export const PREFS_KEY = 'polkadot-app-colors';

/**
 * `wide` pages lay out their own full-bleed sections (landing.css) and may add
 * their own stylesheets and scripts from assets/.
 */
export const page = ({ file, title, description, body, buildInfo, ids, themeColors, dataset, wide = false, css = [], js = [], plainTitle = false }) => `<!doctype html>
<html lang="en" data-theme="berlin" data-mode="light" data-contrast="standard" data-accent="blue" data-palette="generated" data-follow="theme mode accent">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="${themeColors.light}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${themeColors.dark}" media="(prefers-color-scheme: dark)">
<title>${plainTitle ? '' : `${esc(title)} · `}Polkadot App colors</title>
<meta name="description" content="${esc(description)}">
<script>
  // The page itself wears a generated palette: the theme, mode and accent from
  // the link, else the last ones picked, else Berlin in the system's mode.
  // Set before the first paint so the page never flashes another palette.
  (function () {
    var root = document.documentElement;
    var m = window.matchMedia;
    var q = new URLSearchParams(location.search);
    var saved = {};
    try {
      saved = JSON.parse(localStorage.getItem('${PREFS_KEY}')) || {};
    } catch (e) {}
    var ids = ${JSON.stringify({ ...ids, mode: ['light', 'dark'] })};
    var pick = function (k) {
      var v = q.get(k) || saved[k];
      return ids[k].indexOf(v) >= 0 ? v : null;
    };
    root.dataset.theme = pick('theme') || 'berlin';
    root.dataset.accent = pick('accent') || 'blue';
    root.dataset.mode = pick('mode') || (m && m('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.dataset.contrast = m && m('(prefers-contrast: more)').matches ? 'high' : 'standard';

    // Phones and frames that follow the controls take the same choices as the
    // parser adds them, so they never paint in the defaults they were built with.
    var follow = { theme: root.dataset.theme, mode: root.dataset.mode, accent: root.dataset.accent, contrast: q.get('contrast') === 'high' ? 'high' : 'standard' };
    var fix = function (el) {
      if (el === root || !el.getAttribute) return;
      var keys = (el.getAttribute('data-follow') || '').split(' ');
      for (var i = 0; i < keys.length; i++) if (follow[keys[i]]) el.setAttribute('data-' + keys[i], follow[keys[i]]);
    };
    var watch = new MutationObserver(function (records) {
      for (var r = 0; r < records.length; r++)
        for (var n = 0; n < records[r].addedNodes.length; n++) {
          var node = records[r].addedNodes[n];
          if (node.nodeType !== 1) continue;
          fix(node);
          var inner = node.querySelectorAll('[data-follow]');
          for (var j = 0; j < inner.length; j++) fix(inner[j]);
        }
    });
    watch.observe(root, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () {
      watch.disconnect();
    });
  })();
</script>
<link rel="preload" href="assets/fonts/unbounded-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="colors.css">
<link rel="stylesheet" href="today.css">
<link rel="stylesheet" href="assets/site.css">${css.map((f) => `\n<link rel="stylesheet" href="assets/${f}">`).join('')}
${preHighlight(ids)}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='7' fill='%23e6007a'/%3E%3C/svg%3E">
</head>
<body data-show="${file === 'mockups.html' || file === 'edges.html' ? 'compare' : 'generated'}" data-view="single">
<script>
  // The view the link asks for, before the first paint, so frames never appear late.
  (function () {
    var q = new URLSearchParams(location.search);
    if (q.get('palette')) document.body.dataset.show = q.get('palette');
    if (q.get('view')) document.body.dataset.view = q.get('view');
    // Choices that only the switches show, for their first paint.
    document.body.dataset.media = q.get('media') || 'snow';
    document.body.dataset.contrastPick = q.get('contrast') || 'standard';
  })();
</script>
<header class="site-header"><div class="site-header-inner">
  <a class="brand" href="index.html"><span class="brand-dot"></span>Polkadot App colors</a>
  <nav class="site-nav">${PAGES.filter((p) => p.nav).map((p) => `<a href="${p.file}"${p.file === file ? ' aria-current="page"' : ''}>${p.nav}</a>`).join('')}</nav>
</div></header>
<main${wide ? ' class="landing"' : ''}>
${body}
</main>
<footer class="site-footer">Built from <code>${esc(buildInfo)}</code> of <a href="https://github.com/paritytech/polkadot-app-design-system">paritytech/polkadot-app-design-system</a>. Every color on this page comes from the generated palette.</footer>
${dataset ? dataToggle(dataset, file) : ''}<script type="module" src="assets/app.js"></script>${js.map((f) => `\n<script type="module" src="assets/${f}"></script>`).join('')}
</body>
</html>
`;

/**
 * The pressed option of every switch, drawn in CSS from the choices on <html>
 * and <body>, so a switch shows its choice on the first paint. app.js then
 * slides one highlight under it and marks the switch `placed`.
 */
const preHighlight = (ids) => {
  const worn = [
    [':root', 'theme', 'theme', ids.theme],
    [':root', 'accent', 'accent', ids.accent],
    [':root', 'mode', 'mode', ['light', 'dark']],
    ['body', 'contrast-pick', 'contrast', ['standard', 'high']],
    ['body', 'show', 'palette', ['generated', 'today', 'compare']],
    ['body', 'view', 'view', ['single', 'all']],
    ['body', 'media', 'media', Object.keys(MEDIA)],
  ];
  const selectors = worn.flatMap(([scope, attr, control, values]) =>
    values.map((v) => `${scope}[data-${attr}="${v}"] [data-control="${control}"]:not(.placed) > [data-value="${v}"]`),
  );
  return `<style>${['.seg:not(.placed) > [aria-pressed="true"]', ...selectors].join(',')}{background:var(--bg-surface-container);box-shadow:0 1px 3px var(--shadow-soft);color:var(--fg-primary)}</style>`;
};

/**
 * Dev builds only (`npm run site:dev`), and only when asked for with `?dev`:
 * flip between the real seeds and the worst-case fixture (site/fixtures), on
 * the same page and settings, to see what long names and odd seeds break.
 */
const dataToggle = (dataset, file) => `<nav class="dev-data" aria-label="Data" hidden>
<style>.dev-data:not([hidden]){position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:50%;translate:-50% 0;z-index:100;display:flex;gap:2px;padding:3px;border-radius:999px;background:#e5e5e5;font:500 13px/1 system-ui,sans-serif;box-shadow:0 4px 16px #0003}.dev-data a{padding:8px 14px;white-space:nowrap;border-radius:999px;color:#333;text-decoration:none}.dev-data a[aria-current]{background:#fff;color:#000}</style>
<a href="${dataset === 'demo' ? file : `../${file}`}"${dataset === 'demo' ? ' aria-current="true"' : ''}>Demo data</a><a href="${dataset === 'worst' ? file : `worst/${file}`}"${dataset === 'worst' ? ' aria-current="true"' : ''}>Worst case</a>
<script>
  (function () {
    try {
      if (new URLSearchParams(location.search).has('dev')) sessionStorage.setItem('dev', '1');
      if (!sessionStorage.getItem('dev')) return;
    } catch (e) {
      return;
    }
    var nav = document.currentScript.parentNode;
    nav.hidden = false;
    for (var a of nav.querySelectorAll('a')) a.href += location.search;
  })();
</script>
</nav>
`;

/** Controls that recolor the page itself, with a reveal. */
const RECOLOR = new Set(['theme', 'mode', 'accent']);

/** The one highlight of a switch: the span casts the shadow, its child is the clipped fill (app.js). */
export const segHighlight = '<span class="seg-hl" aria-hidden="true"><i></i></span>';

/** A segmented switch. `app.js` slides its one highlight to the pressed option. */
export const seg = (name, options, cls = '') =>
  `<div class="seg ${cls}" data-control="${name}"${RECOLOR.has(name) ? ' data-reveal' : ''}>${segHighlight}${options
    .map(([value, inner, label]) => `<button type="button" data-value="${value}"${label ? ` aria-label="${esc(label)}"` : ''}>${inner}</button>`)
    .join('')}</div>`;

export const dot = (hex) => `<span class="dot" style="background:${hex}"></span>`;

const segmented = (name, label, options) => `
<div class="control"><span class="control-label">${label}</span>${seg(
  name,
  options.map(([value, text, hex]) => [value, `${hex ? dot(hex) : ''}${esc(text)}`]),
)}</div>`;

/** The top of every page: a kicker, one line that says what the page is for, and a sentence or two. */
export const pageHead = (kicker, title, lede) =>
  `<header class="page-head"><p class="kicker">${kicker}</p><h1>${title}</h1><p class="lede">${lede}</p></header>`;

/** The sticky control bar. `which` lists the controls a page needs. */
export const controls = (config, which) => {
  const themes = Object.entries(config.seeds.themes).map(([id, t]) => [id, t.name, t.primary.hex]);
  const accents = Object.entries(config.seeds.accents)
    .filter(([, a]) => a.vetted)
    .map(([id, a]) => [id, a.name, a.hex]);
  const all = {
    theme: () => segmented('theme', 'Theme', themes),
    mode: () => segmented('mode', 'Mode', [['light', 'Light'], ['dark', 'Dark']]),
    contrast: () => segmented('contrast', 'Contrast', [['standard', 'Standard'], ['high', 'High']]),
    accent: () => segmented('accent', 'Accent', accents),
    palette: (opts) =>
      segmented('palette', 'Palette', opts ?? [['generated', 'Generated'], ['today', 'Today'], ['compare', 'Side by side']]),
    view: () => segmented('view', 'View', [['single', 'One theme'], ['all', 'All themes']]),
    media: (opts) => segmented('media', 'Media', opts),
  };
  return `<div class="controls">${which.map(([k, opts]) => all[k](opts)).join('')}</div>`;
};
