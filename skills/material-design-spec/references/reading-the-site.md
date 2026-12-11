# Reading the Specification

Use this reference when a value or a recommendation has to come from <https://m3.material.io> itself.

## What can read it

These were checked on 11 December 2026.

| Reader | Result |
| --- | --- |
| A plain HTTP request | An empty page. The site is drawn by script and publishes no `llms.txt`. |
| A fetch tool that renders pages | The prose and the measurement tables of most pages. Some pages come back empty. |
| A real browser you control | Everything, including the token tables. |

If you have no way to render the site, say so and work from the bundled tokens.
Do not present a remembered page as something you read.

## Where things are

Each component has four pages:

```text
https://m3.material.io/components/<component>/overview
https://m3.material.io/components/<component>/specs
https://m3.material.io/components/<component>/guidelines
https://m3.material.io/components/<component>/accessibility
```

The component names in those addresses, as listed by the site on that date:

```text
app-bars badges bottom-sheets button-groups buttons cards carousel checkbox chips
date-pickers dialogs divider extended-fab fab-menu floating-action-button icon-buttons
lists loading-indicator menus navigation-bar navigation-drawer navigation-rail
progress-indicators radio-button scroll-fields search segmented-buttons side-sheets
sliders snackbar split-button switch tabs text-fields time-pickers toolbars tooltips
```

Two pages outside the components are needed often:

- State layers: `https://m3.material.io/foundations/interaction/states/state-layers`
- Density and targets: `https://m3.material.io/foundations/layout/understanding-layout/density`

## What to read on a component's pages

On **Overview**, read three things before anything else:

1. A note at the top that begins "Note:".
   This is where the site says a component is no longer recommended.
2. The section headed "M3 Expressive update".
   It gives the date of the last change and lists what was added, renamed, or withdrawn.
3. The table headed "Availability & resources", which shows the platforms that have the component.

On **Specs**, read:

1. The tables of variants and configurations.
   A row marked "Not recommended" names its replacement.
2. The measurement tables, which give sizes and padding as plain text.
3. The token table, described below.

## Reading a token table

A token table is an interactive viewer.
It shows one token set at a time and keeps its groups closed, so its values are not in the page text until it is opened.

The helper prints a script that opens it and reads it:

```sh
node <skill-dir>/scripts/m3.mjs site-script --set "Text field - Outlined"
```

1. Open the component's Specs page in a browser tool that can run script in the page.
2. Wait for the page to finish loading.
3. Run the printed script in the page with the tool's evaluate function.
4. Read the JSON it returns.

```json
{
  "title": "Text fields - Material Design 3",
  "viewers": 1,
  "sets": ["Text field - Filled", "Text field - Outlined"],
  "picked": "Text field - Outlined",
  "rows": [
    { "token": "md.comp.outlined-text-field.focus.outline.width", "name": "Outlined text field focus outline width", "value": "3dp" }
  ]
}
```

- `sets` lists the token sets the page offers.
  If `picked` is `null`, run the script again with one of those names after `--set`.
- A row whose `value` is `null` has no written value on the page.
  Shapes and type styles are drawn there, not written; read them from the bundle, or from the page by eye.
- Colors in the table are the baseline scheme's, not a role name.
  Use the bundle for the role.

The script only reads the page.
It clicks the viewer's own controls, sends nothing, and stores nothing.

It is best effort, because it depends on how the page is built.
It was last confirmed on 11 December 2026 against the text field page, where it read 84 rows.
If `viewers` is `0` on a Specs page, or `rows` is empty after a set was picked, the page has changed.
Then read the table by eye in the browser, and report that the script needs repair.

## Reading the result against the bundle

When the page and the bundle agree, cite the token name.
When they disagree, the page wins: cite the page address and the date, and record the difference.
A token marked `held back` in the bundle is expected to disagree.
