// Builds the script that reads a token table on m3.material.io from inside a browser.
// The page functions below receive the page's document as an argument, so this file
// touches no browser global: it can be checked and tested in Node, and it never fetches.

const SKIPPED_TAGS = ['style', 'script', 'mat-icon'];

/** Every element under `root` that passes `test`, looking inside shadow roots as well. */
export function deepElements(root, test, found = []) {
  for (const element of root.querySelectorAll('*')) {
    if (test(element)) found.push(element);
    if (element.shadowRoot) deepElements(element.shadowRoot, test, found);
  }
  return found;
}

/** The visible text under `node`, one entry per text node, looking inside shadow roots. */
export function deepText(node, skipped, lines = []) {
  if (node.nodeType === 3) {
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    if (text !== '') lines.push(text);
    return lines;
  }
  if (node.nodeType !== 1 && node.nodeType !== 11) return lines;
  if (node.nodeType === 1 && skipped.includes(node.tagName.toLowerCase())) return lines;
  if (node.shadowRoot) deepText(node.shadowRoot, skipped, lines);
  for (const child of node.childNodes) deepText(child, skipped, lines);
  return lines;
}

/** Pairs each `md.` token name with the display name before it and the value after it. */
export function pairRows(lines) {
  const isToken = (line) => typeof line === 'string' && line.startsWith('md.');
  const looksLikeValue = (line) => /^(#[0-9A-Fa-f]{3,8}|-?\d+(\.\d+)?\s?[a-z%]*|Aa)$/.test(line);
  const rows = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!isToken(lines[index])) continue;
    const next = lines[index + 1];
    const followedByToken = isToken(lines[index + 2]);
    const isFont = /\.font(-family)?$/.test(lines[index]);
    const hasValue = typeof next === 'string' && !isToken(next) && !followedByToken && (looksLikeValue(next) || isFont);
    const before = lines[index - 1];
    rows.push({
      token: lines[index],
      name: typeof before === 'string' && !isToken(before) ? before : null,
      value: hasValue ? next : null,
    });
  }
  return rows;
}

/** Opens one token viewer on the page, picks a token set, expands it, and reads its rows. */
export async function readTokenViewer(doc, wanted, pause, helpers) {
  const { deepElements: elements, deepText: text, pairRows: pair, skipped } = helpers;
  const label = (element) => text(element, skipped).join(' ');
  const viewers = elements(doc, (element) => element.tagName.toLowerCase() === 'token-viewer');
  const result = { title: doc.title, viewers: viewers.length, sets: [], picked: null, rows: [] };
  const viewer = viewers[0];
  if (!viewer) return result;
  // The page fills a token viewer in only once it is on screen.
  viewer.scrollIntoView?.();
  await pause(800);
  const button = (name) =>
    elements(viewer, (element) => element.tagName === 'BUTTON' && element.getAttribute('aria-label') === name)[0];
  const selector = button('Token set selector');
  if (selector) {
    selector.click();
    await pause(900);
    const isOverlay = (element) => (element.getAttribute('class') ?? '').includes('cdk-overlay-container');
    const overlay = elements(doc, isOverlay)[0];
    const isOption = (element) =>
      element.tagName === 'BUTTON' || ['menuitem', 'option'].includes(element.getAttribute('role'));
    const options = overlay ? elements(overlay, isOption) : [];
    result.sets = options.map(label);
    const lower = wanted.toLowerCase();
    const pick =
      wanted === ''
        ? null
        : (options.find((option) => label(option).toLowerCase() === lower) ??
          options.find((option) => label(option).toLowerCase().includes(lower)));
    const isBackdrop = (element) => (element.getAttribute('class') ?? '').includes('cdk-overlay-backdrop');
    const target = pick ?? elements(doc, isBackdrop)[0];
    if (pick) result.picked = label(pick);
    if (target) {
      target.click();
      await pause(pick ? 1800 : 600);
    }
  }
  const expand = button('Expand all');
  if (expand) {
    expand.click();
    await pause(2500);
  }
  result.rows = pair(text(viewer, skipped));
  return result;
}

/**
 * The text of a script to evaluate inside a page of m3.material.io.
 * It returns JSON: the page title, the token sets on offer, the one picked, and the rows read.
 */
export function browserScript(wanted = '') {
  return [
    '(async () => {',
    String(deepElements),
    String(deepText),
    String(pairRows),
    String(readTokenViewer),
    `const helpers = { deepElements, deepText, pairRows, skipped: ${JSON.stringify(SKIPPED_TAGS)} };`,
    'const pause = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds));',
    `return JSON.stringify(await readTokenViewer(document, ${JSON.stringify(wanted)}, pause, helpers));`,
    '})()',
  ].join('\n');
}

export const skippedTags = SKIPPED_TAGS;
