// Phone screen mockups. Markup only: every color comes from site.css through
// palette roles (--bg-*, --fg-*) and usage slots (--u-*).

const ICON_PATHS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  send: '<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  checks: '<path d="M2.5 12.5L7 17l9.5-9.5M12 16l1 1 9.5-9.5"/>',
  mute: '<path d="M9 6.5L13 3.5v17l-4-3H5.5v-8H9M17 9l4 6M21 9l-4 6"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  share: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6.5h14V13"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  warning: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  chat: '<path d="M4 5.5h16v11H9l-5 4z"/>',
  wallet: '<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M15.5 12.5h2M3.5 9.5h17"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c1.2-4 4-5.5 7.5-5.5s6.3 1.5 7.5 5.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pay: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.5 10c0-1.3 1.1-2 2.5-2s2.5.7 2.5 2-1.2 1.6-2.5 2-2.5.8-2.5 2 1.1 2 2.5 2 2.5-.7 2.5-2"/>',
  phone: '<path d="M6.5 4h3l1.5 4-2 1.5a10 10 0 005.5 5.5L16 13l4 1.5v3A2.5 2.5 0 0117.5 20 14 14 0 014 6.5 2.5 2.5 0 016.5 4z"/>',
};

export const icon = (name, cls = '') =>
  `<svg class="m-icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;

const avatar = (name, initials, size = '') =>
  `<div class="m-avatar ${size}" style="background:var(--avatar-bg-${name});color:var(--avatar-fg-${name})">${initials}</div>`;

const statusBar = () => `<div class="m-status"><span>9:41</span><span>●●●</span></div>`;

export const MEDIA = {
  snow: 'Bright photo',
  night: 'Dark photo',
  white: 'Pure white',
  black: 'Pure black',
  busy: 'Busy pattern',
  gradient: 'Gradient',
};
export const mediaUrl = (name) => `assets/media/${name}.svg`;

const chatList = () => `
${statusBar()}
<div class="m-title">Chats</div>
<div class="m-search">${icon('search', 'sm')}<span>Search</span></div>
<div class="m-body">
  ${[
    ['amethyst', 'AL', 'Alice Lovelace', 'Sent you 25 DOT', '12:04', '3'],
    ['sapphire', 'GH', 'Gavin\'s Group', 'Sam: see you at the meetup tonight', '11:52', '12'],
    ['topaz', 'KE', 'Kwame Edusei', 'Photo', '10:17', ''],
    ['emerald', 'MJ', 'Mira Jovanović', 'Thanks, that worked 🙏', 'Yesterday', '', true],
    ['turquoise', 'RS', 'Ravi Shankar', 'Typing…', 'Mon', ''],
    ['ruby', 'PS', 'Polkadot Support', 'Your ticket was resolved', 'Sun', ''],
  ]
    .map(
      ([color, ini, name, msg, time, unread, muted]) => `
  <div class="m-row">${avatar(color, ini)}
    <div class="m-row-main">
      <div class="m-row-top"><span class="m-row-name">${name}</span><span class="m-row-time">${time}</span></div>
      <div class="m-row-msg"><span>${msg}</span>${muted ? `<span class="m-muted-icon">${icon('mute', 'sm')}</span>` : ''}${unread ? `<span class="m-unread">${unread}</span>` : ''}</div>
    </div>
  </div>`,
    )
    .join('')}
</div>
<div class="m-dock">
  <div class="m-dock-item active">${icon('chat')}Chats</div>
  <div class="m-dock-item">${icon('wallet')}Wallet<span class="m-dot"></span></div>
  <div class="m-dock-item">${icon('grid')}Apps</div>
  <div class="m-dock-item">${icon('user')}Profile</div>
</div>`;

const chatThread = (media = 'snow') => `
${statusBar()}
<div class="m-top">
  <div class="m-iconbtn">${icon('back')}</div>
  ${avatar('amethyst', 'AL', 'sm')}
  <div style="flex:1"><div class="m-name">Alice Lovelace</div><div class="m-sub">online</div></div>
  <div class="m-iconbtn">${icon('phone', 'sm')}</div>
