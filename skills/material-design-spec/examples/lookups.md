# Worked Lookups

Every block below is real output from the bundled token files.
Run the helper as `node <skill-dir>/scripts/m3.mjs`; the examples shorten that to `m3`.

## Find a value by describing it

Give the words of the component and the part.
Every word must appear in the token's name, and tokens that match whole words come first.

```text
$ m3 find dialog container
DialogTokens.ContainerColor = role surface-container-high (baseline light #ECE6F0, dark #2B2930)
DialogTokens.ContainerElevation = 6dp
DialogTokens.ContainerShape = corner-extra-large: 28dp
Source: androidx/androidx@76990c6, token version 41.1.19
```

Too many matches means too few words; `--limit` raises the number shown.
No match exits with status 1:

```text
$ m3 find zebra crossing
No token matches every word. Try fewer words, or run: m3.mjs list
```

## Show everything about one component

Name the object in any spelling: `ExtendedFabSmallTokens`, `extended-fab-small`, or `"extended fab small"`.

```text
$ m3 show extended-fab-small
ExtendedFabSmallTokens  (ExtendedFabSmallTokens.kt, version 41.1.19)
  ContainerShape = corner-large: 16dp
  LabelText = label-large: 14sp on 20sp, weight 500, tracking 0.1sp  [held back: check m3.material.io]
  ContainerHeight = 56dp
  IconLabelSpace = 8dp
  IconSize = 24dp
  LeadingSpace = 16dp
  TrailingSpace = 16dp
Source: androidx/androidx@76990c6, token version 41.1.19
```

The label style is held back, so its value has to come from the specification.
On 11 December 2026 the extended FAB page said the small extended FAB's type style had changed from label large to title medium.
The title-medium style itself is in the bundle:

```text
$ m3 show TypographyKeyTokens.TitleMedium
TypographyKeyTokens  (TypographyKeyTokens.kt, version 41.1.19)
  TitleMedium = title-medium: 16sp on 24sp, weight 500, tracking 0.15sp
Source: androidx/androidx@76990c6, token version 41.1.19
```

An unknown name lists the close ones and exits with status 1:

```text
$ m3 show navigation
No token object named navigation.
Close names: NavigationBarHorizontalItemTokens, NavigationBarTokens, ...
```

## Read the marks

A token from an older file says so.
Here the whole component is one the specification no longer recommends:

```text
$ m3 find navigation drawer active indicator
NavigationDrawerTokens.ActiveIndicatorColor = role secondary-container (baseline light #E8DEF8, dark #4A4458)  [file version v0_210]
NavigationDrawerTokens.ActiveIndicatorHeight = 56dp  [file version v0_210]
NavigationDrawerTokens.ActiveIndicatorShape = corner-full: full  [file version v0_210]
NavigationDrawerTokens.ActiveIndicatorWidth = 336dp  [file version v0_210]
Source: androidx/androidx@76990c6, token version 41.1.19
```

## Read the kinds of value

A size, an opacity, and a shape with four different corners:

```text
ButtonSmallTokens.ContainerHeight = 40dp
StateLayerTokens.HoverOpacity = 0.08
ShapeTokens.CornerLargeEnd = top-start 0dp, top-end 16dp, bottom-end 16dp, bottom-start 0dp
```

A color is a role, with Google's baseline colors for comparison:

```text
SnackbarTokens.ContainerColor = role inverse-surface (baseline light #322F35, dark #E6E0E9)
```

A type style is size on line height, then weight and tracking:

```text
PlainTooltipTokens.SupportingTextType = body-small: 12sp on 16sp, weight 400, tracking 0.4sp
```

Motion is an easing curve, a duration in milliseconds, or a spring given for both motion schemes:

```text
MotionTokens.EasingEmphasizedCubicBezier = cubic-bezier(0.2, 0, 0, 1)
MotionTokens.DurationMedium2 = 300
MotionSchemeKeyTokens.DefaultSpatial = default-spatial spring: standard damping 0.9, stiffness 700; expressive damping 0.8, stiffness 380
```

## Measure a pair of colors

Give the content color, then its background, without the `#`:

```text
$ m3 contrast 3760BF D0D5E3
#3760BF on #D0D5E3 = 3.98 to 1
Below the floor of 4.5 to 1.
Nearest lightness of the same hue and saturation that meets it: #3358B0 = 4.52 to 1
Source: WCAG 2.2, relative luminance and contrast ratio
```

The floor is 4.5 to 1 unless `--floor` gives another, and the command exits with status 1 below it.
`references/color-roles.md` says which floor applies to which pair.

## Give the values to a project

`export` writes resolved tokens as JSON for a test or a build step to read:

```sh
m3 export --objects state-layer,outlined-text-field --out docs/material-3/tokens.json
```

```json
{
  "source": {
    "repository": "androidx/androidx",
    "revision": "76990c62ac531d3642e624e35eeadfe2298505b7",
    "version": "41.1.19"
  },
  "objects": {
    "StateLayerTokens": {
      "file": "StateLayerTokens.kt",
      "version": "41.1.19",
      "tokens": {
        "HoverOpacity": { "text": "0.08", "value": { "kind": "number", "value": 0.08 } }
      }
    }
  }
}
```

The real file also records the upstream directory and its Git tree id, and marks held-back tokens with `"heldBack": true`.
`export` refuses to replace an existing file.

`vendor` copies Google's own files, with their license and a `SOURCE.json`, and adds every file the chosen objects refer to:

```text
$ m3 vendor --dest docs/material-3/tokens --objects extended-fab-small
/path/to/project/docs/material-3/tokens holds 7 of 132 token files, with LICENSE.txt, SOURCE.json, and .gitattributes.
Token files written: 7.
Source: androidx/androidx@76990c6, token version 41.1.19
```

`SOURCE.json` lists every token file the directory holds, so a later `vendor` of other objects adds to it.
`.gitattributes` keeps Git from converting the line endings of those files, and names no other file.
`vendor` checks every file before it writes any.
It stops, and writes nothing, when the directory already holds one of those files with other content, a link in place of one, or a Kotlin file that is not a token file.
Neither `export` nor `vendor` writes inside the skill.

## Check the bundle, a copy, and two versions

```text
$ m3 verify
132 token files match androidx/androidx@76990c62ac531d3642e624e35eeadfe2298505b7.
```

A project's copy is checked file by file against the bundle:

```text
$ m3 verify --tokens docs/material-3/tokens
7 token files match androidx/androidx@76990c62ac531d3642e624e35eeadfe2298505b7. This is a partial copy: the source has 132.
```

The helper makes the same check on every run.
When the files it reads are not the recorded ones, `find` and `show` print no value, and `export` and `vendor` refuse as well:

```text
$ m3 show StateLayerTokens.FocusOpacity --tokens /path/to/edited/tokens
m3: refusing to print values from unverified files. These files in /path/to/edited/tokens do not match androidx/androidx@76990c6: StateLayerTokens.kt.
```

When that line names the skill's own token files, reinstall the skill.

`diff` compares resolved values between two directories of token files and exits with status 1 when they differ.
Use it when refreshing the tokens, to see exactly which values moved:

```text
$ m3 diff tokens/androidx /path/to/newer/tokens
~ StateLayerTokens.FocusOpacity: 0.1 -> 0.12
1 changed, 0 added, 0 removed
Neither directory was checked against the recorded source.
```

That last block is an illustration of the format, not a real change.
