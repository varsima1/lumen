/** Photographs shipped with the site, in the shape of a media record. Managed pictures always win over them. */
const SIZES = {
  'hero-taillight': [2000, 1333],
  'hero-headlight': [2000, 1123],
  'kazbegi-road': [2000, 1333],
  'wheel-nut': [2000, 1333],
  workshop: [1716, 1376],
  wrenches: [2000, 1333],
};
const VARIANTS = [640, 1024, 1600];

const url = (name, width) => `/photos/${name}-${width}.webp`;

export const PHOTOS = Object.fromEntries(
  Object.entries(SIZES).map(([name, [width, height]]) => [
    name,
    {
      url: url(name, width),
      width,
      height,
      alt: '',
      variants: VARIANTS.map((variant) => ({ width: variant, url: url(name, variant) })),
    },
  ]),
);

/** Own picture of a category, otherwise the nearest ancestor's, otherwise a neutral one. */
export function categoryPhoto(category, categories) {
  for (let current = category; current;) {
    if (current.image) return current.image;
    const { parent } = current;
    current = categories.find(({ _id }) => _id === parent);
  }
  return PHOTOS.wrenches;
}
