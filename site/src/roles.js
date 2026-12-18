// "Roles": what each color is for. How a role name is built, then every family
// of roles on a small piece of real UI, painted only by the roles listed beside
// it. assets/roles.js links the two: point at the UI to see its roles, or at a
// role to see where it goes.

import { esc, seg, segHighlight, dot } from './layout.js';
import { MOON, SUN, roleName } from './landing.js';

const v = (name) => `var(--${name.replace(/\./g, '-')})`;

/**
 * One painted piece of the specimens. Its colors come only from the roles
 * named here, and the same names go in data-roles, so what the page says an
 * element wears is what it wears.
 */
const at = (label, paint, inner = '') => {
  const { tag = 'div', cls = '', bg, fg, stroke, line, cutout, ring, glow, hoverBg, hoverFg, style = '' } = paint;
  const css = [
    bg && `--r-bg:${v(bg)}`,
    fg && `--r-fg:${v(fg)}`,
    stroke && `--r-stroke:inset 0 0 0 1.5px ${v(stroke)}`,
    line && `--r-stroke:inset 0 -1px 0 ${v(line)}`,
    cutout && `--r-stroke:0 0 0 3px ${v(cutout)}`,
    glow && `--r-glow:0 0 0 4px ${v(glow)}`,
    ring && `outline:2px solid ${v(ring)};outline-offset:2px`,
    hoverBg && `--r-hover-bg:${v(hoverBg)}`,
    hoverFg && `--r-hover-fg:${v(hoverFg)}`,
    style,
  ].filter(Boolean);
  const roles = [bg, fg, stroke, line, cutout, glow, ring].filter(Boolean);
  const hover = [hoverBg, hoverFg].filter(Boolean);
  const classes = [cls, (hoverBg || hoverFg) && 'r-hoverable'].filter(Boolean).join(' ');
  return `<${tag}${classes ? ` class="${classes}"` : ''} data-label="${esc(label)}" data-roles="${roles.join(' ')}"${hover.length ? ` data-hover="${hover.join(' ')}"` : ''} style="${css.join(';')}">${inner}</${tag}>`;
};

const icon = (d, cls = 'r-icon') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  checks: '<path d="m2 13 4 4 8-9"/><path d="m11 16 1 1 8-9"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
  warn: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
};

// --- reading a name -------------------------------------------------------------------

const NAMES = [
  [
    'bg.surface.container',
    [
      ['bg', 'Paints', 'A fill. Something sits on it.'],
      ['surface', 'Kind', 'A place content sits.'],
      ['container', 'Depth', 'One step up from the page: cards, sheets, incoming bubbles.'],
    ],
  ],
  [
    'fg.secondary',
    [
      ['fg', 'Paints', 'Text or an icon.'],
      ['secondary', 'Loudness', 'Read second: timestamps, subtitles. The quietest text allowed.'],
    ],
  ],
  [
    'bg.action.primary-hover',
    [
      ['bg', 'Paints', 'A fill.'],
      ['action', 'Kind', 'Something you press.'],
      ['primary', 'Loudness', 'The one thing the screen wants you to do.'],
      ['hover', 'State', 'While a pointer rests on it.'],
    ],
  ],
  [
    'bg.surface.container-inverted',
    [
      ['bg', 'Paints', 'A fill.'],
      ['surface', 'Kind', 'A place content sits.'],
      ['container', 'Depth', 'One step up from the page.'],
      ['inverted', 'Flipped', 'Dark in light mode, light in dark mode: your own messages, tooltips.'],
    ],
  ],
  [
    'fg.on-error',
    [
      ['fg', 'Paints', 'Text or an icon.'],
      ['on-error', 'Sits on', 'Made for one fill only, bg.status.error, and checked against it.'],
    ],
  ],
  [
    'stroke.tertiary',
    [
      ['stroke', 'Paints', 'A line or an outline.'],
      ['tertiary', 'Strength', 'Lines count up: primary is the faintest divider, tertiary the outline that marks a control.'],
    ],
  ],
];

/** The name cut into its words, each with what it tells you. */
const anatomy = ([name, parts], i) => {
  let pos = 0;
  const words = parts.map(([text, kind, says]) => {
    const start = name.indexOf(text, pos);
    const sep = name.slice(pos, start);
    pos = start + text.length;
    return `<span class="r-word"><code>${sep ? `<span class="r-sep">${sep}</span>` : ''}${text}</code><small>${kind}</small><span>${says}</span></span>`;
  });
  return `<div class="r-anatomy" data-name="${name}"${i ? ' hidden' : ''}>
    <div class="r-anatomy-swatch" style="background:${v(name)}"></div>
    <div class="r-words">${words.join('')}</div>
  </div>`;
};