</div>
<div class="m-body bottom">
  <div class="m-thread">
    <div class="m-pill">Today</div>
    <div class="m-bubble in">Did the payment for the tickets go through?<div class="m-meta">12:01 · edited</div></div>
    <div class="m-bubble out">
      <div class="m-reply"><b>Alice</b><span>Did the payment for the tickets go through?</span></div>
      Sending it now
      <div class="m-meta">12:02 ${icon('checks', 'sm')}</div>
    </div>
    <div class="m-bubble out">
      <div class="m-amount">25 DOT</div>
      <div style="font-size:13px">≈ $112.40</div>
      <div class="m-meta"><span class="m-out-status">${icon('check', 'sm')}Completed</span> · 12:03</div>
    </div>
    <div class="m-separator">2 new messages</div>
    <div class="m-media-msg" style="background-image:url(${mediaUrl(media)})"><div class="m-play-sm">${icon('play')}</div><span class="m-media-time">0:42 · 12:04</span></div>
    <div class="m-bubble in">Got it, thank you! Here is the video from last night<div class="m-meta">12:04</div></div>
  </div>
</div>
<div class="m-composer">
  <div class="m-iconbtn">${icon('plus')}</div>
  <div class="m-input"><span>Message</span><small>0/4096</small></div>
  <div class="m-send">${icon('send')}</div>
</div>`;

const mediaViewer = (media = 'snow') => `
<div class="m-viewer">
  <div class="m-viewer-img" style="background-image:url(${mediaUrl(media)})"></div>
  <div class="m-viewer-bar">
    ${icon('back')}
    <div style="flex:1"><div class="m-name" style="font-weight:600">Alice Lovelace</div><div class="m-sub">Today at 12:04</div></div>
    ${icon('more')}
  </div>
  <div class="m-play">${icon('play')}</div>
  <div class="m-fail-pill">Upload failed · Tap to retry</div>
  <div class="m-viewer-controls">
    <div class="m-seek"></div>
    <div class="m-times"><span>0:16</span><span>0:42</span></div>
    <div class="m-viewer-actions">
      <div class="m-iconbtn">${icon('share', 'sm')}</div>
      <div class="m-iconbtn">${icon('download', 'sm')}</div>
      <div class="m-iconbtn">${icon('close', 'sm')}</div>
    </div>
  </div>
</div>`;

const signTransaction = () => `
${statusBar()}
<div class="m-title">Swap</div>
<div class="m-section">
  <div class="m-skel" style="height:120px;border-radius:18px"></div>
  <div class="m-skel" style="height:16px;width:60%;margin-top:14px"></div>
  <div class="m-skel" style="height:16px;width:40%;margin-top:8px"></div>
</div>
<div class="m-scrim"></div>
<div class="m-sheet">
  <div class="m-handle"></div>
  <h4>Sign transaction</h4>
  <div class="muted" style="font-size:13.5px;color:var(--fg-secondary)">dex.polkadot.app wants you to sign</div>
  <div class="m-code">assetConversion.swapExactTokensForTokens(path: [DOT, USDC], amountIn: 25 000 000 000, amountOutMin: 111 200 000)</div>
  <div class="m-kv"><span>Network fee</span><span>0.0151 DOT</span></div>
  <div class="m-kv"><span>Account</span><span>Main · 14Gj…Wx9</span></div>
  <div class="m-notice">${icon('warning', 'sm')}<span>This app is not verified. Check the details before signing.</span></div>
  <div class="m-btns two">
    <div class="m-btn destructive">Reject</div>
    <div class="m-btn primary">Sign</div>
  </div>
</div>`;

const forms = () => `
${statusBar()}
<div class="m-title">Send</div>
<div class="m-section">
  <div class="m-segment"><span class="on">Address</span><span>Contact</span><span>QR</span></div>
</div>
<div class="m-section">
  <div class="m-label">Recipient</div>
  <div class="m-field placeholder">Address or username</div>
</div>
<div class="m-section">
  <div class="m-label">Amount</div>
  <div class="m-field focused">25.5<span class="m-caret"></span></div>
  <div class="m-help">Available: 1,204.33 DOT</div>
</div>
<div class="m-section">
  <div class="m-label">Memo</div>
  <div class="m-field error">this is way too long for a memo</div>
  <div class="m-help error">Memo must be 32 characters or fewer</div>
</div>
<div class="m-section">
  <div class="m-toggles">
    <div class="m-toggle-row"><span>Keep-alive</span><span class="m-switch on"></span></div>
    <div class="m-toggle-row"><span>Save contact</span><span class="m-switch"></span></div>
    <div class="m-toggle-row"><span style="display:flex;gap:10px;align-items:center"><span class="m-check on">${icon('check', 'sm')}</span>I checked the address</span><span class="m-badge">New</span></div>
  </div>
</div>
<div class="m-section">
  <div class="m-field disabled">Network: Polkadot Asset Hub</div>
</div>
<div class="m-section">
  <div class="m-btns two">
    <div class="m-btn secondary">Cancel</div>
    <div class="m-btn primary">Review</div>
  </div>
