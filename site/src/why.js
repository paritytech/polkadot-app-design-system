// "How it works": the case for generated colors, one step at a time. Every
// figure is computed from the real config and math; assets/why.js adds the
// live parts (the gap slider, the gamut plane, the pairs of the palette worn).

import { esc, seg, dot } from './layout.js';
import { MOON, SUN, word } from './landing.js';
import { contrast, contrastOfToneGap, formatHex, luminanceOfTone, solve } from '../../lib/color/math.js';

const fmt = (x) => x.toFixed(2);
const badge = (pass, text) => `<span class="badge ${pass ? 'pass' : 'fail'}">${text}</span>`;

const hslHex = (h, s, l) => {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return formatHex({ r: f(0), g: f(8), b: f(4) });
};

/** The best contrast a pair `gap` tones apart can have, wherever it sits. */
const bestOfToneGap = (gap) => {
  let best = 0;
  for (let t = 0; t + gap <= 100; t += 0.5) best = Math.max(best, (luminanceOfTone(t + gap) + 0.05) / (luminanceOfTone(t) + 0.05));
  return best;
};

// --- figures ------------------------------------------------------------------------

const HUES = Array.from({ length: 12 }, (_, i) => i * 30);

const strip = (label, hexes) => {
  const ratios = hexes.map((h) => contrast('#ffffff', h));
  return {
    min: Math.min(...ratios),
    max: Math.max(...ratios),
    html: `<figure class="w-strip"><figcaption>${label}</figcaption><div class="w-swatches">${hexes
      .map((h, i) => `<div class="w-swatch" style="background:${h}"><b>Aa</b><span>${fmt(ratios[i])}</span></div>`)
      .join('')}</div></figure>`,
  };
};

const CHART = { w: 640, h: 300, l: 48, r: 16, t: 14, b: 34 };
const gx = (g) => CHART.l + (g / 100) * (CHART.w - CHART.l - CHART.r);
const gy = (ratio) => CHART.t + (1 - Math.log(ratio) / Math.log(21)) * (CHART.h - CHART.t - CHART.b);

const gapChart = () => {
  const gaps = Array.from({ length: 101 }, (_, g) => g);
  const worst = gaps.map((g) => [g, contrastOfToneGap(g)]);
  const best = gaps.map((g) => [g, bestOfToneGap(g)]);
  const line = (pts) => pts.map(([g, r], i) => `${i ? 'L' : 'M'}${gx(g).toFixed(1)},${gy(r).toFixed(1)}`).join('');
  const band = `${line(worst)}${best
    .slice()
    .reverse()
    .map(([g, r]) => `L${gx(g).toFixed(1)},${gy(r).toFixed(1)}`)
    .join('')}Z`;
  const target = (ratio, label) =>
    `<line class="w-target" x1="${CHART.l}" x2="${CHART.w - CHART.r}" y1="${gy(ratio)}" y2="${gy(ratio)}"/><text class="w-target-label" x="${CHART.w - CHART.r - 4}" y="${gy(ratio) - 6}" text-anchor="end">${label}</text>`;
  const mark = (g) => `<circle class="w-mark" cx="${gx(g)}" cy="${gy(contrastOfToneGap(g))}" r="5"/>`;
  return `<svg class="w-chart" viewBox="0 0 ${CHART.w} ${CHART.h}" role="img" aria-label="Contrast against tone gap: the worst case reaches 3:1 at 40 tones and 4.5:1 at 51.">
  ${[1, 2, 3, 4.5, 7, 10, 21].map((r) => `<line class="w-grid" x1="${CHART.l}" x2="${CHART.w - CHART.r}" y1="${gy(r)}" y2="${gy(r)}"/><text class="w-tick" x="${CHART.l - 8}" y="${gy(r) + 4}" text-anchor="end">${r}:1</text>`).join('')}
  ${[0, 20, 40, 60, 80, 100].map((g) => `<text class="w-tick" x="${gx(g)}" y="${CHART.h - 12}" text-anchor="middle">${g}</text>`).join('')}
  <path class="w-band" d="${band}"/>
  <path class="w-worst" d="${line(worst)}"/>
  ${target(3, 'icons 3:1')}${target(4.5, 'text 4.5:1')}
  ${mark(40)}${mark(51)}
  <g id="w-cursor"><line class="w-cursor" y1="${CHART.t}" y2="${CHART.h - CHART.b}"/><circle class="w-cursor-dot" r="6"/></g>
</svg>`;
};

// --- the page ----------------------------------------------------------------------------

