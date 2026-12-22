import { BANNER_PLACEMENTS, MENU_KEYS, POST_KINDS } from '@lumen/shared-contracts/enums';
import { Schema } from 'mongoose';
import { defineModel } from '../../common/model.js';
import { localized, localizedText, seoFields } from '../../common/localized.js';
import { localizedSlug, publishable, sampleFlag, softDelete } from '../../common/plugins.js';
import { linkField } from '../../common/validators.js';
import { mediaRef } from '../media/media.model.js';

const { ObjectId } = Schema.Types;
const order = { type: Number, default: 0 };

/** Blog posts, FAQs, offers, banners, pages and locations share publishing behaviour. */
function contentModel(name, publicView, definition, { slug = false } = {}) {
  const schema = new Schema(definition, { timestamps: true });
  if (slug) schema.plugin(localizedSlug, { source: 'title' });
  schema.plugin(softDelete);
  schema.plugin(publishable);
  schema.plugin(sampleFlag);
  return defineModel(name, schema, { publicView });
}

export const Post = contentModel(
  'Post',
  'public_posts',
  {
    title: localized({ required: true }),
    excerpt: localized({ maxlength: 600 }),
    body: localizedText(),
    image: mediaRef,
    kind: { type: String, enum: POST_KINDS, default: 'article' },
    author: { type: String, trim: true, maxlength: 120, default: 'Lumen Automotive' },
    publishedAt: { type: Date, default: Date.now, index: true },
    seo: seoFields(),
  },
  { slug: true },
);

export const Faq = contentModel('Faq', 'public_faqs', {
  question: localized({ required: true }),
  answer: localizedText({ required: true }),
  topic: localized({ maxlength: 80 }),
  order,
});

const activePeriod = { startsAt: { type: Date, default: null }, endsAt: { type: Date, default: null } };
/** Filter for records inside their optional display period. */
export const withinPeriod = (now = new Date()) => ({
  $and: [
    { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
    { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
  ],
});

export const Offer = contentModel('Offer', 'public_offers', {
  title: localized({ required: true }),
  description: localizedText(),
  badge: localized({ maxlength: 40 }),
  image: mediaRef,
  link: { ...linkField },
  products: [{ type: ObjectId, ref: 'Product' }],
  order,
  ...activePeriod,
});

export const Banner = contentModel('Banner', 'public_banners', {
  title: localized({ required: true }),
  text: localized({ maxlength: 400 }),
  image: mediaRef,
  buttonLabel: localized({ maxlength: 60 }),
  link: { ...linkField },
  placement: { type: String, enum: BANNER_PLACEMENTS, default: 'home' },
  order,
  ...activePeriod,
});

const section = new Schema(
  { id: String, type: String, visible: Boolean, data: Schema.Types.Mixed },
  { _id: false, minimize: false },
);
export const Page = contentModel(
  'Page',
  'public_pages',
  {
    /** Built-in pages (home, about, ...) have a key and cannot be removed. */
    key: {
      type: String,
      trim: true,
      maxlength: 40,
      default: undefined,
      index: { unique: true, sparse: true },
    },
    title: localized({ required: true }),
    sections: [section],
    draftSections: [section],
    publishedAt: Date,
    seo: seoFields(),
  },
  { slug: true },
);

export const Location = contentModel('Location', 'public_locations', {
  title: localized({ required: true }),
  address: localized({ required: true }),
  phone: { type: String, trim: true, maxlength: 40, default: '' },
  email: { type: String, trim: true, maxlength: 160, default: '' },
  latitude: { type: Number, min: -90, max: 90, default: null },
  longitude: { type: Number, min: -180, max: 180, default: null },
  mapUrl: { ...linkField },
  primary: { type: Boolean, default: false },
  order,
});

const menuItem = (children) => ({
  _id: false,
  label: localized({ required: true }),
  link: { ...linkField, required: true },
  visible: { type: Boolean, default: true },
  ...(children && { children }),
});
export const Menu = defineModel(
  'Menu',
  new Schema(
    {
      key: { type: String, required: true, unique: true, enum: MENU_KEYS },
      title: localized(),
      items: [menuItem([menuItem()])],
    },
    { timestamps: true },
  ),
  { publicView: 'public_menus' },
);
