import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import {
  allTokens,
  closure,
  describe,
  findObject,
  findTokens,
  gitTreeId,
  loadTokens,
  parseTokenFile,
  readNode,
  resolve,
} from '../../skills/material-design-spec/scripts/tokens.mjs';
import {
  browserScript,
  deepElements,
  deepText,
  pairRows,
  readTokenViewer,
  skippedTags,
} from '../../skills/material-design-spec/scripts/site.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const skill = path.join(root, 'skills/material-design-spec');
const cli = path.join(skill, 'scripts/m3.mjs');
const tokenDirectory = path.join(skill, 'tokens/androidx');

// Independent oracles, recorded from GitHub before the files were bundled.
const PINNED = {
  revision: '76990c62ac531d3642e624e35eeadfe2298505b7',
  tree: '93447e8e1574fe4cbe048c4646d8d2d695a55fdf',
  files: 132,
  version: '41.1.19',
  licenses: {
    'licenses/androidx-LICENSE.txt': '809fa1ed21450f59827d1e9aec720bbc4b687434fa22283c6cb5dd82a47ab9c0',
    'licenses/material-design-3-ui-skill-LICENSE.txt':
      'd9629ab635859fa3e158a50d7a47b6e1c628169df4e125b8a2b1d0c28ae224ff',
  },
};

const index = await loadTokens(tokenDirectory);
const tokens = allTokens(index);
const byId = new Map(tokens.map((token) => [token.id, token]));

function run(args = [], { script = cli, cwd = root } = {}) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', timeout: 60_000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null, result.stderr);
  return result;
}

async function temporary(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'material-design-spec-test-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return directory;
}

async function sha256(file) {
  return createHash('sha256')
    .update(await fs.readFile(file))
    .digest('hex');
}

async function markdownFiles() {
  const files = [path.join(skill, 'SKILL.md')];
  for (const folder of ['references', 'examples']) {
    for (const name of await fs.readdir(path.join(skill, folder))) files.push(path.join(skill, folder, name));
  }
  return files.filter((file) => file.endsWith('.md'));
}

test('bundled token files hash to the Git tree recorded for the pinned upstream revision', async () => {
  assert.equal(index.files.length, PINNED.files);
  assert.equal(await gitTreeId(tokenDirectory), PINNED.tree);
  const others = (await fs.readdir(tokenDirectory)).filter((name) => !name.endsWith('.kt'));
  assert.deepEqual(others, [], 'the token directory holds only token files');
});

test('changing one byte of a token file changes the tree id', async (t) => {
  const directory = await temporary(t);
  const copy = path.join(directory, 'tokens');
  await fs.cp(tokenDirectory, copy, { recursive: true });
  assert.equal(await gitTreeId(copy), PINNED.tree);
  await fs.appendFile(path.join(copy, 'StateLayerTokens.kt'), '\n');
  assert.notEqual(await gitTreeId(copy), PINNED.tree);
});

test('every declaration in every token file is read and resolves to a described value', async () => {
  let declared = 0;
  for (const name of index.files) {
    const text = await fs.readFile(path.join(tokenDirectory, name), 'utf8');
    // Declarations inside an object are indented. The two unindented ones are not tokens.
    declared += text.split('\n').filter((line) => /^\s+(?:\w+\s+)*val \w+/.test(line)).length;
  }
  assert.equal(tokens.length, declared);
  assert.ok(tokens.length > 3000, `only ${tokens.length} tokens were read`);
  assert.equal(index.objects.size, PINNED.files);
  for (const token of tokens) {
    assert.notEqual(token.value.kind, 'unknown', token.id);
    assert.ok(token.text.length > 0, token.id);
  }
  for (const object of index.objects.values()) assert.ok(object.properties.size > 0, object.name);
});

test('tokens checked against the specification keep their values', () => {
  const expected = {
    'StateLayerTokens.HoverOpacity': '0.08',
    'StateLayerTokens.FocusOpacity': '0.1',
    'StateLayerTokens.PressedOpacity': '0.1',
    'StateLayerTokens.DraggedOpacity': '0.16',
    'OutlinedTextFieldTokens.OutlineWidth': '1dp',
    'OutlinedTextFieldTokens.FocusOutlineWidth': '3dp',
    'OutlinedTextFieldTokens.ContainerShape': 'corner-extra-small: 4dp',
    'ExtendedFabSmallTokens.ContainerHeight': '56dp',
    'DialogTokens.ContainerShape': 'corner-extra-large: 28dp',
    'DialogTokens.ContainerColor': 'role surface-container-high (baseline light #ECE6F0, dark #2B2930)',
    'ShapeTokens.CornerFull': 'full',
    'ShapeTokens.CornerLargeEnd': 'top-start 0dp, top-end 16dp, bottom-end 16dp, bottom-start 0dp',
    'TypographyTokens.BodyLarge': 'body-large: 16sp on 24sp, weight 400, tracking 0.5sp',
    'TypographyKeyTokens.TitleMedium': 'title-medium: 16sp on 24sp, weight 500, tracking 0.15sp',
    'TypeScaleTokens.LabelLargeWeight': 'weight 500',
    'TypefaceTokens.WeightSemibold': 'weight 600',
    'TypefaceTokens.VariablePlain': '"Roboto Flex"',
    'MotionTokens.EasingEmphasizedCubicBezier': 'cubic-bezier(0.2, 0, 0, 1)',
    'MotionSchemeKeyTokens.DefaultSpatial':
      'default-spatial spring: standard damping 0.9, stiffness 700; expressive damping 0.8, stiffness 380',
    'ColorLightTokens.SurfaceTint': '#6750A4',
    'ColorSchemeKeyTokens.Primary': 'role primary (baseline light #6750A4, dark #D0BCFF)',
    'PaletteTokens.Neutral98': '#FEF7FF',
    'ElevationTokens.Level3': '6dp',
    'ButtonSmallTokens.LeadingSpace': '16dp',
    'BaselineButtonTokens.LeadingSpace': '24dp',
    'ListTokens.ItemOneLineContainerHeight': '56dp',
    'AppBarSmallTokens.ContainerHeight': '64dp',
  };
  for (const [id, text] of Object.entries(expected)) assert.equal(byId.get(id)?.text, text, id);
});

