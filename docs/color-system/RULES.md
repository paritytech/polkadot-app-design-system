# Color usage rules (draft)

Status: **draft**, part of [PLAN.md](PLAN.md). These rules become the pairing matrix that CI tests and the "Rules" page of the showcase site.

## 1. Contrast targets

| Use | Minimum | Source |
|---|---|---|
| Text, including placeholder text and timestamps | 4.5:1 | WCAG 2.2, 1.4.3 |
| Large text (24 px and up, or 18.66 px bold and up) | 3:1 | WCAG 2.2, 1.4.3 |
| Icons that carry meaning, and outlines that identify a control | 3:1 | WCAG 2.2, 1.4.11 |
| Decoration (dividers, purely decorative icons) | none | |
| Disabled controls | none, but must look different from enabled ones | WCAG exempts them |

In tone (CIELAB L\*), a gap of **51** guarantees 4.5:1 and a gap of **40** guarantees 3:1, for any hue. Role tables are built so that every allowed pair keeps at least that gap.

## 2. Roles

### Surfaces

- `bg.surface.main`: the page.
- `bg.surface.container`: cards, sheets, incoming bubbles.
- `bg.surface.nested`: something inside a container.
- `bg.surface.containerInverted` / `nestedInverted`: outgoing bubbles, tooltips.

### Foregrounds on surfaces

| Role | Use for | Not for |
|---|---|---|
| `fg.primary` | Body text, titles, primary icons | |
| `fg.secondary` | Supporting text: timestamps, descriptions, subtitles, placeholders | |
| `fg.tertiary` | Icons and decoration that the user does not need to read | **Text of any kind** |
| `fg.disabled` | Disabled controls only | Loading states, placeholders, de-emphasis |
| `fg.error` / `success` / `warning` | Status text and icons on surfaces | Fills (use `bg.status.*`) |
| `accent.text` | Links and accent labels | |

### On a fill, always use the fill's own foreground

| Fill | Foreground |
|---|---|
| `bg.action.primary` | `fg.onAction` |
| `bg.status.error` / `success` / `warning` | `fg.onError` / `onSuccess` / `onWarning` |
| `accent.fill` | `accent.onFill` |
| `accent.container` | `accent.onContainer` |
| inverted surfaces | the inverted foregrounds |

`fg.primary` on a status fill is wrong: it flips between light and dark per theme, and fails in several themes today.

### Over media (photos, video, camera)

- The background is unknown, so **never use theme colors over media**.
- Use `media.scrim` behind any text or control, and `media.fg` / `media.fgSecondary` / `media.controlFill` on top.
- These are the same in every theme.
- The media viewer's backdrop is black in every theme.

### Translucent fills

- Never write a white- or black-alpha literal. Use the subtle fill roles. They are derived from the inverted surface, so they work in light and dark.

## 3. The pairing matrix

The machine-readable version lives in `color/` (phase 1 of the plan). Each line is: background → allowed foregrounds → target.

```
main, container, nested          → fg.primary, fg.secondary, fg.error/success/warning, accent.text   text 4.5
main, container, nested          → fg.tertiary, focus.ring, stroke.strong                             icon 3.0
main, container, nested          → stroke.primary, subtle fills                                       decoration
main, container, nested          → fg.disabled                                                        none
containerInverted, nestedInverted→ fg.primaryInverted, fg.secondaryInverted                           text 4.5
bg.action.primary                → fg.onAction                                                        text 4.5
bg.status.*                      → fg.on<Status>                                                      text 4.5
accent.fill                      → accent.onFill                                                      text 4.5
accent.container                 → accent.onContainer                                                 text 4.5
media.scrim over white and black → media.fg, media.fgSecondary                                        text 4.5
media.controlFill over white and black → media.fg                                                     icon 3.0
```

Any pair not on this list is not allowed. On the showcase site, those cells are greyed out.

## 4. Exceptions

An exception is any color that is not generated, or any pair not in the matrix. They should be rare.

### In this repo (the palette)

- Every exception is an entry in `color/overrides.*`:

  ```json
  {
    "id": "CLR-001",
    "target": "Lisbon / light / bg.action.primary",
    "value": "#D96C21",
    "reason": "Brand orange must be exact on the primary button.",
    "approvedBy": "<GitHub handle of the person who looked at it>",
    "date": "2026-12-03"
  }
  ```

- `CODEOWNERS` protects the overrides file. The required review is the approval, and the reviewer must look at the change on the showcase site's PR preview before approving.
- An override still has to pass every contrast test. An override that fails a test is not possible; change the rule instead, through the same review.

### In the apps

- A hardcoded color, or a token used outside the matrix, needs a suppression that points to an entry in the app's own exceptions registry, for example:

  ```kotlin
  @Suppress("HardcodedComposeColor") // CLR-APP-004: approved after visual check, see design/color-exceptions.md
  ```

- The registry file is protected by `CODEOWNERS`. A comment on its own is not an approval, because anyone, including an agent, can write "approved".
- A lint rule (detekt on Android) flags `Color(0x…)`, `Color.White`, `Color.Black`, primitive tokens and `.copy(alpha = …)` on tokens outside the design module, unless the suppression points to a registry entry.
