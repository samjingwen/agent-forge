# Material Design Spec

Material Design Spec lets an agent build or review a Material Design 3 interface from Google's published values instead of from memory.
It is written for toolkits that have no Material library, such as a desktop app drawn with its own controls.
It bundles Google's Material 3 token files unchanged, a helper that looks values up in them, and a method for choosing components and auditing the result.
It is not a Google product, and Google does not endorse it.

## Installation

```sh
npx skills add samjingwen/agent-forge --skill material-design-spec
```

Choose the agent in the installer and start a new session.
From a local checkout, replace `samjingwen/agent-forge` with the checkout's absolute path.
No global configuration change is required.
The installer collects anonymous usage data unless `DO_NOT_TRACK=1` is set.

Example requests:

- "Use Material Design Spec to restyle this window in Material 3."
- "What is the Material value for a focused text field's outline?"
- "Audit this screen against Material 3 and list what is not sourced."

## Behavior

The skill holds an agent to six rules.

1. Never state a Material value from memory; look it up and cite the token or the page.
2. Check what the specification recommends today before choosing a component.
3. Choose a component for what it does.
4. Give every color a role, and keep text readable.
5. Record every deliberate departure with its reason.
6. Leave the platform's own chrome alone.

A value that could not be looked up is reported as unverified.
The skill does not cover Jetpack Compose or Flutter API usage, and it does not decide a project's palette or typeface.

## Helper

The helper needs Node.js 22 or later.
It does not need Git, has no npm dependencies, and never uses the network.
Resolve its path from the installed skill directory, not the project being edited.

```sh
node <skill-dir>/scripts/m3.mjs find outlined text field focus outline
node <skill-dir>/scripts/m3.mjs show extended-fab-small
node <skill-dir>/scripts/m3.mjs list
node <skill-dir>/scripts/m3.mjs export --objects dialog --out tokens.json
node <skill-dir>/scripts/m3.mjs vendor --dest docs/material-3/tokens --objects dialog
node <skill-dir>/scripts/m3.mjs diff <directory> <directory>
node <skill-dir>/scripts/m3.mjs verify
node <skill-dir>/scripts/m3.mjs verify --tokens docs/material-3/tokens
node <skill-dir>/scripts/m3.mjs contrast 3760BF D0D5E3
node <skill-dir>/scripts/m3.mjs site-script --set "Text field - Outlined"
```

| Exit code | Meaning |
| --- | --- |
| 0 | A token was found, the files match, the directories are equal, or the contrast meets its floor. |
| 1 | Nothing was found, the files differ from the recorded source, the directories differ, or the contrast is below its floor. |
| 2 | The request was invalid, or the helper refused. |

Output from `find` and `show` that carries a value ends with a `Source:` line.
The helper recomputes the Git tree id of the bundled token files on every run, so that line names the recorded revision only while the files match it.
It checks token files only, because it reads nothing else: a stray file beside them, such as one a file browser leaves, changes no value and raises no alarm.
Otherwise `find`, `show`, `export`, and `vendor` all refuse, so no value from those files can be taken for Google's; the refusal names the files that differ, or says to reinstall the skill.
`--tokens <directory>` reads another directory, which counts as verified only while each of its token files is byte-identical to the bundled file of the same name.
`verify --tokens <directory>` checks a project's copy in the same way, and names each file that differs.
`list` and `verify` print no value, and `diff` compares two directories as they are and says that it checked neither, so those three work on any directory.

`export` refuses to replace an existing file.
`vendor` writes the token files, their license, a `SOURCE.json` record, and a `.gitattributes` file that keeps Git from converting the line endings of those files and of no other.
It checks every file before it writes any, and refuses when the destination holds one of those files with other content, a link in place of one, or a Kotlin file that is not a token file.
Its `SOURCE.json` lists every token file the destination holds, so vendoring more objects later adds to the record.
Neither command writes inside the skill, whether the path reaches it directly, through a link, or in another letter case.