/** The words every name is made of, each shown in the roles it names. */
const vocabulary = () => {
  const card = (title, text, visual) => `<div class="r-vocab"><div class="r-vocab-visual" aria-hidden="true">${visual}</div><h3>${title}</h3><p>${text}</p></div>`;
  const chip = (bg, fg, text) => `<span class="r-vchip" style="background:${v(bg)};color:${v(fg)}">${text}</span>`;
  return [
    card(
      '<code>bg</code> <code>fg</code> <code>stroke</code>',
      'The first word says what a role paints: a fill, text and icons, or a line. <code>focus</code>, <code>media</code> and <code>avatar</code> are their own small sets.',
      `<span class="r-v-paint" style="background:${v('bg.surface.container')};color:${v('fg.primary')};box-shadow:inset 0 0 0 1.5px ${v('stroke.tertiary')}">Aa</span>`,
    ),
    card(
      '<code>main</code> <code>container</code> <code>nested</code>',
      'Depth. The page, a card on the page, something inside the card. Each is a few tones apart from the next, so the layers stay visible.',
      `<span class="r-v-depth" style="background:${v('bg.surface.main')}"><span style="background:${v('bg.surface.container')}"><span style="background:${v('bg.surface.nested')}"></span></span></span>`,
    ),
    card(
      '<code>primary</code> <code>secondary</code> <code>tertiary</code>',
      'How loud. Read first, read second, and for icons: not read at all. Actions use the same words for the main button and the ones that step back.',
      `<span class="r-v-loud"><b style="color:${v('fg.primary')}">Primary</b><span style="color:${v('fg.secondary')}">Secondary</span><span class="r-v-icons" style="color:${v('fg.tertiary')}">${icon(I.bell)}${icon(I.search)}${icon(I.pin)}</span></span>`,
    ),
    card(
      '<code>inverted</code>',
      'The same role with the mode flipped: dark surfaces in light mode, light ones in dark. Everything on them has an inverted twin.',
      `<span class="r-v-pair">${chip('bg.surface.container', 'fg.primary', 'Their message')}${chip('bg.surface.container-inverted', 'fg.primary-inverted', 'Yours')}</span>`,
    ),
    card(
      '<code>on-…</code>',
      'Made for one fill. Whatever the theme, <code>fg.on-accent</code> is the only text that goes on <code>bg.accent</code>.',
      `<span class="r-v-pair">${chip('bg.accent', 'fg.on-accent', 'on-accent')}${chip('bg.status.error', 'fg.on-error', 'on-error')}</span>`,
    ),
    card(
      '<code>hover</code> <code>active</code> <code>disabled</code>',
      'States. A hover role is its role moved a few tones; point at the buttons below to see them.',
      `<span class="r-v-pair">${at('Primary button', { tag: 'span', cls: 'r-vchip', bg: 'bg.action.primary', fg: 'fg.primary-inverted', hoverBg: 'bg.action.primary-hover' }, 'Hover me')}${chip('bg.action.disabled', 'fg.disabled', 'Disabled')}</span>`,
    ),
  ].join('');
};

// --- the families ---------------------------------------------------------------------

