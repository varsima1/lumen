/** Photographs that belong to the code of the site, with their authors (see docs/THIRD_PARTY_RESOURCES.md). */
import { PHOTOS } from '../../lib/photos.js';
import finderFront from '../vehicles/images/finder-front-1600.webp';
import finderFrontSmall from '../vehicles/images/finder-front-800.webp';

const FINDER_FRONT = {
  url: finderFront,
  width: 1600,
  height: 760,
  variants: [{ url: finderFrontSmall, width: 800 }],
};

/** `text` is the key below `credits.photo`. */
const unsplash = (text, media, author, id) => ({
  text,
  media,
  author,
  source: `https://unsplash.com/photos/${id}`,
  license: 'Unsplash License',
});

export const SHIPPED_PHOTOGRAPHS = [
  unsplash('taillight', PHOTOS['hero-taillight'], 'Nick ter Haar', 'AxhuvKKo4iU'),
  unsplash('finder', FINDER_FRONT, 'Tuna Ekici', '0xySZZ8OK1o'),
  unsplash('headlight', PHOTOS['hero-headlight'], 'David Popkov', 'VuYz3is9tPI'),
  unsplash('road', PHOTOS['kazbegi-road'], 'Hikersbay Hikersbay', 'Npq9aLfQAzQ'),
  unsplash('wheel', PHOTOS['wheel-nut'], 'Tekton', 'O_ufcLVTAYw'),
  unsplash('workshop', PHOTOS.workshop, 'Mustafa Sheikhmouss', 'kEOhAXRX4zg'),
  unsplash('wrenches', PHOTOS.wrenches, 'Dmitriy Demidov', 'YfDYyt-SX8U'),
];
