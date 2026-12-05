// Page shell, navigation and the control bar.

import { MEDIA } from './screens.js';

export const PAGES = [
  { file: 'index.html', nav: null },
  { file: 'why.html', nav: 'How it works' },
  { file: 'roles.html', nav: 'Roles' },
  { file: 'mockups.html', nav: 'Mockups' },
  { file: 'edges.html', nav: 'Edge cases' },
  { file: 'tokens.html', nav: 'Tokens' },
  { file: 'matrix.html', nav: 'Matrix' },
  { file: 'seeds.html', nav: 'Seeds' },
  { file: 'diff.html', nav: 'Today vs new' },
  { file: 'rules.html', nav: 'Rules' },
  { file: 'downloads.html', nav: 'Downloads' },
];

/** The Polkadot mark, as the app draws it on its splash screen, in a square box around its centre. */
const MARK = [
  'M100.67,143.44C74.47,173.96 73.78,216.45 99.18,238.25C124.59,260.11 166.42,253.04 192.68,222.46C218.88,191.94 219.57,149.45 194.16,127.64C184.23,119.08 171.68,114.99 158.61,114.99C138.3,114.99 116.62,124.88 100.67,143.44Z',
  'M93.07,301.38C73.35,324.77 81.91,364.5 112.21,390.08C142.5,415.65 183.11,417.46 202.83,394.06C222.54,370.67 213.99,330.94 183.69,305.36C167.64,291.8 148.72,284.94 131.55,284.94C116.3,284.94 102.37,290.37 93.13,301.38',
  'M270.96,386.99C235.41,398.21 210.9,421.08 216.22,438.04C221.59,455 254.75,459.68 290.31,448.41C325.87,437.19 350.37,414.32 345.05,397.36C341.65,386.67 327.2,380.82 308.06,380.82C296.85,380.82 284.09,382.79 270.96,386.94',
  'M215.32,80.69C207.98,101.85 231.26,129.18 267.4,141.79C303.54,154.39 338.78,147.43 346.12,126.26C353.45,105.1 330.17,77.76 294.03,65.16C281.86,60.91 269.74,58.88 258.79,58.88C237.27,58.88 220.15,66.65 215.32,80.69Z',
  'M377.8,123.34C367.33,127.54 369.82,158.12 383.32,191.51C396.82,224.96 416.22,248.63 426.69,244.43C437.11,240.22 434.67,209.7 421.17,176.25C408.73,145.41 391.24,122.86 380.4,122.86C379.5,122.86 378.65,123.02 377.8,123.34Z',
  'M385.82,326.53C370.94,358.81 365.78,388.21 374.34,392.15C382.9,396.08 401.92,373.11 416.81,340.83C431.74,308.55 436.84,279.15 428.34,275.21C427.7,274.89 427.01,274.79 426.21,274.79C416.91,274.79 399.59,296.7 385.82,326.53Z',
];
const markSvg = (attrs) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="53 57 404 404" ${attrs}>${MARK.map((d) => `<path d="${d}"/>`).join('')}</svg>`;

/** Black on light tabs, white on dark ones: a tab icon cannot follow the page's palette. */
const FAVICON = `data:image/svg+xml,${encodeURIComponent(markSvg('fill="#000"').replace('<path', '<style>@media (prefers-color-scheme: dark) { path { fill: #fff } }</style><path'))}`;

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** The place the visitor's choice of theme, mode and accent is kept between pages. */
export const PREFS_KEY = 'polkadot-app-colors';

/**
 * `wide` pages lay out their own full-bleed sections (landing.css) and may add
 * their own stylesheets and scripts from assets/.
 */
export const page = ({ file, title, description, body, buildInfo, ids, themeColors, wide = false, css = [], js = [], plainTitle = false }) => `<!doctype html>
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
<link rel="icon" href="${FAVICON}">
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
  <a class="brand" href="index.html">${markSvg('class="brand-mark" aria-hidden="true"')}Polkadot App colors</a>
  <nav class="site-nav">${PAGES.filter((p) => p.nav).map((p) => `<a href="${p.file}"${p.file === file ? ' aria-current="page"' : ''}>${p.nav}</a>`).join('')}</nav>
</div></header>
<main${wide ? ' class="landing"' : ''}>
${body}
</main>
<footer class="site-footer">Built from <code>${esc(buildInfo)}</code> of <a href="https://github.com/paritytech/polkadot-app-design-system">paritytech/polkadot-app-design-system</a>. Every color on this page comes from the generated palette.</footer>
<script type="module" src="assets/app.js"></script>${js.map((f) => `\n<script type="module" src="assets/${f}"></script>`).join('')}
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

/** The one highlight of a switch, slid under the pressed option by app.js. */
export const segHighlight = '<span class="seg-hl" aria-hidden="true"></span>';

/** A segmented switch. `app.js` slides its one highlight to the pressed option. */
export const seg = (name, options, cls = '') =>
  `<div class="seg ${cls}" data-control="${name}">${segHighlight}${options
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