test('values Google holds back and blocks written by hand are flagged', () => {
  assert.deepEqual(
    tokens.filter((token) => token.heldBack).map((token) => token.id),
    [
      'ButtonSmallTokens.SelectedContainerShapeSquare',
      'DatePickerModalTokens.ContainerHeight',
      'ElevatedButtonTokens.DisabledLabelTextColor',
      'ExtendedFabSmallTokens.LabelText',
      'FilledButtonTokens.DisabledLabelTextColor',
      'FilledCardTokens.DisabledContainerColor',
      'FilledTonalButtonTokens.DisabledLabelTextColor',
      'OutlinedButtonTokens.DisabledLabelTextColor',
      'PrimaryNavigationTabTokens.ActiveIndicatorShape',
      'SwitchTokens.SelectedIconColor',
      'TextButtonTokens.DisabledLabelTextColor',
    ],
  );
  const handWritten = tokens.filter((token) => token.notGenerated);
  assert.equal(handWritten.length, 90);
  for (const token of handWritten) {
    assert.match(token.property, /Emphasized/, token.id);
    assert.match(token.object, /^(TypeScaleTokens|TypographyTokens)$/, token.id);
  }
  assert.equal(byId.get('TypeScaleTokens.BodyLargeSize').notGenerated, false);
});

const sample = `// VERSION: 9.9.9
// GENERATED CODE - DO NOT MODIFY BY HAND

package example

internal object SampleTokens {
    // References
    inline val ContainerShape: ShapeToken
        get() = ShapeKeyTokens.CornerSmall

    // TODO(b/1): This value is outdated, but updating it is a breaking visual change
    inline val Height: androidx.compose.ui.unit.Dp
        get() = 40.0.dp

    const val Opacity = 0.38f
    val Name = "Sample"

    // A note that a blank line separates from the next token.

    val Plain = 2
    val Twin = Plain
    val Mystery = unknownCall(1, 2)
    val Loop = SampleTokens.Loop
    val Missing = AbsentTokens.Nothing
    val Style: TextStyle
        inline get() =
            DefaultTextStyle.copy(
                fontFamily = fontFamily ?: SampleTokens.Name,
                fontSize = 16.sp,
            )
}

internal val OutsideAnyObject = 1
`;

test('a token file is read as text: getters, constants, notes, and multi-line values', () => {
  const [object, ...rest] = parseTokenFile(sample, 'Sample.kt');
  assert.deepEqual(rest, []);
  assert.equal(object.name, 'SampleTokens');
  assert.equal(object.version, '9.9.9');
  assert.deepEqual(
    [...object.properties.keys()],
    ['ContainerShape', 'Height', 'Opacity', 'Name', 'Plain', 'Twin', 'Mystery', 'Loop', 'Missing', 'Style'],
  );
  const get = (name) => object.properties.get(name);
  assert.deepEqual(get('ContainerShape').node, {
    kind: 'reference',
    object: 'ShapeKeyTokens',
    property: 'CornerSmall',
  });
  assert.deepEqual(get('Height').node, { kind: 'dimension', value: 40, unit: 'dp' });
  assert.equal(get('Height').heldBack, true);
  assert.equal(get('Height').line, 12);
  assert.equal(get('ContainerShape').heldBack, false);
  assert.deepEqual(get('Opacity').node, { kind: 'number', value: 0.38 });
  assert.deepEqual(get('Name').node, { kind: 'text', value: 'Sample' });
  assert.equal(get('Plain').heldBack, false);
  assert.deepEqual(get('Twin').node, { kind: 'sibling', property: 'Plain' });
  assert.equal(get('Style').node.kind, 'text-style');
  assert.deepEqual(get('Style').node.fields.fontSize, { kind: 'dimension', value: 16, unit: 'sp' });
  assert.deepEqual(get('Style').node.fields.fontFamily, {
    kind: 'reference',
    object: 'SampleTokens',
    property: 'Name',
  });
});