</div>`;

const buttons = () => `
${statusBar()}
<div class="m-title">Buttons</div>
<div class="m-section"><div class="m-label">Primary · hover · loading · disabled</div>
  <div class="m-btns two">
    <div class="m-btn primary sm">Continue</div><div class="m-btn primary hover sm">Continue</div>
    <div class="m-btn loading sm"><span class="m-spinner"></span>Signing</div><div class="m-btn disabled sm">Continue</div>
  </div>
</div>
<div class="m-section"><div class="m-label">Secondary · tertiary · destructive</div>
  <div class="m-btns two">
    <div class="m-btn secondary sm">Cancel</div><div class="m-btn tertiary sm">Skip</div>
    <div class="m-btn destructive sm">Delete chat</div><div class="m-btn disabled sm">Delete chat</div>
  </div>
</div>
<div class="m-section"><div class="m-label">Accent and links</div>
  <div class="m-toggles" style="padding:12px 14px">
    <span class="m-accent-chip">Recommended</span>
    <p style="margin:10px 0 0;font-size:14px">By continuing you accept the <a href="#" style="color:var(--fg-link)">terms of use</a>.</p>
  </div>
</div>
<div class="m-section"><div class="m-label">Recovery phrase</div>
  <div class="m-seed">${['ocean', 'velvet', 'harbor', 'mirror', 'cactus', 'lunar', 'pepper', 'gentle', 'orbit']
    .map((w, i) => `<span><i>${i + 1}</i>${w}</span>`)
    .join('')}</div>
</div>
<div class="m-section"><div class="m-label">Product widget</div>
  <div class="m-widget"><b>Staking</b><div style="font-size:13px;color:var(--fg-secondary)">Earn up to 14.2% per year</div><div class="m-widget-btn">Start staking</div></div>
</div>`;

const feedback = () => `
${statusBar()}
<div class="m-title">Activity</div>
<div class="m-section" style="display:grid;gap:8px">
  <div class="m-toast success">${icon('check', 'sm')}Payment sent</div>
  <div class="m-toast error">${icon('warning', 'sm')}Could not reach the network</div>
  <div class="m-toast warning">${icon('info', 'sm')}Your backup is incomplete</div>
</div>
<div class="m-section">
  <div class="m-label">Loading</div>
  ${[0, 1, 2]
    .map(
      () => `<div style="display:flex;gap:12px;align-items:center;margin:10px 0"><div class="m-skel" style="width:42px;height:42px;border-radius:50%"></div><div style="flex:1"><div class="m-skel" style="height:12px;width:70%"></div><div class="m-skel" style="height:10px;width:45%;margin-top:7px"></div></div></div>`,
    )
    .join('')}
</div>
<div class="m-section">
  <div class="m-label">Tooltip</div>
  <span class="m-tooltip">Scan a QR code to pay</span>
</div>
<div class="m-section">
  <div class="m-label">Nesting</div>
  <div style="background:var(--bg-surface-container);border-radius:16px;padding:12px">
    <div style="font-size:13px;color:var(--fg-secondary)">Container</div>
    <div style="background:var(--bg-surface-nested);border-radius:12px;padding:10px;margin-top:8px;font-size:13px">Nested
      <div class="m-btn tertiary sm" style="margin-top:8px">Tertiary action</div>
    </div>
  </div>
</div>`;

export const SCREENS = [
  { id: 'chats', name: 'Chat list', render: chatList },
  { id: 'thread', name: 'Chat thread', render: chatThread, media: true },
  { id: 'viewer', name: 'Media viewer', render: mediaViewer, media: true },
  { id: 'sign', name: 'Sign transaction', render: signTransaction },
  { id: 'forms', name: 'Forms and controls', render: forms },
  { id: 'buttons', name: 'Buttons, links, badges', render: buttons },
  { id: 'feedback', name: 'Feedback and surfaces', render: feedback },
];

/**
 * A phone frame. `follow` lists the attributes that track the page controls;
 * the others stay fixed. Today's palette frames show a placeholder when the
 * combination does not exist today.
 */
export const phone = (attrs, inner, { follow = 'theme mode contrast accent', cls = '' } = {}) => {
  const a = { palette: 'generated', theme: 'berlin', mode: 'dark', contrast: 'standard', accent: 'blue', ...attrs };
  return `<div class="phone ${cls}" data-palette="${a.palette}" data-theme="${a.theme}" data-mode="${a.mode}" data-contrast="${a.contrast}" data-accent="${a.accent}" data-follow="${follow}">${inner}<div class="missing-today"><p>Today's palette has no <span class="if-light">light</span><span class="if-dark">dark</span> version of this theme.</p></div></div>`;
};
