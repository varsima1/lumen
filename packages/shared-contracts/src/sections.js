/**
 * Page-builder blocks and their fields. The admin panel renders its forms from this definition, the
 * admin API keeps only these fields, and the public site renders the same types.
 */
const heading = { eyebrow: 'text', title: 'text', subtitle: 'longText' };
const button = { buttonLabel: 'text', buttonLink: 'link' };

export const SECTION_TYPES = {
  hero: {
    ...heading,
    ...button,
    secondaryLabel: 'text',
    secondaryLink: 'link',
    image: 'image',
    showFinder: 'boolean',
  },
  categories: { ...heading, limit: 'number' },
  featuredProducts: { ...heading, ...button, limit: 'number' },
  services: { ...heading, ...button, limit: 'number' },
  brands: { ...heading, limit: 'number' },
  offers: { ...heading, limit: 'number' },
  posts: { ...heading, ...button, limit: 'number' },
  faq: { ...heading, limit: 'number' },
  richText: { title: 'text', body: 'markdown' },
  imageText: { ...heading, body: 'markdown', ...button, image: 'image', imageRight: 'boolean' },
  features: { ...heading, items: { icon: 'icon', title: 'text', text: 'longText' } },
  callToAction: { title: 'text', subtitle: 'longText', ...button },
  contactDetails: { ...heading },
};

export const SECTION_LIMITS = { text: 300, longText: 1000, markdown: 60000, sections: 40, items: 24 };
