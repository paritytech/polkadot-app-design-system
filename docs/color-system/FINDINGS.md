# Color findings (2026-12-03)

What we learned before planning the generated color system. [PLAN.md](PLAN.md) is the plan built on it.

The evidence comes from the Android app, [paritytech/polkadot-android-community](https://github.com/paritytech/polkadot-android-community). All `file:line` references below are paths in that repo, at the commit current on 2026-12-03; they will drift. iOS was not audited, but it consumes the same token values, so every palette-level finding (sections 1, 3 and 8) applies there too.

Contrast is the WCAG 2 ratio, always given in the order **BerlinNight / BerlinDay / Lisbon / Malta / Tokyo**. A `!` marks a failure: text below 4.5:1, or icons and other non-text shapes below 3:1. Swatches of today's palette with contrast badges are in [prototype/current-palette-swatches.html](prototype/current-palette-swatches.html).

Section 7 lists the app-side decisions that came out of the audit. The plan answers most of them at the token level; the rest are app work.

---

## 1. How the palette is defined

```
Figma Tokens Studio
  → paritytech/polkadot-app-design-system          (source/Theme/*.json, Style Dictionary build)
  → paritytech/polkadot-app-design-system-android  (generated Kotlin, JitPack; app pins 1.0.4, latest 1.0.5 has no color changes)
  → design/…/theme/Theme.kt                         (PolkadotTheme: CompositionLocal + Material ColorScheme mapping)
  → PolkadotTheme.colors.*                          (used by features)
```

- **Primitives.** `PolkadotColorsPrimitives` holds 153 raw colors, for example `ZincZinc950 = #0B0C0F`.
- **Semantic palette.** `PolkadotColorsPalette` has 85 tokens in 7 groups:
  - `avatar.{bg,fg}.*`: 20
  - `bg.{accent, action.*, illustration.*, selection.*, status.*, surface.*}`
  - `fg.*`: 15
  - `focus.*`, `gradient.*`, `shadow.*`, `stroke.*`
- **Themes.** `PolkadotAppTheme` has five: **BerlinNight**, the only dark theme and the default; **BerlinDay**, a light neutral theme; and **Lisbon** (orange), **Malta** (green) and **Tokyo** (pink), all three tinted light themes.
- **Generated code must not be edited by hand.** Values change upstream in the Figma tokens. The upstream JSON carries almost no usage guidance: only three `$description` fields, one of which says staticWhite is for "text on colored backgrounds".
- **`Theme.kt`** provides the colors and maps them onto Material3 `ColorScheme` (see section 5). It also hardcodes `isDark`: only BerlinNight counts as dark.
- **A separate dark/light check.** `HostApiInteractor.kt:426` works out light or dark from the brightness of `bg.surface.main` when it reports the theme to web products. That is a second source of truth, because the palette has no `isDark` flag.
- **XML side** (`common/src/main/res/values`):
  - The splash themes copy the hex values for main and fg.primary by hand for each theme.
  - `windowBackground #0B0C0F` is inherited by every theme, including the light ones.
  - `colors.xml` (`fg_primary`, `fg_tertiary`) and attrs `bg_surface_main`, `bg_surface_nested`, `stroke_primary` are dead copies of BerlinNight values.

### Token values (non-avatar)

```
token                                 BerlinNight   BerlinDay      Lisbon       Malta       Tokyo
bg.surface.main                          0B0C0F      F7F7F8      FFEDD5      D1FAE5      FFE4E6
bg.surface.container                     1A1B20      FFFFFF      FFFBF5      F5FFFA      FFF5F6
bg.surface.nested                        23252A      F7F7F8 =main FFEDD5 =main D1FAE5 =main FFE4E6 =main
bg.surface.containerInverted             FFFFFF      1A1A1A      9A3412      065F46      9F1239
bg.surface.nestedInverted                F4F4F5      23252A      D96C21      10B981      D9576D
bg.surface.overlay                       black@48%   (same in all)
bg.action.primary                        DADBE0      0B0C0F      D96C21      065F46      9F1239
bg.action.secondary                      404249      C9CAD0      FDBA74      6EE7B7      FDA4AF
bg.action.tertiary                       2C2E34      F4F4F5      FFEDD5=main D1FAE5=main FFE4E6=main
bg.action.disabled                       2C2E34      C9CAD0      FED7AA      A7F3D0      FECDD3
bg.status.error/success/warning          D9363E / 16A34A / F59E0B   (same in all)
bg.accent                                4D8DFF      (same in all)
fg.primary                               F4F4F5      0B0C0F      431407      022C22      4C0519
fg.secondary                             8C8F98      585B62      7C2D12      064E3B      881337
fg.tertiary                              585B62      8C8F98      C24C1B      059669      D14967
fg.disabled                              585B62      8C8F98      ED9853      34D399      FDA4AF
fg.primaryInverted                       0B0C0F      F4F4F5      F4F4F5      F4F4F5      F4F4F5
fg.secondaryInverted                     6F727A      8C8F98      FFF7ED      ECFDF5      FFF7F8
fg.staticWhite                           FFFFFF      (only fixed foreground; no staticBlack)
fg.error / success / warning             D9363E / 22C55E / F59E0B (BN)  — D9363E / 16A34A / D17F00 (light)
stroke.primary                           23252A      DADBE0      FED7AA      A7F3D0      FECDD3
stroke.secondary                         404249      DADBE0      FDBA74      6EE7B7      FDA4AF
gradient.navigationOverlayStart→End      black@80%→0 (BN)   white@80%→0 (light themes)
```

The full table, including hover, selection, illustration, focus and shadow tokens, is in `prototype/palettes.json` (a snapshot of the generated Android palette at app version 1.0.4).

### Contrast of the palette itself

| Pair | BN | BD | Lis | Mal | Tok |
|---|---|---|---|---|---|
| fg.primary on main / container / nested | 13–20 | | | | ok |
| fg.secondary on main / container / nested | 4.7–6.1 | 6.4–6.8 | 8–9 | 8.6–9.5 | 8–9 |
| **fg.tertiary** on main | **2.88!** | 3.02! | 4.22! | 3.32! | 3.60! |
| **fg.tertiary** on container | **2.53!** | 3.23! | 4.69 | 3.69! | 4.04! |
| **fg.tertiary** on nested | **2.25!** | 3.02! | 4.22! | 3.32! | 3.60! |
| fg.disabled on main | 2.88 | 3.02 | 1.99 | 1.70 | 1.58 |
| fg.error on main | 4.24! | 4.31! | 4.03! | 4.07! | 3.85! |
| fg.success / fg.warning on container | 7.5 / 8.0 | 3.3! / 3.1! | 3.2! / 3.0! | 3.2! / 3.1! | 3.1! / 2.9! |
| fg.primaryInverted on action.primary (main CTA) | 14.2 | 17.8 | **3.12!** | 7.0 | 7.3 |
| fg.primaryInverted on nestedInverted | 17.8 | 14.0 | 3.12! | **2.31!** | 3.45! |
| fg.tertiaryInverted on containerInverted | 3.23! | **2.56!** | 6.4 | 6.8 | 6.7 |
| staticWhite on status.error / success / warning | 4.62 / **3.30!** / **2.15!** | (same in all) | | | |
| staticWhite on accent | 3.20! | (same in all) | | | |
| container vs main (surface separation) | 1.14 | 1.07 | 1.11 | 1.11 | 1.12 |
| nested vs main | 1.28 | **1.00** | **1.00** | **1.00** | **1.00** |
| stroke.primary vs container (border visibility) | 1.12 | 1.38 | 1.31 | 1.26 | 1.32 |

What the palette data shows:

- **fg.tertiary is not a text color in BerlinNight**, the default theme. Its #585B62 is also identical to fg.disabled. No value can sit between secondary (#8C8F98) and the surfaces while still clearing 4.5:1 on nested: Zinc500 #6F727A reaches only 3.2–4.1.
- **The light themes flatten depth.** `nested == main`, and in Lisbon, Malta and Tokyo also `action.tertiary == selection.containerActive == main`. Depth also runs in opposite directions: nested is lighter than container in dark and darker in light.
- **There is no foreground that pairs with status or accent fills.** staticWhite on warning and success fails.
- **Lisbon's primary button fails AA** at 3.12.
- **30 of the 65 non-avatar tokens are never used in the app:**
  - every `*Hover` token (web-centric)
  - all of `bg.selection.*`
  - `focus.*`
  - `shadow.soft`
  - `stroke.error`, `stroke.success`, `stroke.warning`
  - `fg.tertiaryInverted`
  - `bg.action.error`, `bg.action.primaryInverted`, `bg.action.tertiaryInverted`, `bg.action.active`
  - `bg.illustration.light`, `bg.illustration.lightMuted`, `bg.illustration.darkMuted`
- **Roles the app needs have no token:**
  - colors for content drawn over photos and video (only `fg.staticWhite` exists; no static black and no scrim strong enough)
  - text and icons on status-colored fills
  - subtle translucent fills and dividers
  - placeholder text
  - a pressed state
  - an `isDark` flag

---

## 2. How the app uses it (numbers)

- **707** `PolkadotTheme.colors` references across 216 Kotlin files. **0** direct `MaterialTheme.colorScheme` uses; Material components get colors only through the mapping.
- Most-used tokens: fg.primary 214, fg.secondary 128, **fg.tertiary 78** (51 of them `color = fg.tertiary` on text), bg.surface.container 50, fg.error 25, bg.surface.nested 22, bg.surface.main 20, fg.warning 18, fg.primaryInverted 17.
- **Colors that bypass the tokens** (icon vectors excluded):
  - About 20 call sites with literals, 11+ of them white-alpha fills (`0x0F` / `0x14` / `0x1F` / `0x2E FFFFFF`).
  - `Color.White` and `Color.Black` in about 10 meaningful places.
  - `LegacyNovaStableColors` in 23 references: Switch, token brand colors, the game pill.
- **Hand-rolled palettes:**
  - `DockletColors` (alphas of tokens; its comment says a "strokeGlass" token is missing)
  - `PrivacyModeColors` (28 hex values, tuned for dark)
  - `PocketCardColors` (BerlinNight hex values under token-like names)
  - `GameColors` (45 constants, 44 of them unused)
  - `AvatarColorScheme` (uses tokens, but the avatar values are the same in every theme)
- **All 222 `@Preview`s render BerlinNight only.** `Theme.kt` returns `DefaultAppThemeSelector` in inspection mode, so light-theme breakage never shows up in the IDE.
- **The in-repo guidance is out of date.** `.claude/docs/code/ui-compose.md` and `review/code-checklist.md` say "colors via `NovaTheme.colors.textAndIconsPrimary`", an API that no longer exists. Nothing documents which token to use for which role.

---

## 3. Root causes (grouping of all the findings)

| # | Cause | Where it shows up |
|---|---|---|
| A | **Theme tokens used over media.** Content on photos, video or camera takes `fg.primary` or `bg.surface.main`, which flip per theme, while the backing is a fixed black scrim or nothing | Video controls, media viewer top bar and backdrop, feed media overlays, call screen, QR scan close button |
| B | **Fixed colors that assume a dark background.** White-alpha fills, `0xA8000000`, the XML window background, PocketCardColors, PrivacyModeColors | Invisible in all four light themes (1.00–1.04:1) |
| C | **fg.tertiary used for text people must read.** It fails in BerlinNight | Timestamps, descriptions, "what you sign", legal consent, seed-word index, subtitles |
| D | **Missing on-color pairs.** `fg.primary` is placed on status fills, so it flips between light and dark per theme | Destructive button, error toast, failed-upload pill, end-call button |
| E | **Tokens used for the wrong role** | fg as fill (error toast, accept call, handle); action.tertiary as surface (success toast, search field, notices); illustration.dark for badges; bg.surface.main as checkmark; inverted fg on non-inverted (product widget button 1.10:1) |
| F | **Light themes lose depth.** `nested == main` and `action.tertiary == main`, and stroke.primary is too weak (1.1–1.4) to compensate | Tertiary buttons, search field, toasts, sheets on nested, mnemonic pills, reply previews |
| G | **Sibling components disagree** | Placeholder in 3 tokens; scrims at 34% / 48% / platform dim / 85% slab; drag handles in 2 styles; disabled in 4 styles; 3 different greens |
| H | **Process** | Dark-only previews, stale docs, no lint rule, no usage notes upstream |

---

## 4. Index: chats and media (the reported issues)

### The video and media overlay that is "too dark, too little contrast"

| Surface | file:line | Background → foreground | Contrast | Issue |
|---|---|---|---|---|
| Video play/pause | `common/…/compose/video/VideoPlayerControlsContainer.kt:117,130` | overlay (black@48%) → `fg.primary` | Over black pixels: 19.1 / **1.07 / 1.34 / 1.39 / 1.34** | Dark icon on a dark disc in the light themes |
| Video time label | `VideoPlayerControlsContainer.kt:145-155` | **no backing** → `fg.primary` | White frame: **1.10** in BN; black frame: **1.07–1.39** in light themes | Never guaranteed |
| Seek bar | `common/…/video/PlayerSeekBar.kt:41-52`, `design/…/progress/ProgressIndicator.kt:56-57` | no backing; track `fg.primary@30%` | Track 1.02–2.33 | Effectively invisible |
| Viewer top bar | `feature/chats/…/mediaViewer/compose/components/ChatMediaViewerOverlay.kt:78,286-289` | `bg.surface.main@85%` over the photo | | Not a scrim but a nearly solid slab: a black band in BN, a pastel band in the light themes |
| Viewer subtitle (date) | `design/…/topbar/PolkadotTopBar.kt:336` | `fg.tertiary` on that bar | Over white pixels: **1.94** BN; over black: **2.14–3.01** in light themes | Fails in every theme. This is the "grey on black" look |
| Viewer backdrop | `ChatMediaViewerOverlay.kt:120-124` | `bg.surface.main` ⇄ `Color.Black` (spring) | BN 1.07 (no visible change); light themes 17–20 (a pastel↔black flash on every tap or pause) | Chrome that follows the theme around media |
| Feed play button, transfer ring, cancel, download | `feed/…/multimedia/MultimediaContent.kt:100-127`, `MultimediaTransferOverlay.kt:65-215` | overlay → `fg.primary` | Same as video play/pause | Dark on dark in the light themes |
| "Upload failed" pill | `MultimediaTransferOverlay.kt:81-86` | status.error → `fg.primary` | 4.20 / 4.24 / 3.39 / 3.28 / 3.39 | `fg.staticWhite` would give 4.62 in every theme |
| Timestamp on media | `messages/components/Timestamp.kt:53-69` | overlay → `fg.staticWhite` | Over white pixels: **3.69** | **The only correct pattern**, but a 48% scrim is too light for text (55% gives 4.74, 60% gives 5.74) |
| Failed icon on media | `Timestamp.kt:107` | overlay → `fg.error` | Over white: **1.25** | |

- `ForceDarkBackgroundSystemBarsEffect()` (`Theme.kt:101`) is **never called**. Over-media screens in the light themes get dark system-bar icons.
- Video controls stay visible while paused and auto-hide 3 s after play. Their visibility drives the viewer backdrop and top bar (`VideoPlayerControlsContainer.kt:54,79-95`).

### The rest of chats

| Element | file:line | Contrast | Issue |
|---|---|---|---|
| Incoming timestamp and "edited" label | `Timestamp.kt:35-37`, `EditedLabel.kt:20` (fg.tertiary on container) | **2.53** / 3.23 / 4.69 / 3.69 / 4.04 | On every incoming message |
| Chat-list timestamp and muted icon | `list/…/ChatItemHeader.kt:47,55` | 2.88 / 3.02 / 4.22 / 3.32 / 3.60 | |
| Footer hints and system messages | `AcceptChatRequestInput.kt:55`, `WaitingForAcceptFooter.kt:40`, `ChatFooterLeave.kt:37,45`, `ChatAcceptedMessage.kt:36,45`, `ChatRequestMessage.kt:87,93` … (fg.tertiary) | 2.5–2.9 in BN | |
| Input placeholder | `design/…/text/PolkadotInputField.kt:76-78` (fg.disabled) on `ChatInputRow.kt:227` (action.secondary) | **1.47 / 1.98 / 1.35 / 1.26 / 1.00** | Unreadable everywhere |
| Character counter | `ChatInputField.kt:120` (fg.tertiary on action.secondary) | 1.47 / 1.98 / 2.87 / 2.47 / 2.29 | |
| Status on outgoing bubbles | `CallMessage.kt:150,153`, `PaymentStatusIndicator.kt:68,115,142,152` | Success on inverted: 2.2–2.4 (BN and tinted themes); error on inverted: 1.58–1.74 (tinted themes) | Status colors were never designed for inverted surfaces |
| Outgoing reply preview | `ReplyPreviewBubble.kt:44-52` | 17.8 / 14.0 / 3.12 / **2.31** / 3.45 | |
| Outgoing payment amount | `PaymentMessage.kt:127-130` | 4.38 / 4.74 / 3.23 / **2.41** / 3.60 | |
| Edit-history timestamp | `menu/MessageHistoryContent.kt:140` `Color(0xA8000000)` | 7.2 / **1.14 / 2.32 / 2.24 / 2.20** | Hardcoded black |
| Jump-to-message highlight | `MessageHighlightWrapper.kt:47` (`Color.White` alpha) | Light themes 1.00–1.06 | No visible flash |
| "New messages" separator | `separators/NewMessageSeparator.kt:24` `0x14FFFFFF` | Light themes 1.01 | Pill invisible |
| Dividers | `ChatRequestsListScreen.kt:139`, `ChatListLoading.kt:54` `0x1FFFFFFF` | Light themes 1.01 | |
| Unread badge | `list/…/UnreadBadge.kt:23,30` (staticWhite pill, `0xFF000000` text) | Pill vs row: 17.2 in BN, **1.00** in light themes | |
| Incoming bubble, date pill, reactions, scroll-to-new | container or nested on main | 1.00–1.14 | No edge |
| Unused | `ChatFooterLabel.kt`, `chats/api …/ChatFooterNavigationButton.kt` | | Not called anywhere |

---

## 5. Index: shared design components (`design/…/components`)

| Component | Colors | Issue |
|---|---|---|
| `button/common/ButtonStyle.kt:73-80` destructive | status.error → **fg.primary** | 4.20 / 4.24 / 3.39 / 3.28 / 3.39, and the text flips light/dark |
| ButtonStyle primary | action.primary → fg.primaryInverted | Lisbon **3.12** |
| ButtonStyle tertiary | action.tertiary → fg.primary | Container vs page is 1.00 in Lisbon, Malta and Tokyo |
| `button/default/Button.kt:66,73-74,95`, `IconButton.kt:48,55-56,77` | Loading is treated as disabled | Spinner fg.disabled at 1.34–2.00 |
| `compound/Switch.kt:29-35` | `Color.White` thumb, `LegacyNova GreenGreen400` track, `0x1FFFFFFF` unchecked track; disabled colors fall back to Material | Unchecked track 1.00 in light themes; thumb on green 1.97; a third green |
| `compound/Checkbox.kt:60-66` | Checkmark = **bg.surface.main**; disabled = fg.tertiary | Background token used as a glyph |
| `progress/Shimmer.kt:34-37` | `0x1FFFFFFF` / `0x05FFFFFF` / `0x4DFFFFFF` | Light themes 1.02–1.06: skeletons invisible |
| `avatar/NovaAddressAvatar.kt:31` | `0x1FFFFFFF` disc | Light themes 1.00 |
| `text/PolkadotInputField.kt:68,76-78` | Placeholder fg.disabled; focus `MutableInteractionSource` never wired | Focus colors never apply; focus.* and stroke.error unused |
| `topbar/PolkadotSearchField.kt:61,69,98` | action.tertiary container; tertiary placeholder and icon | Container equals the page in tinted themes |
| `docklet/DockletSearchField.kt:116,124,147` | containerInverted@6%; bg.accent caret; fg.secondary placeholder | Caret 2.6–2.8 in light themes |
| `docklet/DockletColors.kt` | Its own alpha palette | The code comment admits a missing token |
| `bottomsheet/ModalBottomSheet.kt:37,40-41` | Scrim `Color.Black@34%` (the token is 48%); light-status-bar flags default to false | Light themes get white bar icons (2.4–2.8) |
| `dialog/AlertDialog.kt` | Platform dim | A third scrim value |
| `badge/Badge.kt:30,51` | Fill = **bg.illustration.dark** | Text 4.40 / 3.43 / 3.93 in Lisbon, Malta and Tokyo |
| `navigationbar/NotificationDot.kt:34` | status.warning | On the light docklet glass: 1.9–2.1 |
| `mnemonic/MnemonicHolder.kt:92`, `Mnemonic.kt:105` | fg.tertiary for the word index and cover text | BN 2.25 |
| `tooltip/TooltipAnimatedContent.kt:73-77` | Surface default contentColor = fg.primary on inverted | 1.10–2.14 (latent; current callers override it) |
| `qr/QrCode.kt:34-36` | fg.primary modules on transparent | QR is inverted in BN, which some scanners reject |
| `surface/Surface.kt:35,66` | Default content fg.primary whatever the fill | This default is the root of the tooltip and destructive-button problems |

### The Material3 mapping (`Theme.kt:183-220`)

- `bg.surface.container` backs 7 roles. `surfaceBright` and `surfaceDim` are both `main`.
- The surface-container ladder is inverted: Low and Lowest are nested.
- `onSurfaceVariant` is fg.primary, so muted Material roles render at full emphasis.
- `onTertiary` is fg.tertiary, and `surfaceTint` is fg.tertiary.
- `outline` (stroke.primary) is weaker than `outlineVariant` (stroke.secondary), the reverse of Material.
- `onErrorContainer` is fg.primary on status.error, at 3.3–4.2.

---

## 6. Index: other features

| Area | file:line | Issue |
|---|---|---|
| **Products widget primary button** | `products/…/presentation/compose/JsWidgetRenderer.kt:180-183` | Fill fg.staticWhite, label fg.primaryInverted: **1.10:1 in all four light themes** (invisible). Secondary and text buttons fall back to Material defaults |
| Transaction signing content | `products/…/signTransaction/compose/loaded/MainContent.kt:77` | What the user signs is fg.tertiary on nested: **2.25** BN |
| Sheets on nested or main | `TransactionSignScreen.kt:48`, `fund/…/ConfirmExitScreen.kt:42`, `spaSheet/…/SpaSheetScreen.kt:61` | The default sheet uses container; these equal main in light themes |
| Error toast | `common/…/notification/AppNotificationHost.kt:82-87` | Fill **fg.error** with fg.primary text: 4.20 / 4.24 / 3.39 / 3.28 / 3.39; icon `Color.White` |
| Success toast | `AppNotificationHost.kt:82` | action.tertiary fill: 1.00 vs page in the tinted themes; icon 2.75–3.00 in light themes |
| White-alpha surfaces | `backup/…/recover/…/OptionButton.kt:32,65`, `tokens/api …/AssetItem.kt:32`, `fund/…/TokenChip.kt:24`, `FundingOperations.kt:160`, `FundingWidget.kt:259`, `settings/…/BackupStatusStateContent.kt:97`, `usernames/api …/UsernameTextField.kt:89`, `calls/…/CallControlButton.kt:33`, `CallStateBanner.kt:25` | 1.00–1.04 in light themes |
| Call screen | `calls/…/CallScreen.kt:157`, `CallControlsRow.kt:48,82` | fg.primary over remote video; accept is fg.success fill (icon 2.07 BN); end-call fg.error fill |
| QR-from-image scan | `wallet/…/scanAddressQr/compose/ImageOverlay.kt:22-23`, `ScanAddressQrScreen.kt:67` | Black vignette with the theme top bar: close icon 1.07–1.39 in light themes. `scan/…/QrScannerScreen.kt:72,88` uses staticWhite, which is the correct pattern |
| ID card | `wallet/…/pocket/…/id/BasicIdCard.kt:40`, `IdCardContent.kt:61,69` | `PocketCardColors.Secondary` on the light card art: **1.70–2.36 in every theme** |
| fg.tertiary as body text | usernames flow (`QueueWaitingContent.kt:33`, `ClaimUsernameScreen.kt:60,86,240` (terms consent) …), settings linked devices and device details, products settings and permissions, `AssetItem.kt:66` | 25 readable-text sites outside chats and design |
| Status colors as body text | `FundingOperations.kt:124`, `settings/…/MenuItem.kt:123-124`, `BalanceRestoredWidget.kt:59`, `TopUpRequestScreen.kt:151`, `UsernameTextField.kt` | fg.warning 2.6–3.1 and fg.success 2.8–3.3 in light themes |
| Chain-health rings | `connection-status/…/ChainHealthIndicators.kt:231,273,322,337` | stroke.secondary at 1.3–1.95 vs main |
| ScannerTooltip | `app/…/main/compose/components/ScannerTooltip.kt:43-44` | The "accent" pulse fades to fg.tertiary, dimming the icon instead of highlighting it |
| Privacy-mode selector | `settings/…/privacyMode/PrivacyModeColors.kt` | Tuned for dark: unselected circles look heavier than the selected one on light themes; glyph on the selected gradient 1.9–2.7 |
| Token brand colors | `tokens/…/KnownTokensFormatter.kt`, `RealKnownTokenFormatter.kt` | LegacyNova; PAS shares the USDC blue. Only read by `fund/…/FundHeader.kt:84` (large text, ≥3:1) |
| Web products | `ThemeHostCalls.kt`, `JsColor.kt` | Products get only theme name and variant, no color values; widgets can name 10 tokens. *Unverified:* the dark XML parent theme may make the WebView report `prefers-color-scheme: dark` in every app theme |
| GameColors | `videogame/…/GameColors.kt` | 44 of 45 constants unused; the comment "no status-green token" is wrong. The live game pill is self-contained and fine |

---

## 7. Decision points for the fix

1. **Is fg.tertiary allowed for text?**
   - It cannot reach 4.5:1 in BerlinNight while staying distinct from fg.secondary.
   - Option a: declare tertiary "non-essential decoration and icons only" and move text to secondary.
   - Option b: raise the value upstream, for example Zinc500, which gives 3.2–4.1 and so still falls short on nested.
   - Option a fixes about 80 sites in our code. Option b needs a design decision.
2. **Add on-media roles.** These must be fixed in every theme:
   - `media.scrim` at about 55–60% black, or a gradient
   - `media.fg` (white) and `media.fgSecondary`
   - `media.controlFill`

   This fixes the video controls, viewer, feed overlays, call screen and scanner in one move. Also decide whether the viewer backdrop should always be black, which is the usual pattern, and whether the viewer chrome should be a gradient scrim rather than an 85% theme slab.
3. **Add on-status foregrounds**, so the error, success and warning fills carry fixed foregrounds that pass. White fails on warning (2.15) and success (3.30), so these need either darker fills or a dark foreground.
4. **Add subtle fill and divider roles** that adapt to the theme (containerInverted at x%, as Docklet already does) to replace every `0x1FFFFFFF`-style literal.
5. **Separate the light-theme surfaces.** `nested ≠ main`, `action.tertiary ≠ main`, and a stroke strong enough to outline cards. This is upstream token work.
6. **Where do the new roles live?** Options:
   - upstream in the token repo, so iOS benefits too
   - an app-side semantic layer in `design/` built from existing primitives, used as a bridge until upstream adds them
   - both: the bridge now, upstream later. **This is the recommended route.**
7. **Guardrails:**
   - Theme-parameterised previews covering all five themes.
   - A lint rule against `Color(0x…)`, `Color.White` and `Color.Black` in `feature/**`.
   - Rewrite the stale `NovaTheme` docs as a role → token table.
   - Pull `isDark` from one place.

---

## 8. Generating the palette with math

The swatches for this section are in `prototype/generated-prototype.html`. The scripts that produced them are `prototype/tone.py` and `prototype/gen.py` (run `python3 prototype/gen.py prototype/palettes.json /tmp/out.json`).

### Lightness drives contrast, hue does not

- WCAG contrast depends only on relative luminance. That makes it a function of CIELAB L*, which Material calls **tone**.
- Measured worst cases:
  - A tone difference of 40 always gives at least **3.17:1**.
  - A difference of 50 gives at least **4.48:1**, so use 51 for a safe 4.5.
  - A difference of 55 gives at least **5.37:1**.
  - These hold for any hue and any saturation.
- HSL lightness is the wrong tool. Yellow and blue both have HSL lightness 50%, but white text on them measures 1.07 and 8.59.
- Today's tokens, measured in tone:
  - **fg.secondary** is 44 tones from main in BerlinNight but 58–66 in the light themes.
  - **fg.tertiary** is 24 tones from nested in BerlinNight.
  - The **Lisbon CTA** pair is 38 apart.
  - The values were picked by hand per theme, with no shared distances between roles. That is the root of the inconsistency.

### The model

- **Each theme** is a seed: a hue plus a saturation level. Berlin's saturation is close to zero.
- **Each role** is one tone in the light table and one tone in the dark table. That table is the real design decision, and it is made once.
- **Status colors** keep their own hue in every theme. Only their tone changes per mode.
- In the prototype every rule passes in all 7 themes. The four light themes produce the same contrast numbers. Dark versions of Lisbon and Tokyo came out of the same tables without any extra design work. Nested and main are now distinct.

### What the math does not cover

- **Content over media**, because the background is unknown. Use fixed media roles.
- **Translucent fills** over unknown backgrounds.
- **Pairs nobody defined**, for example tertiary used for body text.
- **Hues that look muddy at some tones.** Yellow and orange turn olive or brown when dark, which is why warning needs dark text. Allow per-theme overrides, but test them in CI.
- WCAG 2 is the compliance floor but reads dark mode imperfectly. APCA could be added later as a second check.

### Prior art

- **Material 3 HCT / dynamic color**: roles map to tones, and a single hue seed produces a whole theme.
- **Radix Colors**: 12-step scales where each step has a documented job.
- **Adobe Leonardo**: generates colors from a target contrast ratio.
- **Our upstream** already runs Style Dictionary, so a generator fits there, and iOS would get it too.

### Rules and the exception process

**Rules:**
- Write the rules as a pairing matrix: background role → the foreground roles allowed on it → what each is for (text, icon or decoration).
- Make the safe choice the default in code: `Surface` sets content colors, and text picks an emphasis level rather than a raw token.

**Enforcement:**
1. **Token-build test.** Every allowed pair must meet its target in every theme, or CI fails.
2. **Detekt rule `HardcodedComposeColor`.** Model it on the existing `config/detekt/rules/.../HardcodedComposeText.kt`. It should flag `Color(0x…)`, `Color.White`, `Color.Black`, primitives, and `.copy(alpha)` on tokens outside `design/`.
3. **Screenshot tests for all themes.** This turns the "human eye" into reviewing image diffs.

**Exceptions:**
- A comment on its own is not a gate, because anyone (or an agent) can write "approved".
- Keep every exception in one registry file and protect it in CODEOWNERS. `/design` and `/config/detekt` already have an owner.
- A `@Suppress("HardcodedComposeColor")` must point to a registry ID. The required CODEOWNERS review is the approval; the comment only links to it.

---

## 9. Origin format, per-platform output, and the state of this repo

### Origin format

- **Storage format:** DTCG 2025.10 JSON, the W3C Community Group standard that became stable on 2025-10-28. Each color is an object: `{colorSpace: "oklch", components: [L, C, H], alpha, hex}`. The `hex` field is a fallback.
- **Use OKLCH for hue and saturation.** Hue stays stable across lightness levels; CIELAB, which the prototype in section 8 used, drifts blue toward purple. OKLCH also covers wide-gamut colors and is native CSS.
- **Do not rely on OKLCH lightness for contrast.** At the same L, contrast still varies with hue:
  - L 0.6, C 0.12: white text measures 3.72–4.21.
  - L 0.55, C 0.15: white text measures 4.54–5.27.

  So the build has to solve each role's lightness against a WCAG luminance target, or use HCT tone (CIELAB L*), where equal tone does mean equal contrast.
- **The alternative is HCT end to end** (Material Color Utilities, with Kotlin, Swift and TS libraries). The contrast guarantee is built in, but HCT is not native CSS and is sRGB only.
- **Guarantee contrast in sRGB,** the baseline that every screen can show. P3 variants are an optional extra.

### Per-platform output

- **Android:** keep `Color(0xAARRGGBB)` sRGB constants, which is what the library does today. Compose can hold P3 colors, but the window renders sRGB unless the activity sets `colorMode="wideColorGamut"`. No color math should run at runtime.
- **iOS:** asset-catalog color sets. They carry Any and Dark appearances, High Contrast variants and an sRGB or P3 gamut per color, so the OS switches automatically. Screens there are P3, so P3 variants pay off.
- **Web:** CSS custom properties written as `oklch()` with a hex fallback, `light-dark()` for modes, and `prefers-contrast: more` for high contrast.
  - Web products currently receive only the theme name and light/dark, not colors. A CSS output would let them match the host.
- **High contrast** comes almost free with a generator: it is just another lightness table. Android 14 exposes `UiModeManager.getContrast()`; iOS offers Increase Contrast.

### State of this repo (checked 2026-12-03)

- **Repos:**
  - https://github.com/paritytech/polkadot-app-design-system (source and generator)
  - https://github.com/paritytech/polkadot-app-design-system-android (output; the app pins 1.0.4)
  - https://github.com/paritytech/polkadot-app-design-system-ios (output; latest v0.0.25)
- **History:** started 2026-05-13, 49 commits. The **last color-token change was 2026-06-08.** Since then the only changes have been small-caps typography (September), a package rename (September), and the license and readme (November).
- **Maintenance:** 3 dependabot PRs are open, including Style Dictionary 5.4.0 → 5.4.4, open since July. No issue has ever been filed.
- **What it is:** a pipe. A Figma variables export (sRGB hex strings plus `com.figma.scopes` metadata) goes through Style Dictionary and comes out as Kotlin and Swift.
  - It has no color math, no contrast checks and almost no usage documentation.
  - Most primitives are exact Tailwind v3 values (emerald-500 #10B981, amber-500 #F59E0B, pink-600 #DB2777, rose-800 #9F1239, orange-800 #9A3412), mixed with custom ramps.
- **The real source of truth is the Figma file.** It was not inspected for this audit.
