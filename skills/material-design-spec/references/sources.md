# Sources: Which One to Trust

Use this reference when two sources disagree, or when you are about to rely on a value you did not look up.

## Order of authority

1. **The specification, <https://m3.material.io>.**
   It is the only normative source.
   When it disagrees with anything else, it wins.
2. **The bundled token files.**
   They are Google's own values, generated for the Compose Material 3 library and copied here unchanged.
   They are exact and can be searched offline, but they are a dated copy.
3. **The project's own record**, such as its `DESIGN.md` and its list of departures.
   It says what this project decided, not what Material says.

Everything else is unverified until checked against the first two: other skills, articles, older token sets, and your own memory.

## The bundled token files

| Fact | Value |
| --- | --- |
| Repository | `androidx/androidx` |
| Directory | `compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens` |
| Revision | `76990c62ac531d3642e624e35eeadfe2298505b7`, 24 November 2026 |
| Token version | 41.1.19 |
| Files | 132, about 416 KB |
| License | Apache-2.0 |

`node <skill-dir>/scripts/m3.mjs verify` proves the files still match that revision byte for byte.
The helper repeats that check on every run: `find`, `show`, `export`, and `vendor` give no value from files that do not match.
`diff` compares any two directories as they are, and says that it checked neither.

Three kinds of token need the specification as well.

**Held back.**
Google marks these values as out of date in the files and keeps them to avoid a visible change in its own library.
The helper prints `held back: check m3.material.io` beside each one:

- `ButtonSmallTokens.SelectedContainerShapeSquare`
- `DatePickerModalTokens.ContainerHeight`
- `ElevatedButtonTokens.DisabledLabelTextColor`
- `ExtendedFabSmallTokens.LabelText`
- `FilledButtonTokens.DisabledLabelTextColor`
- `FilledCardTokens.DisabledContainerColor`
- `FilledTonalButtonTokens.DisabledLabelTextColor`
- `OutlinedButtonTokens.DisabledLabelTextColor`
- `PrimaryNavigationTabTokens.ActiveIndicatorShape`
- `SwitchTokens.SelectedIconColor`
- `TextButtonTokens.DisabledLabelTextColor`

**Written by hand.**
The emphasized type styles in `TypeScaleTokens` and `TypographyTokens` carry Google's note that they will be replaced by generated tokens.
The helper prints `not from generated tokens` beside them.

**Older files.**
Nine files were generated from earlier token versions than the rest: `BottomAppBarTokens`, `ColorDarkTokens`, `ColorLightTokens`, `DateInputModalTokens`, `NavigationDrawerTokens`, `SegmentedMenuTokens`, `StandardMenuTokens`, `TimeInputTokens`, and `VibrantMenuTokens`.
The helper prints `file version` beside their tokens.
Several of them describe components the specification no longer recommends; see `recommendations-2026-12.md`.

## Sources known to be out of date

These were checked on 11 December 2026.

- **The web library's tokens**, `material-components/material-web`, directory `tokens/versions/v0_192`.
  They were generated on 14 September 2023 and are widely copied.
  They give 0.12 for the focused and pressed state layers and a 2px focused outline for the outlined text field.
  The current values are these, and the specification's state-layer page agrees with them:

  ```text
  StateLayerTokens.FocusOpacity = 0.1
  StateLayerTokens.PressedOpacity = 0.1
  OutlinedTextFieldTokens.FocusOutlineWidth = 3dp
  ```

- **`material-foundation/material-tokens`.**
  The repository is archived and was last changed in August 2023.

A value that matches one of these older sources is the most likely thing for memory, or for another skill, to offer.
That is why rule 1 forbids stating values from memory.

## Units

The token files measure in `dp` and set type in `sp`; on 11 December 2026 the specification's token tables showed type in `pt`.
On the same day its density page defined one `dp` as one physical pixel on a screen of density 160.
On a desktop toolkit, treat `dp` and `sp` as the toolkit's own logical pixel.
If the platform has a user setting for text size, let `sp` values follow it.

## Citing a value

- From the bundle: the token name, for example `StateLayerTokens.HoverOpacity`.
- From the specification: the page address and the date you read it.
- From this skill's references, when you could not read the page: the page, the date the reference gives, and that you did not read it again.
- Unverified: say so in those words, and say what you could not reach.
