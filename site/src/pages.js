// Page bodies. Each takes the build context and returns HTML.

import { marked } from 'marked';
import { controls, esc } from './layout.js';
import { SCREENS, MEDIA, phone, icon, mediaUrl } from './screens.js';
import { contrast, contrastOfToneGap, solve, tone } from '../../lib/color/math.js';
import { paletteId } from '../../lib/color/generate.js';
import { expandRules, measurePair } from '../../lib/color/checks.js';
import { derivation, modeName } from '../../lib/color/emit.js';

const THEME_MODES = (config) =>
  Object.keys(config.seeds.themes).flatMap((theme) => ['dark', 'light'].map((mode) => ({ theme, mode })));
const TODAY_COMBOS = (ctx) => ctx.comparison.map((c) => ({ theme: c.combo.theme, mode: c.combo.mode, name: c.name }));
const themeName = (ctx, id) => ctx.config.seeds.themes[id].name;
const label = (ctx, { theme, mode }) => `${themeName(ctx, theme)} · ${mode}`;
const fmt = (x) => x.toFixed(2);
const badge = (ok, text) => `<span class="badge ${ok ? 'pass' : 'fail'}">${text}</span>`;
const sw = (hex) => `<span class="swatch" style="--c:${hex}"></span>`;
const mediaOptions = Object.entries(MEDIA);

// --- overview ------------------------------------------------------------------

export const overview = (ctx) => {
  const vetted = ctx.results.filter((r) => r.vetted);
  const checks = vetted.reduce((n, r) => n + r.checks.pairs.length + r.checks.separation.length, 0);
  const failures = vetted.reduce((n, r) => n + r.checks.failures, 0);
  const todayFailures = ctx.comparison.reduce((n, c) => n + c.pairs.filter((p) => !p.before.pass).length, 0);
  const gaps = [30, 40, 51, 60].map((g) => [g, contrastOfToneGap(g)]);
  return `
<h1>Polkadot App colors</h1>
<p class="lede">Every color in the Polkadot App, computed from a few seed colors and one table of tones, then checked for contrast before it ships. Nobody picks the final values by hand, in code or in Figma.</p>
<div class="notice"><b>Preview.</b> The Android and iOS apps still ship today's hand-picked palette. This site shows the generated one next to it. Switching the apps over is phase 4 of the <a href="https://github.com/paritytech/polkadot-app-design-system/blob/main/docs/color-system/PLAN.md">plan</a> and waits for design sign-off.</div>
<div class="stats">
  <div class="stat"><b>${vetted.length}</b><span>palettes: ${Object.keys(ctx.config.seeds.themes).length} themes × light/dark × 2 contrast levels × ${vetted.length / 16} accents</span></div>
  <div class="stat"><b>${checks.toLocaleString('en')}</b><span>contrast and separation checks</span></div>
  <div class="stat"><b>${failures}</b><span>failing checks in the generated palettes</span></div>
  <div class="stat"><b>${todayFailures}</b><span>of the same checks fail in today's ${ctx.comparison.length} themes</span></div>
</div>
${controls(ctx.config, [['contrast'], ['accent']])}
<div class="frames overview">
${['dark', 'light'].flatMap((mode) => Object.keys(ctx.config.seeds.themes).map((theme) => ({ theme, mode })))
  .map(
    (c) => `<div class="frame-col"><div class="zoom-50">${phone({ ...c }, SCREENS[1].render('snow'), { follow: 'contrast accent' })}</div><div class="frame-caption">${label(ctx, c)}${ctx.config.seeds.themes[c.theme].today?.[c.mode] ? '' : ' <span class="badge na">new</span>'}</div></div>`,
  )
  .join('')}
</div>
<h2>How it works</h2>
<div class="grid grid-3">
  <div class="card"><h3 style="margin-top:0">1 · Seeds</h3><p>A theme is a neutral seed (backgrounds, text) and a primary seed (its main action color). Accents and status colors are seeds too. A seed only supplies a hue and a chroma.</p><a href="seeds.html">Seeds and tones →</a></div>
  <div class="card"><h3 style="margin-top:0">2 · Tones</h3><p>Every role is a tone (CIELAB L*) per mode. Contrast depends only on tone, so a tone gap guarantees contrast for any hue: ${gaps.map(([g, c]) => `${g} → ${fmt(c)}:1`).join(', ')}.</p><a href="tokens.html">All tokens →</a></div>
  <div class="card"><h3 style="margin-top:0">3 · Checks</h3><p>The pairing matrix lists which foreground may sit on which background. CI measures every pair, on the final hex values, in every theme, mode, contrast level and accent.</p><a href="matrix.html">Pairing matrix →</a></div>
</div>
<h2>Look closer</h2>
<div class="grid grid-3">
  <a class="card" href="mockups.html" style="text-decoration:none;color:inherit"><h3 style="margin-top:0">Mockups</h3><p class="muted">Seven app screens in every theme. Switch to "Side by side" to see today's palette, used the way the app uses it today, next to the generated one.</p></a>
  <a class="card" href="edges.html" style="text-decoration:none;color:inherit"><h3 style="margin-top:0">Edge cases</h3><p class="muted">Controls over white and black photos, status colors in outgoing bubbles, accents that clash with error red, long text.</p></a>
  <a class="card" href="downloads.html" style="text-decoration:none;color:inherit"><h3 style="margin-top:0">Downloads</h3><p class="muted">Figma variables to import, a Figma plugin, CSS, DTCG JSON and a flat palette.json.</p></a>
</div>`;
};

