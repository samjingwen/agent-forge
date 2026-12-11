# What the Specification No Longer Recommends

Use this reference before choosing a component, and treat it as a dated snapshot.

Every line below was read on the component's Overview page of <https://m3.material.io> on 11 December 2026.
The last column of each table is the date the page gives for the change, not the day the page was read.
The pages change, so read the page itself before relying on a line, as `reading-the-site.md` describes.
Each page is at `https://m3.material.io/components/<page>/overview`.

A component that is "no longer recommended" is usually still documented and still has tokens in the bundle.
Its tokens being present is not a reason to use it.

## Withdrawn in favor of something else

| No longer recommended | Use instead | Page | Change dated |
| --- | --- | --- | --- |
| Navigation drawer | Expanded navigation rail | `navigation-drawer` | May 2025 |
| Baseline navigation rail | Collapsed navigation rail | `navigation-rail` | May 2025 |
| Baseline navigation bar | Flexible navigation bar | `navigation-bar` | May 2025 |
| Bottom app bar | Docked toolbar | `toolbars` | not dated |
| Medium and large app bars | Medium flexible and large flexible app bars | `app-bars` | May 2025 |
| Segmented button | Connected button group | `segmented-buttons` | May 2025 |
| Baseline extended FAB | Small extended FAB | `extended-fab` | May 2025 |
| Extended FAB in a surface color | A primary, secondary, or tertiary color set | `extended-fab` | May 2025 |
| Small FAB | One of the other sizes: FAB, medium, or large | `floating-action-button` | May 2025 |
| FAB in a surface color | A primary, secondary, or tertiary color set | `floating-action-button` | May 2025 |
| Stacked small FABs and the speed dial | FAB menu | `fab-menu` | May 2025 |
| 24dp side padding on a small button | 16dp | `buttons` | May 2025 |
| Assist chips and suggestion chips | Extra-small buttons, square, outlined or elevated | `chips` | Aug 2026 |
| Most uses of the indeterminate circular progress indicator | Loading indicator, for waits under five seconds | `loading-indicator` | May 2025 |

## Still available, with a newer form recommended for new work

| Component | What the page says | Page | Change dated |
| --- | --- | --- | --- |
| Lists | An expressive list was added and is recommended for new designs; the baseline list is still available. | `lists` | Dec 2025 |
| Menus | Vertical menus were added and are recommended for new designs; the baseline menu is still available. | `menus` | Nov 2025 |
| Search | Search bar and search view are now named search together; the contained style is recommended. | `search` | Feb 2025 |

## Renamed or reorganized

| Change | Page | Change dated |
| --- | --- | --- |
| "Top app bar" is now "app bar", and the center-aligned app bar became a configuration of the small one. | `app-bars` | May 2025 |
| Button color styles (elevated, filled, tonal, outlined, text) are configurations of one button. | `buttons` | May 2025 |
| FAB variants are named by size; the tonal color styles took the names of their tokens. | `floating-action-button` | May 2025 |
| The continuous slider is the standard slider, and the discrete slider is its stops configuration. | `sliders` | May 2025 |
| Filter and input chips have expressive styles, and only those two chips are used in the expressive update. | `chips` | Aug 2026 |
| A scroll time picker was added, and the input and dial time pickers were restyled. | `time-pickers` | Oct 2026 |

## What this means in the bundle

These token objects describe components from the first table.
Look their values up only to maintain or migrate an existing design:

- `NavigationDrawerTokens`
- `BottomAppBarTokens`
- `OutlinedSegmentedButtonTokens`
- `NavigationRailBaselineItemTokens`
- `AppBarMediumTokens` and `AppBarLargeTokens`
- `FabSmallTokens`
- `AssistChipTokens` and `SuggestionChipTokens`

## Checking again

1. Open the component's Overview page.
2. Read any note at the top and the whole "M3 Expressive update" section, including its date.
3. Open the Specs page and read the variant tables for rows marked "Not recommended".
4. If a line here is out of date, say so, follow the page, and report that this file needs refreshing.
