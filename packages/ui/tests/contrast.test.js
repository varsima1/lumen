import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { blend, contrastRatio, parseHex } from '@lumen/shared-utils/contrast';

const css = fs.readFileSync(`${import.meta.dirname}/../../design-tokens/src/tokens.css`, 'utf8');
const block = (start) => css.slice(css.indexOf(start), css.indexOf('color-scheme', css.indexOf(start)));
const read = (text) =>
  Object.fromEntries(
    [...text.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6}|var\(--[\w-]+\))/gi)].map((m) => [m[1], m[2]]),
  );

const light = read(block(':root {'));
const fixed = read(css.slice(css.indexOf('@theme inline')));
const THEMES = { light, dark: { ...light, ...read(block('.dark {')) } };

/** Token to channels, following `var()` references. */
function color(theme, name) {
  const value = THEMES[theme][name] ?? fixed[`color-${name}`];
  const reference = /^var\(--(.+)\)$/.exec(value)?.[1];
  return reference ? color(theme, reference) : parseHex(value);
}

const SURFACES = ['background', 'card', 'popover', 'muted'];
const TEXT = [
  ...SURFACES.flatMap((surface) => [
    ['foreground', surface],
    ['muted-foreground', surface],
    ['brand-ink', surface],
    ['success', surface],
    ['warning', surface],
    ['danger', surface],
  ]),
  ['primary-foreground', 'brand'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['background', 'foreground'],
  ['night-muted', 'night'],
  ['night-muted', 'night-raised'],
  ['sidebar-foreground', 'sidebar'],
  ['sidebar-accent-foreground', 'sidebar-accent'],
];
/** Tinted labels and buttons: text token, share of the same colour in the background, surface. */
const TINTS = ['background', 'card', 'popover'].flatMap((surface) => [
  ['success', 0.12, surface],
  ['warning', 0.12, surface],
  ['danger', 0.1, surface],
  ['destructive', 0.14, surface],
]);
const OUTLINES = [
  ['input', 'background'],
  ['input', 'card'],
  ['input', 'popover'],
  ['ring', 'background'],
  ['ring', 'card'],
  ['brand-ink', 'background'],
  ['night-muted', 'night-raised'],
];

describe.each(['light', 'dark'])('%s theme contrast', (theme) => {
  it.each(TEXT)('%s on %s is readable text', (text, surface) => {
    expect(contrastRatio(color(theme, text), color(theme, surface))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(TINTS)('%s on its own %d tint over %s is readable text', (name, share, surface) => {
    const text = color(theme, name);
    expect(contrastRatio(text, blend(text, color(theme, surface), share))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(OUTLINES)('%s outline is visible on %s', (line, surface) => {
    expect(contrastRatio(color(theme, line), color(theme, surface))).toBeGreaterThanOrEqual(3);
  });
});