const FAMILIES = [
  {
    id: 'surfaces',
    kicker: 'Surfaces',
    title: 'Where things sit.',
    sub: 'Three steps of depth: the page, a container on it, and something nested inside that. Inverted surfaces flip the mode for what has to stand apart, like your own messages.',
    roles: ['bg.surface.main', 'bg.surface.container', 'bg.surface.nested', 'bg.surface.container-inverted', 'bg.surface.nested-inverted', 'bg.surface.overlay'],
    specimen: () =>
      at(
        'Page',
        { cls: 'r-spec r-col', bg: 'bg.surface.main' },
        `${at('Title', { tag: 'b', cls: 'r-h', fg: 'fg.primary' }, 'Weekend')}
        ${at('Card', { cls: 'r-card', bg: 'bg.surface.container' }, `${at('Card title', { tag: 'b', fg: 'fg.primary' }, 'Trip to the lake')}${at('Nested in the card', { cls: 'r-nested', bg: 'bg.surface.nested' }, `${icon(I.pin)}${at('Text', { tag: 'span', fg: 'fg.primary' }, 'Shared location')}`)}`)}
        <div class="r-thread">
          ${at('Incoming message: a container', { cls: 'r-bubble in', bg: 'bg.surface.container' }, at('Message text', { tag: 'span', fg: 'fg.primary' }, 'Who brings the boat?'))}
          ${at('Your message: inverted container', { cls: 'r-bubble out', bg: 'bg.surface.container-inverted' }, `${at('Reply preview: nested inverted', { cls: 'r-reply', bg: 'bg.surface.nested-inverted' }, at('Quoted text', { tag: 'span', fg: 'fg.secondary-inverted' }, 'Who brings the boat?'))}${at('Message text', { tag: 'span', fg: 'fg.primary-inverted' }, 'I will!')}`)}
        </div>
        ${at('Overlay: the scrim behind a sheet', { cls: 'r-scrim', bg: 'bg.surface.overlay' }, at('Sheet: a container', { cls: 'r-sheet', bg: 'bg.surface.container' }, `<i class="r-grab"></i>${at('Sheet title', { tag: 'b', fg: 'fg.primary' }, 'Share trip')}`))}`,
      ),
  },
  {
    id: 'text',
    kicker: 'Text and icons',
    title: 'How loud.',
    sub: 'Primary is read first, secondary second, and that is where text stops: tertiary is for icons you never have to read. Inverted surfaces get inverted twins of each.',
    roles: ['fg.primary', 'fg.secondary', 'fg.tertiary', 'fg.placeholder', 'fg.disabled', 'fg.link', 'fg.primary-inverted', 'fg.secondary-inverted', 'fg.tertiary-inverted'],
    specimen: () =>
      at(
        'Card',
        { cls: 'r-spec r-col', bg: 'bg.surface.container' },
        `<div class="r-row">
          <div class="r-row-main">${at('Name', { tag: 'b', fg: 'fg.primary' }, 'Anna Petrova')}${at('Subtitle', { tag: 'span', cls: 'r-small', fg: 'fg.secondary' }, 'last seen 5 minutes ago')}</div>
          ${at('Icon', { tag: 'span', fg: 'fg.tertiary' }, icon(I.bell))}
        </div>
        ${at('Search field', { cls: 'r-field', bg: 'bg.action.tertiary' }, `${at('Icon', { tag: 'span', fg: 'fg.tertiary' }, icon(I.search))}${at('Placeholder', { tag: 'span', fg: 'fg.placeholder' }, 'Search messages')}`)}
        ${at('Body text', { tag: 'p', cls: 'r-p', fg: 'fg.primary' }, `Tones keep every line here readable. ${at('Link', { tag: 'a', fg: 'fg.link', hoverFg: 'fg.link-hover', style: 'text-decoration:underline' }, 'How?')}`)}
        ${at('Disabled control', { tag: 'span', cls: 'r-small', fg: 'fg.disabled' }, 'Export chat · not available offline')}
        <div class="r-thread">${at('Your message', { cls: 'r-bubble out', bg: 'bg.surface.container-inverted' }, `${at('Message text', { tag: 'span', fg: 'fg.primary-inverted' }, 'Sounds good!')}<span class="r-meta">${at('Time', { tag: 'span', fg: 'fg.secondary-inverted' }, '12:04')}${at('Read icon', { tag: 'span', fg: 'fg.tertiary-inverted' }, icon(I.checks))}</span>`)}</div>`,
      ),
  },
  {
    id: 'actions',
    kicker: 'Actions',
    title: 'Things you press.',
    sub: 'Primary is the one thing the screen wants you to do; secondary and tertiary step back. Each action has a hover tone, so point at the buttons. On an inverted surface, use the inverted set.',
    roles: ['bg.action.primary', 'bg.action.secondary', 'bg.action.tertiary', 'bg.action.disabled', 'bg.action.active', 'bg.action.error', 'bg.action.primary-inverted', 'bg.action.secondary-inverted', 'bg.action.tertiary-inverted'],
    specimen: () => {
      const btn = (label, bg, fg, text) => at(label, { tag: 'span', cls: 'r-btn', bg, fg, hoverBg: `${bg}-hover` }, text);
      return at(
        'Page',
        { cls: 'r-spec r-col', bg: 'bg.surface.main' },
        `<div class="r-btns">${btn('Primary button', 'bg.action.primary', 'fg.primary-inverted', 'Send')}${btn('Secondary button', 'bg.action.secondary', 'fg.primary', 'Cancel')}${btn('Tertiary button', 'bg.action.tertiary', 'fg.primary', 'Add')}${at('Disabled button', { tag: 'span', cls: 'r-btn', bg: 'bg.action.disabled', fg: 'fg.disabled' }, 'Pay')}</div>
        ${at('Switch track', { cls: 'r-segs', bg: 'bg.action.tertiary' }, `${at('Selected segment', { tag: 'span', bg: 'bg.action.active', fg: 'fg.primary' }, 'Chats')}${at('Segment', { tag: 'span', fg: 'fg.secondary' }, 'Calls')}${at('Segment', { tag: 'span', fg: 'fg.secondary' }, 'Files')}`)}
        ${at('Destructive action', { tag: 'span', cls: 'r-btn wide', bg: 'bg.action.error', fg: 'fg.error' }, 'Delete chat')}
        ${at('Inverted surface', { cls: 'r-inv', bg: 'bg.surface.container-inverted' }, `${at('Text', { tag: 'span', cls: 'r-small', fg: 'fg.secondary-inverted' }, 'On an inverted surface')}<div class="r-btns">${btn('Primary button, inverted', 'bg.action.primary-inverted', 'fg.primary', 'Join')}${btn('Secondary button, inverted', 'bg.action.secondary-inverted', 'fg.primary-inverted', 'Later')}${btn('Tertiary button, inverted', 'bg.action.tertiary-inverted', 'fg.primary-inverted', 'Mute')}</div>`)}`,
      );
    },
  },
  {
    id: 'accent',
    kicker: 'Accent',
    title: 'The color you pick.',
    sub: 'The accent is the one color a person chooses. It marks what is new, what is on and where you are: badges, switches, links and the focus ring.',
    pick: 'accent',
    roles: ['bg.accent', 'fg.on-accent', 'bg.accent-container', 'fg.on-accent-container', 'fg.link', 'focus.ring'],
    specimen: () =>
      at(
        'Card',
        { cls: 'r-spec r-col', bg: 'bg.surface.container' },
        `<div class="r-row">
          <div class="r-row-main">${at('Name', { tag: 'b', fg: 'fg.primary' }, 'Lake trip')}${at('Subtitle', { tag: 'span', cls: 'r-small', fg: 'fg.secondary' }, 'Anna: I will!')}</div>
          ${at('Unread badge', { tag: 'span', cls: 'r-badge', bg: 'bg.accent', fg: 'fg.on-accent', hoverBg: 'bg.accent-hover' }, '3')}
        </div>
        <div class="r-row">${at('Label', { tag: 'span', fg: 'fg.primary' }, 'Notifications')}${at('Switch, on', { tag: 'span', cls: 'r-switch on', bg: 'bg.accent' }, at('Thumb', { tag: 'i', bg: 'fg.on-accent' }))}</div>
        ${at('Accent container', { cls: 'r-banner', bg: 'bg.accent-container', fg: 'fg.on-accent-container' }, `${icon(I.pin)}<span>New: pin the chats you love.</span>`)}
        ${at('Focused field', { cls: 'r-field', bg: 'bg.action.tertiary', ring: 'focus.ring' }, `${at('Typed text', { tag: 'span', fg: 'fg.primary' }, 'Lake')}<i class="r-caret" style="background:${v('bg.accent')}"></i>`)}
        ${at('Link', { tag: 'a', cls: 'r-small', fg: 'fg.link', hoverFg: 'fg.link-hover', style: 'text-decoration:underline' }, 'Notification settings')}`,
      ),
  },
  {
    id: 'status',
    kicker: 'Status',
    title: 'Good, bad, careful.',
    sub: 'On a surface, status is text and icons. As a fill it is bg.status, and only its own fg.on- color goes on top. Outlines that carry a status reach 3:1 on every surface.',
    roles: ['fg.error', 'fg.success', 'fg.warning', 'bg.status.error', 'fg.on-error', 'bg.status.success', 'fg.on-success', 'bg.status.warning', 'fg.on-warning', 'stroke.error', 'stroke.success', 'stroke.warning', 'focus.error'],
    specimen: () => {
      const toast = (kind, text, ic) => at(`${kind[0].toUpperCase()}${kind.slice(1)} toast`, { cls: 'r-toast', bg: `bg.status.${kind}`, fg: `fg.on-${kind}`, hoverBg: `bg.status.${kind}-hover` }, `${icon(ic)}<span>${text}</span>`);
      const line = (kind, text, ic) => at(`${kind[0].toUpperCase()}${kind.slice(1)} text`, { tag: 'span', cls: 'r-status', fg: `fg.${kind}` }, `${icon(ic)}${text}`);
      const tag = (kind, text) => at(`${kind[0].toUpperCase()}${kind.slice(1)} outline`, { tag: 'span', cls: 'r-tag', stroke: `stroke.${kind}`, fg: `fg.${kind}` }, text);
      return at(
        'Card',
        { cls: 'r-spec r-col', bg: 'bg.surface.container' },
        `${toast('error', 'Message not sent', I.alert)}${toast('success', 'Payment received', I.ok)}${toast('warning', 'Low balance', I.warn)}
        <div class="r-lines">${line('error', 'Wrong code', I.alert)}${line('success', 'Verified', I.ok)}${line('warning', 'Expires soon', I.warn)}</div>
        <div class="r-btns">${tag('error', 'Failed')}${tag('success', 'Paid')}${tag('warning', 'Pending')}</div>
        ${at('Field in error', { cls: 'r-field', bg: 'bg.action.tertiary', stroke: 'stroke.error', glow: 'focus.error' }, at('Typed text', { tag: 'span', fg: 'fg.primary' }, '12 34 5'))}
        ${at('Error text', { tag: 'span', cls: 'r-small', fg: 'fg.error' }, 'The code has six digits.')}`,
      );
    },
  },
  {
    id: 'lines',
    kicker: 'Lines, selection and fills',
    title: 'Structure, not content.',
    sub: 'Dividers are decoration and can be faint. The outline that marks a control is not: stroke.tertiary reaches 3:1 on every surface. The fills are fg.primary at 6, 10 and 16%, so they work in light and dark.',
    roles: ['stroke.primary', 'stroke.secondary', 'stroke.tertiary', 'stroke.primary-inverted', 'stroke.cutout', 'bg.selection.container-active', 'bg.selection.container-hover', 'bg.fill.subtle', 'bg.fill.medium', 'bg.fill.strong'],
    specimen: () => {
      const person = (initials, color) => at(`Avatar with a cutout ring`, { tag: 'span', cls: 'r-ava', bg: `avatar.bg.${color}`, fg: `avatar.fg.${color}`, cutout: 'stroke.cutout' }, initials);
      const row = (name, paint, inner) => at(name, { cls: 'r-li', ...paint }, inner);
      return at(
        'Card',
        { cls: 'r-spec r-col', bg: 'bg.surface.container' },
        `<div class="r-list">
          ${row('List row with a divider', { line: 'stroke.primary', hoverBg: 'bg.selection.container-hover' }, `${at('Text', { tag: 'span', fg: 'fg.primary' }, 'Photos')}${at('Chip', { tag: 'span', cls: 'r-chip-pill', bg: 'bg.fill.medium', fg: 'fg.primary' }, '128')}`)}
          ${row('Selected row', { bg: 'bg.selection.container-active', line: 'stroke.primary' }, `${at('Text', { tag: 'span', fg: 'fg.primary' }, 'Files')}${at('Checkbox, checked', { tag: 'span', cls: 'r-check', bg: 'bg.action.primary', fg: 'fg.primary-inverted' }, icon('<path d="m6 12.5 4 4 8-9"/>'))}`)}
          ${row('List row with a divider', { line: 'stroke.primary', hoverBg: 'bg.selection.container-hover' }, `${at('Text', { tag: 'span', fg: 'fg.primary' }, 'Links')}${at('Checkbox outline', { tag: 'span', cls: 'r-check', stroke: 'stroke.tertiary' })}`)}
        </div>
        ${at('Stronger divider', { tag: 'span', cls: 'r-rule', bg: 'stroke.secondary' })}
        <div class="r-row">
          <div class="r-avas">${person('AP', 'sapphire')}${person('JK', 'emerald')}${person('MS', 'garnet')}</div>
          ${at('Switch, off', { tag: 'span', cls: 'r-switch', bg: 'bg.fill.strong' }, at('Thumb', { tag: 'i', bg: 'bg.surface.container' }))}
        </div>
        ${at('Input outline', { cls: 'r-field', stroke: 'stroke.tertiary' }, at('Placeholder', { tag: 'span', fg: 'fg.placeholder' }, 'Name the group'))}
        <div class="r-skel">${at('Loading skeleton', { tag: 'span', bg: 'bg.fill.subtle' })}${at('Loading skeleton', { tag: 'span', bg: 'bg.fill.subtle' })}</div>
        ${at('Inverted surface', { cls: 'r-inv r-inv-list', bg: 'bg.surface.container-inverted' }, `${at('Row with an inverted divider', { cls: 'r-li', line: 'stroke.primary-inverted' }, at('Text', { tag: 'span', fg: 'fg.primary-inverted' }, 'Reply'))}${at('Row', { cls: 'r-li' }, at('Text', { tag: 'span', fg: 'fg.primary-inverted' }, 'Forward'))}`)}`,
      );
    },
  },
  {
    id: 'media',
    kicker: 'Over media',
    title: 'The same in every theme.',
    sub: 'A photo can be any color, so nothing over it follows the theme. Text sits on a scrim, controls on a round fill, both in white.',
    roles: ['media.backdrop', 'media.scrim', 'media.control-fill', 'media.fg', 'media.fg-secondary'],
    specimen: () =>
      at(
        'Viewer backdrop',
        { cls: 'r-spec r-media', bg: 'media.backdrop' },
        `<div class="r-photo" role="img" aria-label="A photo"></div>
        ${at('Scrim behind the top bar', { cls: 'r-media-bar', bg: 'media.scrim' }, `${at('Close', { tag: 'span', fg: 'media.fg' }, icon(I.close))}<span class="r-col tight">${at('Sender', { tag: 'b', fg: 'media.fg' }, 'Anna Petrova')}${at('Date', { tag: 'span', cls: 'r-small', fg: 'media.fg-secondary' }, 'Yesterday, 18:20')}</span>`)}
        ${at('Play control', { cls: 'r-play', bg: 'media.control-fill', fg: 'media.fg' }, icon(I.play))}
        ${at('Time on a scrim', { tag: 'span', cls: 'r-time', bg: 'media.scrim', fg: 'media.fg' }, '0:42')}`,
      ),
  },
  {
    id: 'avatars',
    kicker: 'Avatars and illustration',
    title: 'Color that labels.',
    sub: 'Each avatar color is a fill and a foreground at fixed tones, so every one reads alike in every theme. Illustration roles tint badges and artwork with the theme’s primary hue.',
    roles: null, // set from the config: every avatar and illustration role
    stack: true,
    specimen: (config) => {
      const colors = Object.keys(config.roles)
        .filter((r) => r.startsWith('avatar.bg.'))
        .map((r) => r.slice('avatar.bg.'.length));
      return at(
        'Card',
        { cls: 'r-spec r-col', bg: 'bg.surface.container' },
        `<div class="r-ava-grid">${colors.map((c) => at(`Avatar: ${c}`, { tag: 'span', cls: 'r-ava', bg: `avatar.bg.${c}`, fg: `avatar.fg.${c}` }, c.slice(0, 2).toUpperCase())).join('')}</div>
        <div class="r-illo">
          ${at('Illustration, light', { cls: 'r-illo-bg', bg: 'bg.illustration.light' }, `${at('Illustration, light muted', { tag: 'span', cls: 'r-illo-ring', bg: 'bg.illustration.light-muted' })}${at('Illustration, dark muted', { tag: 'span', cls: 'r-illo-dot', bg: 'bg.illustration.dark-muted' })}${at('Badge: illustration dark', { tag: 'span', cls: 'r-illo-badge', bg: 'bg.illustration.dark', fg: 'fg.primary-inverted' }, 'New')}`)}
        </div>`,
      );
    },
  },
];