test('an expression the reader does not know, a loop, or a missing token fails by name', () => {
  const [object] = parseTokenFile(sample, 'Sample.kt');
  const local = { directory: '.', files: ['Sample.kt'], objects: new Map([[object.name, object]]) };
  assert.equal(readNode('unknownCall(1, 2)').kind, 'unknown');
  assert.equal(describe(resolve(local, 'SampleTokens', 'Twin')), '2');
  assert.throws(() => resolve(local, 'SampleTokens', 'Mystery'), /cannot read SampleTokens\.Mystery: unknownCall/);
  assert.throws(() => resolve(local, 'SampleTokens', 'Loop'), /SampleTokens\.Loop refers to itself/);
  assert.throws(() => resolve(local, 'SampleTokens', 'Missing'), /unknown token AbsentTokens\.Nothing/);
  assert.throws(() => resolve(local, 'SampleTokens', 'Absent'), /unknown token SampleTokens\.Absent/);
});

test('search needs every word and ranks whole-word matches first', () => {
  const found = findTokens(tokens, ['outlined', 'text', 'field', 'focus', 'outline']).map((token) => token.id);
  assert.deepEqual(found.slice(0, 2), [
    'OutlinedTextFieldTokens.FocusOutlineColor',
    'OutlinedTextFieldTokens.FocusOutlineWidth',
  ]);
  assert.ok(found.includes('OutlinedTextFieldTokens.FocusLabelColor'), 'a partial match is still listed');
  assert.ok(found.every((id) => id.startsWith('OutlinedTextFieldTokens.')));
  assert.deepEqual(findTokens(tokens, ['zebra', 'crossing']), []);
  const focus = findTokens(tokens, ['STATE', 'layer', 'focus']).map((token) => token.id);
  assert.equal(focus[0], 'StateLayerTokens.FocusOpacity', 'words that name the object rank it first');
  assert.ok(focus.includes('NavigationRailColorTokens.ItemActiveFocusedStateLayer'), 'a word may match part of a word');
  const layers = findTokens(tokens, ['state', 'layer']).map((token) => token.object);
  assert.deepEqual(layers.slice(0, 5), Array(5).fill('StateLayerTokens'));
});

test('an object is found however its name is spelled, and close names are offered', () => {
  for (const name of ['OutlinedTextFieldTokens', 'outlined-text-field', 'outlined text field', 'OUTLINEDTEXTFIELD'])
    assert.equal(findObject(index, name).object?.name, 'OutlinedTextFieldTokens', name);
  const missing = findObject(index, 'navigation');
  assert.equal(missing.object, null);
  assert.ok(missing.near.includes('NavigationRailExpandedTokens'));
  assert.deepEqual(findObject(index, 'no-such-thing').near, []);
});

test('the objects a selection needs are found through references and key tokens', () => {
  assert.deepEqual(closure(index, ['ExtendedFabSmallTokens']), [
    'ExtendedFabSmallTokens',
    'MeasurementTokens',
    'ShapeKeyTokens',
    'ShapeTokens',
    'TypeScaleTokens',
    'TypefaceTokens',
    'TypographyKeyTokens',
  ]);
  const colored = closure(index, ['DividerTokens']);
  for (const name of ['ColorSchemeKeyTokens', 'ColorLightTokens', 'ColorDarkTokens', 'PaletteTokens'])
    assert.ok(colored.includes(name), name);
  assert.ok(closure(index, ['MotionSchemeKeyTokens']).includes('ExpressiveMotionTokens'));
});

test('find prints matching tokens with their source and exits 1 when nothing matches', () => {
  const found = run(['find', 'outlined', 'text', 'field', 'focus', 'outline', 'width']);
  assert.equal(found.status, 0, found.stderr);
  const lines = found.stdout.trim().split('\n');
  assert.equal(lines[0], 'OutlinedTextFieldTokens.FocusOutlineWidth = 3dp');
  assert.equal(lines.at(-1), 'Source: androidx/androidx@76990c6, token version 41.1.19');
  const held = run(['find', 'extended-fab-small', 'label']);
  assert.match(held.stdout, /ExtendedFabSmallTokens\.LabelText = .*\[held back: check m3\.material\.io\]/);
  const older = run(['find', 'navigation', 'drawer', 'active', 'indicator', 'height']);
  assert.match(older.stdout, /NavigationDrawerTokens\.ActiveIndicatorHeight = 56dp {2}\[file version v0_210\]/);
  const limited = run(['find', 'color', '--limit', '3']);
  assert.match(limited.stdout, /\.\.\. \d+ more; add words or raise --limit/);
  const json = JSON.parse(run(['find', 'state', 'layer', 'focus', '--json']).stdout);
  assert.equal(json.matches, json.tokens.length);
  assert.equal(json.tokens[0].id, 'StateLayerTokens.FocusOpacity');
  assert.deepEqual(json.tokens[0].value, { kind: 'number', value: 0.1 });
  const none = run(['find', 'zebra', 'crossing']);
  assert.equal(none.status, 1);
  assert.match(none.stdout, /No token matches every word/);
});

