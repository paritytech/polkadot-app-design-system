// Compares two builds' palette.json and prints a Markdown summary, for the PR
// comment that lets reviewers see what a change does to the palette.
//
//   node lib/color/diff.js <base palette.json | -> <head palette.json>

import { readFileSync } from 'node:fs';
import { tone } from './math.js';

export const diffPalettes = (base, head) => {
  const lines = ['### Palette changes', ''];
  const headIds = Object.keys(head.palettes);
  const vetted = headIds.filter((id) => head.palettes[id].vetted);
  const failures = vetted.reduce((n, id) => n + head.palettes[id].failures, 0);
  lines.push(failures ? `**${failures} failing checks in vetted palettes.**` : 'All vetted palettes pass every check.', '');

  if (!base) {
    lines.push('No base build to compare with (the base branch has no color generator).');
    return lines.join('\n');
  }

  const changed = [];
  for (const id of vetted) {
    const b = base.palettes[id];
    const h = head.palettes[id];
    if (!b) {
      changed.push({ id, added: true });
      continue;
    }
    const roles = [...new Set([...Object.keys(b.colors), ...Object.keys(h.colors)])];
    const diffs = roles.filter((r) => b.colors[r] !== h.colors[r]).map((r) => ({ role: r, before: b.colors[r], after: h.colors[r] }));
    if (diffs.length || b.failures !== h.failures) changed.push({ id, diffs, failuresBefore: b.failures, failuresAfter: h.failures });
  }
  if (!changed.length) {
    lines.push('No color values changed.');
    return lines.join('\n');
  }
  lines.push(`${changed.length} of ${vetted.length} vetted palettes changed.`, '');
  const t = (hex) => (hex && hex.length === 7 ? ` (tone ${tone(hex).toFixed(0)})` : '');
  for (const c of changed.slice(0, 12)) {
    if (c.added) {
      lines.push(`<details><summary><code>${c.id}</code>: new palette</summary></details>`);
      continue;
    }
    const fail = c.failuresBefore !== c.failuresAfter ? `, failures ${c.failuresBefore} → ${c.failuresAfter}` : '';
    lines.push(`<details><summary><code>${c.id}</code>: ${c.diffs.length} values${fail}</summary>`, '', '| Role | Before | After |', '|---|---|---|');
    for (const d of c.diffs) lines.push(`| \`${d.role}\` | ${d.before ? `\`${d.before}\`${t(d.before)}` : 'new'} | ${d.after ? `\`${d.after}\`${t(d.after)}` : 'removed'} |`);
    lines.push('', '</details>');
  }
  if (changed.length > 12) lines.push('', `…and ${changed.length - 12} more. Download the site artifact to see them all.`);
  return lines.join('\n');
};

const isMain = process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href;
if (isMain) {
  const [basePath, headPath] = process.argv.slice(2);
  const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
  let base = null;
  try {
    base = basePath && basePath !== '-' ? read(basePath) : null;
  } catch {
    base = null;
  }
  console.log(diffPalettes(base, read(headPath)));
}