// --- the role list ---------------------------------------------------------------------

const SEEDS = { neutral: "the theme's neutral (its primary's hue at a low chroma)", primary: "the theme's primary seed", accent: 'the accent', error: 'the error seed', success: 'the success seed', warning: 'the warning seed' };
const seedName = (s) => SEEDS[s] ?? `the ${s.split('.').pop()} avatar seed`;
const pair = ([light, dark]) => `<span class="r-t" data-m="light">${light}</span> in light, <span class="r-t" data-m="dark">${dark}</span> in dark`;
const moved = (n) => `${Math.abs(n)} tones ${n < 0 ? 'darker' : 'lighter'}`;

/** How the generator makes a role, in words, for every theme at once. */
const recipe = (name, r, themes) => {
  if (r.fixed) return 'Fixed: the same value in every theme.';
  if (r.alias) return `The same value as <code>${r.alias}</code>.`;
  if (r.onFill) return `White where that reaches 4.5:1 on <code>${r.onFill}</code>, else a dark tone of its hue.`;
  if (r.alpha !== undefined) return `<code>${r.from}</code> at ${Math.round(r.alpha * 100)}% opacity.`;
  if (r.shift) return `<code>${r.from}</code> moved ${moved(r.shift[0])} in light, ${moved(r.shift[1])} in dark.`;
  // A theme that sets its own tone says so only while it is worn (ownStyle).
  const own = themes
    .filter(([, t]) => t.tones?.[name])
    .map(([id, t]) => `<span class="r-own" data-own="${id}">${t.name} sets its own: ${Object.entries(t.tones[name]).map(([m, tone]) => `<span class="r-t" data-m="${m}">${tone}</span> in ${m}`).join(', ')}.</span>`);
  return [`<span class="r-base">From ${seedName(r.seed)} at tone ${pair(r.tone)}.</span>`, r.high && `High contrast: ${r.high[0]} and ${r.high[1]}.`, ...own].filter(Boolean).join(' ');
};