export const why = (ctx) => {
  const { config } = ctx;
  const vetted = ctx.results.filter((r) => r.vetted);
  const checks = vetted.reduce((n, r) => n + r.checks.pairs.length + r.checks.separation.length, 0);
  const failures = vetted.reduce((n, r) => n + r.checks.failures, 0);
  const todayFails = ctx.comparison.flatMap((c) => c.pairs.filter((p) => !p.before.pass).map((p) => ({ name: c.name, ...p })));

  // The worst of today's misses, one per foreground role, with what the generator makes for the same spot.
  const seen = new Set();
  const worst = todayFails
    .filter((p) => p.after?.pass)
    .sort((a, b) => a.before.ratio / a.before.min - b.before.ratio / b.before.min)
    .filter((p) => !seen.has(p.before.fg) && seen.add(p.before.fg))
    .slice(0, 4);
  const sample = (label, side, pass) =>
    `<div class="w-sample" style="background:${side.bgHex};color:${side.fgHex}"><small>${label}</small><b>Aa</b><span>${fmt(side.ratio)}:1</span>${badge(pass, pass ? 'passes' : `needs ${side.min}:1`)}</div>`;
  const failCards = worst
    .map(
      (p) => `<figure class="w-fail">
      <div class="w-fail-pair">${sample('Today', p.before, false)}${sample('Generated', p.after, true)}</div>
      <figcaption><b>${esc(p.name)}</b> <code>${p.before.fg}</code> on <code>${p.before.bg}</code></figcaption>
    </figure>`,
    )
    .join('');

  const hsl = strip('Same HSL lightness: 50%', HUES.map((h) => hslHex(h, 1, 0.5)));
  const toned = strip('Same tone: 50', HUES.map((h) => solve(50, 0.2, h).hex));

  const seedRoles = {};
  for (const [name, r] of Object.entries(config.roles)) if (r.seed) (seedRoles[r.seed] ??= []).push(name);
  const textPairs = config.pairing.rules
    .filter((r) => r.target === 'text' && !r.over)
    .flatMap((r) => r.pairs ?? r.bg.flatMap((bg) => r.fg.map((fg) => [bg, fg])));
  const seeds = {
    themes: Object.fromEntries(Object.entries(config.seeds.themes).map(([id, t]) => [id, { name: t.name, primary: [...t.primary.components.slice(1), t.primary.hex], neutral: [...t.neutral.components.slice(1), t.neutral.hex] }])),
    accents: Object.fromEntries(Object.entries(config.seeds.accents).filter(([, a]) => a.vetted).map(([id, a]) => [id, [...a.components.slice(1), a.hex]])),
    status: Object.fromEntries(Object.entries(config.seeds.status).map(([id, s]) => [id, [...s.components.slice(1), s.hex]])),
    roles: Object.fromEntries(['primary', 'neutral', 'accent', 'error'].map((k) => [k, seedRoles[k] ?? []])),
    textPairs,
    chart: CHART,
    gaps: Array.from({ length: 101 }, (_, g) => [+contrastOfToneGap(g).toFixed(3), +bestOfToneGap(g).toFixed(3)]),
  };

  const rows = [
    ['A new theme', 'A hundred hex values, chosen and reviewed by eye', 'Two seeds'],
    ['Dark mode', 'A second palette to pick and keep in step', 'The same table, other column'],
    ['High contrast', 'A third palette, so usually skipped', 'Built in, for every theme'],
    ['Accessibility', 'Found later, in audits', 'Settled by tone gaps, measured on every change'],
    ['Figma and code', 'Two copies that drift', 'Generated from the same files'],
    ['A review', 'A wall of changed hex values', 'One seed or tone, with every palette it moves'],
  ];

  return `
<script type="application/json" id="w-data">${JSON.stringify(seeds)}</script>

<section class="l-hero w-hero">
  <div class="l-wrap">
    <p class="kicker l-rise">How it works</p>
    <h1 class="l-display l-rise">Why the<br>math wins.</h1>
    <p class="l-lede l-rise">Hand-picked palettes look right and fail quietly. Here contrast is settled before a single color exists, then measured anyway. Six short steps.</p>
    <div class="l-switch l-rise">
      ${seg('theme', Object.entries(config.seeds.themes).map(([id, t]) => [id, `${dot(t.primary.hex)}${esc(t.name)}`]), 'lg')}
      ${seg('mode', [['light', SUN, 'Light'], ['dark', MOON, 'Dark']], 'lg icons')}
    </div>
  </div>
</section>

<section class="l-section w-step">
  <div class="l-wrap">
    <p class="l-kicker">1 · The problem</p>
    <h2 class="l-h2">Picked by eye, failed by numbers.</h2>
    <p class="l-sub">Today's ${word(ctx.comparison.length).toLowerCase()} themes were chosen with care. ${todayFails.length} of their pairs still miss the contrast they need. The worst ones, next to what the generator makes for the same spot:</p>
    <div class="w-fails">${failCards}</div>
  </div>
</section>

<section class="l-section w-step">
  <div class="l-wrap">
    <p class="l-kicker">2 · The trap</p>
    <h2 class="l-h2">A color picker's lightness lies.</h2>
    <p class="l-sub">Give twelve hues the same HSL lightness and white text on them runs from ${fmt(hsl.min)} to ${fmt(hsl.max)}:1. Your eye agrees: the yellow looks pale, the blue looks deep. HSL lightness is arithmetic on the RGB channels, not what you see.</p>
    ${hsl.html}
    <p class="l-sub">Tone is lightness as people see it. Give the same hues the same tone and white text stays at ${fmt(toned.min)} to ${fmt(toned.max)}:1.</p>
    ${toned.html}
  </div>
</section>

<section class="l-section w-step">
  <div class="l-wrap w-split">
    <div>
      <p class="l-kicker">3 · The trick</p>
      <h2 class="l-h2">Contrast is a function of tone.</h2>
      <p class="l-sub">WCAG measures contrast from luminance, the light a color sends to your eye. Tone, CIELAB L*, is that same luminance on a scale your eye reads evenly. So two tones fix the contrast between them. Hue and chroma can't move it.</p>
      <div class="w-formula">
        <div><code>contrast = (Y₁ + 0.05) / (Y₂ + 0.05)</code><span>Y is luminance, 0 to 1</span></div>
        <div><code>tone = 116 · ∛Y − 16</code><span>0 is black, 100 is white</span></div>
      </div>
    </div>
    <figure class="w-chart-card">
      ${gapChart()}
      <label class="l-range w-gap"><span>Tone gap</span><input type="range" id="w-gap" min="0" max="100" value="51"></label>
      <p class="w-readout" id="w-readout">A gap of 51 tones gives at least ${fmt(contrastOfToneGap(51))}:1, wherever the pair sits.</p>
      <figcaption>The band is everywhere a pair with that gap can sit, from the dark end to the light end. Its bottom edge is the worst case: ${fmt(contrastOfToneGap(40))}:1 at 40 tones, enough for icons, and ${fmt(contrastOfToneGap(51))}:1 at 51, enough for text.</figcaption>
    </figure>
  </div>
</section>

<section class="l-section w-step">
  <div class="l-wrap w-split reverse">
    <figure class="w-plane-card">
      <div class="seg nums w-seeds" id="w-seed"><span class="seg-hl" aria-hidden="true"></span>${['primary', 'neutral', 'accent', 'error']
        .map((k, i) => `<button type="button" data-value="${k}" aria-pressed="${i === 0}">${k[0].toUpperCase()}${k.slice(1)}</button>`)
        .join('')}</div>
      <div class="w-plane">
        <canvas id="w-canvas" width="96" height="101" aria-hidden="true"></canvas>
        <div class="w-dots" id="w-dots"></div>
        <span class="w-axis y">tone</span><span class="w-axis x">chroma</span>
      </div>
      <figcaption id="w-plane-caption">Every sRGB color of this seed's hue: tone up, chroma right. The dots are the roles made from it, in the mode you're viewing.</figcaption>
    </figure>
    <div>
      <p class="l-kicker">4 · The color</p>
      <h2 class="l-h2">Hue and chroma come along.</h2>
      <p class="l-sub">A seed brings a hue and a chroma in OKLCH, where equal steps look equal. For each role the generator finds the color at exactly the role's tone. Where sRGB can't hold that much chroma at that tone, chroma gives way. Tone never does.</p>
    </div>
  </div>
</section>

<section class="l-section w-step">
  <div class="l-wrap">
    <p class="l-kicker">5 · The table</p>
    <h2 class="l-h2">Every pair, far enough apart.</h2>
    <p class="l-sub" id="w-pairs-summary">Every text pair in the palette this page wears, from its text's tone to its background's.</p>
    <div class="w-pairs" id="w-pairs" style="--rows:${textPairs.length}"></div>
  </div>
</section>

<section class="l-section w-step">
  <div class="l-wrap">
    <p class="l-kicker">6 · The proof</p>
    <h2 class="l-h2">Then we check anyway.</h2>
    <p class="l-sub">The math sets the colors. Measuring keeps everyone honest, including the math.</p>
    <div class="w-proof">
      <div><b>${checks.toLocaleString('en')}</b><span>contrast and separation checks on every change, on the final hex values</span></div>
      <div><b>${failures}</b><span>failing right now. One failure and the palette doesn't ship.</span></div>
      <div><b>${config.overrides.length}</b><span>exceptions. Each one needs an id, a reason, an approver and a date.</span></div>
    </div>
  </div>
</section>

<section class="l-section w-step">
  <div class="l-wrap">
    <p class="l-kicker">What changes</p>
    <h2 class="l-h2">Picked versus generated.</h2>
    <div class="w-versus">
      <div class="w-versus-head"><span></span><span>Picked by hand</span><span>Generated</span></div>
      ${rows.map(([what, picked, generated]) => `<div class="w-versus-row"><b>${what}</b><span>${picked}</span><span>${generated}</span></div>`).join('')}
    </div>
    <nav class="l-more" aria-label="Go deeper">
      ${[
        ['seeds.html', 'Seeds and tones', 'Every seed and the ladder it makes'],
        ['matrix.html', 'Pairing matrix', 'Every allowed pair, measured live'],
        ['diff.html', 'Today vs generated', 'Every role, before and after'],
        ['rules.html', 'Rules', 'Which role goes where'],
      ]
        .map(([href, name, text]) => `<a href="${href}"><b>${name}</b><span>${text}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`)
        .join('')}
    </nav>
  </div>
</section>`;
};
