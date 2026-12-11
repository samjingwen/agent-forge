// Measures the contrast between two colors as WCAG 2.2 defines it, and finds the nearest
// lightness of a color that reaches a floor. It reads no token file.
// The formulas are those of W3C technique G18, as published on 6 September 2026.

const LIGHTNESS_STEPS = 1000;

/** Reads `RRGGBB` or `RGB`, with or without a leading `#`, into three 8-bit channels. */
export function parseColor(text) {
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())?.[1];
  if (!hex) throw new Error(`cannot read the color ${text}: write it as RRGGBB`);
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16));
}

export function formatColor(channels) {
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Relative luminance: 0 for black, 1 for white. */
export function luminance(channels) {
  const [red, green, blue] = channels.map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Contrast ratio: 1 for two equal colors, 21 for black and white. */
export function contrast(first, second) {
  const [darker, lighter] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

function toHSL(channels) {
  const [red, green, blue] = channels.map((channel) => channel / 255);
  const high = Math.max(red, green, blue);
  const low = Math.min(red, green, blue);
  const lightness = (high + low) / 2;
  const spread = high - low;
  if (spread === 0) return { hue: 0, saturation: 0, lightness };
  let sector = (red - green) / spread + 4;
  if (high === red) sector = ((green - blue) / spread) % 6;
  else if (high === green) sector = (blue - red) / spread + 2;
  return { hue: (sector * 60 + 360) % 360, saturation: spread / (1 - Math.abs(2 * lightness - 1)), lightness };
}

function fromHSL({ hue, saturation, lightness }) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const middle = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const sectors = [
    [chroma, middle, 0],
    [middle, chroma, 0],
    [0, chroma, middle],
    [0, middle, chroma],
    [middle, 0, chroma],
    [chroma, 0, middle],
  ];
  const base = lightness - chroma / 2;
  return sectors[Math.floor(hue / 60) % 6].map((channel) => Math.round((channel + base) * 255));
}

/**
 * The color nearest in lightness to `content` that reaches `floor` against `background`,
 * with the hue and saturation of `content`. It is `content` itself when that already passes,
 * and null when no lightness of that hue reaches the floor.
 */
export function nearestPassing(content, background, floor) {
  const start = toHSL(content);
  // When a step in each direction passes, keep the content on the side of the background it is on.
  const directions = luminance(content) <= luminance(background) ? [-1, 1] : [1, -1];
  for (let step = 0; step <= LIGHTNESS_STEPS; step += 1) {
    for (const direction of directions) {
      const lightness = Math.min(1, Math.max(0, start.lightness + (direction * step) / LIGHTNESS_STEPS));
      const color = step === 0 ? content : fromHSL({ ...start, lightness });
      if (contrast(color, background) >= floor) return color;
    }
  }
  return null;
}
