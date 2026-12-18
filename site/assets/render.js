// HTML for the pages drawn from palette data (tokens, matrix). The build draws
// a first version into the page, and app.js redraws it when the controls
// change, so a page never grows when its data arrives. Math is passed in
// because the build and the browser load it from different places.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const swatch = (hex) => `<span class="swatch" style="--c:${hex}"></span>`;

export const unavailable = (mode) =>
  `<p style="padding:16px">Today's palette has no ${esc(mode)} version of this theme. Switch to "Generated" to see the one the system produces.</p>`;

/** Every role with its value. `tokens`: name -> [hex, tone, derivation?]. */
export const tokensTable = ({ uses, tokens, today }) => {
  const rows = Object.keys(uses)
    .map((name) => {
      const t = tokens[name];
      if (!t) return `<tr><td></td><td><code>${name}</code></td><td colspan="3"><span class="badge na">new role</span> <span class="muted">${esc(uses[name])}</span></td></tr>`;
      return `<tr><td>${swatch(t[0])}</td><td><code>${name}</code></td><td class="mono">${t[0]}</td><td class="ratio">${t[1] ?? '—'}</td><td>${today ? '' : `${esc(t[2])} `}<span class="muted">${esc(uses[name])}</span></td></tr>`;
    })
    .join('');
  return `<table class="data"><thead><tr><th></th><th>Role</th><th>Hex</th><th>Tone</th><th>${today ? 'Use' : 'Derivation and use'}</th></tr></thead><tbody>${rows}</tbody></table>`;
};

const expand = (pairing) =>
  pairing.rules.map((rule) => {
    const pairs = rule.pairs ?? rule.bg.flatMap((bg) => rule.fg.map((fg) => [bg, fg]));
    const over = rule.over ?? [null];
    return { rule, items: pairs.flatMap(([bg, fg]) => over.map((o) => ({ bg, fg, over: o }))) };
  });

/** The pairing matrix measured on one palette. */
export const matrixHtml = ({ pairing, tokens, math }) => {
  const { contrast, composite, apca, parseHex } = math;
  let total = 0;
  let failing = 0;
  let skipped = 0;
  const sections = expand(pairing).map(({ rule, items }) => {
    const min = pairing.targets[rule.target].min;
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
    return `<div class="matrix-rule"><h3>${esc(rule.name)} <span class="muted" style="font-weight:400">· at least ${min}:1 (${esc(pairing.targets[rule.target].label.toLowerCase())})</span></h3>${rule.note ? `<p class="muted">${esc(rule.note)}</p>` : ''}<div class="table-wrap"><table class="data"><thead><tr><th>Sample</th><th>Pair</th><th>WCAG 2</th><th>Result</th><th>APCA</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  });
  const summary = `<div class="stats"><div class="stat"><b>${total}</b><span>pairs measured</span></div><div class="stat"><b>${failing}</b><span>below their target</span></div>${skipped ? `<div class="stat"><b>${skipped}</b><span>skipped: the role does not exist today</span></div>` : ''}</div>`;
  return summary + sections.join('');
};
