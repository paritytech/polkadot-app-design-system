import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hexToOklch, contrast, tone, apca, solve, composite, contrastOfToneGap, hueDistance } from '../lib/color/math.js';

const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} is not within ${tolerance} of ${expected}`);

test('OKLCH matches the CSS Color 4 reference for sRGB red', () => {
  const [L, C, H] = hexToOklch('#ff0000');
  near(L, 0.628, 0.001, 'L');
  near(C, 0.2577, 0.001, 'C');
  near(H, 29.23, 0.05, 'H');
});

test('WCAG contrast matches known ratios', () => {
  near(contrast('#ffffff', '#000000'), 21, 1e-5, 'white on black');
  near(contrast('#777777', '#ffffff'), 4.48, 0.01, '#777 on white');
  assert.equal(contrast('#123456', '#abcdef'), contrast('#abcdef', '#123456'));
});

test('APCA matches the APCA-W3 reference values', () => {
  near(apca('#888888', '#ffffff'), 63.1, 0.1, '#888 on white');
  near(apca('#ffffff', '#000000'), -107.9, 0.1, 'white on black');
});

test('a tone gap guarantees a minimum contrast for any hue', () => {
  near(contrastOfToneGap(40), 3.17, 0.01, 'gap 40');
  assert.ok(contrastOfToneGap(51) >= 4.5, 'gap 51 reaches 4.5:1');
  assert.ok(contrastOfToneGap(40) >= 3, 'gap 40 reaches 3:1');
});

test('solve hits the target tone and keeps the hue, for every hue', () => {
  for (let H = 0; H < 360; H += 15)
    for (const T of [5, 25, 50, 75, 95]) {
      const s = solve(T, 0.2, H);
      near(s.tone, T, 0.6, `tone at H=${H} T=${T}`);
      // 8-bit rounding moves the hue of near-black colors, so only check visible ones.
      if (T >= 15 && s.oklch[1] > 0.02) near(hueDistance(hexToOklch(s.hex)[2], H), 0, 3, `hue at H=${H} T=${T}`);
    }
});

test('solve reduces chroma rather than tone when a color is out of gamut', () => {
  const s = solve(90, 0.3, 264); // a light, very saturated blue does not exist in sRGB
  near(s.tone, 90, 0.6, 'tone');
  assert.ok(s.oklch[1] < 0.3);
});

test('composite paints translucent colors over a background', () => {
  assert.equal(composite('#00000099', '#ffffff'), '#666666');
  assert.equal(composite('#ffffff00', '#123456'), '#123456');
  near(tone('#666666'), 43.19, 0.05, 'tone of #666');
});
