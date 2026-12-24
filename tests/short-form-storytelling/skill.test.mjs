import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../../', import.meta.url));
const name = 'short-form-storytelling';
const source = join(root, 'skills', name);
const read = (path) => readFileSync(path, 'utf8');

function install(t) {
  const dir = mkdtempSync(join(tmpdir(), 'short story '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const skill = join(dir, 'standalone', name);
  cpSync(source, skill, { recursive: true });
  return skill;
}

function run(skill, data) {
  return spawnSync(process.execPath, [join(skill, 'scripts', 'compare.mjs')], {
    cwd: tmpdir(),
    input: JSON.stringify(data),
    encoding: 'utf8',
    timeout: 10000,
  });
}

function compare(skill, data) {
  const result = run(skill, data);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

function sample(skill) {
  const markdown = read(join(skill, 'references', 'evidence.md'));
  return JSON.parse(markdown.split('```json\n')[1].split('```')[0]);
}

test('standalone install includes the linked references, formats, and working example', (t) => {
  const skill = install(t);
  const instructions = read(join(skill, 'SKILL.md'));
  const meta = parse(instructions.split('---')[1]);
  assert.equal(meta.name, name);
  assert.match(meta.description, /rehook/);
  assert.ok(JSON.parse(read(join(root, 'package.json'))).pi.skills.includes(`./skills/${name}`));
  for (const file of ['examples', 'playbook', 'evidence', 'formats', 'hooks', 'screen-text', 'clarity-review']) {
    assert.ok(instructions.includes(`(references/${file}.md)`));
    assert.ok(read(join(skill, 'references', `${file}.md`)).length > 0);
  }
  const formats = read(join(skill, 'references', 'formats.md'));
  const ids = [...formats.matchAll(/^\| (\d+)\./gm)].map((match) => Number(match[1]));
  assert.deepEqual(
    ids,
    Array.from({ length: 40 }, (_, i) => i + 1),
  );
  const result = compare(skill, sample(skill));
  assert.equal(result.decision, 'prefer');
  assert.equal(result.unit, 'percentage points');
  assert.deepEqual(
    result.results.map((v) => v.improvement),
    [5, 4, 3],
  );
});

test('the standalone hook library connects each first picture to a payoff', (t) => {
  const skill = install(t);
  const library = read(join(skill, 'references', 'hooks.md'));
  const rows = library
    .split('\n')
    .filter((line) => /^\| [A-Z]/.test(line))
    .slice(1);
  const techniques = new Set();
  for (const row of rows) {
    const fields = row
      .split('|')
      .slice(1, -1)
      .map((field) => field.trim());
    assert.equal(fields.length, 4);
    assert.ok(fields.every(Boolean), row);
    techniques.add(fields[0]);
  }
  assert.equal(techniques.size, rows.length);
  for (const technique of ['Anticipation', 'Visual surprise', 'Stitch', 'Prediction', 'Mystery']) {
    assert.ok(techniques.has(technique), technique);
  }
});

test('comparison distinguishes repeated losses, isolated results and mixed direction', (t) => {
  const skill = install(t);
  const data = sample(skill);
  data.metric = 'completion_percent';
  assert.equal(compare(skill, data).decision, 'retire');
  assert.equal(compare(skill, { ...data, pairs: data.pairs.slice(0, 1) }).decision, 'retest');
  data.pairs[2].variant.value = 50;
  assert.equal(compare(skill, data).decision, 'hold');
  data.pairs[2].variant.value = 41;
  assert.equal(compare(skill, data).decision, 'hold');
});

test('inadequate exposure, uncertain matching and harm cannot recommend adoption', (t) => {
  const skill = install(t);
  for (const change of [
    { matched: false },
    { guardrailOK: null },
    { guardrailOK: false },
    { variant: { reach: 499, value: 20 } },
    { control: { reach: 0, value: 55 } },
    { variant: { reach: 600, value: null } },
    { control: null },
  ]) {
    const data = sample(skill);
    Object.assign(data.pairs[1], change);
    assert.equal(compare(skill, data).decision, 'hold');
  }
});

test('zeroes, fractional thresholds and repeated events have the correct units', (t) => {
  const skill = install(t);
  const data = sample(skill);
  data.minimumChange = 0.1;
  for (const pair of data.pairs) {
    pair.control.value = 0.2;
    pair.variant.value = 0.3;
  }
  data.pairs[0].control.value = 0;
  data.pairs[0].variant.value = 110;
  for (const metric of ['watch_seconds', 'saves_per_1000', 'shares_per_1000']) {
    const result = compare(skill, { ...data, metric });
    assert.equal(result.decision, 'prefer');
    assert.deepEqual(
      result.results.map((v) => v.improvement),
      [110, 0.1, 0.1],
    );
  }
});

test('close percentages at and just below the threshold stay distinct in both directions', (t) => {
  const skill = install(t);
  const data = sample(skill);
  data.minimumChange = 0.01;
  for (const pair of data.pairs) {
    pair.control.value = 99.9;
    pair.variant.value = 99.91;
  }
  const gain = compare(skill, { ...data, metric: 'completion_percent' });
  assert.equal(gain.decision, 'prefer');
  assert.equal(gain.results[0].improvement, 0.01);
  assert.equal(compare(skill, data).decision, 'retire');
  data.pairs[1].variant.value = 99.909999999999;
  assert.equal(compare(skill, data).decision, 'hold');
});

test('reject invalid metrics, values, thresholds and repeated topics without echoing inputs', (t) => {
  const skill = install(t);
  const data = sample(skill);
  const control = data.pairs[0];
  for (const invalid of [
    { minimumReach: 0 },
    { minimumChange: 0 },
    { pairs: [] },
    { metric: 'views' },
    { pairs: [control, { ...control, topic: ' A ' }] },
    { pairs: [{ ...control, variant: { reach: 600, value: 101 } }] },
    { pairs: [{ ...control, variant: { reach: 600, value: 'secret-value' } }] },
  ]) {
    const result = run(skill, { ...data, ...invalid });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /secret-value/);
  }
});
