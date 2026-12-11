# Color Roles, Brand Palettes, and Contrast

Use this reference when defining or reviewing color, above all when the project brings its own palette.

## Roles, not colors

A Material component never names a color.
It names a role, and the theme decides what color that role is.
The helper reports the role for every colored part:

```text
FilledButtonTokens.ContainerColor = role primary (baseline light #6750A4, dark #D0BCFF)
OutlinedTextFieldTokens.OutlineColor = role outline (baseline light #79747E, dark #938F99)
DialogTokens.ContainerColor = role surface-container-high (baseline light #ECE6F0, dark #2B2930)
```

The role is the Material value.
The baseline colors beside it are Google's default scheme, shown so a result can be compared with the specification; a project is not required to use them.

`node <skill-dir>/scripts/m3.mjs show color-scheme-key` lists every role.

## How roles pair

- A role beginning `on-` is the content color for the role it names: `on-primary` text sits on `primary`, `on-surface` text on `surface`.
- A `-container` role is a quieter fill of the same family, with its own `on-...-container` content role.
- The `surface` family builds the page: `surface` for the ground and the `surface-container` roles for regions laid on it.
- `on-surface-variant` is for secondary text and icons.
- `outline` draws boundaries that must be seen, such as a text field's; `outline-variant` draws decoration, such as a divider.
- `error` and its companions are for real errors and destructive actions, not for attracting attention.
- A state layer takes the color of the content drawn over it; the opacities are in `StateLayerTokens`.

In a screen specification, write the role, for example "primary action: `primary` with `on-primary`".
Raw color values belong in one place, the project's theme.

## Fitting a fixed palette

Material can generate a scheme from one color.
A project that already has a palette does not need that; it needs each role given a color from the palette.

1. List the roles the chosen components use, with the helper.
2. Give each role a color from the palette by what the role does, not by which color looks closest to Google's.
3. Do it once for every appearance the project supports, light and dark.
4. Check every pair that will meet on screen, as below.
5. Write the result down as a table of role, color, and source.

Keep a palette's own habits where they do not harm reading.
Baseline dark surfaces get lighter as their container role rises, and baseline light surfaces get darker:

```text
ColorSchemeKeyTokens.SurfaceContainerLowest = role surface-container-lowest (baseline light #FFFFFF, dark #0F0D13)
ColorSchemeKeyTokens.SurfaceContainerHighest = role surface-container-highest (baseline light #E6E0E9, dark #36343B)
```

A palette that orders its surfaces another way can keep its order, as a recorded departure.

## Contrast

Check the real pairs, in every appearance.
Using roles correctly does not make a custom palette readable.
Measure each pair with the helper; do not judge it by eye or work it out by hand:

```text
$ node <skill-dir>/scripts/m3.mjs contrast 3760BF D0D5E3
#3760BF on #D0D5E3 = 3.98 to 1
Below the floor of 4.5 to 1.
Nearest lightness of the same hue and saturation that meets it: #3358B0 = 4.52 to 1
Source: WCAG 2.2, relative luminance and contrast ratio
```

Give the content color first, then its background, and write both without `#`, which a shell reads as the start of a comment.
The floor is 4.5 to 1 unless `--floor` gives another, and the command exits with status 1 below it.
The printed ratio is cut to two decimals, not rounded, so it never shows more contrast than there is.
A color with transparency has no contrast of its own: measure the color it makes once it is laid over its background.

| Pair | Floor | Standard |
| --- | --- | --- |
| Body text and labels on their background | 4.5 to 1 | WCAG 2.2, 1.4.3 |
| Large text on its background | 3 to 1 | WCAG 2.2, 1.4.3 |
| A boundary or mark needed to find or operate a control, and the focus indicator | 3 to 1 | WCAG 2.2, 1.4.11 |

Disabled controls are exempt from those floors, and Material draws them at reduced opacity:

```text
StateLayerTokens.DisabledOpacity = 0.38
```

Decorative lines are exempt too, which is why `outline-variant` can be faint.

When a pair fails:

1. Keep the hue and the saturation, and move the lightness of the content color until the pair passes.
   The helper prints the nearest such color.
2. Record the adjusted color beside the palette's original.
3. Do not swap in a neutral gray, and do not accept the failure, without the project's say.

## Review questions

- Does every color on screen trace to a role?
- Is every `on-` role used on the role it names?
- Were the pairs measured in each appearance, with the numbers kept?
- Is the primary color scarce enough that the main action still stands out?
- Is any state shown by color alone?
