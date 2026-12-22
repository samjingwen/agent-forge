// Compare pre-normalized, independently matched pairs. No network, file writes or publishing.
import { readFileSync } from 'node:fs';

const metrics = new Map([
  ['skip_percent', { direction: -1, unit: 'percentage points', max: 100 }],
  ['completion_percent', { direction: 1, unit: 'percentage points', max: 100 }],
  ['watch_seconds', { direction: 1, unit: 'seconds' }],
  ['shares_per_1000', { direction: 1, unit: 'per 1000 reached' }],
  ['saves_per_1000', { direction: 1, unit: 'per 1000 reached' }],
]);

function valid(condition) {
  if (!condition) throw new Error('Invalid comparison');
}

function usable(post, floor, max) {
  if ([post?.value, post?.reach].some((v) => v === null || v === undefined)) return false;
  valid(Number.isSafeInteger(post.reach) && post.reach >= 0);
  valid(Number.isFinite(post.value) && post.value >= 0 && post.value <= max);
  return post.reach >= floor;
}

function recommendation(results) {
  if (results.some((d) => d === 'hold')) return 'hold';
  const directions = new Set(results);
  if (directions.size !== 1 || directions.has('small')) return 'hold';
  if (results.length < 3) return 'retest';
  return results[0] === 'better' ? 'prefer' : 'retire';
}

// Align the decimal digits of the parsed inputs before subtracting. Rounding
// the difference after floating-point subtraction can lose a threshold hit.
function difference(control, variant, threshold, direction) {
  const parts = [control, variant, threshold].map((value) => {
    const [mantissa, power] = value.toExponential().split('e');
    const digits = mantissa.replace('.', '');
    return { units: BigInt(digits), exponent: Number(power) - (digits.length - 1) };
  });
  const scale = Math.min(...parts.map((p) => p.exponent));
  const [a, b, limit] = parts.map((p) => p.units * 10n ** BigInt(p.exponent - scale));
  const delta = direction === 1 ? b - a : a - b;
  const verdict = delta >= limit ? 'better' : delta <= -limit ? 'worse' : 'small';
  return { improvement: Number(`${delta}e${scale}`), verdict };
}

function compare({ metric, minimumReach, minimumChange, pairs }) {
  valid(metrics.has(metric));
  const { direction, unit, max = Infinity } = metrics.get(metric);
  valid(Number.isSafeInteger(minimumReach) && minimumReach > 0);
  valid(Number.isFinite(minimumChange) && minimumChange > 0 && minimumChange <= max);
  valid(Array.isArray(pairs) && pairs.length > 0);
  const seen = new Set();
  const results = pairs.map(({ topic, matched, guardrailOK, control, variant }) => {
    valid(typeof topic === 'string' && topic.trim().length > 0);
    const key = topic.trim().toLowerCase();
    valid(!seen.has(key));
    seen.add(key);
    const left = usable(control, minimumReach, max);
    const right = usable(variant, minimumReach, max);
    if (!left || !right) return { verdict: 'hold', reason: 'missing value or insufficient reach' };
    if (matched !== true || guardrailOK !== true) return { verdict: 'hold', reason: 'check matching and safeguards' };
    return difference(control.value, variant.value, minimumChange, direction);
  });
  return { metric, unit, decision: recommendation(results.map((r) => r.verdict)), results };
}

try {
  const report = compare(JSON.parse(readFileSync(0, 'utf8')));
  console.log(JSON.stringify(report, null, 2));
} catch {
  console.error('Invalid comparison. Check the metric, thresholds, distinct topics and numeric values in evidence.md.');
  process.exitCode = 1;
}