test('show prints one object or one token, and offers close names for an unknown one', () => {
  const object = run(['show', 'extended-fab-small']);
  assert.equal(object.status, 0, object.stderr);
  assert.match(object.stdout, /^ExtendedFabSmallTokens {2}\(ExtendedFabSmallTokens\.kt, version 41\.1\.19\)\n/);
  assert.match(object.stdout, /\n {2}ContainerHeight = 56dp\n/);
  const one = run(['show', 'StateLayerTokens.focusopacity']);
  assert.deepEqual(one.stdout.trim().split('\n').slice(1, 2), ['  FocusOpacity = 0.1']);
  const unknown = run(['show', 'navigation']);
  assert.equal(unknown.status, 1);
  assert.match(unknown.stdout, /Close names: .*NavigationRailExpandedTokens/);
  const absent = run(['show', 'StateLayerTokens.Nothing']);
  assert.equal(absent.status, 1);
  assert.match(absent.stdout, /StateLayerTokens has no token named Nothing/);
});

test('list names every bundled object', () => {
  const listed = run(['list']);
  assert.equal(listed.status, 0, listed.stderr);
  assert.equal(listed.stdout.trim().split('\n').length, PINNED.files);
  assert.match(listed.stdout, /^StateLayerTokens {2}5 tokens {2}version 41\.1\.19$/m);
  assert.equal(JSON.parse(run(['list', '--json']).stdout).objects.length, PINNED.files);
});

test('export writes resolved tokens as JSON and refuses to replace a file', async (t) => {
  const directory = await temporary(t);
  const out = path.join(directory, 'tokens.json');
  const written = run(['export', '--objects', 'outlined-text-field,StateLayer', '--out', out]);
  assert.equal(written.status, 0, written.stderr);
  const exported = JSON.parse(await fs.readFile(out, 'utf8'));
  assert.deepEqual(Object.keys(exported.objects), ['OutlinedTextFieldTokens', 'StateLayerTokens']);
  assert.equal(exported.source.revision, PINNED.revision);
  assert.equal(exported.source.upstreamGitTree, PINNED.tree);
  assert.deepEqual(exported.objects.OutlinedTextFieldTokens.tokens.FocusOutlineWidth, {
    text: '3dp',
    value: { kind: 'dimension', value: 3, unit: 'dp' },
  });
  const again = run(['export', '--objects', 'StateLayer', '--out', out]);
  assert.equal(again.status, 2);
  assert.match(again.stderr, /EEXIST/);
  const everything = JSON.parse(run(['export']).stdout);
  assert.equal(Object.keys(everything.objects).length, PINNED.files);
  assert.equal(everything.objects.ExtendedFabSmallTokens.tokens.LabelText.heldBack, true);
  assert.equal(run(['export', '--objects', 'no-such-object']).status, 2);
});

test('vendor copies a selection that resolves alone, repeats safely, and keeps a changed file', async (t) => {
  const directory = await temporary(t);
  const destination = path.join(directory, 'docs/tokens');
  const first = run(['vendor', '--dest', destination, '--objects', 'extended-fab-small']);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /Copied 7 token files and their license to .* \(8 new\)\./);
  const record = JSON.parse(await fs.readFile(path.join(destination, 'SOURCE.json'), 'utf8'));
  assert.equal(record.revision, PINNED.revision);
  assert.equal(record.complete, false);
  assert.equal(record.files.length, 7);
  assert.equal(await sha256(path.join(destination, 'LICENSE.txt')), PINNED.licenses['licenses/androidx-LICENSE.txt']);
  for (const file of record.files)
    assert.deepEqual(
      await fs.readFile(path.join(destination, file)),
      await fs.readFile(path.join(tokenDirectory, file)),
    );
  const alone = run(['show', 'extended-fab-small', '--tokens', destination]);
  assert.equal(alone.status, 0, alone.stderr);
  assert.match(alone.stdout, /ContainerShape = corner-large: 16dp/);
  assert.match(run(['vendor', '--dest', destination, '--objects', 'extended-fab-small']).stdout, /\(0 new\)/);
  await fs.appendFile(path.join(destination, 'MeasurementTokens.kt'), '// edited\n');
  const refused = run(['vendor', '--dest', destination, '--objects', 'extended-fab-small']);
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /refusing to replace a different file/);
  assert.match(await fs.readFile(path.join(destination, 'MeasurementTokens.kt'), 'utf8'), /\/\/ edited\n$/);
  const complete = path.join(directory, 'all');
  assert.equal(run(['vendor', '--dest', complete]).status, 0);
  assert.equal(JSON.parse(await fs.readFile(path.join(complete, 'SOURCE.json'), 'utf8')).complete, true);
  assert.equal(run(['vendor']).status, 2);
  assert.equal(run(['vendor', '--dest', path.join(skill, 'tokens/copy')]).status, 2);
  await assert.rejects(fs.access(path.join(skill, 'tokens/copy')));
});