/** Which themes set their own tone for a role, per mode: "berlin-light". */
const ownTones = (name, themes) => themes.flatMap(([id, t]) => Object.keys(t.tones?.[name] ?? {}).map((m) => `${id}-${m}`));

/** Shows a theme's own tones while it is worn, and stops the base tone it replaces from standing out. */
const ownStyle = (themes) =>
  `<style>${themes
    .filter(([, t]) => t.tones)
    .flatMap(([id]) => [
      `:root[data-theme="${id}"] .r-own[data-own="${id}"]{display:inline}`,
      ...['light', 'dark'].map((m) => `:root[data-theme="${id}"][data-mode="${m}"] .r-recipe[data-own~="${id}-${m}"] .r-base .r-t{font-weight:inherit;color:inherit}`),
    ])
    .join('')}</style>`;

const roleRow = (name, config, states = []) => {
  const r = config.roles[name];
  const themes = Object.entries(config.seeds.themes);
  return `<li class="r-role" tabindex="0" data-role="${name}">
    <span class="r-sw" style="--c:${v(name)}"></span>
    <div class="r-role-main">
      <code class="r-name">${roleName(name)}</code>
      ${r.use ? `<p class="r-use">${esc(r.use)}</p>` : ''}
      <p class="r-recipe"${ownTones(name, themes).length ? ` data-own="${ownTones(name, themes).join(' ')}"` : ''}>${recipe(name, r, themes)}</p>
      ${states.length ? `<p class="r-states">${states.map((s) => `<span class="r-state" data-role="${s}"><i style="--c:${v(s)}"></i>${s.slice(name.length + 1)}</span>`).join('')}</p>` : ''}
    </div>
    <span class="r-val" data-val="${name}"><b>#——————</b><i>&nbsp;</i></span>
  </li>`;
};