// --- mockups -----------------------------------------------------------------

export const mockups = (ctx) => {
  const today = TODAY_COMBOS(ctx);
  const screenSection = (s) => {
    const render = () => (s.media ? s.render('snow') : s.render());
    const single = ['today', 'generated']
      .map(
        (palette) => `<div class="frame-col" data-palette="${palette}">${phone({ palette }, render())}<div class="frame-caption">${palette === 'today' ? "Today's palette, used as the app uses it" : 'Generated palette, used as the rules say'}</div></div>`,
      )
      .join('');
    const all = [
      ...THEME_MODES(ctx.config).map(
        (c) => `<div class="frame-col" data-palette="generated"><div class="zoom-50">${phone({ ...c }, render(), { follow: 'contrast accent' })}</div><div class="frame-caption">${label(ctx, c)}</div></div>`,
      ),
      ...today.map(
        (c) => `<div class="frame-col" data-palette="today"><div class="zoom-50">${phone({ ...c, palette: 'today' }, render(), { follow: 'contrast accent' })}</div><div class="frame-caption">Today · ${esc(c.name)}</div></div>`,
      ),
    ].join('');
    return `<section id="${s.id}"><h2>${s.name}</h2><div class="frames view-single">${single}</div><div class="frames view-all">${all}</div></section>`;
  };
  return `
<h1>Mockups</h1>
<p class="lede">Screens from the app, built only from palette roles. In "Today" mode each slot uses the token the Android app uses for it today (from the audit), so you see today's real problems, such as the dark play button on a dark disc in light themes.</p>
${controls(ctx.config, [['theme'], ['mode'], ['contrast'], ['accent'], ['palette'], ['view'], ['media', mediaOptions]])}
${SCREENS.map(screenSection).join('\n')}`;
};

// --- edge cases ----------------------------------------------------------------

const tileAttrs = (a) =>
  `data-palette="${a.palette ?? 'generated'}" data-theme="${a.theme}" data-mode="${a.mode}" data-contrast="${a.contrast ?? 'standard'}" data-accent="${a.accent ?? 'blue'}" data-follow="${a.follow ?? 'contrast'}"`;

