# Color usage rules

Part of [PLAN.md](PLAN.md). The enforced version of these rules is [`color/pairing.json`](../../color/pairing.json): CI measures every pair it allows in every palette. The showcase site's Rules page shows that file as a table, next to this text.

## 1. Contrast targets

| Use | Minimum | Source |
|---|---|---|
| Text, including placeholder text and timestamps | 4.5:1 | WCAG 2.2, 1.4.3 |
| Large text (24 px and up, or 18.66 px bold and up) | 3:1 | WCAG 2.2, 1.4.3 |
| Icons that carry meaning, and outlines that identify a control | 3:1 | WCAG 2.2, 1.4.11 |
| Decoration (dividers, purely decorative icons) | none | |
| Disabled controls | none, but must look different from enabled ones | WCAG exempts them |

In tone (CIELAB L\*), a gap of **51** guarantees 4.5:1 and a gap of **40** guarantees 3:1, for any hue. The role tables keep every allowed pair at least that far apart.

## 2. Roles

### Surfaces

- `bg.surface.main`: the page.
- `bg.surface.container`: cards, sheets, incoming bubbles.
- `bg.surface.nested`: something inside a container.
- `bg.surface.container-inverted` / `nested-inverted`: outgoing bubbles, tooltips, reply previews inside them.

### Foregrounds on surfaces

| Role | Use for | Not for |
|---|---|---|
| `fg.primary` | Body text, titles, primary icons | |
| `fg.secondary` | Supporting text: timestamps, descriptions, subtitles | |
| `fg.placeholder` | Placeholder text in inputs | |
| `fg.tertiary` | Icons and decoration the user does not need to read | **Text of any kind** |
| `fg.disabled` | Disabled controls only | Loading states, placeholders, de-emphasis |
| `fg.error` / `fg.success` / `fg.warning` | Status text and icons on surfaces | Fills (use `bg.status.*`), inverted surfaces |
| `fg.link` | Links and accent-colored labels | |
| `stroke.tertiary` | Outlines that identify a control: inputs, checkboxes | Decorative dividers (use `stroke.primary`) |

### On a fill, always use the fill's own foreground

| Fill | Foreground |
|---|---|
| `bg.action.primary` | `fg.primary-inverted` |
| `bg.action.secondary` / `tertiary` / `active`, `bg.selection.*` | `fg.primary` (`fg.secondary` and `fg.placeholder` also on `bg.action.tertiary`, for fields) |
| `bg.status.error` / `success` / `warning` | `fg.on-error` / `fg.on-success` / `fg.on-warning` |
| `bg.accent` | `fg.on-accent` |
| `bg.accent-container` | `fg.on-accent-container` |
| `bg.action.error` | `fg.error` |
| inverted surfaces and the actions on them | `fg.primary-inverted`, `fg.secondary-inverted`, `fg.tertiary-inverted` (icons) |

`fg.primary` on a status fill is wrong: it flips between light and dark per theme, and fails in several of today's themes. Status colors on an outgoing bubble are also wrong: use the inverted foregrounds and say the status in words or with an icon.

### Over media (photos, video, camera)

- The pixels underneath are unknown, so **never use theme colors over media**.
- Put `media.scrim` behind any text, and `media.control-fill` behind round controls. On top, use `media.fg` and `media.fg-secondary`.
- These are the same in every theme and are tested over pure white and pure black.
- The media viewer's backdrop is `media.backdrop` (black) in every theme.

### Translucent fills

- Never write a white- or black-alpha literal. Use `bg.fill.subtle`, `bg.fill.medium` and `bg.fill.strong`. They are `fg.primary` at 6, 10 and 16% opacity, so they work in light and dark.
- They are decoration: nothing that must be read relies on them.

## 3. The pairing matrix

The pairs and targets live in [`color/pairing.json`](../../color/pairing.json), grouped into named rules. Any pair not listed there is not allowed. The file also lists surfaces that must stay visibly apart (`separation`) and the thresholds for warnings that do not fail the build: an accent or brand hue too close to a status hue, and roles that lose most of their seed's chroma to the sRGB gamut.

To allow a new pair, add it to a rule (or a new rule) in the same PR that needs it. The build then proves it passes in every palette, or tells you which ones it fails.

## 4. Exceptions

An exception is any color that is not generated, or any pair not in the matrix. They should be rare.

### In this repo (the palette)

- Every exception is an entry in [`color/overrides.json`](../../color/overrides.json):

  ```json
  {
    "id": "CLR-001",
    "theme": "lisbon",
    "mode": "light",
    "role": "bg.action.primary",
    "value": "#d96c21",
    "reason": "Brand orange must be exact on the primary button.",
    "approvedBy": "<GitHub handle of the person who looked at it>",
    "date": "2026-12-03"
  }
  ```

- `theme`, `mode`, `contrast` and `accent` limit where it applies; leave them out to apply everywhere.
- The build rejects an entry without an id, a reason, an approver and a date, and an override still has to pass every contrast check. An override that fails a check is not possible; change the rule instead, through the same review.
- `CODEOWNERS` should protect `color/` (open decision 2 in [PLAN.md](PLAN.md)). The required review is the approval, and the reviewer looks at the change on the showcase site built for the PR before approving.
- A theme input in `seeds.json` (`themes.<id>.tones`) is not an exception: it moves a role to another tone, and the result is still generated and tested.

### In the apps

- A hardcoded color, or a token used outside the matrix, needs a suppression that points to an entry in the app's own exceptions registry, for example:

  ```kotlin
  @Suppress("HardcodedComposeColor") // CLR-APP-004: approved after visual check, see design/color-exceptions.md
  ```

- The registry file is protected by `CODEOWNERS`. A comment on its own is not an approval, because anyone, including an agent, can write "approved".
- A lint rule (detekt on Android) flags `Color(0x…)`, `Color.White`, `Color.Black`, primitive tokens and `.copy(alpha = …)` on tokens outside the design module, unless the suppression points to a registry entry.