/** A role's states (its -hover) are listed with it instead of on their own row. */
const statesOf = (name, config) => Object.keys(config.roles).filter((r) => r === `${name}-hover`);

export const roles = (ctx) => {
  const { config } = ctx;
  const all = Object.keys(config.roles);
  // Each avatar's fill sits next to its foreground.
  const avatars = all.filter((r) => r.startsWith('avatar.')).sort((a, b) => a.split('.')[2].localeCompare(b.split('.')[2]) || a.localeCompare(b));
  const families = FAMILIES.map((f) => ({ ...f, roles: f.roles ?? [...all.filter((r) => r.startsWith('bg.illustration.')), ...avatars] }));

  const shown = new Set(families.flatMap((f) => f.roles.flatMap((r) => [r, ...statesOf(r, config)])));
  const rest = all.filter((r) => !shown.has(r));

  const sections = families.map((f) => {
    const specimen = f.specimen(config);
    // Every role listed beside a specimen has to be in it, or the page would point at nothing.
    for (const r of f.roles) {
      const named = new RegExp(`data-(roles|hover)="[^"]*(?<![\\w.-])${r.replace(/\./g, '\\.')}(?![\\w.-])`);
      if (!named.test(specimen)) throw new Error(`roles.html: ${f.id} lists ${r}, but its specimen never uses it`);
    }
    return `
<section class="l-section r-family" id="${f.id}">
  <div class="l-wrap">
    <p class="l-kicker">${f.kicker}</p>
    <h2 class="l-h2">${f.title}</h2>
    <p class="l-sub">${f.sub}</p>
    ${f.pick ? `<div class="r-pick">${seg(f.pick, Object.entries(config.seeds.accents).filter(([, a]) => a.vetted).map(([id, a]) => [id, `${dot(a.hex)}${esc(a.name)}`]))}</div>` : ''}
    <div class="r-split${f.stack ? ' stack' : ''}">
      <figure class="r-figure">
        ${specimen}
        <figcaption class="r-inspect" aria-live="polite"><span class="r-hint">Point at anything to see the roles it wears.</span></figcaption>
      </figure>
      <ul class="r-roles">${f.roles.map((r) => roleRow(r, config, statesOf(r, config))).join('')}</ul>
    </div>
  </div>
</section>`;
  });

  const jump = families.map((f) => `<a href="#${f.id}">${f.kicker}</a>`).join('');

  return `${ownStyle(Object.entries(config.seeds.themes))}
<section class="l-hero r-hero">
  <div class="l-wrap">
    <p class="kicker l-rise">Roles</p>
    <h1 class="l-display l-rise">What goes<br>where.</h1>
    <p class="l-lede l-rise">Every color in the app is a role, and its name says where it goes. Learn the few words names are made of, then point at anything below to see exactly which colors it wears.</p>
    <div class="l-switch l-rise">
      ${seg('theme', Object.entries(config.seeds.themes).map(([id, t]) => [id, `${dot(t.primary.hex)}${esc(t.name)}`]), 'lg')}
      ${seg('mode', [['light', SUN, 'Light'], ['dark', MOON, 'Dark']], 'lg icons')}
    </div>
    <nav class="r-jump l-rise" aria-label="Families">${jump}<a href="#rest">Everything else</a></nav>
  </div>
</section>

<section class="l-section">
  <div class="l-wrap">
    <p class="l-kicker">Read a name</p>
    <h2 class="l-h2">A name is a sentence.</h2>
    <p class="l-sub">Read it left to right: what it paints, what kind of thing, how deep or how loud, and when. Pick one.</p>
    <div class="r-namebox">
      <div class="seg r-names" id="r-names">${segHighlight}${NAMES.map(([n], i) => `<button type="button" data-value="${n}" aria-pressed="${i === 0}">${roleName(n)}</button>`).join('')}</div>
      ${NAMES.map(anatomy).join('')}
    </div>
    <div class="r-vocabs">${vocabulary()}</div>
  </div>
</section>
${sections.join('')}
<section class="l-section" id="rest">
  <div class="l-wrap">
    <p class="l-kicker">Everything else</p>
    <h2 class="l-h2">The rest of the set.</h2>
    <p class="l-sub">Roles the sections above don't show: inverted selection, gradients, shadows and one that is on its way out.</p>
    <ul class="r-roles r-rest">${rest.map((r) => roleRow(r, config)).join('')}</ul>
    <nav class="l-more" aria-label="Go deeper">
      ${[
        ['tokens.html', 'Tokens', 'Every role in every palette, with how it was made'],
        ['matrix.html', 'Pairing matrix', 'What may sit on what, measured live'],
        ['rules.html', 'Rules', 'The usage rules, in full'],
      ]
        .map(([href, name, text]) => `<a href="${href}"><b>${name}</b><span>${text}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`)
        .join('')}
    </nav>
  </div>
</section>
<script>
  // Each role's value in the palette the page wears, read from its custom
  // property as the page is parsed, so the numbers never flash a default.
  // Redrawn on every palette change (assets/app.js).
  (function () {
    var lin = function (c) {
      c /= 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    var toneOf = function (hex) {
      var n = parseInt(hex.slice(1, 7), 16);
      var y = 0.2126729 * lin(n >> 16) + 0.7151522 * lin((n >> 8) & 255) + 0.072175 * lin(n & 255);
      return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (y * 24389) / 27;
    };
    var fill = function () {
      var style = getComputedStyle(document.documentElement);
      var vals = document.querySelectorAll('[data-val]');
      for (var i = 0; i < vals.length; i++) {
        var hex = style.getPropertyValue('--' + vals[i].dataset.val.replace(/\\./g, '-')).trim();
        var alpha = hex.length === 9 ? Math.round((parseInt(hex.slice(7), 16) / 255) * 100) : 100;
        vals[i].firstChild.textContent = hex || '—';
        vals[i].lastChild.textContent = !hex ? '' : alpha < 100 ? alpha + '% opacity' : 'tone ' + Math.round(toneOf(hex));
      }
    };
    fill();
    document.addEventListener('palettechange', fill);
  })();
</script>`;
};
