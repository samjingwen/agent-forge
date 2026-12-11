// Reads Google's Material 3 token files and resolves each token to a plain value.
// The files are generated Kotlin. This module reads their text and never runs them.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const DECLARATION = /^\s+(?:(?:internal|private|const|inline)\s+)*val (\w+)(?::\s*([^=]+?))?\s*(?:=\s*(.*))?$/;
const GETTER = /^\s+(?:inline )?get\(\) =\s*(.*)$/;
const HELD_BACK = /This value is outdated/;
const NOT_GENERATED = /update with the generated tokens/;
const NUMBER = String.raw`-?\d+(?:\.\d+)?`;

// Compose names for font weights. An unlisted name keeps its name and gets no number.
const FONT_WEIGHTS = {
  Thin: 100,
  ExtraLight: 200,
  Light: 300,
  Normal: 400,
  Medium: 500,
  SemiBold: 600,
  Bold: 700,
  ExtraBold: 800,
  Black: 900,
};

// A key object names a role. Its value lives in another object, under the same name.
const KEY_OBJECTS = {
  ColorSchemeKeyTokens: 'color',
  ShapeKeyTokens: 'shape',
  TypographyKeyTokens: 'typography',
  MotionSchemeKeyTokens: 'motion',
};

export function kebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

function balanced(text) {
  if (text.trim() === '') return false;
  let depth = 0;
  for (const character of text) {
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
  }
  return depth === 0;
}

function readExpression(lines, index, inline) {
  let text = inline;
  let cursor = index;
  if (text === undefined) {
    cursor += 1;
    const getter = lines[cursor]?.match(GETTER);
    if (!getter) return { expression: null, next: index };
    text = getter[1];
  }
  while (!balanced(text) && cursor + 1 < lines.length) {
    cursor += 1;
    text += ` ${lines[cursor].trim()}`;
  }
  return { expression: text.trim(), next: cursor };
}

function splitArguments(text) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const character of text) {
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (character === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += character;
  }
  if (current.trim() !== '') parts.push(current.trim());
  return parts;
}

function color(argb) {
  const alpha = argb.slice(0, 2).toUpperCase();
  const rgb = argb.slice(2).toUpperCase();
  return { kind: 'color', hex: alpha === 'FF' ? `#${rgb}` : `#${rgb}${alpha}` };
}

function corners(text) {
  const values = splitArguments(text).map((part) => readNode(part));
  if (values.some((value) => value.kind !== 'dimension'))
    return { kind: 'unknown', text: `RoundedCornerShape(${text})` };
  const sizes = values.map((value) => value.value);
  const all = sizes.length === 1 ? [sizes[0], sizes[0], sizes[0], sizes[0]] : sizes;
  // Compose orders the four corners top-start, top-end, bottom-end, bottom-start.
  return { kind: 'shape', corners: all, unit: values[0].unit };
}

function textStyle(text) {
  const fields = {};
  for (const part of splitArguments(text)) {
    const [name, ...rest] = part.split('=');
    const value = rest.join('=').split('?:').pop().trim();
    fields[name.trim()] = readNode(value);
  }
  return { kind: 'text-style', fields };
}

const READERS = [
  [new RegExp(`^(${NUMBER})\\.(dp|sp)$`), (m) => ({ kind: 'dimension', value: Number(m[1]), unit: m[2] })],
  [new RegExp(`^(${NUMBER})f?$`), (m) => ({ kind: 'number', value: Number(m[1]) })],
  [/^"(.*)"$/, (m) => ({ kind: 'text', value: m[1] })],
  [/^(\w+Tokens)\.(\w+)$/, (m) => ({ kind: 'reference', object: m[1], property: m[2] })],
  [/^(?:Color|Shape|Typography|MotionScheme)Token\((\d+)\)$/, (m) => ({ kind: 'key', id: Number(m[1]) })],
  [/^Color\(0x([0-9A-Fa-f]{8})\)$/, (m) => color(m[1])],
  [/^RoundedCornerShape\((.*)\)$/, (m) => corners(m[1])],
  [/^CornerSize\((.*)\)$/, (m) => readNode(m[1])],
  [/^CubicBezierEasing\((.*)\)$/, (m) => ({ kind: 'easing', points: splitArguments(m[1]).map((p) => parseFloat(p)) })],
  [/^FontWeight\.(\w+)$/, (m) => ({ kind: 'font-weight', name: m[1], value: FONT_WEIGHTS[m[1]] ?? null })],
  [/^FontWeight\((\d+)\)$/, (m) => ({ kind: 'font-weight', name: null, value: Number(m[1]) })],
  [/^FontFamily\.(\w+)$/, (m) => ({ kind: 'font-family', value: kebab(m[1]) })],
  [/^CircleShape$/, () => ({ kind: 'shape', full: true })],
  [/^RectangleShape$/, () => ({ kind: 'shape', corners: [0, 0, 0, 0], unit: 'dp' })],
  [/^DefaultTextStyle\.copy\((.*)\)$/, (m) => textStyle(m[1])],
  [/^(\w+)$/, (m) => ({ kind: 'sibling', property: m[1] })],
];

