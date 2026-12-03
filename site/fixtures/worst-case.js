// Worst-case seeds for the dev-only "Worst case" build (npm run site:dev).
// Realistic growth of color/seeds.json, not random data: more themes than the
// four the pages were laid out for, a city whose name is three words, and an
// accent with a long name. It goes through the real generator, so every page
// renders it the way it would render a real change to seeds.json.

const oklch = (L, C, H, hex) => ({ colorSpace: 'oklch', components: [L, C, H], alpha: 1, hex });

export const worstSeeds = (seeds) => ({
  ...seeds,
  themes: {
    ...seeds.themes,
    'rio-de-janeiro': {
      name: 'Rio de Janeiro',
      neutral: oklch(0.7, 0.04, 140, '#93a98a'),
      primary: oklch(0.6, 0.16, 150, '#1f9d4d'),
      defaultAccent: 'blue',
    },
    'saint-petersburg': {
      name: 'Saint Petersburg',
      neutral: oklch(0.7, 0.03, 230, '#91a3b0'),
      primary: oklch(0.55, 0.12, 235, '#2f74a6'),
      defaultAccent: 'blue',
    },
  },
  accents: {
    ...seeds.accents,
    ultramarine: { name: 'Ultramarine', vetted: true, ...oklch(0.5, 0.2, 268, '#3b5bdb') },
  },
});
