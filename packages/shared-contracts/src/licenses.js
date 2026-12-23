/** Creative Commons licences written like "CC BY-SA 4.0". */
const CREATIVE_COMMONS = /^CC (BY(?:-(?:NC|ND|SA))*) (\d\.\d)$/i;
const PAGES = {
  'Unsplash License': 'https://unsplash.com/license',
  'Pexels License': 'https://www.pexels.com/license/',
  'Pixabay Content License': 'https://pixabay.com/service/license-summary/',
};

/** These licences allow the use of a picture only together with a visible credit. */
export const needsAttribution = (license) => CREATIVE_COMMONS.test(license ?? '');

/** Address of the licence text, or null for names without one, such as "Public domain". */
export function licenseUrl(license) {
  const [, terms, version] = CREATIVE_COMMONS.exec(license ?? '') ?? [];
  if (terms) return `https://creativecommons.org/licenses/${terms.toLowerCase()}/${version}/`;
  return Object.hasOwn(PAGES, license ?? '') ? PAGES[license] : null;
}
