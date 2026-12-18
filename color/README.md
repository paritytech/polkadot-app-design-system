# color/

The single source of truth for every color in the Polkadot App. Nothing here is a final color: these files are the inputs a generator turns into every palette, and CI checks each one before it ships. The plan behind it is [docs/color-system/PLAN.md](../docs/color-system/PLAN.md); the usage rules are [docs/color-system/RULES.md](../docs/color-system/RULES.md).

```
npm run color   # generate out/color/ and check every palette (exits 1 on a failure)
npm test        # unit and system tests
npm run site    # build the showcase site into site/dist/
```

## Files

| File | What it decides | Who changes it |
|---|---|---|
| `seeds.json` | Each theme's primary seed and the rules that derive the rest of the theme from it, each accent, each status color and each avatar color | Design |
| `roles.json` | Every role, the seed it comes from and its tone in light and dark mode, at standard and high contrast | Design, reviewed by engineering |
| `pairing.json` | Which foreground may sit on which background, the contrast each pair must reach, which surfaces must stay apart, and when to warn | Design and engineering together |
| `overrides.json` | Approved exceptions: generated values replaced by hand | Rarely, with an approval |

## seeds.json

Seeds are DTCG 2025.10 OKLCH color objects. **Only the chroma and hue (components 2 and 3) are used.** Each role sets its own lightness, so a seed's lightness and its `hex` are only for display.

- `themes.<id>.primary`: the theme's one color. It is the main action color and tints everything else, so any color makes a whole theme.
- `themeRules.neutralMaxChroma`: the theme's neutral seed (backgrounds, text, strokes) takes the primary's hue, with its chroma capped at this value. It is derived, never written per theme.
- `themeRules.greyBelow`: a primary with less chroma than this is grey. Roles with a `greyTone` use it in a grey theme; that is how Berlin gets its near-black primary button.
- `themes.<id>.defaultAccent`: the accent shipped with the theme.
- `themes.<id>.today`: which of today's `source/Theme` files this theme replaces, per mode. Used only for the comparison.
- `accents`: `vetted: true` accents ship. `vetted: false` accents are probes: they are generated and checked but not shipped, to show the warnings fire.
- `status`, `avatars`: fixed hues for every theme.
- `highlight`: the lime that marks new or featured items, the same in every theme. It is not a status color, so the status hue checks leave it out.

## roles.json

Each role is one of:

| Keys | Meaning |
|---|---|
| `seed`, `tone: [light, dark]` | A color from that seed at exactly that tone (CIELAB L*). Optional `chroma` scales the seed's chroma, `maxChroma` caps it, `high: [light, dark]` sets the tones at high contrast, and `greyTone: [light, dark]` sets them in a grey theme (`null` keeps `tone` in that mode). `chroma` and `maxChroma` are one number for both modes or `[light, dark]`; `null` in `maxChroma` means no cap in that mode. |
| `from`, `shift: [light, dark]` | Another role's color moved by that many tones, for hover states. |
| `from`, `alpha` | Another role's color at that opacity. `alpha` can be `[light, dark]`. |
| `onFill` | Text on a fill: white when it reaches 4.5:1 on that fill, otherwise a dark tone of the fill's hue. |
| `alias` | The same value as another role. |
| `fixed` | A fixed hex value, the same in every theme. Only for colors that must not follow the theme, such as content over media. |

`use` is the one-line description that goes to Figma, the DTCG output and the site.

Chroma rules are the same for every theme, so a new seed needs no extra settings. Two of them shape every theme:

- **Night is grey, accents keep their color.** In dark mode, surfaces, text, neutral buttons, selection and strokes are capped at a chroma of 0.010 to 0.014, so they read as a grey tinted toward the theme's hue. The primary action, outgoing bubbles, illustration, charts, accents and status colors keep the seed's chroma.
- **Day fills and text carry the theme.** In light mode the secondary button, the selected segment and row, the nested surface and the text take a larger share of the seed's chroma (capped at 0.085 for body text and 0.11 for supporting text and the secondary button), so a saturated seed gives saturated fills and an almost grey seed stays almost grey.

Tone is the right axis because contrast depends only on it: a tone gap of 40 always gives at least 3:1, and a gap of 51 at least 4.5:1, for any hue. Change a tone and the tests tell you which pairs it affects.

## pairing.json

- `rules`: groups of allowed pairs. Each lists backgrounds and foregrounds (or explicit `pairs`) and a `target` (`text` 4.5:1 or `icon` 3:1). Translucent backgrounds need `over`, the colors they are tested over.
- `separation`: pairs that must differ by at least `minTone`.
- `warnings`: thresholds for hue clashes and chroma loss. Warnings show on the site and in the report but do not fail the build.

## overrides.json

An override replaces one generated value. It needs an `id`, the `role`, the `value`, a `reason`, `approvedBy` (the GitHub handle of the person who checked it by eye on the showcase site) and a `date`, and can be limited by `theme`, `mode`, `contrast` and `accent`. Overrides still have to pass every check. See the exception process in [RULES.md](../docs/color-system/RULES.md).

## What the build produces

`out/color/`, also published on the showcase site's Downloads page:

- `dtcg/`: one DTCG 2025.10 file per theme × mode × contrast level, and one per accent
- `css/colors.css`: custom properties selected by `data-theme`, `data-mode`, `data-contrast` and `data-accent`
- `figma/`: one folder of import files per Figma collection (one file per mode), zips, and a Figma plugin that imports everything at once
- `palette.json`: every palette as role → hex, with its failure count
- `report.md`: check results, today vs generated, warnings

The Kotlin and Swift output in `out/android` and `out/ios` still comes from `source/` until the switch in phase 4 of the plan.
