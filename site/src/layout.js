// Page shell, navigation and the control bar.

export const PAGES = [
  { file: 'index.html', nav: 'Overview' },
  { file: 'mockups.html', nav: 'Mockups' },
  { file: 'edges.html', nav: 'Edge cases' },
  { file: 'tokens.html', nav: 'Tokens' },
  { file: 'matrix.html', nav: 'Pairing matrix' },
  { file: 'seeds.html', nav: 'Seeds and tones' },
  { file: 'diff.html', nav: 'Today vs generated' },
  { file: 'rules.html', nav: 'Rules' },
  { file: 'downloads.html', nav: 'Downloads' },
];

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const page = ({ file, title, description, body, buildInfo }) => `<!doctype html>
<html lang="en" data-theme="berlin" data-mode="light" data-contrast="standard" data-accent="blue" data-palette="generated">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Polkadot App colors</title>
<meta name="description" content="${esc(description)}">
<script>
  // The page chrome uses the generated Berlin palette and follows the system's mode and contrast.
  (function () {
    var root = document.documentElement;
    var m = window.matchMedia;
    root.dataset.mode = m && m('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.dataset.contrast = m && m('(prefers-contrast: more)').matches ? 'high' : 'standard';
  })();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="colors.css">
<link rel="stylesheet" href="today.css">
<link rel="stylesheet" href="assets/site.css">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='7' fill='%23e6007a'/%3E%3C/svg%3E">
</head>
<body data-show="generated" data-view="single">
<header class="site-header"><div class="site-header-inner">
  <a class="brand" href="index.html"><span class="brand-dot"></span>Polkadot App colors</a>
  <nav class="site-nav">${PAGES.map((p) => `<a href="${p.file}"${p.file === file ? ' aria-current="page"' : ''}>${p.nav}</a>`).join('')}</nav>
</div></header>
<main>
${body}
</main>
<footer class="site-footer">Built from <code>${esc(buildInfo)}</code> of <a href="https://github.com/paritytech/polkadot-app-design-system">paritytech/polkadot-app-design-system</a>. Every color on this page comes from the generated palette.</footer>
<script type="module" src="assets/app.js"></script>
</body>
</html>
`;

const segmented = (name, label, options) => `
<div class="control"><span class="control-label">${label}</span>
<div class="segmented" data-control="${name}">${options
  .map(([value, text, dot]) => `<button type="button" data-value="${value}">${dot ? `<span class="chip-dot" style="background:${dot}"></span>` : ''}${esc(text)}</button>`)
  .join('')}</div></div>`;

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
