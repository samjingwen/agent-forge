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
Exit: 0 found or equal, 1 nothing found or a difference, 2 invalid request.
`;

const skillRoot = path.resolve(fileURLToPath(new URL('../', import.meta.url)));

async function manifest() {
  return JSON.parse(await fs.readFile(path.join(skillRoot, 'manifest.json'), 'utf8'));
}

function flags(token, mainVersion) {
  const notes = [];
  if (token.heldBack) notes.push('held back: check m3.material.io');
  if (token.notGenerated) notes.push('not from generated tokens');
  if (token.version !== mainVersion) notes.push(`file version ${token.version}`);
  return notes.length === 0 ? '' : `  [${notes.join('; ')}]`;
}

function sourceLine(details) {
  const { repository, revision, version } = details.tokens;
  return `Source: ${repository}@${revision.slice(0, 7)}, token version ${version}`;
}

// Where the token files came from. The tree id is that of the complete upstream directory.
function upstream(details) {
  const { repository, path: directory, revision, version, gitTree } = details.tokens;
  return { repository, path: directory, revision, version, upstreamGitTree: gitTree };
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
  const matches = findTokens(allTokens(index), words.join(' ').split(/[\s.-]+/));
  const shown = matches.slice(0, limit);
  if (options.json) printJSON({ matches: matches.length, tokens: shown });
  else {
    const lines = shown.map((token) => `${token.id} = ${token.text}${flags(token, details.tokens.version)}`);
    if (matches.length > shown.length)
      lines.push(`... ${matches.length - shown.length} more; add words or raise --limit`);
    if (matches.length === 0) lines.push('No token matches every word. Try fewer words, or run: m3.mjs list');
    else lines.push(sourceLine(details));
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
  const details = await manifest();
  const tokens = allTokens(index).filter((token) => token.object === object.name);
  const wanted = propertyName
    ? tokens.filter((token) => token.property.toLowerCase() === propertyName.toLowerCase())
    : tokens;
  if (wanted.length === 0) {
    print([`${object.name} has no token named ${propertyName}.`]);
    return 1;
  }
  if (options.json) printJSON({ object: object.name, file: object.file, version: object.version, tokens: wanted });
  else {
    const lines = [`${object.name}  (${object.file}, version ${object.version})`];
    for (const token of wanted) lines.push(`  ${token.property} = ${token.text}${flags(token, object.version)}`);
    lines.push(sourceLine(details));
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
  const details = await manifest();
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
  if (options.out) await fs.writeFile(path.resolve(options.out), body, { flag: 'wx' });
  else process.stdout.write(body);
  return 0;
}

async function copyUnchanged(source, target) {
  const bytes = await fs.readFile(source);
  const existing = await fs.readFile(target).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (existing && !existing.equals(bytes)) throw new Error(`refusing to replace a different file: ${target}`);
  if (!existing) await fs.writeFile(target, bytes, { flag: 'wx' });
  return existing === null;
}

async function vendor(index, options) {
  if (!options.dest) throw new Error('vendor needs --dest');
  const destination = path.resolve(options.dest);
  if (destination === skillRoot || destination.startsWith(`${skillRoot}${path.sep}`))
    throw new Error('the destination cannot be inside the skill');
  const names = closure(index, selected(index, options.objects));
  const files = [...new Set(names.map((name) => index.objects.get(name).file))].sort();
  await fs.mkdir(destination, { recursive: true });
  let written = 0;
  for (const file of files) {
    if (await copyUnchanged(path.join(index.directory, file), path.join(destination, file))) written += 1;
  }
  const license = path.join(skillRoot, 'licenses/androidx-LICENSE.txt');
  if (await copyUnchanged(license, path.join(destination, 'LICENSE.txt'))) written += 1;
  const details = await manifest();
  // A partial copy does not hash to the upstream tree id, so the record says whether it is complete.
  const record = { ...upstream(details), complete: files.length === index.files.length, files };
  await fs.writeFile(path.join(destination, 'SOURCE.json'), `${JSON.stringify(record, null, 2)}\n`);
  print([
    `Copied ${files.length} token files and their license to ${destination} (${written} new).`,
    sourceLine(details),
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

async function verify(index, options) {
  const details = await manifest();
  const tree = await gitTreeId(index.directory);
  const matches = tree === details.tokens.gitTree && index.files.length === details.tokens.files;
  const report = {
    matches,
    tree,
    expected: details.tokens.gitTree,
    files: index.files.length,
    revision: details.tokens.revision,
  };
  if (options.json) printJSON(report);
  else if (matches)
    print([`${index.files.length} token files match ${details.tokens.repository}@${details.tokens.revision}.`]);
  else print([`Token files differ from the recorded source: tree ${tree}, expected ${details.tokens.gitTree}.`]);
  return matches ? 0 : 1;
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
  const index = await loadTokens(path.resolve(values.tokens ?? path.join(skillRoot, 'tokens/androidx')));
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