/** Turns one Kotlin expression into a node. An expression it cannot read becomes `unknown`. */
export function readNode(expression) {
  for (const [pattern, build] of READERS) {
    const match = expression.match(pattern);
    if (match) return build(match);
  }
  return { kind: 'unknown', text: expression };
}

/** Reads every token object declared in one file. */
export function parseTokenFile(text, file) {
  const version = text.match(/^\/\/ VERSION: (.+)$/m)?.[1] ?? null;
  const lines = text.split(/\r?\n/);
  const objects = [];
  let current = null;
  let notes = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const container = line.match(/^internal (?:object|class) (\w+)/);
    if (container) {
      current = { name: container[1], file, version, properties: new Map(), handWritten: false };
      objects.push(current);
      notes = [];
      continue;
    }
    if (!current) continue;
    if (line.startsWith('}')) {
      current = null;
      continue;
    }
    const comment = line.match(/^\s+\/\/\s?(.*)$/);
    if (comment) {
      notes.push(comment[1]);
      continue;
    }
    const declaration = line.match(DECLARATION);
    if (!declaration) {
      if (line.trim() === '') notes = [];
      continue;
    }
    const { expression, next } = readExpression(lines, index, declaration[3]);
    // This note opens a block written by hand, which runs to the end of its object.
    if (notes.some((note) => NOT_GENERATED.test(note))) current.handWritten = true;
    current.properties.set(declaration[1], {
      name: declaration[1],
      line: index + 1,
      expression,
      node: expression === null ? { kind: 'unknown', text: '' } : readNode(expression),
      heldBack: notes.some((note) => HELD_BACK.test(note)),
      notGenerated: current.handWritten,
    });
    notes = [];
    index = next;
  }
  return objects;
}

/** Loads every `.kt` file in a directory into one index of token objects. */
export async function loadTokens(directory) {
  const names = (await fs.readdir(directory)).filter((name) => name.endsWith('.kt')).sort();
  if (names.length === 0) throw new Error(`no token files in ${directory}`);
  const objects = new Map();
  for (const name of names) {
    const text = await fs.readFile(path.join(directory, name), 'utf8');
    for (const object of parseTokenFile(text, name)) objects.set(object.name, object);
  }
  return { directory, files: names, objects };
}

function property(index, objectName, propertyName) {
  const found = index.objects.get(objectName)?.properties.get(propertyName);
  if (!found) throw new Error(`unknown token ${objectName}.${propertyName}`);
  return found;
}

function optional(index, objectName, propertyName, trail) {
  if (!index.objects.get(objectName)?.properties.has(propertyName)) return null;
  return resolve(index, objectName, propertyName, trail);
}

function colorRole(index, name, trail) {
  const light = optional(index, 'ColorLightTokens', name, trail);
  const dark = optional(index, 'ColorDarkTokens', name, trail);
  const baseline = light?.hex && dark?.hex ? { light: light.hex, dark: dark.hex } : null;
  return { kind: 'color-role', role: kebab(name), baseline };
}

function typeStyle(index, name, trail) {
  const field = (suffix) => resolve(index, 'TypeScaleTokens', `${name}${suffix}`, trail);
  return {
    kind: 'type-style',
    name: kebab(name),
    font: field('Font'),
    weight: field('Weight'),
    size: field('Size'),
    lineHeight: field('LineHeight'),
    tracking: field('Tracking'),
  };
}

