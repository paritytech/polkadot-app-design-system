# Plan: a generated color system

Status: **phases 1–3 built, phase 5 partly.** Written 2026-12-03, updated 2026-12-10 after the contrast fix shipped and the design review (see [What we learned](#what-we-learned-from-the-contrast-fix-and-the-design-review-2026-12-10)). Implemented on the branch `feat/generated-color-system`. Phase 4 (switching the Kotlin and Swift output) waits for design sign-off.

## Status (2026-12-10)

| Phase | State | Where |
|---|---|---|
| 1 · Generator in shadow mode | Done | `color/`, `lib/color/`, `test/`. Kotlin and Swift output is byte-identical to before. |
| 2 · CSS and showcase site | Done | `out/color/css/`, `site/`, `.github/workflows/color.yml`. Pages is on and serves https://paritytech.github.io/polkadot-app-design-system/ from `main`. |
| 3 · Figma output | Built; the plugin's two imports tried in a scratch Figma file | `out/color/figma/`: `Theme (generated)` shaped like the design team's Theme, per-theme collections, and a plugin |
| 4 · Switch the source of truth | Not started | Needs decisions 1, 2, 8, 11 and 12 below, and design sign-off on the 16 DS v2 tokens |
| 5 · Accents, high contrast, Figma automation | Accents and high-contrast tables done; Figma REST push and iOS asset catalog not started | |

Results: 4 themes × light/dark × 2 contrast levels × 3 vetted accents = 48 palettes, 5,664 checks, 0 failures. The same pairing rules failed 140 times across today's 5 themes before the contrast fix in `source/`, and fail 15 times after it. Those 15 are all `focus.ring`, which today is a soft 24% glow rather than a 3:1 outline. `npm run color` writes `out/color/report.md` with the details.

### Decisions taken while building, where they differ from this plan

- **Names follow the existing tokens** (kebab-case, `fg.primary-inverted`), so phase 4 is not an API break. The accent roles are `bg.accent`, `bg.accent-hover`, `bg.accent-container`, `fg.on-accent`, `fg.on-accent-container`, `fg.link`, `fg.link-hover` and `focus.ring`, instead of the `accent.*` names in §5.5.
- **No `fg.onAction` or `stroke.strong`.** `fg.primary-inverted` already sits on the primary action and now passes there; `stroke.tertiary` became the 3:1 control outline. Fewer roles to migrate.
- **New roles:** `fg.placeholder`, `fg.on-error`, `fg.on-success`, `fg.on-warning`, `fg.on-accent`, `fg.on-accent-container`, `bg.accent-hover`, `bg.accent-container`, `bg.fill.subtle|medium|strong`, `media.backdrop|scrim|control-fill|fg|fg-secondary`, and `isDark` per palette.
- **On-colors are computed:** white when it passes 4.5:1 on the fill, otherwise a dark tone of the fill's hue (warning, and accents in dark mode).
- **Avatars are generated** (tone 34 background, tone 92 initials, from today's avatar hues) instead of kept fixed: two of today's avatar pairs fail 4.5:1.
- **A theme is one color:** a theme in `seeds.json` is only its primary seed. `seeds.themeRules` derives the rest the same way for every theme: the neutral takes the primary's hue with chroma capped at 0.045, and a primary below chroma 0.02 is grey, so roles with a `greyTone` use it (Berlin's near-black button and inverted surfaces). There are no per-theme tones.
- **The color math is in this repo** (`lib/color/math.js`, about 200 lines, tested against CSS Color 4 and APCA reference values) instead of depending on colorjs.io.
- **CSS uses hex, not `oklch()`.** Contrast is verified on the rounded sRGB value, and an `oklch()` string for it would be the same color.
- **Figma:** `Theme (generated)` mirrors the design team's Theme collection: every role under its DS v2 name, and one mode per theme in Theme's order (Berlin Night, Berlin Day, Tokyo, Malta, Lisbon, Tokyo Night, Malta Night, Lisbon Night), at standard contrast with each theme's accent. Their plan allows 8 modes per collection. The plugin has two imports. **Add** creates or updates `Theme (generated)` and changes nothing else. **Apply** writes the values into the file's own `Theme`, so every bound screen shows the generated palette; it keeps Theme's descriptions and scopes, replaces its aliases with plain colors, and is meant for a copy of the file. Both were run in a scratch file on a 1-mode plan: Add reports each mode it cannot create, and Apply recolored a bound test screen. The 8-mode run needs a file on the design team's plan. The per-theme collections (4 modes each, with high contrast) and the accent collections stay as downloads for native import.
- **PR review:** the workflow comments a palette diff on each PR and uploads the built site as an artifact. Per-PR hosted previews (§7.2) need Pages served from a branch; not done.
- **Probe accents** (red, yellow, lime) are generated and checked but not shipped, so the site can show the hue-clash and chroma-loss warnings working.

### What we learned from the contrast fix and the design review (2026-12-10)

**The contrast fix shipped by hand first.** [PR 20](https://github.com/paritytech/polkadot-app-design-system/pull/20) re-pointed 53 tokens in `source/` to a nearby ramp step, so today's palette passes the same pairing rules except `focus.ring`. Three of its values follow the design review where the review had already picked a passing shade (Berlin Night `fg.error` and `fg.tertiary`, Berlin Day `fg.success`); where the review's value fails, the fix keeps its own. 22 of the 53 match the review, 31 are the fix's own. It is the stopgap; this generator is the lasting fix.

**The design review (DS v2, in Figma) agrees with this plan more than it differs.**
- Its ground rule is that tokens are never renamed or removed. Phase 4 already keeps every name; the rule now also covers the generator: a role only gets added, never renamed.
- Its proposal I1, a "theme recipe" with one row per role giving the Day and Night step and a script that writes every mode, is the same idea as `roles.json`. The generator expresses steps as tones (CIELAB L*), not ramp indexes, so a new theme needs no new ramp.
- The design team asked for OKLCH because the warning amber cannot be saturated correctly as hex. Seeds here are OKLCH chroma and hue, and the chroma-loss warning flags where sRGB clips a seed.
- It treats the theme bundle in code as the source of truth for values (its I4), which is phase 4.
- It draws Night versions of Tokyo, Malta and Lisbon, 8 theme modes in all. The generator already builds dark modes for every theme (decision 5).
- Its rules line up with `pairing.json`: surfaces must stay apart (here a tone gap in `separation`), hover is one step further in the same hue (`shift`), links are blue (the accent), and fg primary, secondary and link must pass AA on main and container.

**DS v2 had 16 tokens the generator did not; they are now in `roles.json`.** No token may disappear, so they had to exist before phase 4. Each is translated from its DS v2 value into the generator's terms, and the choices need design sign-off:
- `bg.state.hover-overlay` and `bg.state.pressed-overlay`: `fg.primary` at 8% and 12%. DS v2 uses black or white; the generated ones carry the theme's tint.
- `bg.navigation.glass`: `bg.surface.container` at 72%, as in DS v2. `stroke.navigation-glass`: `fg.primary` at 8% in light and 16% in dark (`alpha` now takes `[light, dark]`). `bg.navigation.selected`: the same as `bg.selection.container-active`.
- `bg.message.incoming`: `bg.surface.container`, as in DS v2. `bg.message.outgoing`: a tint of the primary seed at tone 89 (light) and 18 (dark), kept at least 5 tones from the page so the bubble stays visible.
- `bg.card.membership`: the primary seed at tone 80 and 24.
- `bg.highlight`, `fg.highlight`, `fg.on-highlight`: a new `highlight` seed, DS v2's lime300 in OKLCH. The fill sits at tone 92 in every theme; the text at 39 and 90; text on the fill is computed.
- `chart.1` to `chart.5`: the primary seed from strongest to faintest (tones 14, 34, 54, 72, 88 in light; reversed in dark), as DS v2 steps its ramps.

New pairing rules check them: text in both chat bubbles, on the membership card, on the selected tab, on the glass bar over pure white and pure black, and on the highlight. All pass. `bg.fill.*` and `bg.state.*-overlay` both stay for now; decision 13 picks one.

**Figma is upstream until phase 4.** `source/` is a Tokens Studio export from Figma. A value changed only in this repo is reverted by the next export, so the 53 fixed values have to be imported into the Figma file that feeds the export. Phase 4 reverses the direction: `color/` generates, Figma imports `out/color/figma/`.

**A token can change meaning per theme.** After the fix `fg.error` is lighter on dark themes and darker on light ones. The Android coin chart filled a slice with `fg.error`, so it had to move to `bg.status.error`. The app-side migration (below) should expect more of these: a foreground used as a fill.

**The Android leg of publishing is broken.** On merge, the publish workflow opened the iOS sync PR but failed for Android: the GitHub App is not installed on `polkadot-app-design-system-android`. The Android colors were synced by hand. A full sync would also delete the Cash Logo font (`PolkadotCashLogo.kt` and `cashLogo` in `PolkadotFontFamilies.kt`), which only exists in the Android repo and is used by the app. Both need fixing before phase 4 relies on the workflow.

**Checked on a phone.** The Android app, built against a local release with the fixed colors, ran on a Pixel 10a in all five themes: lighter secondary and tertiary text on Berlin Night, darker timestamps on received messages in Lisbon and Tokyo, no layout changes.

### Before merging to main

- Pages is on (Source: GitHub Actions), so the deploy job publishes the site on the first push to `main`. Only `main` may deploy; a preview from a branch needs an admin to add it to the `github-pages` environment, then a manual run of the Colors workflow on it.
- Merging touches `lib/**` and `package.json`, so the publish workflow also runs. Its Kotlin and Swift output is unchanged, and it opens no PR when nothing changed. Its Android job fails until the GitHub App is installed there.


This document is the brief for whoever implements it, human or agent. Read it from top to bottom once. The evidence behind every claim is in [FINDINGS.md](FINDINGS.md), and the draft usage rules are in [RULES.md](RULES.md). [prototype/](prototype/) holds the Python scripts that proved the math.

---

## 1. Goal

Every color in the Polkadot App is computed from a small set of seed colors and one role table. Nobody picks a final color by hand, not in code and not in Figma.

One config file in this repo is the single source of truth. A generator turns it into:

- Kotlin for [polkadot-app-design-system-android](https://github.com/paritytech/polkadot-app-design-system-android)
- Swift for [polkadot-app-design-system-ios](https://github.com/paritytech/polkadot-app-design-system-ios)
- CSS for web products and for the showcase site
- **Figma variables**, so Figma becomes a consumer of the palette rather than its source
- a resolved DTCG JSON file for any other tool

A static site on GitHub Pages shows every color in real UI mockups and edge cases, and offers every output as a download, including files to import into Figma.

CI proves that every allowed color pair meets its contrast target in every theme, before anything ships.

## 2. Why

The audit in [FINDINGS.md](FINDINGS.md) found that the hand-picked palette breaks readability in ways nobody can see during review:

- `fg.tertiary` is used for text 51 times in the app, but measures 2.25–2.88:1 in BerlinNight, the default theme. It also has the same value as `fg.disabled` there.
- In every light theme `bg.surface.nested` equals `bg.surface.main`, so nested cards have no edge.
- Lisbon's primary button measures 3.12:1.
- White text on the warning fill measures 2.15:1, and on the success fill 3.30:1.
- Content over photos and video uses theme colors. In light themes a dark icon sits on a dark scrim at 1.07–1.39:1.

The cause is structural. Each theme's values were chosen one by one, with no shared rule for how far apart two roles must be. When lightness is measured as CIELAB L\* ("tone"), the same role pair sits 38 tones apart in one theme and 66 in another. Contrast depends only on that distance, so fixing values one at a time will not stay fixed.

## 3. Core idea: tone decides contrast

These facts were verified with [prototype/tone.py](prototype/tone.py):

- **WCAG contrast depends only on relative luminance, so only on tone (CIELAB L\*).** Hue and saturation do not change it.
- **A tone gap guarantees a minimum contrast for any hue:**

  | Tone gap | Worst-case contrast |
  |---|---|
  | 30 | 2.25 |
  | 40 | 3.17 (enough for icons and large text) |
  | 45 | 3.76 |
  | 50 | 4.48 |
  | **51** | **4.5 (the WCAG AA text minimum)** |
  | 55 | 5.37 |
  | 60 | 6.46 |

- **HSL lightness is not perceptual.** Pure yellow and pure blue both have HSL lightness 50%, but white text on them measures 1.07 and 8.59.
- **OKLCH lightness alone does not guarantee contrast either.** At L 0.6 and C 0.12, white text measures 3.72–4.21 depending on hue.

So the model is:

1. A **role** (for example "primary text" or "page background") is a **tone**, one per mode.
2. A **seed** supplies the **hue and chroma** (saturation).
3. The generator produces a color with exactly that tone, keeping the seed's hue and as much of its chroma as fits in sRGB.

If two roles' tones are 51 or more apart, text on that pair passes, whatever the seed. That is why a designer can change a seed freely without breaking contrast.

The prototype ([prototype/gen.py](prototype/gen.py), output in [prototype/generated-prototype.html](prototype/generated-prototype.html)) rebuilt all five themes from one light table and one dark table. Every rule passed in all of them, and dark versions of Lisbon and Tokyo came out of the same tables with no extra design work. Worst-case results:

```
rule        fg            Berlin Night  Berlin Day  Lisbon  Malta  Tokyo  Lisbon dark  Tokyo dark
text ≥4.5   fg.primary           12.60       12.73   12.71  12.74  12.69        12.76       12.63
text ≥4.5   fg.secondary          6.63        5.84    5.78   5.80   5.80         6.69        6.69
icon ≥3.0   fg.tertiary           4.22        3.73    3.74   3.73   3.74         4.27        4.24
text ≥4.5   on.action            13.09        6.45    6.43   6.45   6.45        13.09       13.05
text ≥4.5   on.error / success / warning: 5.19 / 5.18 / 10.06 in every theme
nested vs main: 1.35 (dark) and 1.13–1.14 (light), where today it is 1.00 in the light themes
```

The prototype used CIELAB LCh for hue. **The real generator should use OKLCH for hue and chroma** (section 5.3), because CIELAB shifts blue toward purple as tone changes.

---

## 4. Architecture

### Today

```
Figma (designers pick hex values)
  → Tokens Studio / Figma variables export, committed into source/
  → Style Dictionary (build.js, platforms/compose, platforms/swift)
  → out/android, out/ios
  → publish workflow opens PRs in the Android and iOS repos
```

### Target

```
color/                       ← the only place a color decision is made
  seeds, role tables, pairing matrix, fixed sets, overrides
    │
    ▼
generator (lib/color/)       ← pure function: config → resolved palette
    │
    ├── tests: contrast matrix, gamut report, hue clash, separation, snapshots
    ▼
resolved palette (DTCG 2025.10 JSON, in memory and in out/dtcg/)
    │
    ├── Style Dictionary → out/android (Kotlin), out/ios (Swift)   ← existing emitters
    ├── out/css             (oklch() with hex fallback)
    ├── out/figma           (variable collections to import into Figma)
    └── site/               (GitHub Pages showcase, styled by out/css)
```

The non-color tokens (typography, spacing, radii, borders, opacity) stay in `source/` as they are. This plan only moves color.

### Rules of the pipeline

- **Designers decide inputs, not outputs.** They choose seeds, the role tables and the contrast targets. They do not choose any of the 85 final values.
- **Nobody edits Figma colors by hand.** Figma gets the colors from the generator, in a library that only the pipeline writes to.
- **An exception is a config entry.** A manual override lives in `color/overrides.*` with an ID, a written reason and the name of the person who approved it after looking at it. CODEOWNERS protects that file, so the required review is the approval. Every override must still pass the contrast tests. Details are in [RULES.md](RULES.md).
- **The generator is deterministic.** The same config produces the same bytes, so a diff of `out/` is a review of the change.

---

## 5. The color model

### 5.1 Seeds

A theme is one primary seed; the neutral is derived from it. With the accent and status seeds that makes:

| Seed | Supplies | Notes |
|---|---|---|
| **neutral** | backgrounds, text, borders | Derived: the primary's hue at a chroma of at most 0.045 (`seeds.themeRules`). |
| **primary** | the theme's main action color (primary button, selected states) | Berlin's is neutral (today's CTA is near-white on dark and near-black on light). Lisbon's is orange, Malta's green, Tokyo's pink. |
| **accent** | highlights, links, focus ring, caret, badges | Today one blue (`#4D8DFF`) in every theme. Separate from the theme, so it can be chosen independently (section 5.5). |
| **status** | error, success, warning | A fixed hue in every theme. Only the tone changes between light and dark. |

Every seed produces a full ladder of tones. Each role takes one step from one ladder.

Seeds are stored as DTCG 2025.10 color objects in OKLCH, for example:

```json
{ "colorSpace": "oklch", "components": [0.64, 0.17, 45], "alpha": 1, "hex": "#D96C21" }
```

Only the hue and chroma of a seed matter. Its lightness is ignored, unless the seed is **pinned** (section 5.6).

### 5.2 Roles and the role tables

There is one role table per mode (`light`, `dark`) and per contrast level (`standard`, `high`). Each entry is: role → seed, tone, chroma factor.

The values below are the prototype's and are **starting values only**. Design must approve the final tables; that approval is the main design decision in this whole project.

| Role (today's token) | Seed | Light tone | Dark tone | Notes |
|---|---|---|---|---|
| `bg.surface.main` | neutral | 95 | 4 | |
| `bg.surface.container` | neutral (30% chroma) | 100 | 10 | |
| `bg.surface.nested` | neutral | 90 | 17 | Must differ from main by at least 5 tones in every theme |
| `bg.surface.containerInverted` | neutral | 15 | 98 | |
| `fg.primary` | neutral | 12 | 95 | |
| `fg.secondary` | neutral | 36 | 72 | ≥ 4.5:1 on every surface; this is the lowest text emphasis |
| `fg.tertiary` | neutral | 48 | 58 | **Icons and decoration only, ≥ 3:1.** Not for text. |
| `fg.disabled` | neutral | 68 | 38 | No contrast target (WCAG exempts disabled controls) |
| `fg.placeholder` *(new)* | neutral | = secondary | = secondary | Placeholder is text, so it needs 4.5:1 |
| `stroke.primary` | neutral | 78 | 30 | Decorative dividers |
| `stroke.strong` *(new)* | neutral | ≤ 50 | ≥ 57 | Outlines that identify a control (inputs, checkboxes) must reach 3:1 (WCAG 1.4.11) |
| `bg.action.primary` | primary | 40 | 88 | |
| `fg.onAction` (today `fg.primaryInverted`) | primary (0 chroma) | 100 | 8 | |
| `bg.action.secondary` / `tertiary` | primary / neutral | to be set | to be set | Must be visibly different from the surface below them |
| `bg.status.error` / `success` | status | 46 | 46 | White text passes |
| `bg.status.warning` | status | 80 | 80 | Dark text: no light tone of yellow can be vivid and hold white text |
| `fg.onError` / `onSuccess` / `onWarning` *(new)* | status | 100 / 100 / 10 | same | Text and icons on status fills |
| `fg.error` / `success` / `warning` (as text) | status | ≤ 39 | ≥ 68 | Must pass 4.5:1 on every surface, nested included (51 tones from 90 and from 17) |

**High contrast** is a second pair of tables that widens the gaps: secondary text at ≥ 7:1, tertiary allowed for text, strokes at 3:1. Android 14 exposes `UiModeManager.getContrast()` and iOS has Increase Contrast, so the apps can switch at runtime.

A useful property of this model: in one mode, **all themes share the same neutral tones**. Only the hue and chroma differ. So a check like "accent text on any surface" depends only on the mode, not the theme. The tests still run every combination, but this is why the combinations will rarely fail.

### 5.3 Generating a color

For each role:

1. Take the seed's OKLCH hue and chroma, and multiply the chroma by the role's factor.
2. Find the OKLCH lightness at which the color's CIELAB L\* equals the role's tone. Solve it numerically (binary search).
3. If the color is outside sRGB, reduce chroma, keeping hue and tone fixed, until it fits. Record how much chroma was lost.
4. Round to 8-bit sRGB hex. **Run every contrast test on the rounded hex**, never on the unrounded math.

Recommended library: [colorjs.io](https://colorjs.io) (MIT, written by CSS Color spec editors). It covers OKLCH, Lab, gamut mapping, WCAG 2 contrast and APCA. [culori](https://culori.js.org) is a fine alternative. If the team prefers Material's HCT, [@material/material-color-utilities](https://github.com/material-foundation/material-color-utilities) (Apache-2.0) does steps 1–3 with tone built in, but it is sRGB only and has no CSS equivalent.

Guarantee contrast in **sRGB**, which every screen shows. Display P3 variants can be added later as an extra output, because iOS and the web can use them. Android would need the activity to opt into `colorMode="wideColorGamut"`.

### 5.4 Fixed sets that are not generated

Some colors must **not** follow the theme. Keep them in the config as fixed values, still covered by tests:

- **Media** (content drawn over photos, video and camera):
  - `media.scrim`: black at about 55–60%. Today's overlay is 48%, which gives white text 3.69:1 over a white pixel; 55% gives 4.74 and 60% gives 5.74.
  - `media.fg`: white
  - `media.fgSecondary`
  - `media.controlFill`

  Test each against the worst-case pixel, both pure white and pure black, under the scrim.
- **Avatar colors** (20 today; currently the same in every theme). These could become generated hue rotations at a fixed tone, if design agrees.
- **Brand and illustration colors**, and token brand colors such as DOT pink and USDC blue.
- **Subtle fills** (dividers, pressed overlays, skeletons). Generate these as `containerInverted` at fixed alphas (for example 6%, 10%, 16%), which adapts to every theme. The app's `DockletColors` already does this by hand. Test them composited over every surface.

### 5.5 Accent as a separate, user-pickable seed

The accent is its own seed, so one theme can combine with several accents. All the accent's roles are derived from it:

| Role | Light tone | Dark tone |
|---|---|---|
| `accent.fill` | 40 | 80 |
| `accent.onFill` | 100 | 10 |
| `accent.text` (links, accent labels on surfaces) | ≤ 39 | ≥ 68 |
| `accent.container` (subtle tinted background) | 90 | 25 |
| `accent.onContainer` | 15 | 92 |
| `accent.hover` / `accent.pressed` | fill ± 5 / ± 10 | same |
| `focus.ring` | ≤ 50 (≥ 3:1 on every surface) | ≥ 57 |

Checks that pure tone math does not cover, so the generator must run them for every theme × accent × mode × contrast level:

- **Accent text on every neutral surface** reaches 4.5:1.
- **Hue clash with status colors.** If the accent's hue is too close to error red (Tokyo's pink is close today), an error can look like branding. Warn when the OKLCH hue distance to any status hue is below a threshold, around 25°, to be tuned on the site.
- **Chroma loss.** A yellow or lime accent cannot be both dark and vivid. Report the chroma lost at each role, and warn above a threshold, so designers see it.
- **Accent equal to primary.** If a theme's primary seed is close to the accent, buttons and links look the same. Warn.

If all of these pass for a set of accents, users could pick an accent independently of the theme. The test cost stays low, because it is math.

### 5.6 Pinning a brand color

A brand may need its exact hex to appear, for example Lisbon's orange `#D96C21`. Pinning a seed means that the role whose tone is closest to the seed's own tone takes the seed's exact value. That role's partners are then tested at the real value. If a pinned value breaks a pair, the build fails and design chooses: move the pin to another role, or accept a near match.

### 5.7 Mapping today's themes

| Theme | neutral | primary | accent | Modes |
|---|---|---|---|---|
| Berlin Night | zinc, near-zero chroma | neutral | blue `#4D8DFF` | dark (today); light = Berlin Day |
| Berlin Day | same as Berlin Night | neutral | blue | light |
| Lisbon | orange tint | orange `#D96C21` | blue | light (today); dark for free |
| Malta | green tint | green `#065F46` | blue | light (today); dark for free |
| Tokyo | pink tint | rose `#9F1239` | blue | light (today); dark for free |

Berlin Night and Berlin Day become one theme with two modes. Whether the other three themes ship a dark mode is a product decision. The generator makes it free either way.

---

## 6. Outputs

### Android (Kotlin, existing emitter)

- Keep `Color(0xAARRGGBB)` sRGB constants. No color math at runtime.
- **First release: same API.** Keep today's class and token names so the app only sees new values. New roles (`media.*`, `fg.on*`, `fg.placeholder`, `stroke.strong`, subtle fills, `accent.*`) are additions.
- Add `isDark: Boolean` to the palette. The app currently decides it in two places: `Theme.kt` hardcodes BerlinNight as the only dark theme, and `HostApiInteractor.kt` guesses from the brightness of `bg.surface.main`.
- Removing unused tokens (30 of 65 non-avatar tokens are never used in the app; list in [FINDINGS.md](FINDINGS.md) section 1) is a separate breaking release. Check iOS usage before removing anything.

### iOS (Swift, existing emitter)

- Keep the current Swift output in the first release.
- Later: emit an asset catalog with one color set per role, carrying Any/Dark appearances, High Contrast variants and optional P3 values. The OS then switches automatically.

### CSS (new)

- `out/css/colors.css`: custom properties per theme, as `oklch()` with a hex fallback before it.
- Modes through `light-dark()` or a `[data-mode]` selector, and high contrast through `@media (prefers-contrast: more)`.
- The showcase site uses this file directly, so the site is also the test of the CSS output.
- Web products inside the app could later receive these values instead of only the theme name.

### DTCG JSON (new)

- `out/dtcg/`: the fully resolved palette per theme × mode × contrast, in DTCG 2025.10 format, with OKLCH components and hex. Any token tool can read it.

### Figma (new)

The goal is that a designer downloads one file per collection and imports it. Nobody types a color into Figma.

- **Native import.** Figma announced native variable import and export in DTCG format at Schema 2025, and it has been rolling out since. The files in `source/` already carry Figma's own `$extensions` (`com.figma.scopes`, `com.figma.hiddenFromPublishing`), so emit the same shape. **Verify against the current Figma help docs and a test file before building it**: users report that the native import rejects files from other tools when the shape differs slightly.
- **Collections.** Figma modes are one dimension per collection, but variables can alias across collections. Proposed layout:
  - `Palette`: one mode per theme × mode × contrast (for example "Lisbon / light / standard"), holding all neutral, primary, status and media roles.
  - `Accent`: one mode per accent × light/dark × contrast, holding the accent roles.
  - Optionally `Ramps`: every tone step of every seed, for illustrators who need in-between tones. Roles do not alias into it.

  A designer sets both modes on a frame to get any theme × accent combination. Figma's newer extended collections may make this simpler; check what our plan supports.
- **Scopes.** Emit `com.figma.scopes` per role (text roles get `TEXT_FILL`, surfaces get `FRAME_FILL`, strokes get `STROKE_COLOR`), so Figma's pickers only offer valid uses. This is a cheap way to make the rules visible to designers.
- **Descriptions.** Put the derivation in each variable's description, for example "Generated: neutral seed, tone 95. Do not edit; change color/ in polkadot-app-design-system." (Some reports say the native export drops descriptions; import may keep them. Verify.)
- **Automatic push (optional).** The Figma Variables REST API can write variables, but **only on the Enterprise plan**, with a full seat and the `file_variables:write` scope. Without Enterprise, the options are a small custom Figma plugin (plugins can write variables on any plan) or Tokens Studio's GitHub sync. Start with the download; automate once the plan tier is known.
- **Drift.** The Figma library should be read-only for everyone except whoever imports. A drift check (Figma's current values compared with `out/figma`) needs read access to variables. The REST read endpoints are also documented as Enterprise-only; otherwise the plugin can do the comparison. Treat this as phase-5 work.

---

## 7. The showcase site

A static site on GitHub Pages, built from the generated output on every push to `main`. The repo is public, so Pages is available unless the org blocks it.

### Principles

- **Styled only by `out/css`.** Every mockup uses the generated custom properties and nothing else, so what the site shows is exactly what ships. No hardcoded colors in the site's own CSS, except for the page chrome around the mockups.
- **Static and dependency-light.** A Node script renders HTML into `site/dist`. A few lines of plain JS switch theme, accent, mode and contrast level by setting data attributes. No framework.
- **No licensed images.** Media edge cases use generated images: pure white, pure black, a white-to-black gradient, a busy high-frequency pattern and a saturated color field.

### Controls (on every page)

Theme · accent · light/dark · standard/high contrast · "show contrast badges" toggle. The current state is kept in the URL, so a link shows exactly what the sender saw.

### Pages

1. **Overview.** What the system is, how to read the site, and links to the rules and downloads.
2. **Seeds and ramps.** Each seed's tone ladder, the roles placed on it, and the chroma lost to gamut mapping at each step.
3. **Tokens.** Every role with its value in every theme × mode × contrast, its hex and OKLCH, and the tone it was generated from.
4. **Pairing matrix.** Background roles × foreground roles. Each cell shows the contrast, the target (text 4.5, icon 3, decoration none) and pass or fail. Forbidden pairs are greyed out, which makes the rules visible.
5. **Mockups.** Built with the real roles, at phone size, side by side across themes. Chosen from the screens where the audit found problems:
   - chat list: timestamps, unread badge, muted icon
   - chat thread: incoming and outgoing bubbles, reply preview inside an outgoing bubble, edited label, payment and call messages with status colors, date pill, "new messages" separator, input with placeholder and character counter
   - media viewer over each sample image: top bar, back button, sender and date, video controls (play, time, seek bar), "upload failed" pill
   - buttons in every style and state (primary, secondary, tertiary, destructive; enabled, pressed, loading, disabled)
   - toasts (success, error, warning), badges, notification dot
   - inputs (empty, placeholder, focused, error, disabled), search field, switch, checkbox
   - bottom sheet with scrim, dialog, list rows, skeleton loaders
   - transaction signing screen (the content the user signs must be readable)
   - a web product widget button
6. **Edge cases.** Each case states what could go wrong and shows the generated result:
   - media controls and text over pure white and pure black
   - status colors inside outgoing (inverted) bubbles
   - accent close to error red (for example Tokyo's pink): the clash warning and how it looks
   - yellow and lime accents: chroma loss at dark tones
   - every surface nesting level, with and without strokes
   - disabled next to tertiary, so they are visibly different
   - very long text and large font scale
7. **Diff.** What changed in the last release, or in this PR: changed values and changed contrast, with before/after swatches.
8. **Downloads** (section 7.1).
9. **Rules.** [RULES.md](RULES.md) rendered as a page.

### 7.1 Downloads

Every file is built in CI from the same commit as the site. Each release is also attached to a GitHub release, so older versions stay downloadable.

| Download | For |
|---|---|
| Figma `Palette` and `Accent` collections (JSON, plus a zip of all) | Designers: import in Figma's Variables panel. Includes a short how-to on the page |
| `colors.css` | Web products and prototypes |
| DTCG JSON (all themes, resolved) | Other token tools, Tokens Studio |
| Android Kotlin sources (zip) | Matches what the publish workflow sends to the Android repo |
| iOS Swift sources (zip) | Matches what goes to the iOS repo |
| `palette.json` (flat: theme → role → hex) | Scripts and quick checks |

### 7.2 Previews for pull requests

The site's most important job is letting a human review a palette change by eye before it merges.

- On every PR that touches `color/` or `lib/color/`, build the site and the diff page.
- **Visual preview.** GitHub Pages deployed through Actions serves only one version. To host a preview per PR, switch Pages to serve from a `gh-pages` branch and deploy PRs into `pr-<number>/` subfolders (for example with [rossjrw/pr-preview-action](https://github.com/rossjrw/pr-preview-action)), removed when the PR closes. Check that the org allows it.
- **PR comment.** The workflow also posts a short markdown comment: changed values, changed contrast and any new warnings. This works even if previews are not possible.

### 7.3 Limits

HTML mockups approximate the apps. Font rendering, anti-aliasing and color management differ by platform. The apps still need their own screenshot tests across all themes.

---

## 8. Tests (CI, on every PR)

All tests run on the **rounded hex values**, for every theme × accent × mode × contrast level.

1. **Pairing matrix.** Every allowed pair in [RULES.md](RULES.md) meets its target: 4.5 for text, 3.0 for large text, icons and control outlines, none for decoration and disabled.
2. **Surface separation.** main, container and nested differ from each other by at least 5 tones (to be tuned on the site). `bg.action.secondary` and `tertiary` differ visibly from the surfaces they sit on.
3. **Translucent roles.** Subtle fills and media roles are composited over every surface they may sit on (and over white and black pixels, for media), then tested.
4. **Gamut report.** Chroma lost per role. A warning above a threshold, not a failure.
5. **Hue clash.** Accent and primary seeds against status hues, and accent against primary.
6. **Overrides.** Every entry in `color/overrides.*` has an ID, a reason, an approver and a date, and still passes 1–3.
7. **Snapshot.** `out/` is deterministic; a snapshot test makes every value change visible in the diff.
8. **APCA report (informational).** WCAG 2 is the compliance floor, but it rates dark mode imperfectly. Print APCA Lc values next to WCAG on the site, without failing the build.

---

## 9. Phases

Each phase ends in a PR that a human reviews. **Do not merge anything to `main` that changes `out/android` or `out/ios`** before phase 4: the publish workflow (`.github/workflows/publish_tokens.yml`) opens PRs in the platform repos on every push to `main` that touches `source/`, `platforms/`, `lib/`, `build.js` or the package files.

### Phase 1: generator in shadow mode

- Add `color/` (config) and `lib/color/` (generator and tests). Seeds, role tables and the pairing matrix are taken from section 5 and [RULES.md](RULES.md).
- Port the math from [prototype/gen.py](prototype/gen.py) to JavaScript with OKLCH hue and chroma (section 5.3).
- Output `out/dtcg/` and a **comparison report**: every current token in `source/` next to its generated value, with both contrast results.
- Kotlin and Swift output stay exactly as today, still built from `source/`.
- Add an `npm test` script and a CI job running the tests in section 8.

Done when: CI is green, the report shows every current token with its generated counterpart, and the generated palette passes every pairing test in all themes.

### Phase 2: CSS output and the showcase site

- Add `out/css`.
- Build the site (section 7) with the generated palette. Add a toggle to show **today's** palette in the same mockups, so design can compare current and generated side by side.
- Deploy to GitHub Pages from `main`. Add PR previews or at least the PR comment.

Done when: the site is live, every mockup and edge case renders in every combination, and the current/generated toggle works.

### Phase 3: Figma output

- Add `out/figma` (section 6), verified by importing it into a test Figma file.
- Add the downloads page.

Done when: a designer can import the files into an empty Figma file and get working variables with correct scopes in every mode.

### Phase 4: switch the source of truth

Requires design sign-off on the role tables (section 10).

- Build Kotlin and Swift colors from the generated palette, under today's names (section 6).
- Add the new roles and `isDark`.
- Remove the color files from `source/` and update the README: colors come from `color/`, and Figma imports them.
- Add `CODEOWNERS` for `color/` and the overrides file.
- Install the publishing GitHub App on `polkadot-app-design-system-android`, and move the Cash Logo font into this repo so a full sync keeps it.
- Import the generated Figma files into the file the design team works in, and stop exporting colors from Figma.

Done when: the publish workflow opens PRs in both platform repos with the new values and no API break.

### Phase 5: accents, high contrast and Figma automation

- Make the accent a selectable seed with a vetted set of accents, all combinations tested.
- Add the high-contrast tables.
- Automate the Figma push and drift check if the plan tier allows it (section 6).
- iOS asset catalog output.

### Out of scope here: app-side migration

These belong in the app repos, after phase 4. The full index is in [FINDINGS.md](FINDINGS.md) sections 4–7.

- Move text that uses `fg.tertiary` to `fg.secondary` (about 80 sites in Android).
- Use the `media.*` roles for everything drawn over photos, video and camera.
- Use `fg.on*` on status fills, and replace about 20 literal colors (white-alpha fills, `Color.White`, `Color.Black`) with roles.
- Read `isDark` from the palette.
- Render previews in all themes, add a lint rule against hardcoded colors, and add screenshot tests across themes.

---

## 10. Decisions needed from people

The implementer should not block on these. Use the proposed default, mark it in the PR, and list it for review.

| # | Question | Proposed default |
|---|---|---|
| 1 | Does the design team agree to decide inputs (seeds, tables) instead of final colors, and who owns the role tables? | Required before phase 4 |
| 2 | Who goes in `CODEOWNERS` for `color/`? | One design owner and one engineering owner |
| 3 | Which Figma plan does Parity use? This decides REST push versus plugin. | Download and manual import until known |
| 4 | Must brand seeds stay pixel-exact (section 5.6)? | Pin only where design asks |
| 5 | Are dark modes for Lisbon, Malta and Tokyo wanted? | The design review draws them (Tokyo, Malta and Lisbon Night). Generate them; ship when product wants them |
| 6 | Is a user-pickable accent wanted, or one accent per theme? | Model it as separate; ship one per theme |
| 7 | Is `fg.tertiary` allowed for text? | No: icons and decoration only |
| 8 | Is iOS on board? Both apps receive the same values. | Raise with the iOS team before phase 4 |
| 9 | Does the media viewer backdrop stay black in every theme? | Yes; media roles are fixed |
| 10 | Does the org allow GitHub Pages and PR previews on this repo? | Answered: Pages is on, deploying from `main`. Branch previews need an admin to allow the branch |
| 11 | Which Figma file feeds the Tokens Studio export? The fixed values must go there until phase 4. | Ask the design team |
| 12 | Do icons and control outlines need 3:1 (WCAG 1.4.11) and text 4.5:1, as `pairing.json` says? | Yes |
| 13 | Where a generated role and a DS v2 token do the same job (`bg.fill.*` and `bg.state.*-overlay`), which name wins? | The DS v2 name |
| 14 | Wide gamut (Display P3) or sRGB only? OKLCH can describe colors sRGB cannot show. | sRGB only, as Figma variables and today's tokens are sRGB |
| 15 | Do the DS v2 changes the contrast fix did not cover land as their own PR before phase 4? | Yes, as values in `source/`, checked by `npm run color` |

---

## 11. References

- Evidence and app-side index: [FINDINGS.md](FINDINGS.md)
- Draft usage rules and exception process: [RULES.md](RULES.md)
- Prototype: [prototype/](prototype/)
- Prior art:
  - Material 3 dynamic color and HCT: https://m3.material.io/styles/color/system/how-the-system-works
  - Radix Colors, 12-step scales with a documented job per step: https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
  - Adobe Leonardo, color from a target contrast ratio: https://leonardocolor.io
- Formats and platforms:
  - DTCG 2025.10 format: https://www.designtokens.org/tr/2025.10/format/
  - CSS Color 4 (`oklch()`): https://www.w3.org/TR/css-color-4/
  - WCAG 2.2 contrast (1.4.3 text, 1.4.11 non-text): https://www.w3.org/TR/WCAG22/
- Figma:
  - Variables REST API (Enterprise only): https://developers.figma.com/docs/rest-api/variables
  - Variables endpoints: https://developers.figma.com/docs/rest-api/variables-endpoints
  - Native variable import/export (forum, rollout and known gaps): https://forum.figma.com/ask-the-community-7/native-variable-export-feature-47831
  - Importing JSON with the native feature: https://forum.figma.com/ask-the-community-7/how-to-import-your-existing-variables-css-json-into-figma-via-new-import-feature-48528
