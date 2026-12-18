// The landing page: the themes, and the idea behind them. Everything that
// recolors does so through the palette's custom properties; assets/landing.js
// adds the live parts (tone ladders, the contrast lab, measured ratios).

import { esc, seg, segHighlight, dot } from './layout.js';
import { SCREENS, phone, icon } from './screens.js';
import { contrastOfToneGap } from '../../lib/color/math.js';

const PLAN = 'https://github.com/paritytech/polkadot-app-design-system/blob/main/docs/color-system/PLAN.md';
const screen = (id) => SCREENS.find((s) => s.id === id);
const render = (id) => (screen(id).media ? screen(id).render('snow') : screen(id).render());

export const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>';
export const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

const ladder = (id) => `<div class="l-ladder" id="${id}" aria-hidden="true">${Array.from({ length: 11 }, (_, i) => `<span><i>${i * 10}</i></span>`).join('')}</div>`;

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
/** "Four", or "14" once words run out. */
export const word = (n) => WORDS[n] ?? n.toLocaleString('en');
const n = (count, one, many) => `${count.toLocaleString('en')} ${count === 1 ? one : many}`;

/** A role name that may break after its dots and dashes, never inside a word. */
export const roleName = (name) => name.replace(/([.-])/g, '$1<wbr>');

const role = (name) => `<div class="l-role"><span class="l-role-sw" style="background:var(--${name.replace(/\./g, '-')})"></span><code>${roleName(name)}</code><span class="l-role-tone" data-tone="${name}">tone –</span></div>`;

const pair = (fg, bg) =>
  `<div class="l-pair" style="background:var(--${bg.replace(/\./g, '-')});color:var(--${fg.replace(/\./g, '-')})"><span class="l-pair-aa">Aa</span><span class="l-pair-name">${roleName(fg)}<br>on ${roleName(bg)}</span><b data-ratio="${fg}|${bg}">–</b></div>`;

