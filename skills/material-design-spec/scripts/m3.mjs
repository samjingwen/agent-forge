#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { browserScript } from './site.mjs';
import { allTokens, closure, findObject, findTokens, gitTreeId, loadTokens } from './tokens.mjs';

const help = `Material Design Spec: look up Google's Material 3 tokens (Node 22+, no network)

  m3.mjs find <words...>             tokens whose names contain every word
  m3.mjs show <Object>[.<Property>]  every token of one object, or one token
  m3.mjs list                        every token object with its file version
  m3.mjs export [--objects A,B] [--out <file>]
  m3.mjs vendor --dest <directory> [--objects A,B]
  m3.mjs diff <directory> <directory>
  m3.mjs verify
  m3.mjs site-script [--set <token set name>]

Options: --tokens <directory> (default: the bundled files), --json, --limit <n> (find, default 40)

Names accept any spelling: OutlinedTextFieldTokens, outlined-text-field, "outlined text field".
A value marked "held back" is one Google has not updated in these files: check m3.material.io.
A Source line that says "unverified" means the files are not the recorded ones: do not use the value.
Exit: 0 found or equal, 1 nothing found or a difference, 2 invalid request or a refused write.
`;

const skillRoot = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const bundled = path.join(skillRoot, 'tokens/androidx');

async function manifest() {
  return JSON.parse(await fs.readFile(path.join(skillRoot, 'manifest.json'), 'utf8'));
}

async function readIfPresent(file) {
  return fs.readFile(file).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
}

function flags(token, mainVersion) {
  const notes = [];
  if (token.heldBack) notes.push('held back: check m3.material.io');
  if (token.notGenerated) notes.push('not from generated tokens');
  if (token.version !== mainVersion) notes.push(`file version ${token.version}`);
  return notes.length === 0 ? '' : `  [${notes.join('; ')}]`;
}

function pin(details) {
  return `${details.tokens.repository}@${details.tokens.revision.slice(0, 7)}`;
}

// Finds the token files of a directory that are not, byte for byte, files of the recorded revision.
// The bundled directory is proven by its Git tree id. Any other directory counts only as a copy
// of the bundled files, whole or partial. Every statement about a source rests on this check.
async function checkSource(index, details) {
  const tree = await gitTreeId(bundled);
  const differing = [];
  for (const file of index.files) {
    const copy = await fs.readFile(path.join(index.directory, file));
    const original = await readIfPresent(path.join(bundled, file));
    if (!original?.equals(copy)) differing.push(file);
  }
  return { matches: tree === details.tokens.gitTree && differing.length === 0, tree, differing };
}

function sourceLine(index, details, check) {
  if (check.matches) return `Source: ${pin(details)}, token version ${details.tokens.version}`;
  return `Source: unverified. The files in ${index.directory} do not match ${pin(details)}.`;
}

// Where the token files came from. The tree id is that of the complete upstream directory.
function upstream(details) {
  const { repository, path: directory, revision, version, gitTree } = details.tokens;
  return { repository, path: directory, revision, version, upstreamGitTree: gitTree };
}

// A file that names its source is written only from files that match that source.
function assertVerified(index, details, check, action) {
  if (check.matches) return;
  throw new Error(`refusing to ${action} unverified files: ${index.directory} does not match ${pin(details)}`);
}

// The real path of the nearest ancestor that exists, with every link followed.
async function existingAncestor(target) {
  let at = target;
  for (;;) {
    try {
      return await fs.realpath(at);
    } catch (error) {
      if (error.code !== 'ENOENT' || path.dirname(at) === at) throw error;
      at = path.dirname(at);
    }
  }
}

// Directories are compared by identity, so a link into the skill, or the skill's path written
// in another case, is still recognized.
async function assertOutsideSkill(target) {
  const root = await fs.stat(skillRoot, { bigint: true });
  let at = await existingAncestor(target);
  for (;;) {
    const here = await fs.stat(at, { bigint: true });
    if (here.dev === root.dev && here.ino === root.ino)
      throw new Error(`refusing to write inside the skill: ${target}`);
    if (path.dirname(at) === at) return;
    at = path.dirname(at);
  }
}

function print(lines) {
  process.stdout.write(`${lines.join('\n')}\n`);
}

