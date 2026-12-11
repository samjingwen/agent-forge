# Recording a Departure

A departure is any place where the interface differs from the specification on purpose.
Record each one where the project keeps its design decisions, so the next reader can tell a decision from a mistake.

Each record has five parts:

1. **What** differs, in one sentence.
2. **The Material value**, with the token name or the page it came from.
3. **The value used.**
4. **Why**, as a fact about this project.
5. **What would undo it.**

A test that compares the project's constants with the tokens should list each departure, so that it fails on a difference nobody recorded.

## Example: denser list rows

- **What:** Rows in the file list are shorter than a Material list row.
- **Material value:** 56dp, from the bundled tokens:

  ```text
  ListTokens.ItemOneLineContainerHeight = 56dp
  ```

- **Value used:** 48dp, two density steps of 4dp.
- **Why:** A folder holds hundreds of files and the app is used with a pointer. The specification's density page allows denser components and asks that a target not go below 48 by 48 by default.
- **Undo when:** The app gains a density setting; the default then returns to 56dp.

## Example: no ripple

- **What:** Pressing a control shows no ripple.
- **Material value:** A ripple inside the control when it is pressed.
- **Value used:** The pressed state layer alone:

  ```text
  StateLayerTokens.PressedOpacity = 0.1
  ```

- **Why:** The toolkit clips drawing to rectangles only, so a ripple would spill past a rounded control.
- **Undo when:** The toolkit can clip to a rounded shape.

## Example: a palette that orders its surfaces differently

- **What:** In the dark appearance, the side panel is darker than the page, where Material's raised surfaces are lighter.
- **Material value:** The `surface-container` roles, which lighten as they rise in the baseline dark scheme.
- **Value used:** The palette's own sidebar color for the side panel.
- **Why:** The project uses an existing editor palette whose users expect that ordering.
- **Undo when:** The project changes palette.

## What is not a departure

- A value the specification leaves open, such as which optional icon a button shows.
- A choice between components the specification both recommends.
- A value you could not verify: that is an open question, and it is reported as unverified.
