# Audit

Use this reference before calling Material work done, and whenever reviewing an interface that claims to be Material.

Judge from evidence: the code, a running build or its captures, and the token lookups.
Do not raise a score to please anyone; name the defect and the correction.

## Score

Score each category that applies 0, 1, or 2.

- `0`: wrong or missing.
- `1`: partly right, needs work.
- `2`: ready.

| Category | What earns a 2 |
| --- | --- |
| Values sourced | Every Material value traces to a token name or a page of the specification. None was recalled. |
| Current recommendations | No component is one the specification has withdrawn, or its use is a recorded departure. |
| Component purpose | Each control is the component that fits what it does. |
| Roles and contrast | Every color is a role, and the measured pairs pass in every appearance. |
| States | Hover, focus, pressed, disabled, selected, error, loading, and empty are drawn where they apply. |
| Targets and density | Targets meet the specification's minimum, or the denser choice is a recorded departure. |
| Keyboard and focus | Everything can be reached and operated by keyboard, and focus is always visible. |
| Platform conventions | The platform's own chrome, shortcuts, and accessibility behavior are intact. |
| Departures recorded | Every deliberate difference from the specification is written down with its reason. |

The work is not ready while any of these is 0: values sourced, component purpose, states, roles and contrast, keyboard and focus.

## Signs of an imitation

Each of these looks like Material and is not.
Name the underlying problem, say what it costs the user, and give the Material alternative.

**Styling in place of system**

- Every section sits in a rounded card.
- Every control is a pill.
- Shadows on every container.
- Google's default purple everywhere, chosen by nobody.
- Material icons on an interface that follows nothing else.

**Components misused**

- Several floating action buttons, or one used for a minor action.
- Chips used as buttons or as navigation.
- Tabs used for unrelated destinations.
- Two equally strong filled buttons side by side.
- A switch that needs a Save button.
- A custom control that rebuilds something the platform or the specification already provides.
- A destructive action styled like the routine one beside it.

**Layout**

- Every list row is a card, or cards are nested.
- A phone layout centered unchanged in a wide window.
- Text lines that run the full width of a wide window.
- Navigation that changes order or loses actions when the window is resized.

**Accessibility**

- Small icon-only controls with no label.
- Gray text on a gray surface.
- State shown by color alone.
- Focus that cannot be seen, or that jumps.
- A custom control with no keyboard behavior or screen-reader role.
- Text that clips when it is enlarged or translated.
- Motion that ignores the reduced-motion setting.

**Expression overdone**

- Everything equally colorful, large, or animated, so nothing leads.
- Shape or motion added for show on a dense working surface.

## Accessibility checks

Do these on a running build, not from the code alone.

1. Reach every control with the keyboard, in an order that follows the layout.
2. See where focus is at every step.
3. Operate every control without a pointer, and leave every dialog and menu without one.
4. Measure the contrast of every text and surface pair in each appearance.
5. Confirm each state has a sign other than color.
6. Enlarge text and check that nothing clips or overlaps.
7. Turn on reduced motion and check that nothing essential disappears.
8. Check that each control has a name a screen reader can speak.

## Report

Unless asked for another shape, report in this order:

1. **Verdict**: ready, or not ready, in one sentence.
2. **Scores**: the table above with one line of evidence each.
3. **Must fix**: each defect, what it costs the user, and the correction, with the token or page that supports it.
4. **Should fix**: improvements that do not block.
5. **Departures**: those recorded, and any found that were not.
6. **Not checked**: what you could not verify and why, including any value you could not source.
