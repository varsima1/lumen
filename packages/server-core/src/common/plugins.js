import { LANGUAGES, pickText } from './localized.js';
import { slugify } from './text.js';

export function softDelete(schema) {
  schema.add({ deletedAt: { type: Date, default: null, index: true } });
}

/** Marks development records so they are never mistaken for production data. */
export function sampleFlag(schema) {
  schema.add({ isSample: { type: Boolean, default: false, index: true } });
}

export function publishable(schema) {
  schema.add({ status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true } });
}

/** The slug indexes are partial: without repeating their condition MongoDB would not use them. */
const slugIs = (slug) => ({ $eq: String(slug), $type: 'string' });

/** Adds a localized, per-language unique slug generated from `source` when left empty. */
export function localizedSlug(schema, { source = 'name' } = {}) {
  schema.add({ slug: Object.fromEntries(LANGUAGES.map((lang) => [lang, { type: String, trim: true }])) });
  for (const lang of LANGUAGES) {
    schema.index(
      { [`slug.${lang}`]: 1 },
      { unique: true, partialFilterExpression: { [`slug.${lang}`]: { $type: 'string' } } },
    );
  }

  schema.pre('validate', async function assignSlugs() {
    for (const lang of LANGUAGES) {
      const base = slugify(this.slug?.[lang] || pickText(this.get(source), lang)) || String(this._id);
      if (this.slug?.[lang] === base && !this.isNew) continue;
      let candidate = base;
      for (
        let n = 2;
        await this.constructor.exists({ [`slug.${lang}`]: slugIs(candidate), _id: { $ne: this._id } });
        n += 1
      ) {
        candidate = `${base}-${n}`;
      }
      this.set(`slug.${lang}`, candidate);
    }
  });
}

export const LIVE = { deletedAt: null };
export const PUBLISHED = { status: 'published', deletedAt: null };
export const bySlug = (slug) => ({ $or: LANGUAGES.map((lang) => ({ [`slug.${lang}`]: slugIs(slug) })) });
