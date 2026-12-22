import { LANGUAGES } from '@lumen/server-core/common/localized';
import { normalizeCode, tokenize, transliterate } from '@lumen/server-core/common/text';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { attributeDefinitions } from '@lumen/server-core/modules/categories/category.service';
import { Product } from '@lumen/server-core/modules/products/product.model';

const texts = (value) => LANGUAGES.map((lang) => value?.[lang]).filter(Boolean);
const withLatin = (tokens) => tokens.flatMap((token) => [token, transliterate(token)]);

async function loadBrand(id) {
  return Brand.findById(id).select('name').lean();
}
/** The category with its ancestors, whose names and attribute definitions also apply. */
async function loadSection(id) {
  const category = await Category.findById(id).select('name ancestors attributes').lean();
  if (!category) return { names: [], definitions: [] };
  const ancestors = await Category.find({ _id: { $in: category.ancestors } })
    .select('name attributes')
    .lean();
  return {
    names: [category, ...ancestors].flatMap(({ name }) => texts(name)),
    definitions: attributeDefinitions(category, ancestors),
  };
}

/** Stored attribute values with their translated labels, e.g. "full_synthetic" and "Синтетическое". */
function attributeTexts({ key, value }, definitions) {
  if (typeof value === 'boolean') return [];
  const options = definitions.find((definition) => definition.key === key)?.options ?? [];
  return [value].flat().flatMap((item) => {
    const option = options.find((candidate) => candidate.value === item);
    return [String(item), ...texts(option?.label)];
  });
}

function fillSearchFields(product, brand, { names, definitions }) {
  const phrases = [
    ...texts(product.name),
    brand?.name,
    ...names,
    ...product.attributes.flatMap((attribute) => attributeTexts(attribute, definitions)),
    ...product.approvals.map(({ standard }) => standard),
    ...product.specifications.flatMap(({ label, value }) => [...texts(label), ...texts(value)]),
    product.packageSize,
    ...product.variants.flatMap((variant) => [...texts(variant.name), variant.packageSize]),
  ].filter(Boolean);
  const codes = [
    product.sku,
    product.barcode,
    ...product.oemNumbers,
    ...product.alternativeNumbers,
    ...product.variants.flatMap(({ sku, barcode }) => [sku, barcode]),
  ]
    .map(normalizeCode)
    .filter(Boolean);
  product.set('search', {
    tokens: [...new Set(phrases.flatMap((phrase) => withLatin(tokenize(phrase))))],
    codes: [...new Set(codes)],
  });
}

/** Fills the denormalised search fields of a product document (does not save it). */
export async function indexProduct(product) {
  const [brand, section] = await Promise.all([loadBrand(product.brand), loadSection(product.category)]);
  fillSearchFields(product, brand, section);
}

/** Loads every id once. */
function remember(load) {
  const loaded = new Map();
  return (id) => {
    const key = String(id);
    if (!loaded.has(key)) loaded.set(key, load(id));
    return loaded.get(key);
  };
}

/** Re-indexes the products matching `filter` in batches (after a brand or category change). */
export async function reindexProducts(filter = {}) {
  const [brandOf, sectionOf] = [remember(loadBrand), remember(loadSection)];
  const cursor = Product.find(filter).select('+search.tokens +search.codes').cursor({ batchSize: 100 });
  let changes = [];
  const flush = async () => {
    if (changes.length) await Product.bulkWrite(changes, { ordered: false, timestamps: false });
    changes = [];
  };
  for await (const product of cursor) {
    fillSearchFields(product, await brandOf(product.brand), await sectionOf(product.category));
    const { tokens, codes } = product.search;
    changes.push({
      updateOne: { filter: { _id: product._id }, update: { $set: { search: { tokens, codes } } } },
    });
    if (changes.length === 100) await flush();
  }
  await flush();
}
