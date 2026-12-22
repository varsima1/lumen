/**
 * Writes the static brand files (SVG logos, favicon, touch icon, social card) from brandPaths.js.
 * Usage: node client/scripts/build-brand.mjs
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { BRAND_PATHS as P } from '../src/components/common/brandPaths.js';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const RED = '#F9333B';

const lockup = (ink) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="150 160 900 890"><path fill="${RED}" d="${P.markRed}"/><path fill="${ink}" d="${P.markInk}${P.letterLStem}${P.letterLFoot}"/><path fill="${RED}" d="${P.letterLRed}"/><path fill="none" stroke="${ink}" stroke-width="37" d="${P.strokes.join('')}"/></svg>`;
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#141416"/><g transform="translate(-19.6 -9.7) scale(.0862)"><path fill="${RED}" d="${P.markRed}"/><path fill="#fff" d="${P.markInk}"/></g></svg>`;

await writeFile(`${publicDir}brand/logo-light.svg`, lockup('#1A1A1A'));
await writeFile(`${publicDir}brand/logo-dark.svg`, lockup('#FFFFFF'));
await writeFile(`${publicDir}favicon.svg`, icon);
await sharp(Buffer.from(icon), { density: 400 }).resize(180).png().toFile(`${publicDir}apple-touch-icon.png`);

const cardLogo = await sharp(Buffer.from(lockup('#FFFFFF')), { density: 200 })
  .resize(460)
  .png()
  .toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#141416' } })
  .composite([{ input: cardLogo }])
  .png()
  .toFile(`${publicDir}brand/social-card.png`);
