import { LANGUAGES, pickText } from '@lumen/server-core/common/localized';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Banner, Faq, Offer, Page, Post } from '@lumen/server-core/modules/content/content.models';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';

/** Localized fields that visitors see, per administrative resource. */
const SOURCES = [
  { resource: 'products', model: Product, fields: ['name', 'shortDescription', 'description'] },
  { resource: 'categories', model: Category, fields: ['name', 'description'] },
  { resource: 'brands', model: Brand, fields: ['description'], label: 'name' },
  { resource: 'services', model: Service, fields: ['name', 'summary', 'description'] },
  { resource: 'posts', model: Post, fields: ['title', 'excerpt', 'body'] },
  { resource: 'faqs', model: Faq, fields: ['question', 'answer'] },
  { resource: 'offers', model: Offer, fields: ['title', 'description'] },
  { resource: 'banners', model: Banner, fields: ['title', 'text'] },
  { resource: 'pages', model: Page, fields: ['title'] },
];

/** A field is missing when some language is filled in and an active one is not. */
const missingIn = (field, languages) => ({
  $and: [
    { $or: LANGUAGES.map((lang) => ({ [`${field}.${lang}`]: { $nin: ['', null] } })) },
    { $or: languages.map((lang) => ({ [`${field}.${lang}`]: { $in: ['', null] } })) },
  ],
});

export async function missingContent({ limit = 20 } = {}) {
  const { activeLanguages } = await getSettings();
  const groups = await Promise.all(
    SOURCES.map(async ({ resource, model, fields, label = fields[0] }) => {
      const filter = { deletedAt: null, $or: fields.map((field) => missingIn(field, activeLanguages)) };
      const [total, docs] = await Promise.all([
        model.countDocuments(filter),
        limit
          ? model
              .find(filter)
              .select([...fields, label].join(' '))
              .limit(limit)
              .lean()
          : [],
      ]);
      const items = docs.map((doc) => ({
        id: doc._id,
        label: typeof doc[label] === 'string' ? doc[label] : pickText(doc[label]),
        missing: fields.flatMap((field) =>
          pickText(doc[field])
            ? activeLanguages.filter((lang) => !doc[field]?.[lang]).map((lang) => ({ field, lang }))
            : [],
        ),
      }));
      return { resource, total, items };
    }),
  );
  return {
    total: groups.reduce((sum, { total }) => sum + total, 0),
    groups: groups.filter(({ total }) => total),
  };
}