function motionScheme(index, name, trail) {
  const spring = (objectName) => ({
    damping: resolve(index, objectName, `Spring${name}Damping`, trail).value,
    stiffness: resolve(index, objectName, `Spring${name}Stiffness`, trail).value,
  });
  return {
    kind: 'motion-scheme',
    name: kebab(name),
    standard: spring('StandardMotionTokens'),
    expressive: spring('ExpressiveMotionTokens'),
  };
}

function keyValue(index, family, name, trail) {
  if (family === 'color') return colorRole(index, name, trail);
  if (family === 'typography') return typeStyle(index, name, trail);
  if (family === 'motion') return motionScheme(index, name, trail);
  return { ...resolve(index, 'ShapeTokens', name, trail), name: kebab(name) };
}

function textStyleValue(index, objectName, propertyName, fields, trail) {
  const field = (name) => resolveNode(index, objectName, propertyName, fields[name], trail);
  return {
    kind: 'type-style',
    name: kebab(propertyName),
    font: field('fontFamily'),
    weight: field('fontWeight'),
    size: field('fontSize'),
    lineHeight: field('lineHeight'),
    tracking: field('letterSpacing'),
  };
}

function resolveNode(index, objectName, propertyName, node, trail) {
  if (node.kind === 'reference') {
    const family = KEY_OBJECTS[node.object];
    if (family) return keyValue(index, family, node.property, trail);
    return resolve(index, node.object, node.property, trail);
  }
  if (node.kind === 'sibling') return resolve(index, objectName, node.property, trail);
  if (node.kind === 'key') return keyValue(index, KEY_OBJECTS[objectName], propertyName, trail);
  if (node.kind === 'text-style') return textStyleValue(index, objectName, propertyName, node.fields, trail);
  if (node.kind === 'unknown') throw new Error(`cannot read ${objectName}.${propertyName}: ${node.text}`);
  return node;
}

/** Follows a token through every reference until it is a plain value. */
export function resolve(index, objectName, propertyName, trail = []) {
  const id = `${objectName}.${propertyName}`;
  if (trail.includes(id)) throw new Error(`token ${id} refers to itself`);
  const found = property(index, objectName, propertyName);
  return resolveNode(index, objectName, propertyName, found.node, [...trail, id]);
}

function plain(number) {
  return String(Number(number.toFixed(4)));
}

function describeShape(value) {
  if (value.full) return 'full';
  const [topStart, topEnd, bottomEnd, bottomStart] = value.corners;
  if (value.corners.every((corner) => corner === topStart)) return `${plain(topStart)}${value.unit}`;
  const unit = value.unit;
  return [
    `top-start ${plain(topStart)}${unit}`,
    `top-end ${plain(topEnd)}${unit}`,
    `bottom-end ${plain(bottomEnd)}${unit}`,
    `bottom-start ${plain(bottomStart)}${unit}`,
  ].join(', ');
}

function describeTypeStyle(value) {
  const weight = value.weight.value ?? value.weight.name;
  return [
    `${value.name}: ${describe(value.size)} on ${describe(value.lineHeight)}`,
    `weight ${weight}`,
    `tracking ${describe(value.tracking)}`,
  ].join(', ');
}

function describeMotion(value) {
  const spring = (scheme) => `damping ${plain(scheme.damping)}, stiffness ${plain(scheme.stiffness)}`;
  return `${value.name} spring: standard ${spring(value.standard)}; expressive ${spring(value.expressive)}`;
}

const DESCRIBERS = {
  dimension: (value) => `${plain(value.value)}${value.unit}`,
  number: (value) => plain(value.value),
  text: (value) => `"${value.value}"`,
  color: (value) => value.hex,
  'color-role': (value) =>
    value.baseline
      ? `role ${value.role} (baseline light ${value.baseline.light}, dark ${value.baseline.dark})`
      : `role ${value.role}`,
  shape: (value) => (value.name ? `${value.name}: ${describeShape(value)}` : describeShape(value)),
  'type-style': describeTypeStyle,
  'motion-scheme': describeMotion,
  easing: (value) => `cubic-bezier(${value.points.map(plain).join(', ')})`,
  'font-weight': (value) => `weight ${value.value ?? value.name}`,
  'font-family': (value) => value.value,
};

/** One line of plain text for a resolved value. */
export function describe(value) {
  const describer = DESCRIBERS[value.kind];
  if (!describer) throw new Error(`no description for ${value.kind}`);
  return describer(value);
}

