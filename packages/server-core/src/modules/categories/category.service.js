import { cached } from '../../common/cache.js';
import { PUBLISHED } from '../../common/plugins.js';
import { MEDIA_SELECT } from '../media/media.model.js';
import { Category } from './category.model.js';

/** Published categories in display order. The taxonomy is small and read on every page. */
export const listPublicCategories = () =>
  cached('categories', 60_000, () =>
    Category.find(PUBLISHED)
      .select('-seo -createdAt -__v')
      .sort({ order: 1, _id: 1 })
      .populate('image', MEDIA_SELECT)
      .lean(),
  );

/** Ancestors from the root down to the category itself, as far as they are in `categories`. */
const chainOf = (category, categories) =>
  [...category.ancestors.map((id) => categories.find((item) => item._id.equals(id))), category].filter(
    Boolean,
  );

/** Own and inherited attribute definitions; a category can redefine an inherited key. */
export function attributeDefinitions(category, categories) {
  const byKey = new Map(
    chainOf(category, categories).flatMap(({ attributes }) =>
      attributes.map((attribute) => [attribute.key, attribute]),
    ),
  );
  return [...byKey.values()];
}

/** Attribute definitions of a category that is read from the database, published or not. */
export async function effectiveAttributes(categoryId) {
  const category = await Category.findById(categoryId).lean();
  if (!category) return [];
  return attributeDefinitions(category, await Category.find({ _id: { $in: category.ancestors } }).lean());
}

/** Ids of the category itself and everything below it. */
export async function subtreeIds(categoryId) {
  const children = await Category.find({ ancestors: categoryId, ...PUBLISHED }).distinct('_id');
  return [categoryId, ...children];
}

/** A category applies to a vehicle unless it, or an ancestor, is limited to other powertrains. */
export function appliesToPowertrain(category, categories, fuel) {
  if (!fuel) return true;
  return chainOf(category, categories).every(
    ({ powertrains }) => !powertrains?.length || powertrains.includes(fuel),
  );
}
