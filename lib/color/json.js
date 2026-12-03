// JSON.stringify with 2-space indent that keeps short arrays of numbers or
// strings on one line, so config and output files stay readable in diffs.

export const stringify = (value) =>
  `${JSON.stringify(value, null, 2).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (match, inner) => {
    const items = inner.split(/,\s*/);
    const flat = `[${items.join(', ')}]`;
    return flat.length <= 80 ? flat : match;
  })}\n`;