function printJSON(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

async function find(index, words, options) {
  if (words.length === 0) throw new Error('find needs at least one word');
  const limit = Number(options.limit ?? 40);
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('invalid --limit');
  const details = await manifest();
  const check = await checkSource(index, details);
  const matches = findTokens(allTokens(index), words.join(' ').split(/[\s.-]+/));
  const shown = matches.slice(0, limit);
  if (options.json)
    printJSON({ matches: matches.length, tokens: shown, source: check.matches ? upstream(details) : null });
  else {
    const lines = shown.map((token) => `${token.id} = ${token.text}${flags(token, details.tokens.version)}`);
    if (matches.length > shown.length)
      lines.push(`... ${matches.length - shown.length} more; add words or raise --limit`);
    if (matches.length === 0) lines.push('No token matches every word. Try fewer words, or run: m3.mjs list');
    else lines.push(sourceLine(index, details, check));
    print(lines);
  }
  return matches.length === 0 ? 1 : 0;
}

async function show(index, name, options) {
  if (!name) throw new Error('show needs an object name');
  const [objectName, propertyName] = name.split('.');
  const { object, near } = findObject(index, objectName);
  if (!object) {
    print([
      `No token object named ${objectName}.`,
      near.length > 0 ? `Close names: ${near.join(', ')}` : 'Run: m3.mjs list',
    ]);
    return 1;
  }
  const tokens = allTokens(index).filter((token) => token.object === object.name);
  const wanted = propertyName
    ? tokens.filter((token) => token.property.toLowerCase() === propertyName.toLowerCase())
    : tokens;
  if (wanted.length === 0) {
    print([`${object.name} has no token named ${propertyName}.`]);
    return 1;
  }
  const details = await manifest();
  const check = await checkSource(index, details);
  if (options.json) {
    const source = check.matches ? upstream(details) : null;
    printJSON({ object: object.name, file: object.file, version: object.version, tokens: wanted, source });
  } else {
    // Each row carries its own marks, so a row quoted without its heading still says what it needs.
    const lines = [`${object.name}  (${object.file}, version ${object.version})`];
    for (const token of wanted)
      lines.push(`  ${token.property} = ${token.text}${flags(token, details.tokens.version)}`);
    lines.push(sourceLine(index, details, check));
    print(lines);
  }
  return 0;
}

async function list(index, options) {
  const objects = [...index.objects.values()].map((object) => ({
    object: object.name,
    file: object.file,
    version: object.version,
    tokens: object.properties.size,
  }));
  if (options.json) printJSON({ objects });
  else print(objects.map((object) => `${object.object}  ${object.tokens} tokens  version ${object.version}`));
  return 0;
}

function selected(index, text) {
  if (!text) return [...index.objects.keys()];
  const names = [];
  for (const part of text.split(',')) {
    const { object } = findObject(index, part.trim());
    if (!object) throw new Error(`unknown token object ${part.trim()}`);
    names.push(object.name);
  }
  return names;
}

async function exportTokens(index, options) {
  const names = selected(index, options.objects);
  const out = options.out ? path.resolve(options.out) : null;
  if (out) await assertOutsideSkill(out);
  const details = await manifest();
  assertVerified(index, details, await checkSource(index, details), 'export');
  const objects = {};
  for (const token of allTokens(index)) {
    if (!names.includes(token.object)) continue;
    objects[token.object] ??= { file: token.file, version: token.version, tokens: {} };
    const entry = { text: token.text, value: token.value };
    if (token.heldBack) entry.heldBack = true;
    if (token.notGenerated) entry.notGenerated = true;
    objects[token.object].tokens[token.property] = entry;
  }
  const body = `${JSON.stringify({ source: upstream(details), objects }, null, 2)}\n`;
  if (out) await fs.writeFile(out, body, { flag: 'wx' });
  else process.stdout.write(body);
  return 0;
}

// Decides one copy without writing it. The bytes are null when the target already holds them.
async function planCopy(bytes, target) {
  const existing = await readIfPresent(target);
  if (existing && !bytes?.equals(existing))
    throw new Error(
      `refusing to vendor: ${target} is not the recorded source's file; remove it or choose another directory`,
    );
  return { target, bytes: existing ? null : bytes };
}

function parseRecord(bytes) {
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch {
    return null;
  }
}

// The record may be replaced only when this helper wrote it, for the same upstream directory.
async function planRecord(target, record, details) {
  const bytes = Buffer.from(`${JSON.stringify(record, null, 2)}\n`);
  const existing = await readIfPresent(target);
  if (!existing) return { target, bytes };
  const old = parseRecord(existing);
  const own =
    old?.repository === details.tokens.repository && old?.path === details.tokens.path && Array.isArray(old?.files);
  if (!own) throw new Error(`refusing to replace a file this helper did not write: ${target}`);
  return { target, bytes: existing.equals(bytes) ? null : bytes };
}

async function tokenFilesIn(directory) {
  const names = await fs.readdir(directory).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  return names.filter((name) => name.endsWith('.kt'));
}

async function vendor(index, options) {
  if (!options.dest) throw new Error('vendor needs --dest');
  const destination = path.resolve(options.dest);
  await assertOutsideSkill(destination);
  const details = await manifest();
  const check = await checkSource(index, details);
  assertVerified(index, details, check, 'vendor');
  const names = closure(index, selected(index, options.objects));
  const wanted = names.map((name) => index.objects.get(name).file);
  // The record describes every token file in the destination, so each one must be a source file.
  const files = [...new Set([...(await tokenFilesIn(destination)), ...wanted])].sort();
  // Every check comes before the first write, so a refusal leaves the destination as it was.
  const copies = [];
  for (const file of files)
    copies.push(await planCopy(await readIfPresent(path.join(bundled, file)), path.join(destination, file)));
  const license = await fs.readFile(path.join(skillRoot, 'licenses/androidx-LICENSE.txt'));
  copies.push(await planCopy(license, path.join(destination, 'LICENSE.txt')));
  // A partial copy does not hash to the upstream tree id, so the record says whether it is complete.
  const record = { ...upstream(details), complete: files.length === details.tokens.files, files };
  const recorded = await planRecord(path.join(destination, 'SOURCE.json'), record, details);
  await fs.mkdir(destination, { recursive: true });
  let written = 0;
  for (const copy of copies) {
    if (!copy.bytes) continue;
    await fs.writeFile(copy.target, copy.bytes, { flag: 'wx' });
    written += 1;
  }
  if (recorded.bytes) await fs.writeFile(recorded.target, recorded.bytes);
  print([
    `${destination} holds ${files.length} of ${details.tokens.files} token files and their license (${written} written).`,
    sourceLine(index, details, check),
  ]);
  return 0;
}

async function diff(directories, options) {
  if (directories.length !== 2) throw new Error('diff needs two directories');
  const [before, after] = await Promise.all(directories.map((directory) => loadTokens(path.resolve(directory))));
  const old = new Map(allTokens(before).map((token) => [token.id, token.text]));
  const current = new Map(allTokens(after).map((token) => [token.id, token.text]));
  const changes = { added: [], removed: [], changed: [] };
  for (const [id, text] of current) {
    if (!old.has(id)) changes.added.push({ id, text });
    else if (old.get(id) !== text) changes.changed.push({ id, before: old.get(id), after: text });
  }
  for (const [id, text] of old) if (!current.has(id)) changes.removed.push({ id, text });
  const total = changes.added.length + changes.removed.length + changes.changed.length;
  if (options.json) printJSON(changes);
  else {
    const lines = [
      ...changes.changed.map((change) => `~ ${change.id}: ${change.before} -> ${change.after}`),
      ...changes.added.map((change) => `+ ${change.id} = ${change.text}`),
      ...changes.removed.map((change) => `- ${change.id} = ${change.text}`),
      `${changes.changed.length} changed, ${changes.added.length} added, ${changes.removed.length} removed`,
    ];
    print(lines);
  }
  return total === 0 ? 0 : 1;
}

function verdict(index, details, check) {
  const { repository, revision, gitTree, files } = details.tokens;
  if (check.tree !== gitTree) {
    const found = check.tree ? `tree ${check.tree}` : 'the directory holds more than files';
    return `The bundled token files differ from the recorded source: ${found}, expected tree ${gitTree}.`;
  }
  if (check.differing.length > 0)
    return `Token files in ${index.directory} differ from the recorded source: ${check.differing.join(', ')}.`;
  const matching = `${index.files.length} token files match ${repository}@${revision}.`;
  return index.files.length === files ? matching : `${matching} This is a partial copy: the source has ${files}.`;
}

async function verify(index, options) {
  const details = await manifest();
  const check = await checkSource(index, details);
  const report = {
    matches: check.matches,
    complete: check.matches && index.files.length === details.tokens.files,
    files: index.files.length,
    differing: check.differing,
    tree: check.tree,
    expected: details.tokens.gitTree,
    revision: details.tokens.revision,
  };
  if (options.json) printJSON(report);
  else print([verdict(index, details, check)]);
  return check.matches ? 0 : 1;
}

export async function main(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      json: { type: 'boolean' },
      tokens: { type: 'string' },
      limit: { type: 'string' },
      objects: { type: 'string' },
      out: { type: 'string' },
      dest: { type: 'string' },
      set: { type: 'string' },
    },
  });
  const [command, ...rest] = positionals;
  if (values.help || !command) {
    process.stdout.write(help);
    return command || values.help ? 0 : 2;
  }
  if (command === 'site-script') {
    process.stdout.write(`${browserScript(values.set ?? '')}\n`);
    return 0;
  }
  if (command === 'diff') return diff(rest, values);
  const index = await loadTokens(path.resolve(values.tokens ?? bundled));
  const commands = {
    find: () => find(index, rest, values),
    show: () => show(index, rest.join(''), values),
    list: () => list(index, values),
    export: () => exportTokens(index, values),
    vendor: () => vendor(index, values),
    verify: () => verify(index, values),
  };
  if (!commands[command]) throw new Error(`unknown command ${command}`);
  return commands[command]();
}

const entryPath = process.argv[1] ? await fs.realpath(process.argv[1]).catch(() => null) : null;
if (entryPath === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`m3: ${error.message}\n`);
    process.exitCode = 2;
  }
}
