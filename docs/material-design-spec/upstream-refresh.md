# Refreshing Material Design Spec

The skill carries two things that go out of date: Google's token files, and facts read from the specification on a stated day.
Refresh them together, in a dedicated worktree, and never from memory.

## State on 11 December 2026

| Source | Revision | Result |
| --- | --- | --- |
| `androidx/androidx` tokens | `76990c62ac531d3642e624e35eeadfe2298505b7`, token version 41.1.19 | First import: 132 files, unchanged. |
| `skydashnet/material-design-3-ui-skill` | `82783f76de4a5b08a60421cae935cf8de7ca1ee8`, version 1.1.1 | Method adapted; see the bundled notices. |
| <https://m3.material.io> | Read on 11 December 2026 | Overview pages of all 37 components read for withdrawn components; token table script confirmed on the text field page. |

These were read for ideas and nothing was copied from them: `hamen/material-3-skill` at `14385f2bf380`, `android/skills` at `3b5552aefa4c`, and `google/skills` at `7717eaa4ab17`.
`gdlbo/material-skill` has no license, so nothing was taken from it.

Two sources were examined and rejected as out of date: the web library's `tokens/versions/v0_192` and the archived `material-foundation/material-tokens`.
`skills/material-design-spec/references/sources.md` says why.

## Refresh the token files

1. Find the newest commit that touched the token directory on the `androidx-main` branch.
2. Download the directory at that commit into an empty folder outside the repository.
3. Prove the download before using it: each file must hash to its Git blob id, and the folder to the Git tree id GitHub reports for that directory at that commit.
4. Compare it with the bundle:

   ```sh
   node skills/material-design-spec/scripts/m3.mjs diff skills/material-design-spec/tokens/androidx <downloaded folder>
   ```

5. Read every changed value. For each one the skill's documents quote, decide what the document should now say.
6. Replace the bundled files with the downloaded ones, without editing any.
7. Update the revision, tree id, file count, byte count, and token version in `manifest.json`, the revision in `catalog/external-tools.json`, and the pinned values at the top of the test file.
   Take the pinned values from GitHub, not from the helper.
   Until the manifest records the new tree id, `find`, `show`, `export`, and `vendor` refuse to run; `diff`, `list`, and `verify` still work.
8. Update the license file and its hash only if the upstream license changed, after reading the change.
9. Run the tests. They name every document line whose quoted value no longer matches, every held-back token that appeared or disappeared, and any declaration the reader cannot read.
10. Extend the reader only for a real new form of declaration, with a test for it.

## Refresh what was read from the specification

1. Open the Overview and Specs pages of every component in a browser, as `references/reading-the-site.md` describes.
2. Rewrite the dated reference from what the pages say now, under a new file name that carries the new month, and update its name in `SKILL.md`.
3. Update `references/components.md` where a recommended component changed.
4. Check each held-back token against its page, and update `examples/lookups.md` if the worked example changed.
5. Run the token table script on at least one Specs page and record the page and the number of rows it read.
6. Update `specificationCheckedOn` in `manifest.json` and every date in the references that the new reading replaces.

## Refresh the adapted method

1. Compare the pinned revision of the upstream skill with its current files and license.
2. Adopt a change only if it improves the method for toolkits without a Material library, and rewrite it in this project's own words.
3. Update `manifest.json`, `catalog/external-tools.json`, the notices, and the pinned license hash together.
4. Record here what was adopted and what was not, as the Hardlook refresh notes do.

## Release

Raise the version in `manifest.json` when the bundle changes.
Follow the repository's change delivery policy, and test a packaged installation before merging.