test('diff reports changed, added, and removed tokens between two directories', async (t) => {
  const directory = await temporary(t);
  const changed = path.join(directory, 'changed');
  await fs.cp(tokenDirectory, changed, { recursive: true });
  const same = run(['diff', tokenDirectory, changed]);
  assert.equal(same.status, 0, same.stderr);
  assert.equal(same.stdout.trim(), '0 changed, 0 added, 0 removed');
  const file = path.join(changed, 'StateLayerTokens.kt');
  const text = await fs.readFile(file, 'utf8');
  await fs.writeFile(file, text.replace('const val FocusOpacity = 0.1f', 'const val FocusOpacity = 0.12f'));
  await fs.rm(path.join(changed, 'DividerTokens.kt'));
  const different = run(['diff', tokenDirectory, changed]);
  assert.equal(different.status, 1);
  assert.match(different.stdout, /^~ StateLayerTokens\.FocusOpacity: 0\.1 -> 0\.12$/m);
  assert.match(different.stdout, /^- DividerTokens\.Thickness = 1dp$/m);
  assert.match(different.stdout, /^1 changed, 0 added, 2 removed$/m);
  const reversed = JSON.parse(run(['diff', changed, tokenDirectory, '--json']).stdout);
  assert.deepEqual(
    reversed.added.map((change) => change.id),
    ['DividerTokens.Color', 'DividerTokens.Thickness'],
  );
  assert.equal(run(['diff', tokenDirectory]).status, 2);
});

test('verify accepts the bundled files and rejects a changed copy', async (t) => {
  const verified = run(['verify']);
  assert.equal(verified.status, 0, verified.stderr);
  assert.equal(verified.stdout.trim(), `132 token files match androidx/androidx@${PINNED.revision}.`);
  const directory = await temporary(t);
  const changed = path.join(directory, 'changed');
  await fs.cp(tokenDirectory, changed, { recursive: true });
  await fs.appendFile(path.join(changed, 'StateLayerTokens.kt'), '\n');
  const rejected = run(['verify', '--tokens', changed]);
  assert.equal(rejected.status, 1);
  assert.match(rejected.stdout, new RegExp(`expected ${PINNED.tree}`));
  assert.equal(JSON.parse(run(['verify', '--json']).stdout).matches, true);
});

test('an invalid request exits 2 and a help request exits 0', () => {
  const none = run([]);
  assert.equal(none.status, 2);
  assert.match(none.stdout, /m3\.mjs find <words\.\.\.>/);
  assert.equal(run(['--help']).status, 0);
  const unknown = run(['frobnicate']);
  assert.equal(unknown.status, 2);
  assert.equal(unknown.stderr, 'm3: unknown command frobnicate\n');
  assert.equal(run(['find']).status, 2);
  assert.equal(run(['find', 'color', '--limit', '0']).status, 2);
  assert.equal(run(['show']).status, 2);
  assert.equal(run(['list', '--tokens', path.join(skill, 'references')]).status, 2);
});

test('rows pair a token with its value and leave headings and missing values out', () => {
  const rows = pairRows([
    'Text field - Outlined',
    'Enabled / Container',
    'Container height',
    'md.comp.example.container.height',
    '56dp',
    'Container shape',
    'md.comp.example.container.shape',
    'Enabled / Outline',
    'Outline color',
    'md.comp.example.outline.color',
    '#79747E',
    'Label font',
    'md.comp.example.label-text.font',
    'Roboto',
    'Label type',
    'md.comp.example.label-text.type',
    'Aa',
    'No value, then another token',
    'md.comp.example.first',
    'Another token',
    'md.comp.example.second',
    '0.5pt',
  ]);
  assert.deepEqual(rows, [
    { token: 'md.comp.example.container.height', name: 'Container height', value: '56dp' },
    { token: 'md.comp.example.container.shape', name: 'Container shape', value: null },
    { token: 'md.comp.example.outline.color', name: 'Outline color', value: '#79747E' },
    { token: 'md.comp.example.label-text.font', name: 'Label font', value: 'Roboto' },
    { token: 'md.comp.example.label-text.type', name: 'Label type', value: 'Aa' },
    { token: 'md.comp.example.first', name: 'No value, then another token', value: null },
    { token: 'md.comp.example.second', name: 'Another token', value: '0.5pt' },
  ]);
  assert.deepEqual(pairRows([]), []);
});

// A stand-in for the few parts of a browser page that the page functions use.
function text(content) {
  return { nodeType: 3, textContent: content };
}

function element(tagName, { attributes = {}, children = [], shadow = null, onClick = () => {} } = {}) {
  const node = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    childNodes: children,
    clicks: 0,
    getAttribute: (name) => attributes[name] ?? null,
    querySelectorAll: () => descendants(node.childNodes),
    click: () => {
      node.clicks += 1;
      onClick(node);
    },
  };
  if (shadow) node.shadowRoot = { nodeType: 11, childNodes: shadow, querySelectorAll: () => descendants(shadow) };
  return node;
}