export const landing = (ctx) => {
  const { config } = ctx;
  const themes = Object.entries(config.seeds.themes);
  const accents = Object.entries(config.seeds.accents).filter(([, a]) => a.vetted);
  const vetted = ctx.results.filter((r) => r.vetted);
  const checks = vetted.reduce((n, r) => n + r.checks.pairs.length + r.checks.separation.length, 0);
  const failures = vetted.reduce((n, r) => n + r.checks.failures, 0);
  const todayFailures = ctx.comparison.reduce((n, c) => n + c.pairs.filter((p) => !p.before.pass).length, 0);
  const roles = Object.keys(config.roles).length;
  const seeds = {
    themes: Object.fromEntries(
      themes.map(([id, t]) => [id, { name: t.name, neutral: [...t.neutral.components.slice(1), t.neutral.hex], primary: [...t.primary.components.slice(1), t.primary.hex] }]),
    ),
    accents: Object.fromEntries(accents.map(([id, a]) => [id, { name: a.name, seed: [...a.components.slice(1), a.hex] }])),
  };
  const gap = (g) => contrastOfToneGap(g).toFixed(2);

  return `
<script type="application/json" id="l-seeds">${JSON.stringify(seeds)}</script>

<section class="l-hero">
  <div class="l-wrap l-hero-grid">
    <div class="l-hero-copy">
      <a class="l-pill l-rise" href="${PLAN}">Preview <span>The apps still ship today's colors</span></a>
      <h1 class="l-display l-rise">Every color,<br>computed.</h1>
      <p class="l-lede l-rise">A few seed colors and one table of tones make every color in the Polkadot App. Each pair is checked for contrast before it ships.</p>
      <div class="l-switch l-rise">
        ${seg('theme', themes.map(([id, t]) => [id, `${dot(t.primary.hex)}${esc(t.name)}`]), 'lg')}
        ${seg('mode', [['light', SUN, 'Light'], ['dark', MOON, 'Dark']], 'lg icons')}
      </div>
      <div class="l-rise">
        ${ladder('l-hero-ladder')}
        <div class="l-pins" id="l-hero-pins" aria-hidden="true">
          <span class="l-pin-span"></span>
          <span class="l-pin" data-pin="bg.surface.main"><i></i><b>Page</b></span>
          <span class="l-pin" data-pin="fg.primary"><i></i><b>Text</b></span>
          <span class="l-pin-gap"><b></b></span>
        </div>
        <p class="l-caption" id="l-hero-caption">The theme's primary seed, from tone 0 to 100.</p>
      </div>
    </div>
    <div class="l-hero-phones" aria-hidden="true">
      <div class="l-hp l-hp-left">${phone({}, render('chats'), { follow: 'theme mode accent' })}</div>
      <div class="l-hp l-hp-right">${phone({}, render('sign'), { follow: 'theme mode accent' })}</div>
      <div class="l-hp l-hp-center">${phone({}, render('thread'), { follow: 'theme mode accent' })}</div>
    </div>
  </div>
</section>

<section class="l-answer">
  <div class="l-wrap l-answer-grid">
    <div class="l-score">
      <b class="l-big" id="l-zero">${failures.toLocaleString('en')}</b>
      <span>${failures === 1 ? 'failing contrast check' : 'failing contrast checks'} in ${n(vetted.length, 'generated palette', 'generated palettes')}</span>
    </div>
    <div class="l-score today">
      <b class="l-big">${todayFailures.toLocaleString('en')}</b>
      <span>of the same checks ${todayFailures === 1 ? 'fails' : 'fail'} in today's ${n(ctx.comparison.length, 'theme', 'themes')}</span>
    </div>
    <p class="l-answer-note">${n(checks, 'check runs', 'checks run')} on every change, on the final hex values. A palette that fails one doesn't ship.</p>
  </div>
</section>

<section class="l-section">
  <div class="l-wrap l-idea">
    <div class="l-idea-copy">
      <p class="l-kicker">The idea</p>
      <h2 class="l-h2">Contrast lives in tone.</h2>
      <p>Tone is lightness the way your eye sees it, from 0 for black to 100 for white. Contrast depends on tone and nothing else.</p>
      <p>Keep text 51 tones from its background and it reaches ${gap(51)}:1 or more, whatever the hue. Icons need 40 tones for ${gap(40)}:1.</p>
      <p class="muted">So the table sets tones, and a theme only brings its hues. Try to make it fail: drag the hue and the background as far as they go. Then pick 30, a gap that looks fine by eye.</p>
      <a class="l-idea-link" href="why.html">Why this beats picking colors ${ARROW}</a>
    </div>
    <div class="l-lab" id="l-lab">
      <div class="l-lab-sample" id="l-lab-sample">
        <span class="l-lab-aa">Aa</span>
        <span class="l-lab-text">Did the payment for the tickets go through?</span>
      </div>
      <div class="l-lab-readout">
        <b id="l-lab-ratio">–</b>
        <span class="badge" id="l-lab-badge"></span>
        <span class="l-lab-tones" id="l-lab-tones"></span>
      </div>
      <p class="l-lab-low" id="l-lab-low"></p>
      <label class="l-range"><span>Hue</span><input type="range" id="l-hue" min="0" max="359" value="300"></label>
      <label class="l-range"><span>Background tone</span><input type="range" id="l-bg" min="51" max="100" value="95"></label>
      <div class="l-range"><span>Tone gap</span>
        <div class="seg nums" id="l-gap">${segHighlight}${[30, 40, 51].map((g) => `<button type="button" data-value="${g}" aria-pressed="${g === 51}">${g}</button>`).join('')}</div>
      </div>
      ${ladder('l-lab-ladder')}
    </div>
  </div>
</section>

<section class="l-section">
  <div class="l-wrap">
    <p class="l-kicker">From seed to screen</p>
    <h2 class="l-h2">Seeds in, palettes out.</h2>
    <div class="l-steps">
      <div class="l-step">
        <span class="l-step-n">1</span>
        <h3>Seeds</h3>
        <p>A theme is one seed, its primary. The neutral for surfaces and text takes the primary's hue at a low chroma, so any color makes a whole theme. Accents and status colors are seeds too. A seed brings a hue and a chroma, nothing more.</p>
        <div class="l-seeds">${["Neutral", "Primary", "Accent"].map((n) => `<span class="l-seed"><i data-seed="${n.toLowerCase()}"></i>${n}</span>`).join("")}</div>
      </div>
      <div class="l-step">
        <span class="l-step-n">2</span>
        <h3>Roles</h3>
        <p>${n(roles, 'role', 'roles')}. Each one takes a seed and a tone for light and for dark, and another for high contrast.</p>
        <div class="l-roles">${['bg.surface.main', 'fg.primary', 'fg.secondary', 'bg.action.primary', 'bg.accent'].map(role).join('')}</div>
      </div>
      <div class="l-step">
        <span class="l-step-n">3</span>
        <h3>Checks</h3>
        <p>The pairing matrix says which text may sit on which surface. Every pair is measured in every palette, and anything under its target fails the build.</p>
        <div class="l-pairs">${pair('fg.secondary', 'bg.surface.container')}${pair('fg.primary-inverted', 'bg.action.primary')}${pair('fg.on-accent', 'bg.accent')}</div>
      </div>
    </div>
  </div>
</section>

<section class="l-section">
  <div class="l-wrap">
    <p class="l-kicker">Themes</p>
    <h2 class="l-h2">${themes.length === 1 ? 'One city.' : `${word(themes.length)} cities.`} One table.</h2>
    <p class="l-sub">Same roles, same tones. Only the seeds change. Pick one and the page follows.</p>
    <div class="l-themes" data-control="theme" style="--cols:${themes.length <= 4 ? themes.length : themes.length % 3 === 0 ? 3 : 4}">
      ${themes
        .map(
          ([id, t]) => `<div class="l-theme" data-palette="generated" data-theme="${id}" data-mode="light" data-contrast="standard" data-accent="blue" data-follow="mode contrast accent">
        <div class="l-theme-head"><span class="l-theme-name" style="--chars:${Math.max(6, [...t.name].length)}">${esc(t.name)}</span><span class="l-theme-seeds">${dot(t.neutral.hex)}${dot(t.primary.hex)}</span></div>
        <div class="l-theme-phone">${phone({ theme: id }, render('thread'), { follow: 'mode contrast accent' })}</div>
        <button type="button" data-value="${id}" aria-label="Use ${esc(t.name)}"></button>
      </div>`,
        )
        .join('')}
    </div>
  </div>
</section>

<section class="l-section">
  <div class="l-wrap">
    <p class="l-kicker">Modes</p>
    <h2 class="l-h2">Light, dark, and louder.</h2>
    <p class="l-sub">Every theme comes in light and dark. Each has a high-contrast table too, for people who turn contrast up on their phone.</p>
    <div class="l-modes">
      ${[
        ['light', 'standard', 'Light'],
        ['dark', 'standard', 'Dark'],
        ['light', 'high', 'Light, high contrast'],
        ['dark', 'high', 'Dark, high contrast'],
      ]
        .map(([mode, contrast, name]) => `<figure class="l-mode"><div class="l-mode-phone">${phone({ mode, contrast }, render('chats'), { follow: 'theme accent' })}</div><figcaption>${name}</figcaption></figure>`)
        .join('')}
    </div>
  </div>
</section>

<section class="l-section">
  <div class="l-wrap l-accent">
    <div>
      <p class="l-kicker">Accents</p>
      <h2 class="l-h2">Any accent, measured again.</h2>
      <p class="l-sub">Accents are seeds too. Swap one in and the links, switches, badges and focus rings are regenerated and checked against every surface.</p>
      ${seg('accent', accents.map(([id, a]) => [id, `${dot(a.hex)}${esc(a.name)}`]), 'lg')}
    </div>
    <div class="l-accent-phones">
      <div class="l-mode-phone">${phone({}, render('forms'), { follow: 'theme mode accent' })}</div>
      <div class="l-mode-phone">${phone({}, render('buttons'), { follow: 'theme mode accent' })}</div>
    </div>
  </div>
</section>

<section class="l-section">
  <div class="l-wrap">
    <p class="l-kicker">Use it</p>
    <h2 class="l-h2">Take it with you.</h2>
    <div class="l-take">
      <a class="l-tile" href="downloads/figma/polkadot-app-colors-plugin.zip" download>
        <b>Figma</b><span>A plugin that creates every collection and mode in one run.</span><em>${icon('download', 'sm')} Plugin</em>
      </a>
      <a class="l-tile" href="downloads/css/colors.css" download>
        <b>CSS</b><span>Custom properties. Set <code>data-theme</code> and <code>data-mode</code> and go.</span><em>${icon('download', 'sm')} colors.css</em>
      </a>
      <a class="l-tile" href="downloads.html">
        <b>Tokens</b><span>DTCG 2025.10 files for every palette, and a flat palette.json.</span><em>All downloads ${ARROW}</em>
      </a>
    </div>
    <nav class="l-more" aria-label="Look closer">
      ${[
        ['why.html', 'How it works', 'The math, and why it beats picking by eye'],
        ['roles.html', 'Roles', 'What each color is for, and how to read its name'],
        ['mockups.html', 'Mockups', `${word(SCREENS.length)} app screens, today's palette next to the new one`],
        ['edges.html', 'Edge cases', 'Photos, status colors in bubbles, clashing accents'],
        ['matrix.html', 'Pairing matrix', 'Every allowed pair, measured live'],
        ['seeds.html', 'Seeds and tones', 'How each seed becomes a ladder'],
        ['diff.html', 'Today vs new', 'Every role, before and after'],
        ['rules.html', 'Rules', 'Which role goes where'],
      ]
        .map(([href, name, text]) => `<a href="${href}"><b>${name}</b><span>${text}</span>${ARROW}</a>`)
        .join('')}
    </nav>
  </div>
</section>`;
};