export const edges = (ctx) => {
  const { config } = ctx;
  const today = TODAY_COMBOS(ctx);
  const sections = [];

  // 1. Controls over media
  const mediaTile = (m, a) => `
    <div class="frame-col" data-palette="${a.palette}"><div class="tile media" ${tileAttrs({ ...a, follow: 'contrast accent' })} style="background-image:url(${mediaUrl(m)})">
      <div class="m-viewer-bar" style="padding:12px">${icon('back')}<div style="flex:1"><div style="font-weight:600">Alice</div><div class="m-sub">Today at 12:04</div></div></div>
      <div class="m-play">${icon('play')}</div>
      <div class="m-viewer-controls" style="padding:24px 12px 10px"><div class="m-seek"></div><div class="m-times"><span>0:16</span><span>0:42</span></div></div>
    </div><div class="frame-caption">${a.caption}</div></div>`;
  sections.push(`
<section class="edge"><h2>Controls over any photo</h2>
<p class="edge-why">The pixels under media controls are unknown, so theme colors cannot work there. Generated: fixed media roles (white on a 60% black scrim) that pass over pure white and pure black. Today: the controls use the theme's own text color, so in light themes the play icon is dark on a dark disc and the time has no backing.</p>
${Object.entries(MEDIA)
  .map(
    ([m, name]) => `<h3>${name}</h3><div class="frames">${[
      mediaTile(m, { theme: 'berlin', mode: 'light', palette: 'generated', caption: 'Generated · the same in every theme' }),
      ...today.map((c) => mediaTile(m, { ...c, palette: 'today', caption: `Today · ${esc(c.name)}` })),
    ].join('')}</div>`,
  )
  .join('')}
</section>`);

  // 2. Status in outgoing bubbles
  sections.push(`
<section class="edge"><h2>Status inside outgoing bubbles</h2>
<p class="edge-why">Outgoing bubbles use the inverted surface. Status colors were never designed for it: today's green on an inverted bubble measures 2.2–2.4:1. The rules allow only inverted foregrounds there, so the generated bubble shows status with an icon and text in <code>fg.secondary-inverted</code>.</p>
<div class="frames">${[...today.map((c) => ({ ...c, palette: 'today' })), ...THEME_MODES(config).map((c) => ({ ...c, palette: 'generated' }))]
    .map(
      (a) => `<div class="frame-col" data-palette="${a.palette}"><div class="tile" ${tileAttrs({ ...a, follow: 'contrast accent' })}>
      <div class="m-thread" style="padding:0">
        <div class="m-bubble out"><div class="m-amount">25 DOT</div><div class="m-meta"><span class="m-out-status">${icon('check', 'sm')}Completed</span> · 12:03</div></div>
        <div class="m-bubble out"><div class="m-reply"><b>You</b><span>Can you send the invoice?</span></div>Missed call<div class="m-meta"><span class="m-out-status">${icon('phone', 'sm')}2 min</span></div></div>
      </div></div><div class="frame-caption">${a.palette === 'today' ? `Today · ${esc(a.name)}` : `Generated · ${label(ctx, a)}`}</div></div>`,
    )
    .join('')}</div></section>`);

  // 3. Surface depth
  sections.push(`
<section class="edge"><h2>Surface depth</h2>
<p class="edge-why">Today every light theme has <code>bg.surface.nested</code> equal to <code>bg.surface.main</code>, and the tinted themes also have <code>bg.action.tertiary</code> equal to main, so nested cards and tertiary buttons vanish. The generated tables keep each level at least 5 tones apart.</p>
<div class="frames">${[...today.map((c) => ({ ...c, palette: 'today' })), ...THEME_MODES(config).map((c) => ({ ...c, palette: 'generated' }))]
    .map(
      (a) => `<div class="frame-col" data-palette="${a.palette}"><div class="tile" ${tileAttrs({ ...a, follow: 'contrast' })}>
      <div style="font-size:12px;color:var(--fg-secondary);margin-bottom:6px">main</div>
      <div style="background:var(--bg-surface-container);border-radius:14px;padding:10px"><div style="font-size:12px;color:var(--fg-secondary)">container</div>
        <div style="background:var(--bg-surface-nested);border-radius:10px;padding:10px;margin-top:6px;font-size:12px;color:var(--fg-secondary)">nested</div>
        <div class="m-btn tertiary sm" style="margin-top:8px">tertiary action</div>
      </div>
      <div class="m-btn tertiary sm" style="margin-top:8px">tertiary action on main</div>
      </div><div class="frame-caption">${a.palette === 'today' ? `Today · ${esc(a.name)}` : `Generated · ${label(ctx, a)}`}</div></div>`,
    )
    .join('')}</div></section>`);

  // 4. Text emphasis, measured
  const ladderRoles = ['fg.primary', 'fg.secondary', 'fg.tertiary', 'fg.disabled'];
  const surfaces = ['bg.surface.main', 'bg.surface.container', 'bg.surface.nested'];
  const rowFor = (tokens, title) =>
    `<tr><td>${title}</td>${ladderRoles
      .map((r) => {
        const worst = Math.min(...surfaces.map((s) => contrast(tokens[r].hex.slice(0, 7), tokens[s].hex.slice(0, 7))));
        const target = r === 'fg.disabled' ? 0 : r === 'fg.tertiary' ? 3 : 4.5;
        return `<td class="ratio">${target ? badge(worst >= target, fmt(worst)) : `<span class="badge na">${fmt(worst)}</span>`}</td>`;
      })
      .join('')}</tr>`;
  sections.push(`
<section class="edge"><h2>Text emphasis, measured</h2>
<p class="edge-why">Worst contrast of each foreground over main, container and nested. Targets: 4.5:1 for primary and secondary (text), 3:1 for tertiary (icons only, not text), none for disabled. Today, tertiary is used for text 51 times in the Android app.</p>
<div class="table-wrap"><table class="data"><thead><tr><th>Palette</th>${ladderRoles.map((r) => `<th>${r}</th>`).join('')}</tr></thead><tbody>
${ctx.comparison.map((c) => rowFor(c.before.tokens, `Today · ${esc(c.name)}`)).join('')}
${THEME_MODES(config)
  .flatMap((c) => ['standard', 'high'].map((k) => ({ ...c, contrast: k })))
  .map((c) => rowFor(ctx.generate({ ...c, accent: config.seeds.themes[c.theme].defaultAccent }).tokens, `Generated · ${label(ctx, c)} · ${c.contrast}`))
  .join('')}
</tbody></table></div></section>`);

  // 5. Accents, including probes
  const accentRows = Object.entries(config.seeds.accents).map(([id, a]) => {
    const warnings = new Set();
    for (const r of ctx.results.filter((x) => x.palette.accent === id && x.palette.theme === 'berlin')) {
      for (const h of r.checks.warnings.hueClashes.filter((h) => h.seed === 'accent')) warnings.add(`Hue is ${h.degrees.toFixed(0)}° from ${h.other}: an accent can be mistaken for it.`);
      for (const l of r.checks.warnings.chromaLoss.filter((l) => ['bg.accent', 'fg.link'].includes(l.role)))
        warnings.add(`${l.role} keeps ${Math.round(l.kept * 100)}% of the seed's chroma in ${r.palette.mode} mode, so it looks duller than the seed.`);
    }
    const tiles = ['light', 'dark']
      .map(
        (mode) => `<div class="tile" ${tileAttrs({ theme: 'berlin', mode, accent: id, follow: 'contrast' })}>
        <div class="tile-row"><span class="m-btn sm" style="background:var(--bg-accent);color:var(--fg-on-accent)">Accent</span><span class="m-accent-chip">Container</span><span class="m-unread" style="background:var(--bg-accent);color:var(--fg-on-accent)">7</span></div>
        <p style="margin:10px 0 8px">Read the <a href="#" style="color:var(--fg-link)">fee details</a> first.</p>
        <div class="m-field focused" style="padding:8px 12px">Focused field<span class="m-caret"></span></div>
        <div class="tile-row" style="margin-top:8px"><span style="color:var(--fg-error);font-weight:600">${icon('warning', 'sm')} Error</span><span style="color:var(--fg-success);font-weight:600">${icon('check', 'sm')} Success</span></div>
      </div>`,
      )
      .join('');
    return `<div class="card" style="margin-bottom:12px"><div class="tile-row" style="justify-content:space-between"><b><span class="chip-dot" style="background:${a.hex}"></span> ${esc(a.name)}</b>${a.vetted ? '<span class="badge pass">vetted</span>' : '<span class="badge warn">probe: not shipped</span>'}</div>
    <div class="frames" style="margin-top:10px">${tiles}</div>
    ${warnings.size ? `<ul class="warn-list">${[...warnings].map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="muted" style="margin:8px 0 0;font-size:.86rem">No warnings.</p>'}</div>`;
  });
  sections.push(`
<section class="edge"><h2>Accents, including ones that should warn</h2>
<p class="edge-why">Every accent's roles are derived from its seed, so contrast always passes. What tone math cannot judge is meaning and vividness: a red accent reads as an error, and a yellow or lime accent goes olive at the tones a button needs. The probes are there to show those warnings fire.</p>
${accentRows.join('')}</section>`);

  // 6. Brand next to error
  sections.push(`
<section class="edge"><h2>A brand color next to error red</h2>
<p class="edge-why">Tokyo's primary seed is ${ctx.results.find((r) => r.palette.theme === 'tokyo').checks.warnings.hueClashes.find((h) => h.seed === 'primary')?.degrees.toFixed(0) ?? '?'}° from the error hue, so its primary button and a destructive button can look alike. The build reports this as a warning; deciding what to do is a design call (shift the brand hue, or give destructive actions an icon and wording that do not rely on color).</p>
<div class="frames">${['light', 'dark']
    .map(
      (mode) => `<div class="frame-col"><div class="tile" ${tileAttrs({ theme: 'tokyo', mode })}>
      <div class="m-btns two" style="margin:0"><div class="m-btn primary sm">Confirm</div><div class="m-btn destructive sm">Delete</div></div>
      <p style="margin:10px 0 0;color:var(--fg-error);font-weight:600">${icon('warning', 'sm')} Insufficient balance</p>
      </div><div class="frame-caption">Tokyo · ${mode}</div></div>`,
    )
    .join('')}</div></section>`);

  // 7. Long text and large font
  sections.push(`
<section class="edge"><h2>Long text and large font scale</h2>
<p class="edge-why">Contrast does not change with text size, but layout does. At 135% font scale, long names and messages still sit on the same roles.</p>
<div class="frames">${[
    { theme: 'berlin', mode: 'dark' },
    { theme: 'lisbon', mode: 'light' },
  ]
    .map(
      (a) => `<div class="frame-col"><div class="tile" ${tileAttrs(a)} style="font-size:19px;width:360px">
      <div class="m-row" style="padding:6px 0"><div class="m-avatar" style="background:var(--avatar-bg-topaz);color:var(--avatar-fg-topaz)">KE</div><div class="m-row-main"><div class="m-row-top"><span class="m-row-name">Kwame Edusei-Bonsu Mensah-Williams</span><span class="m-row-time" style="font-size:15px">Yesterday</span></div><div class="m-row-msg" style="font-size:17px"><span>Sounds good, I will bring the hardware wallet and the printed recovery instructions</span><span class="m-unread">99+</span></div></div></div>
      <div class="m-thread" style="padding:8px 0 0"><div class="m-bubble in" style="font-size:19px;max-width:100%">Supercalifragilisticexpialidocious-addresses like 14Gjs1TD93gnwEBfDMHoCgsuf1s2TVKUP6Z1qKmAZnZ8cW5q wrap without breaking contrast.<div class="m-meta" style="font-size:14px">12:01 · edited</div></div></div>
      </div><div class="frame-caption">${label(ctx, a)}</div></div>`,
    )
    .join('')}</div></section>`);

  // 8. High contrast
  sections.push(`
<section class="edge"><h2>Standard and high contrast</h2>
<p class="edge-why">High contrast is a second tone table, for Android's contrast setting and iOS Increase Contrast. Secondary text moves further from the surfaces, tertiary becomes readable, and strokes get stronger.</p>
<div class="frames">${THEME_MODES(config)
    .filter((c) => c.theme === 'berlin' || (c.theme === 'lisbon' && c.mode === 'light'))
    .flatMap((c) => ['standard', 'high'].map((k) => ({ ...c, contrast: k })))
    .map(
      (a) => `<div class="frame-col"><div class="tile" ${tileAttrs({ ...a, follow: 'none' })}>
      <div style="font-weight:600">Primary text</div><div style="color:var(--fg-secondary)">Secondary text</div><div style="color:var(--fg-tertiary)">${icon('info', 'sm')} Tertiary (icons)</div><div style="color:var(--fg-disabled)">Disabled</div>
      <div style="border-top:1px solid var(--stroke-primary);margin:8px 0"></div><div class="m-field placeholder" style="padding:8px 12px">Placeholder</div>
      </div><div class="frame-caption">${label(ctx, a)} · ${a.contrast}</div></div>`,
    )
    .join('')}</div></section>`);

  return `
<h1>Edge cases</h1>
<p class="lede">The places where the audit found the palette breaking, rendered in every theme. Each case says what could go wrong.</p>
${controls(config, [['contrast'], ['accent'], ['palette']])}
${sections.join('\n')}`;
};

// --- tokens --------------------------------------------------------------------

export const tokens = (ctx) => {
  const { config } = ctx;
  const cols = THEME_MODES(config);
  const groups = {};
  for (const name of Object.keys(config.roles)) (groups[name.split('.').slice(0, 2).join('.')] ??= []).push(name);
  const grid = Object.entries(groups)
    .map(
      ([g, names]) => `<tr><th colspan="${cols.length + 1}" style="padding-top:18px">${g}</th></tr>${names
        .map(
          (n) =>
            `<tr><td><code>${n}</code></td>${cols
              .map((c) => {
                const t = ctx.generate({ ...c, contrast: 'standard', accent: config.seeds.themes[c.theme].defaultAccent }).tokens[n];
                return `<td title="${t.hex}">${sw(t.hex)}</td>`;
              })
              .join('')}</tr>`,
        )
        .join('')}`,
    )
    .join('');
  return `
<h1>Tokens</h1>
<p class="lede">Every role with its value, tone and derivation for the palette you pick. "Derivation" says exactly how the generator computed the color.</p>
${controls(config, [['theme'], ['mode'], ['contrast'], ['accent'], ['palette', [['generated', 'Generated'], ['today', 'Today']]]])}
<div id="tokens-table" class="table-wrap"><p style="padding:16px">Loading…</p></div>
<h2>All themes at a glance</h2>
<p class="muted">Standard contrast, each theme's default accent.</p>
<div class="table-wrap"><table class="data"><thead><tr><th>Role</th>${cols.map((c) => `<th>${label(ctx, c)}</th>`).join('')}</tr></thead><tbody>${grid}</tbody></table></div>`;
};

// --- matrix --------------------------------------------------------------------

export const matrix = (ctx) => `
<h1>Pairing matrix</h1>
<p class="lede">Which foreground may sit on which background, and the contrast each pair must reach. A pair that is not listed is not allowed. Pick "Today" to run the same rules on today's palette.</p>
${controls(ctx.config, [['theme'], ['mode'], ['contrast'], ['accent'], ['palette', [['generated', 'Generated'], ['today', 'Today']]]])}
<div id="matrix"><p>Loading…</p></div>`;

// --- seeds -----------------------------------------------------------------------

export const seeds = (ctx) => {
  const { config } = ctx;
  const steps = Array.from({ length: 21 }, (_, i) => i * 5);
  const ladder = (seed) =>
    `<div class="ladder">${steps
      .map((t) => {
        const s = solve(t, seed.components[1], seed.components[2]);
        const kept = seed.components[1] > 0.001 ? s.oklch[1] / seed.components[1] : 1;
        return `<div style="background:${s.hex};color:${t > 55 ? '#000' : '#fff'}" title="tone ${t} · ${s.hex} · keeps ${Math.round(kept * 100)}% chroma">${t}</div>`;
      })
      .join('')}</div>`;
  const usage = (seedName, themeId) => {
    const rows = [];
    for (const mode of ['light', 'dark']) {
      const p = ctx.generate({ theme: themeId, mode, contrast: 'standard', accent: config.seeds.themes[themeId].defaultAccent });
      const marks = Object.entries(p.tokens).filter(([, t]) => t.kind === 'seed' && t.seed === seedName);
      rows.push(
        `<span class="muted">${mode}</span><div class="ladder-track">${marks
          .map(([n, t]) => `<span style="left:${((t.toneTarget / 105 + 1 / 42) * 100).toFixed(2)}%;background:${t.hex}" title="${n} · tone ${t.toneTarget}"></span>`)
          .join('')}</div>`,
      );
    }
    return `<div class="ladder-marks">${rows.join('')}</div>`;
  };
  const seedCard = (title, seed, extra = '') =>
    `<div class="card" style="margin-bottom:12px"><div class="tile-row" style="justify-content:space-between"><b>${title}</b><span class="mono muted">oklch(${seed.components.map((x) => +x.toFixed(3)).join(' ')}) · ${seed.hex}</span></div>${ladder(seed)}${extra}</div>`;
  const hsl = [
    ['Yellow', '#ffff00'],
    ['Blue', '#0000ff'],
  ];
  return `
<h1>Seeds and tones</h1>
<p class="lede">A seed supplies a hue and a chroma. A role picks a tone. The generator finds the color with exactly that tone, keeping the hue and as much chroma as fits in sRGB.</p>
<h2>Why tone</h2>
<p>WCAG contrast depends only on relative luminance, and tone (CIELAB L*) is a function of luminance alone. So a gap in tone guarantees a minimum contrast whatever the hue. The worst case for each gap:</p>
<div class="table-wrap" style="max-width:520px"><table class="data"><thead><tr><th>Tone gap</th><th>Worst-case contrast</th><th>Enough for</th></tr></thead><tbody>
${[30, 40, 45, 50, 51, 55, 60]
  .map((g) => {
    const c = contrastOfToneGap(g);
    return `<tr><td>${g}</td><td class="ratio">${fmt(c)}:1</td><td>${c >= 4.5 ? 'text' : c >= 3 ? 'icons, outlines, large text' : '—'}</td></tr>`;
  })
  .join('')}
</tbody></table></div>
<p style="margin-top:14px">HSL lightness does not work for this: ${hsl.map(([n, h]) => `${n.toLowerCase()} <span class="swatch" style="--c:${h};width:16px;height:16px"></span> has HSL lightness 50% but tone ${tone(h).toFixed(0)}, and white text on it measures ${fmt(contrast('#ffffff', h))}:1`).join('; ')}.</p>
<h2>Theme seeds</h2>
<p class="muted">Each ladder shows the seed at tones 0 to 100. The dots under it mark the roles that use the seed, in light and dark mode.</p>
${Object.entries(config.seeds.themes)
  .map(
    ([id, t]) => `<h3>${t.name}</h3>${seedCard('Neutral', t.neutral, usage('neutral', id))}${seedCard('Primary', t.primary, usage('primary', id))}${
      t.tones ? `<p class="muted" style="font-size:.86rem">Theme inputs: ${Object.entries(t.tones).map(([r, v]) => `<code>${r}</code> ${Object.entries(v).map(([m, x]) => `${m} tone ${x}`).join(', ')}`).join('; ')}</p>` : ''
    }`,
  )
  .join('')}
<h2>Accent seeds</h2>
${Object.entries(config.seeds.accents)
  .map(([, a]) => seedCard(`${esc(a.name)}${a.vetted ? '' : ' <span class="badge warn">probe</span>'}`, a))
  .join('')}
<h2>Status seeds</h2>
${Object.entries(config.seeds.status)
  .map(([k, s]) => seedCard(k, s, usage(k, 'berlin')))
  .join('')}`;
};

// --- today vs generated ------------------------------------------------------------

export const diff = (ctx) => {
  const { config } = ctx;
  const summary = ctx.comparison
    .map((c) => {
      const failToday = c.pairs.filter((p) => !p.before.pass).length;
      const failGen = c.pairs.filter((p) => !p.after.pass).length;
      return `<tr><td>${esc(c.name)}</td><td><code>${paletteId(c.combo)}</code></td><td>${c.pairs.length}</td><td>${badge(failToday === 0, failToday)}</td><td>${badge(failGen === 0, failGen)}</td></tr>`;
    })
    .join('');
  const perTheme = ctx.comparison
    .map((c) => {
      const names = Object.keys(c.before.tokens);
      const fails = c.pairs.filter((p) => !p.before.pass);
      return `<h2>${esc(c.name)}</h2>
<h3>Pairs that fail today</h3>
${fails.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Foreground on background</th><th>Target</th><th>Today</th><th>Generated</th></tr></thead><tbody>${fails
        .map(
          (p) => `<tr><td><span class="pair-sample" style="background:${p.before.bgHex};color:${p.before.fgHex}">Aa</span> <code>${p.before.fg}</code> on <code>${p.before.bg}</code></td><td>${p.before.min}</td><td>${badge(false, fmt(p.before.ratio))}</td><td>${badge(p.after.pass, fmt(p.after.ratio))}</td></tr>`,
        )
        .join('')}</tbody></table></div>` : '<p class="muted">None.</p>'}
<h3>Every value</h3>
<div class="table-wrap"><table class="data"><thead><tr><th>Role</th><th>Today</th><th></th><th>Generated</th><th></th><th>Tone change</th></tr></thead><tbody>${names
        .map((n) => {
          const b = c.before.tokens[n];
          const a = c.after.tokens[n];
          const dt = b.tone !== undefined && a.tone !== undefined ? a.tone - b.tone : null;
          return `<tr><td><code>${n}</code></td><td>${sw(b.hex)}</td><td class="mono">${b.hex}</td><td>${sw(a.hex)}</td><td class="mono">${a.hex}</td><td class="ratio">${dt === null ? '—' : (dt > 0 ? '+' : '') + dt.toFixed(1)}</td></tr>`;
        })
        .join('')}</tbody></table></div>`;
    })
    .join('');
  const newRoles = Object.keys(config.roles).filter((n) => !Object.values(ctx.comparison[0].before.tokens).length || !(n in ctx.comparison[0].before.tokens));
  return `
<h1>Today vs generated</h1>
<p class="lede">The same pairing rules applied to today's hand-picked palette (from <code>source/</code>) and to the generated palette that would replace it. This is the page to review before the apps switch over.</p>
<div class="table-wrap"><table class="data"><thead><tr><th>Today's theme</th><th>Generated as</th><th>Pairs checked</th><th>Failing today</th><th>Failing generated</th></tr></thead><tbody>${summary}</tbody></table></div>
<p class="muted" style="margin-top:10px">Pairs that use roles today's palette lacks are skipped. The generated palette adds ${newRoles.length} roles: ${newRoles.map((n) => `<code>${n}</code>`).join(', ')}.</p>
${perTheme}`;
};

// --- rules ----------------------------------------------------------------------------

export const rules = (ctx, rulesMd) => {
  const { pairing } = ctx.config;
  const table = pairing.rules
    .map((r) => {
      const pairs = r.pairs ?? r.bg.flatMap((bg) => r.fg.map((fg) => [bg, fg]));
      const bgs = [...new Set(pairs.map(([bg]) => bg))];
      return `<tr><td>${esc(r.name)}</td><td>${bgs.map((b) => `<code>${b}</code>`).join('<br>')}${r.over ? `<br><span class="muted">over ${r.over.join(' and ')}</span>` : ''}</td><td>${[...new Set(pairs.map(([, fg]) => fg))].map((f) => `<code>${f}</code>`).join('<br>')}</td><td>${pairing.targets[r.target].min}:1</td></tr>`;
    })
    .join('');
  return `
<h1>Rules</h1>
<p class="lede">How to use the roles. The table below is generated from <code>color/pairing.json</code>, the same file CI tests against, so it cannot drift from what is enforced.</p>
<h2>Pairing matrix</h2>
<div class="table-wrap"><table class="data"><thead><tr><th>Rule</th><th>Background</th><th>Allowed foregrounds</th><th>Minimum</th></tr></thead><tbody>${table}</tbody></table></div>
<div class="prose">${marked.parse(rulesMd.replace(/^# .*\n/, ''))}</div>`;
};

// --- downloads ------------------------------------------------------------------------

export const downloads = (ctx, files) => {
  const size = (f) => {
    const b = files[f];
    return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  };
  const item = (title, text, file) =>
    `<div class="dl-item"><div><b>${title}</b><div class="muted" style="font-size:.9rem">${text}</div></div><a class="m-btn tertiary" href="downloads/${file}" download>${icon('download', 'sm')} ${file.split('/').pop()} · ${size(file)}</a></div>`;
  const figma = ctx.collections.map((c) => item(esc(c.name), `${c.modes.map((m) => m.name).join(', ')}. ${c.modes[0].names.length} variables.`, `figma/${c.slug}.zip`)).join('');
  return `
<h1>Downloads</h1>
<p class="lede">Every file is built from the same commit as this site. Nothing here is edited by hand.</p>

<h2>Figma</h2>
<p>Two ways to get the palette into Figma. Both work on every plan.</p>
<div class="grid grid-3">
<div class="card"><h3 style="margin-top:0">Plugin (recommended)</h3>
<ol class="steps"><li>Download and unzip the plugin.</li><li>In the Figma desktop app: Plugins → Development → Import plugin from manifest, and pick <code>manifest.json</code>.</li><li>Run "Polkadot App colors" in the library file. It creates or updates one collection per theme and per accent, with every mode, and sets scopes and descriptions.</li></ol>
<p class="muted" style="font-size:.86rem">It updates variables by name and never deletes. Not yet tested against a live Figma file; report problems in the repo.</p></div>
<div class="card"><h3 style="margin-top:0">Native import</h3>
<ol class="steps"><li>Download a collection zip and unzip it. Each file is one mode.</li><li>In Figma: open the Variables panel, create a collection with the name shown, and import each file as a mode.</li><li>To update later, right-click a mode and choose Import mode.</li></ol>
<p class="muted" style="font-size:.86rem">The files use Figma's DTCG format with <code>com.figma.scopes</code>. Figma's native import is still rolling out and is strict about format, so the plugin is the safer route.</p></div>
<div class="card"><h3 style="margin-top:0">Why one collection per theme</h3><p>Figma's Professional and Organization plans allow 4 modes per collection, so each theme is a collection with Light, Dark and their high contrast versions. Accent roles live in their own collections so any theme can be combined with any accent.</p></div>
</div>
<div class="dl-list" style="margin-top:16px">
${item('Figma plugin', 'Imports every collection and mode in one run.', 'figma/polkadot-app-colors-plugin.zip')}
${item('All Figma collections', 'Every collection below in one zip, one folder per collection.', 'figma/all-collections.zip')}
${figma}
</div>

<h2>Code</h2>
<div class="dl-list">
${item('CSS custom properties', 'Set <code>data-theme</code>, <code>data-mode</code> and <code>data-contrast</code> (and optionally <code>data-accent</code>) on an ancestor.', 'css/colors.css')}
${item('Flat palette', 'Every palette (theme × mode × contrast × accent) as role → hex, with its failure count. Useful for scripts and diffs.', 'palette.json')}
${item('Report', 'Check results, today vs generated, and warnings, in Markdown.', 'report.md')}
</div>
<h3>CSS usage</h3>
<pre class="prose" style="max-width:820px;background:var(--bg-surface-nested);padding:14px;border-radius:12px;overflow-x:auto"><code>&lt;link rel="stylesheet" href="colors.css"&gt;
&lt;body data-theme="lisbon" data-mode="light" data-contrast="standard" data-accent="blue"&gt;

.card { background: var(--bg-surface-container); color: var(--fg-primary); }
.card small { color: var(--fg-secondary); }</code></pre>

<h2>DTCG tokens</h2>
<p>One file per theme, mode and contrast level, and one per accent. DTCG 2025.10 sRGB color objects, with each role's description and its derivation, tone and OKLCH under <code>$extensions["io.parity.polkadot-app"]</code>.</p>
<div class="dl-list">${Object.keys(files)
    .filter((f) => f.startsWith('dtcg/'))
    .map((f) => item(f.replace('dtcg/', '').replace('.tokens.json', ''), '', f))
    .join('')}</div>

<h2>Android and iOS</h2>
<p>The Kotlin and Swift libraries still ship today's palette from <code>source/</code>. They switch to the generated palette in phase 4 of the plan, keeping today's token names, so the apps see new values and new roles but no API break.</p>`;
};

export { derivation, modeName, expandRules, measurePair };