function descendants(nodes, found = []) {
  for (const node of nodes) {
    if (node.nodeType !== 1) continue;
    found.push(node);
    descendants(node.childNodes, found);
  }
  return found;
}

function fakePage() {
  const outlinedRows = [
    text('Outline width'),
    text('md.comp.outlined-text-field.outline.width'),
    text('1dp'),
    text('Focus outline width'),
    text('md.comp.outlined-text-field.focus.outline.width'),
    text('3dp'),
  ];
  const overlay = element('div', { attributes: { class: 'cdk-overlay-container' } });
  const body = element('body', { children: [overlay] });
  const heading = text('Text field - Filled');
  const viewer = element('token-viewer');
  const option = (label, pick) =>
    element('button', {
      attributes: { role: 'menuitem' },
      children: [element('mat-icon', { children: [text('check')] }), text(label)],
      onClick: pick,
    });
  const selector = element('button', {
    attributes: { 'aria-label': 'Token set selector' },
    onClick: () => {
      overlay.childNodes = [
        option('Text field - Filled', () => {}),
        option('Text field - Outlined', () => {
          heading.textContent = 'Text field - Outlined';
          viewer.picked = true;
        }),
        element('div', { attributes: { class: 'cdk-overlay-backdrop' } }),
      ];
    },
  });
  const expand = element('button', {
    attributes: { 'aria-label': 'Expand all' },
    onClick: () => {
      if (viewer.picked) viewer.childNodes.push(...outlinedRows);
    },
  });
  viewer.childNodes = [heading, selector, expand, element('style', { children: [text('.hidden {}')] })];
  viewer.scrollIntoView = () => {
    viewer.scrolled = true;
  };
  body.childNodes.push(element('app-host', { shadow: [viewer] }));
  return { page: { title: 'Text fields', querySelectorAll: () => descendants([body]) }, viewer, overlay };
}

const pageHelpers = { deepElements, deepText, pairRows, skipped: skippedTags };

test('the page functions pick a token set, expand it, and read rows through shadow roots', async () => {
  const { page, viewer } = fakePage();
  const pauses = [];
  const pause = async (milliseconds) => pauses.push(milliseconds);
  const result = await readTokenViewer(page, 'outlined', pause, pageHelpers);
  assert.equal(viewer.scrolled, true, 'the viewer is brought on screen before it is read');
  assert.deepEqual(result, {
    title: 'Text fields',
    viewers: 1,
    sets: ['Text field - Filled', 'Text field - Outlined'],
    picked: 'Text field - Outlined',
    rows: [
      { token: 'md.comp.outlined-text-field.outline.width', name: 'Outline width', value: '1dp' },
      { token: 'md.comp.outlined-text-field.focus.outline.width', name: 'Focus outline width', value: '3dp' },
    ],
  });
  assert.ok(pauses.length >= 3, 'the page is given time after each click');
});

test('the page functions report an absent viewer or token set without failing', async () => {
  const empty = { title: 'No tokens here', querySelectorAll: () => [] };
  assert.deepEqual(await readTokenViewer(empty, 'anything', async () => {}, pageHelpers), {
    title: 'No tokens here',
    viewers: 0,
    sets: [],
    picked: null,
    rows: [],
  });
  const { page, overlay } = fakePage();
  const result = await readTokenViewer(page, 'no such set', async () => {}, pageHelpers);
  assert.equal(result.picked, null);
  assert.deepEqual(result.rows, []);
  const backdrop = overlay.childNodes.find((node) => node.getAttribute('class') === 'cdk-overlay-backdrop');
  assert.equal(backdrop.clicks, 1, 'the menu is closed again when no set matches');
});

test('the browser script is valid JavaScript, carries the set name safely, and makes no request', async (t) => {
  const directory = await temporary(t);
  const hostile = `"); fetch("https://example.invalid"); ("`;
  const script = browserScript(hostile);
  assert.ok(script.includes(JSON.stringify(hostile)), 'the set name is embedded as a JSON string');
  const file = path.join(directory, 'script.js');
  await fs.writeFile(file, script);
  const checked = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(checked.status, 0, checked.stderr);
  const plain = browserScript();
  for (const banned of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'import(', 'localStorage', 'cookie'])
    assert.ok(!plain.includes(banned), `the script must not contain ${banned}`);
  assert.equal(
    run(['site-script', '--set', 'Text field - Outlined']).stdout,
    `${browserScript('Text field - Outlined')}\n`,
  );
});