The helper reads the token files as text and never compiles or runs them.
It marks three kinds of token that need the specification as well: values Google holds back, blocks Google wrote by hand, and files older than the rest.

`contrast` measures a content color on its background by the WCAG 2.2 definitions of relative luminance and contrast ratio.
Below the floor, which is 4.5 to 1 unless `--floor` gives another, it prints the nearest lightness of the same hue and saturation that meets it.
It cuts the printed ratio to two decimals instead of rounding, so the number never shows more contrast than there is.

`site-script` prints a script for a browser tool to run inside a page of <https://m3.material.io>.
The script opens the page's token table and returns its rows as JSON.
It only reads the page, and it is best effort, because it depends on how the page is built.

## Development and Verification

The complete installed bundle lives in `skills/material-design-spec/`.
Maintainer documentation, tests, and evaluation cases live outside that directory.
Keep the bundle self-contained so a skill-only installation does not depend on root packages, docs, or test files.

```sh
npm ci --ignore-scripts
npm run quality
npm run check
npm run test:material-design-spec
npm test
```

The tests run the real helper as a subprocess and check, among other things:

- The bundled token directory hashes to the Git tree id recorded from GitHub for the pinned revision.
- Every declaration in every token file is read and resolves to a value.
- A table of values that were checked against the specification.
- The tokens Google holds back, by name.
- Each command's output and exit code, including refusals.
- That `find`, `show`, `export`, and `vendor` give no value from files which are not an exact copy of the bundled ones.
- The contrast calculation, against the published definitions and known reference pairs.
- That `vendor` writes nothing when it refuses, and replaces only a record it wrote.
- That neither `export` nor `vendor` writes inside a copy of the skill, reached directly, through a link, or in another letter case.
- The page functions, against a stand-in for a browser page, and the generated script's syntax.
- That no helper imports a module that reaches the network or starts a process.
- That the skill metadata, `manifest.json`, `catalog/external-tools.json`, and the license files' pinned SHA-256 values agree.
- That every token, value, and mark quoted in the skill's own documents matches the bundled files.
- That a copied, relocated installation works from an empty directory.

The token files are upstream-pinned data, not maintained source.
Do not reformat or edit them; the tree-id test fails on any change.
A `.gitattributes` file inside the bundle keeps Git from converting their line endings, and those of the license files, on any platform.
It travels with an installed copy, so the check still passes when a project commits the skill.
Root quality checks cover the four helper modules and the test file.

The tests make no live model calls and never open the specification.
They do not establish that an agent follows the skill, or that the specification has not changed since it was read.

For manual or opt-in model evaluation, use the prompts and criteria in [`evals/material-design-spec/cases.json`](../../evals/material-design-spec/cases.json).
Read each answer against every criterion.
The fixtures do not run a model or produce an automated verdict.
The [trial of 12 December 2026](../../evals/material-design-spec/results/2026-12-12.json) records one live run per case, what each earlier run changed in the skill, and the limits of the method.

## Provenance and Updates

The token files come from [androidx/androidx](https://github.com/androidx/androidx) at revision `76990c62ac531d3642e624e35eeadfe2298505b7`, token version 41.1.19, under Apache-2.0.
The method adapts [skydashnet/material-design-3-ui-skill](https://github.com/skydashnet/material-design-3-ui-skill), version `1.1.1`, at revision `82783f76de4a5b08a60421cae935cf8de7ca1ee8`, under MIT.
Both licenses are preserved unchanged in [`skills/material-design-spec/licenses/`](../../skills/material-design-spec/licenses/), and the [bundled notices](../../skills/material-design-spec/THIRD_PARTY_NOTICES.md) describe the local adaptations.
The skill's release version is independent of both.

The specification was last read on 11 December 2026.
Facts taken from it carry that date in the skill's references.

To bring the tokens or the dated references up to date, follow [the refresh procedure](upstream-refresh.md).
After a refresh, a project's copy made from the older files no longer verifies wherever a file changed.
Delete that copy and vendor it again; `vendor` refuses to mix files of two revisions in one directory.
