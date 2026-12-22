import { conflict } from '@lumen/server-core/common/errors';
import { LANGUAGES } from '@lumen/server-core/common/localized';
import { defineResource } from '../../common/resource.js';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { redirectSlugChange } from '../seo/redirects.js';
import {
  Banner,
  Faq,
  Location,
  Menu,
  Offer,
  Page,
  Post,
} from '@lumen/server-core/modules/content/content.models';
import { cleanSections } from './sections.js';

const image = { path: 'image', select: MEDIA_SELECT };
const content = (name, model, options = {}) =>
  defineResource({
    name,
    model,
    permission: 'content',
    search: LANGUAGES.map((lang) => `title.${lang}`),
    filters: ['status'],
    bulkFields: ['status'],
    sort: { order: 1, _id: -1 },
    ...options,
  });

export const postResource = content('posts', Post, {
  filters: ['status', 'kind'],
  sort: { publishedAt: -1 },
  populate: [image],
  afterSave: (doc, { previous }) => redirectSlugChange('blog', previous, doc),
});

export const faqResource = content('faqs', Faq, {
  search: LANGUAGES.map((lang) => `question.${lang}`),
});

export const offerResource = content('offers', Offer, {
  populate: [image, { path: 'products', select: 'name sku' }],
});
export const bannerResource = content('banners', Banner, {
  filters: ['status', 'placement'],
  populate: [image],
});
export const locationResource = content('locations', Location);

/** Section edits stay in `draftSections` until `publish: true` copies them to the live page. */
export const pageResource = content('pages', Page, {
  sort: { createdAt: 1 },
  readOnly: ['key', 'sections', 'publishedAt'],
  prepare({ publish, ...data }, { doc }) {
    if (data.draftSections) data.draftSections = cleanSections(data.draftSections);
    if (!publish) return data;
    return {
      ...data,
      status: 'published',
      publishedAt: new Date(),
      sections: data.draftSections ?? doc.toObject().draftSections,
    };
  },
  afterSave: (doc, { previous }) => (doc.key ? undefined : redirectSlugChange('pages', previous, doc)),
  beforeRemove(doc) {
    if (doc.key) throw conflict('system_record');
  },
});

export const menuResource = defineResource({
  name: 'menus',
  model: Menu,
  permission: 'content',
  noCreate: true,
  readOnly: ['key'],
  sort: { key: 1 },
  label: (doc) => doc.key,
  beforeRemove() {
    throw conflict('system_record');
  },
});