test('helpers import nothing that reaches the network or starts a process', async () => {
  const scripts = (await fs.readdir(path.join(skill, 'scripts'))).sort();
  assert.deepEqual(scripts, ['m3.mjs', 'site.mjs', 'tokens.mjs']);
  const allowed = [
    'node:crypto',
    'node:fs/promises',
    'node:path',
    'node:url',
    'node:util',
    './site.mjs',
    './tokens.mjs',
  ];
  for (const name of scripts) {
    const source = await fs.readFile(path.join(skill, 'scripts', name), 'utf8');
    for (const [, specifier] of source.matchAll(/^import .* from '([^']+)';$/gm))
      assert.ok(allowed.includes(specifier), `${name} imports ${specifier}`);
    assert.doesNotMatch(source, /\bfetch\(|\bimport\(|\brequire\(/, name);
  }
});

test('parsed bundle metadata, catalog, and pinned license bytes agree', async () => {
  const manifest = JSON.parse(await fs.readFile(path.join(skill, 'manifest.json'), 'utf8'));
  const catalog = JSON.parse(await fs.readFile(path.join(root, 'catalog/external-tools.json'), 'utf8'));
  const packageJSON = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(manifest.name, 'material-design-spec');
  assert.equal(manifest.entrypoint, 'SKILL.md');
  assert.deepEqual(manifest.runtimeNpmDependencies, []);
  assert.equal(manifest.helpersUseNetwork, false);
  const lines = (await fs.readFile(path.join(skill, manifest.entrypoint), 'utf8')).split(/\r?\n/);
  assert.equal(lines.shift(), '---');
  const boundary = lines.indexOf('---');
  assert.ok(boundary >= 0);
  const metadata = parse(lines.slice(0, boundary).join('\n'));
  assert.deepEqual(Object.keys(metadata).sort(), ['description', 'name']);
  assert.equal(metadata.name, manifest.name);
  assert.ok(metadata.description.length > 0 && metadata.description.length <= 1024);
  assert.equal(manifest.tokens.revision, PINNED.revision);
  assert.equal(manifest.tokens.gitTree, PINNED.tree);
  assert.equal(manifest.tokens.files, PINNED.files);
  assert.equal(manifest.tokens.version, PINNED.version);
  const sizes = await Promise.all(index.files.map((name) => fs.stat(path.join(tokenDirectory, name))));
  assert.equal(
    manifest.tokens.bytes,
    sizes.reduce((total, stat) => total + stat.size, 0),
  );
  const versions = new Set([...index.objects.values()].map((object) => object.version));
  assert.ok(versions.has(manifest.tokens.version));
  const expected = {
    'androidx-compose-material3-tokens': {
      license: 'Apache-2.0',
      vendoredAt: 'skills/material-design-spec/tokens/androidx',
    },
    'material-design-3-ui-skill': { license: 'MIT', vendoredAt: 'skills/material-design-spec' },
  };
  assert.deepEqual(manifest.provenance.map((entry) => entry.project).sort(), Object.keys(expected).sort());
  const pinned = {};
  for (const upstream of manifest.provenance) {
    const record = catalog.tools.find((tool) => tool.name === upstream.project);
    assert.ok(record, `${upstream.project} is in the catalog`);
    assert.equal(record.source, upstream.source);
    assert.equal(record.revision, upstream.revision);
    assert.equal(record.version, upstream.version);
    assert.equal(record.license, expected[upstream.project].license);
    assert.equal(upstream.license, expected[upstream.project].license);
    assert.equal(record.vendoredAt, expected[upstream.project].vendoredAt);
    Object.assign(pinned, upstream.unchangedFiles);
  }
  assert.deepEqual(pinned, PINNED.licenses);
  for (const [file, hash] of Object.entries(PINNED.licenses))
    assert.equal(await sha256(path.join(skill, file)), hash, file);
  assert.deepEqual(await fs.readFile(path.join(skill, 'LICENSE')), await fs.readFile(path.join(root, 'LICENSE')));
  assert.ok(packageJSON.pi.skills.includes('./skills/material-design-spec'));
});

test('values quoted in the skill documents match the bundled tokens', async () => {
  let quoted = 0;
  for (const file of await markdownFiles()) {
    const content = await fs.readFile(file, 'utf8');
    for (const [, id, value] of content.matchAll(/^\s*(\w+Tokens\.\w+) = (.+?)(?: {2}\[[^\]]+\])?$/gm)) {
      quoted += 1;
      assert.equal(byId.get(id)?.text, value, `${path.relative(skill, file)} quotes ${id}`);
    }
    for (const [, id] of content.matchAll(/`(\w+Tokens\.\w+)`/g))
      assert.ok(byId.has(id), `${path.relative(skill, file)} names ${id}, which is not a bundled token`);
    for (const [, name] of content.matchAll(/`(\w+Tokens)`/g))
      assert.ok(index.objects.has(name), `${path.relative(skill, file)} names ${name}, which is not a bundled object`);
    quoted += checkShownObjects(content, path.relative(skill, file));
  }
  assert.ok(quoted >= 40, `only ${quoted} quoted values were found`);
});

// Output of `show` names the object once, then lists its tokens indented beneath it.
function checkShownObjects(content, file) {
  let checked = 0;
  const lines = content.split('\n');
  for (let at = 0; at < lines.length; at += 1) {
    const header = lines[at].match(/^(\w+Tokens) {2}\((\w+\.kt), version ([^)]+)\)$/);
    if (!header) continue;
    const object = index.objects.get(header[1]);
    assert.ok(object, `${file} shows ${header[1]}`);
    assert.equal(object.file, header[2], `${file} shows the file of ${header[1]}`);
    assert.equal(object.version, header[3], `${file} shows the version of ${header[1]}`);
    for (let next = at + 1; next < lines.length; next += 1) {
      const row = lines[next].match(/^ {2}(\w+) = (.+?)(?: {2}\[([^\]]+)\])?$/);
      if (!row) break;
      const token = byId.get(`${header[1]}.${row[1]}`);
      assert.equal(token?.text, row[2], `${file} shows ${header[1]}.${row[1]}`);
      assert.equal(Boolean(row[3]?.includes('held back')), token.heldBack, `${file} marks ${header[1]}.${row[1]}`);
      checked += 1;
    }
  }
  return checked;
}

