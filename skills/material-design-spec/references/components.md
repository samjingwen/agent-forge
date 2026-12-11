# Choosing a Component by Purpose

Use this reference when choosing or reviewing a control or a container.

The governing rule: choose a component for what it does and how it behaves, never for how it looks.
Then check it against `recommendations-2026-12.md`, and look its values up under the token objects named here.

Ask these questions before choosing:

1. Is this navigation, an action, a selection, an input, content, or feedback?
2. Does the change apply at once, or only when the user confirms a set of changes?
3. How much emphasis does it deserve beside its neighbours?
4. Does a component the specification already defines do this job?
5. What are its hover, focus, pressed, selected, disabled, loading, and error states?
6. Can it be reached and understood by keyboard and by a screen reader?

## Actions

| Need | Component | Token objects |
| --- | --- | --- |
| The strongest action in a region | Filled button | `FilledButtonTokens`, `ButtonSmallTokens`, `BaselineButtonTokens` |
| An important action that must not overpower | Tonal button | `FilledTonalButtonTokens` |
| An action that needs lifting off a busy surface | Elevated button | `ElevatedButtonTokens` |
| A second action beside a stronger one | Outlined button | `OutlinedButtonTokens` |
| A minor action where the context already contains it | Text button | `TextButtonTokens` |
| An action shown as an icon alone | Icon button | `IconButtonTokens`, `IconButtonSmallTokens`, `StandardIconButtonTokens` |
| The main action of a screen | Floating action button | `FabBaselineTokens`, `FabPrimaryContainerTokens` |
| The main action of a screen, with a label | Extended floating action button | `ExtendedFabSmallTokens`, `ExtendedFabPrimaryContainerTokens` |
| Several related actions opened from the main one | FAB menu | `FabMenuBaselineTokens` |
| One action with a menu of its variants | Split button | `SplitButtonSmallTokens` |
| A set of buttons that belong together | Button group | `StandardButtonGroupSmallTokens` |
| Frequent actions for the current page | Toolbar | `DockedToolbarTokens`, `FloatingToolbarTokens` |

Button sizes other than the default have their own objects: `ButtonXSmallTokens`, `ButtonMediumTokens`, `ButtonLargeTokens`, and `ButtonXLargeTokens`.

- Keep one strongest action in each group of actions.
- A floating action button is for the most common or important action of a screen, never for a minor or destructive one.
- An icon button needs an accessible name, and a tooltip where a pointer can rest on it.

## Selection

| Need | Component | Token objects |
| --- | --- | --- |
| One setting, on or off, applied at once | Switch | `SwitchTokens` |
| Any number of independent choices | Checkbox | `CheckboxTokens` |
| Exactly one of a few visible choices | Radio button | `RadioButtonTokens` |
| One or more of two to five options, or a switch of view | Connected button group | `ConnectedButtonGroupSmallTokens` |
| Narrowing a collection | Filter chip | `FilterChipTokens` |
| An item the user entered, such as a tag | Input chip | `InputChipTokens` |
| A value from a range | Slider | `SliderTokens` |
| A date or a time | Date or time picker | `DatePickerModalTokens`, `TimePickerTokens` |

- A switch takes effect at once; do not add a Save button for one independent switch.
- Chips are not general buttons and are not navigation.

## Text input

| Need | Component | Token objects |
| --- | --- | --- |
| Text the user types | Text field | `OutlinedTextFieldTokens`, `FilledTextFieldTokens` |
| Finding something by typing | Search | `SearchBarTokens`, `SearchViewTokens` |
| Typing with suggestions to pick from | Text field with a menu | `OutlinedAutocompleteTokens`, `FilledAutocompleteTokens` |
| A short list of commands or options | Menu | `MenuTokens`, `StandardMenuTokens` |

- Every field has a visible label; placeholder text is not a label.
- An error says what is wrong and how to fix it, next to the field it concerns, and never by color alone.
- Keep what the user typed when validation fails.

## Content and containment

| Need | Component | Token objects |
| --- | --- | --- |
| A run of similar items | List | `ListTokens`, `ExpandedListTokens` |
| One self-contained unit of content and its actions | Card | `FilledCardTokens`, `ElevatedCardTokens`, `OutlinedCardTokens` |
| A quiet separation where spacing is not enough | Divider | `DividerTokens` |
| A count or status attached to something else | Badge | `BadgeTokens` |

- Group with spacing first, then a divider, then a change of surface, and a card only when the content is one unit.
- Do not put every row of a list in its own card, and do not nest cards.

## Navigation

| Need | Component | Token objects |
| --- | --- | --- |
| The title and actions of a screen | App bar | `AppBarTokens`, `AppBarSmallTokens` |
| A few top-level destinations beside the content | Navigation rail | `NavigationRailCollapsedTokens`, `NavigationRailExpandedTokens`, `NavigationRailColorTokens` |
| A few top-level destinations below the content | Navigation bar | `NavigationBarTokens` |
| Sibling views inside one destination | Tabs | `PrimaryNavigationTabTokens`, `SecondaryNavigationTabTokens` |

- Navigation changes where the user is; an action changes something where they are. Do not style one as the other.
- On 11 December 2026 the navigation rail's guidelines page said a collapsed rail should contain three to seven navigation items, and listed the floating action button as optional.
- Tabs are for sibling views, not for unrelated destinations.

## Feedback and overlays

| Need | Component | Token objects |
| --- | --- | --- |
| A brief message that must not interrupt | Snackbar | `SnackbarTokens` |
| A decision that has to interrupt | Dialog | `DialogTokens`, `ScrimTokens` |
| Extra content or actions tied to the current screen | Bottom sheet | `SheetBottomTokens` |
| An explanation of a control that has no label | Tooltip | `PlainTooltipTokens`, `RichTooltipTokens` |
| Progress that can or cannot be measured | Progress indicator | `LinearProgressIndicatorTokens`, `CircularProgressIndicatorTokens` |
| A short wait | Loading indicator | `LoadingIndicatorTokens` |

- A dialog is for a decision that matters; routine information stays in the page.
- A snackbar is for something the user may miss without harm; an error that persists stays visible in the page.
- Do not stack one modal surface on another.

## Foundations every component draws on

| Need | Token objects |
| --- | --- |
| Hover, focus, pressed, and dragged layers | `StateLayerTokens` |
| Corner shapes | `ShapeTokens` |
| Type styles | `TypeScaleTokens`, `TypefaceTokens` |
| Shadow depth | `ElevationTokens` |
| Spacing steps | `MeasurementTokens` |
| Durations, easing, and springs | `MotionTokens`, `StandardMotionTokens`, `ExpressiveMotionTokens` |
| Color roles | `ColorSchemeKeyTokens` |