/** Every token as a flat list, with its resolved value and its flags. */
export function allTokens(index) {
  const tokens = [];
  for (const object of index.objects.values()) {
    for (const found of object.properties.values()) {
      const value = resolve(index, object.name, found.name);
      tokens.push({
        id: `${object.name}.${found.name}`,
        object: object.name,
        property: found.name,
        file: object.file,
        line: found.line,
        version: object.version,
        heldBack: found.heldBack,
        notGenerated: found.notGenerated,
        value,
        text: describe(value),
      });
    }
  }
  return tokens;
}

function words(name) {
  return kebab(name.replace(/Tokens$/, '')).split('-');
}

// How many search words are whole words of the name, or -1 when one is not in it at all.
function wholeWordMatches(wanted, nameWords) {
  const unused = [...nameWords];
  let whole = 0;
  for (const word of wanted) {
    const at = unused.indexOf(word);
    if (at >= 0) {
      unused.splice(at, 1);
      whole += 1;
    } else if (!nameWords.some((nameWord) => nameWord.includes(word))) return -1;
  }
  return whole;
}

/** Tokens whose object and property names contain every search word, closest names first. */
export function findTokens(tokens, query) {
  const wanted = query.map((word) => word.toLowerCase()).filter((word) => word !== '');
  const scored = [];
  for (const token of tokens) {
    const objectWords = words(token.object);
    const nameWords = [...objectWords, ...words(token.property)];
    const whole = wholeWordMatches(wanted, nameWords);
    if (whole < 0) continue;
    // A word that names the object counts for more than the same word inside a property name.
    const inObject = wanted.filter((word) => objectWords.includes(word)).length;
    scored.push({ token, whole, inObject, size: nameWords.length });
  }
  scored.sort(
    (a, b) => b.whole - a.whole || b.inObject - a.inObject || a.size - b.size || a.token.id.localeCompare(b.token.id),
  );
  return scored.map((entry) => entry.token);
}

function normal(name) {
  return name
    .replace(/Tokens$/i, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
}

/** Finds a token object by name, however the name is written. */
export function findObject(index, name) {
  const wanted = normal(name);
  const names = [...index.objects.keys()];
  const exact = names.find((candidate) => normal(candidate) === wanted);
  if (exact) return { object: index.objects.get(exact), near: [] };
  return { object: null, near: names.filter((candidate) => normal(candidate).includes(wanted)).sort() };
}

/** The objects a set of objects needs in order to resolve on its own. */
export function closure(index, names) {
  const needed = new Set();
  const visit = (name) => {
    if (needed.has(name) || !index.objects.has(name)) return;
    needed.add(name);
    for (const found of index.objects.get(name).properties.values()) {
      for (const match of (found.expression ?? '').matchAll(/\b(\w+Tokens)\./g)) visit(match[1]);
    }
  };
  for (const name of names) visit(name);
  if ([...needed].some((name) => name === 'ColorSchemeKeyTokens')) {
    for (const extra of ['ColorLightTokens', 'ColorDarkTokens']) visit(extra);
  }
  if (needed.has('ShapeKeyTokens')) visit('ShapeTokens');
  if (needed.has('TypographyKeyTokens')) visit('TypeScaleTokens');
  if (needed.has('MotionSchemeKeyTokens'))
    for (const extra of ['StandardMotionTokens', 'ExpressiveMotionTokens']) visit(extra);
  return [...needed].sort();
}

/**
 * The Git tree id of a flat directory of regular files, as Git itself computes it.
 * It is null when the directory holds anything else, which no flat directory can match.
 */
export async function gitTreeId(directory) {
  const sha1 = (...parts) => {
    const hash = createHash('sha1');
    for (const part of parts) hash.update(part);
    return hash.digest();
  };
  const listed = await fs.readdir(directory, { withFileTypes: true });
  if (listed.some((entry) => !entry.isFile())) return null;
  const names = listed.map((entry) => entry.name).sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  const entries = [];
  for (const name of names) {
    const bytes = await fs.readFile(path.join(directory, name));
    entries.push(Buffer.concat([Buffer.from(`100644 ${name}\0`), sha1(`blob ${bytes.length}\0`, bytes)]));
  }
  const body = Buffer.concat(entries);
  return sha1(`tree ${body.length}\0`, body).toString('hex');
}
