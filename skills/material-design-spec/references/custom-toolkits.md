# Building Material Where No Library Exists

Use this reference when the project's toolkit has no Material components, so each control is built or restyled by hand.

## Before any control

1. **Put the foundations in one place**: color roles, the shape scale, the type scale, elevation levels, spacing steps, and state-layer opacities.
   Every control reads from them.
   No screen sets a raw color or a one-off size.
2. **Name each constant after its token**, so a reader can check it:

   ```text
   StateLayerTokens.HoverOpacity = 0.08
   ShapeTokens.CornerExtraSmall = 4dp
   ElevationTokens.Level3 = 6dp
   ```

3. **Copy the tokens you rely on into the project**, so its tests do not depend on a skill being installed:

   ```sh
   node <skill-dir>/scripts/m3.mjs vendor --dest docs/material-3/tokens --objects outlined-text-field,dialog
   node <skill-dir>/scripts/m3.mjs export --objects outlined-text-field,dialog --out docs/material-3/tokens.json
   ```

   `vendor` copies Google's files unchanged, with their license, a record of the source, and a `.gitattributes` file that keeps Git from converting the copy's line endings.
   `export` writes the same tokens as resolved JSON, which a test in any language can read.
   `node <skill-dir>/scripts/m3.mjs verify --tokens docs/material-3/tokens` checks at any time that the copy is still exact.
4. **Test the constants against that copy.**
   The test fails when a constant differs from its token, unless the difference is a recorded departure.

Reuse the toolkit's own control where it can be restyled to the Material values, and keep its keyboard and accessibility behavior.
Draw a control yourself only where the toolkit's cannot be made to fit.

## What every control needs

Look each part up for the control in hand; the tokens below are examples of where the values live.

**Container and content.**
Shape, height, padding, and the roles of the fill, the label, and the icon.

```text
BaselineButtonTokens.ContainerHeight = 40dp
BaselineButtonTokens.ContainerShapeRound = corner-full: full
BaselineButtonTokens.IconSize = 20dp
BaselineButtonTokens.IconLabelSpace = 8dp
```

A `full` corner is half the control's height.
Side padding for the default button size is in `ButtonSmallTokens`; `BaselineButtonTokens` keeps the older, wider padding.

**States.**
Hover, focus, and pressed are drawn as a state layer: the content's color, laid between the container and the content at a fixed opacity.
Only one state layer shows at a time.

```text
StateLayerTokens.HoverOpacity = 0.08
StateLayerTokens.FocusOpacity = 0.1
StateLayerTokens.PressedOpacity = 0.1
StateLayerTokens.DraggedOpacity = 0.16
```

Some controls also change a value in a state, for example a text field's outline:

```text
OutlinedTextFieldTokens.OutlineWidth = 1dp
OutlinedTextFieldTokens.FocusOutlineWidth = 3dp
```

**Disabled.**
Material lowers opacity instead of changing color, and uses a different opacity for the container than for its content:

```text
BaselineButtonTokens.DisabledContainerOpacity = 0.1
BaselineButtonTokens.DisabledLabelTextOpacity = 0.38
```

**Keyboard focus.**
A focused control shows a focus indicator as well as its focus state layer.
The bundle gives the indicator's color role for each component, for example `BaselineButtonTokens.FocusIndicatorColor`.
It does not give the indicator's thickness or offset; read those on the specification.

**Depth.**
Most hierarchy comes from surface roles, not shadows.
Where a component is raised, its level is a token:

```text
ExtendedFabPrimaryContainerTokens.ContainerElevation = 6dp
ExtendedFabPrimaryContainerTokens.HoveredContainerElevation = 8dp
```

The token is a height, not a shadow recipe.
Draw the shadow the way the platform draws one for that height, and check it in the dark appearance.

**Type.**
Each text part names a type style; the style gives size, line height, weight, and tracking.

```text
BaselineButtonTokens.LabelText = label-large: 14sp on 20sp, weight 500, tracking 0.1sp
```

The token files name the platform's sans-serif as the typeface and Roboto Flex as its variable form:

```text
TypefaceTokens.Plain = sans-serif
TypefaceTokens.VariablePlain = "Roboto Flex"
```

Whether to ship a typeface with the app is the project's decision, and a font's license travels with it.

**Motion.**
Durations, easing curves, and springs are tokens in `MotionTokens`, `StandardMotionTokens`, and `ExpressiveMotionTokens`.
The token files give a duration as a bare number; on 11 December 2026 the specification's easing and duration page gave the same numbers in milliseconds.
That page also said that components now use spring-based motion, and that the easing and duration system remains for transitions and for products that have not moved yet, but is no longer maintained.
Respect the platform's setting for reduced motion, and never let motion be the only sign that something changed.

## Density and targets

These lines come from the specification's density page, read on 11 December 2026.

- A component's default density is step 0; each denser step takes 4dp off its height or its vertical padding.
- Text size does not change when a component is made denser.
- The default target is at least 48 by 48; do not go below that by default, and let people opt in to denser layouts.
- Do not make menus, snackbars, or dialogs denser.

A desktop app with long lists often wants denser rows than the default.
That is a departure to record, with the step chosen and the reason; see `../examples/departures.md`.

## When the toolkit cannot do something

Some Material behavior needs drawing features a toolkit may lack: the ripple needs clipping to a rounded shape, and shape morphing needs animated corner radii.

1. Keep the meaning: a pressed control must still look pressed. The pressed state layer does that without a ripple.
2. Do not imitate the effect with invented values.
3. Record what is missing and what stands in for it.

## The platform's own parts

Leave the menu bar, the window's title bar and controls, and system dialogs such as the file picker as the platform draws them, unless the project decides otherwise.
People know how those behave, and assistive technology already understands them.
Keyboard shortcuts follow the platform, not Material.

## Icons

Material Symbols are Google's icon set, published in `google/material-design-icons` under Apache-2.0.
Bundle only the icons the app draws, from a pinned revision, with the license.
Using Material's icons does not by itself make an interface Material.

## What to hand over

When the work is done, record enough for the next person or agent to continue without rediscovering it:

1. The component map: which Material component each part of the interface uses.
2. The role table: each color role and its color in every appearance, with measured contrast.
3. The foundations: where the constants live and which tokens they come from.
4. Every departure, with its reason.
5. The revision of the token files the work was checked against.
