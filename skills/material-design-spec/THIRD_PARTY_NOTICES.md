# Third-party notices

Material Design Spec is not a Google product, and Google does not endorse it.
"Material Design" and "Android" are trademarks of Google LLC.
The pinned revisions and file hashes named here are recorded in `manifest.json`, so they can be checked offline.

## Material 3 token files

The 132 files in `tokens/androidx/` are copied unchanged from the Android Open Source Project's [androidx/androidx](https://github.com/androidx/androidx) repository.

- Directory: `compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens`
- Revision: `76990c62ac531d3642e624e35eeadfe2298505b7`
- Token version: 41.1.19
- Copyright: The Android Open Source Project, as stated at the head of each file.
- License: Apache License 2.0. The complete license is preserved in `licenses/androidx-LICENSE.txt`.

No file was changed.
`node scripts/m3.mjs verify` recomputes the Git tree id of the directory and compares it with the one recorded for that revision.
The repository has no NOTICE file at that revision.
The files are bundled as data to be read; the helper never compiles or runs them.

## Material Design 3 UI skill

The order of work, the rules for choosing a component by its purpose, the self-audit, and the handoff list adapt [skydashnet/material-design-3-ui-skill](https://github.com/skydashnet/material-design-3-ui-skill), version `1.1.1`, at revision `82783f76de4a5b08a60421cae935cf8de7ca1ee8`.
The upstream work is Copyright (c) 2026 Material Design 3 UI Skill contributors and is licensed under MIT.
The original copyright notice and complete license are preserved in `licenses/material-design-3-ui-skill-LICENSE.txt`.

### Local adaptations

- Rename the skill and write it for toolkits that have no Material library, with desktop use in view.
- Replace "verify before asserting exact dimensions" with a hard rule and a helper that looks values up in bundled token files.
- Tie each component in the selection tables to the token objects that hold its values.
- Update component choices to what the specification recommended on 11 December 2026.
- Add a scored category for sourced values, and one for recorded departures, to the audit.
- Drop guidance specific to phones, foldables, and Android system bars.
- Rewrite every sentence in this project's own words.

Everything else in this skill is original: the helper, the token reader, the script that reads the specification's token tables, the tests, and the references on sources, reading the specification, color for a fixed palette, custom toolkits, and departures.

## The specification

<https://m3.material.io> is Google's.
This bundle states facts from it, each with the date it was read, and links to its pages.
It reproduces none of the site's prose or images.
