// "Roles": the live parts. The name picker, and each family's specimen tied to
// its role list: point at a piece of UI to see the roles it wears, or at a role
// to see every place it paints. A tap or click keeps the choice in view.

import { placeHighlights } from './app.js';

const PAINTED = '[data-roles]:not([data-roles=""])';
const words = (s) => (s ? s.split(' ') : []);
const v = (role) => `var(--${role.replace(/\./g, '-')})`;
const code = (role) => `<code><i style="--c:${v(role)}"></i>${role}</code>`;

// --- reading a name -----------------------------------------------------------------

const names = document.getElementById('r-names');
names.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;
  for (const b of names.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
  placeHighlights();
  for (const a of document.querySelectorAll('.r-anatomy')) a.hidden = a.dataset.name !== button.dataset.value;
});

// --- a family -------------------------------------------------------------------------

const family = (section) => {
  const figure = section.querySelector('.r-figure');
  const caption = figure.querySelector('.r-inspect');
  const hint = caption.innerHTML;
  const rows = [...section.querySelectorAll('.r-role')];
  const painted = [...figure.querySelectorAll(PAINTED)];
  let pinned = null;

  const light = (roles) => {
    for (const row of rows) {
      const own = [row.dataset.role, ...[...row.querySelectorAll('.r-state')].map((s) => s.dataset.role)];
      row.classList.toggle('lit', own.some((r) => roles.includes(r)));
    }
  };

  // An element, and the painted things it sits in: what you see is all of them.
  const showElement = (el) => {
    const chain = [];
    for (let n = el; n && figure.contains(n) && chain.length < 3; n = n.parentElement?.closest(PAINTED)) chain.push(n);
    el.classList.add('r-hit');
    light([...words(el.dataset.roles), ...words(el.dataset.hover)]);
    caption.innerHTML = `<ol>${chain
      .map((n, i) => {
        const hover = words(n.dataset.hover).map((r) => `<span>hover</span>${code(r)}`);
        return `<li>${i ? '<span>in</span>' : ''}<b>${n.dataset.label}</b>${words(n.dataset.roles).map(code).join('')}${hover.join('')}</li>`;
      })
      .join('')}</ol>`;
  };

  const showRole = (role) => {
    const hits = painted.filter((n) => words(n.dataset.roles).includes(role) || words(n.dataset.hover).includes(role));
    for (const n of hits) n.classList.add('r-hit');
    light([role]);
    const where = [...new Set(hits.map((n) => (words(n.dataset.hover).includes(role) ? `${n.dataset.label}, on hover` : n.dataset.label)))];
    caption.innerHTML = `<ol><li>${code(role)}<span>paints</span><b>${where.join(' · ')}</b></li></ol>`;
  };

  const show = (what) => {
    for (const n of figure.querySelectorAll('.r-hit')) n.classList.remove('r-hit');
    if (!what) {
      light([]);
      caption.innerHTML = hint;
    } else if (what.el) showElement(what.el);
    else showRole(what.role);
  };

  const elementAt = (e) => e.target.closest?.(PAINTED);
  figure.addEventListener('pointerover', (e) => {
    const el = elementAt(e);
    if (el && figure.contains(el)) show({ el });
  });
  figure.addEventListener('pointerleave', () => show(pinned));
  figure.addEventListener('click', (e) => {
    const el = elementAt(e);
    if (!el || !figure.contains(el)) return;
    // Links in the specimens are pieces of UI, not links.
    e.preventDefault();
    pinned = { el };
    show(pinned);
  });

  const roleAt = (e) => e.target.closest('.r-state')?.dataset.role ?? e.target.closest('.r-role')?.dataset.role;
  const list = section.querySelector('.r-roles');
  list.addEventListener('pointerover', (e) => {
    const role = roleAt(e);
    if (role) show({ role });
  });
  list.addEventListener('pointerleave', () => show(pinned));
  list.addEventListener('focusin', (e) => show({ role: roleAt(e) }));
  list.addEventListener('focusout', () => show(pinned));
  list.addEventListener('click', (e) => {
    const role = roleAt(e);
    if (!role) return;
    pinned = { role };
    show(pinned);
  });
};

for (const section of document.querySelectorAll('.r-family')) family(section);