test('the sources reference names every token Google holds back, and no other', async () => {
  const sources = await fs.readFile(path.join(skill, 'references/sources.md'), 'utf8');
  const section = sources.slice(sources.indexOf('**Held back.**'), sources.indexOf('**Written by hand.**'));
  const listed = [...section.matchAll(/^- `(\w+Tokens\.\w+)`$/gm)].map((match) => match[1]);
  assert.deepEqual(
    listed,
    tokens.filter((token) => token.heldBack).map((token) => token.id),
  );
  const older = [...index.objects.values()].filter((object) => object.version !== PINNED.version);
  for (const object of older) assert.ok(sources.includes(`\`${object.name}\``), `sources.md names ${object.name}`);
  assert.match(sources, /Nine files were generated/);
  assert.equal(older.length, 9);
});

test('every reference and example the skill names exists, and none is left unnamed', async () => {
  const entry = await fs.readFile(path.join(skill, 'SKILL.md'), 'utf8');
  for (const folder of ['references', 'examples']) {
    const present = (await fs.readdir(path.join(skill, folder))).map((name) => `${folder}/${name}`).sort();
    const named = [...new Set([...entry.matchAll(new RegExp(`${folder}/[a-z0-9-]+\\.md`, 'g'))].map((m) => m[0]))];
    assert.deepEqual(named.sort(), present, `${folder} named in SKILL.md`);
  }
  // An em dash and the four curly quotation marks, written as code points so this file stays plain.
  const typographic = new RegExp(`[${String.fromCodePoint(0x2014, 0x2018, 0x2019, 0x201c, 0x201d)}]`);
  for (const file of await markdownFiles()) {
    const content = await fs.readFile(file, 'utf8');
    assert.doesNotMatch(content, typographic, `${path.relative(skill, file)} uses plain punctuation`);
  }
});

test('evaluation cases are well formed and cite tokens that exist', async () => {
  const evaluation = JSON.parse(await fs.readFile(path.join(root, 'evals/material-design-spec/cases.json'), 'utf8'));
  assert.match(evaluation.purpose, /not an automated accuracy claim/);
  const ids = evaluation.cases.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 8);
  for (const entry of evaluation.cases) {
    assert.match(entry.id, /^[a-z0-9-]+$/);
    assert.ok(entry.prompt.length > 20, entry.id);
    assert.ok(Array.isArray(entry.mustInclude) && entry.mustInclude.length > 0, entry.id);
    assert.ok(Array.isArray(entry.mustNotInclude) && entry.mustNotInclude.length > 0, entry.id);
    for (const id of entry.tokens ?? []) assert.ok(byId.has(id), `${entry.id} cites ${id}`);
  }
});

test('copied and relocated skill runs without root documentation, packages, or original working directory', async (t) => {
  const directory = await temporary(t);
  const installed = path.join(directory, 'install/material-design-spec');
  await fs.cp(skill, installed, { recursive: true });
  const relocated = path.join(directory, 'relocated');
  await fs.rename(installed, relocated);
  const empty = path.join(directory, 'empty-project');
  await fs.mkdir(empty);
  const script = path.join(relocated, 'scripts/m3.mjs');
  const found = run(['find', 'state', 'layer', 'focus'], { script, cwd: empty });
  assert.equal(found.status, 0, found.stderr);
  assert.match(found.stdout, /^StateLayerTokens\.FocusOpacity = 0\.1\n/);
  assert.equal(run(['verify'], { script, cwd: empty }).status, 0);
  assert.equal(run(['site-script'], { script, cwd: empty }).status, 0);
  const copied = run(['vendor', '--dest', 'tokens', '--objects', 'state-layer'], { script, cwd: empty });
  assert.equal(copied.status, 0, copied.stderr);
  assert.deepEqual((await fs.readdir(path.join(empty, 'tokens'))).sort(), [
    'LICENSE.txt',
    'SOURCE.json',
    'StateLayerTokens.kt',
  ]);
  for (const file of [
    'SKILL.md',
    'LICENSE',
    'THIRD_PARTY_NOTICES.md',
    'manifest.json',
    'tokens/androidx/StateLayerTokens.kt',
  ])
    assert.deepEqual(await fs.readFile(path.join(relocated, file)), await fs.readFile(path.join(skill, file)));
  await assert.rejects(fs.access(path.join(relocated, 'package.json')));
  assert.deepEqual(await fs.readdir(empty), ['tokens']);
});
