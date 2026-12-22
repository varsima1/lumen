import { cached } from '@lumen/server-core/common/cache';
import { notFound } from '@lumen/server-core/common/errors';
import { paginated, parsePagination } from '@lumen/server-core/common/pagination';
import { bySlug, PUBLISHED } from '@lumen/server-core/common/plugins';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import {
  attributeDefinitions,
  listPublicCategories,
} from '@lumen/server-core/modules/categories/category.service';
import {
  Banner,
  Faq,
  Location,
  Menu,
  Offer,
  Page,
  Post,
  withinPeriod,
} from '@lumen/server-core/modules/content/content.models';
import { PagePreview } from '@lumen/server-core/modules/content/pagePreview.model';
import { resolveSections } from '@lumen/server-core/modules/content/pageSections';
import { sha256 } from '@lumen/server-core/modules/accounts/accounts';
import { MEDIA_SELECT } from '@lumen/server-core/modules/media/media.model';
import { CARD_FIELDS, Product } from '@lumen/server-core/modules/products/product.model';
import { visibleProducts } from '@lumen/server-core/modules/products/product.query';
import { toPublic } from '@lumen/server-core/modules/products/product.service';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { getPublicSettings, getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { overridesFor } from '@lumen/server-core/modules/translations/translation.service';

const TTL = 60_000;
const image = { path: 'image', select: MEDIA_SELECT };
const HIDDEN = '-__v -deletedAt -status -createdAt';

/** Everything the page shell needs, in one request. */
export async function bootstrap(lang) {
  const [settings, categories, menus, translations, locations] = await Promise.all([
    getPublicSettings(),
    listPublicCategories(),
    cached('menus', TTL, () => Menu.find().select('key title items').lean()),
    overridesFor(lang),
    listLocations(),
  ]);
  return {
    settings,
    categories,
    menus: Object.fromEntries(menus.map((menu) => [menu.key, menu])),
    translations,
    locations,
  };
}

export const listLocations = () =>
  cached('locations', TTL, () =>
    Location.find(PUBLISHED).select(HIDDEN).sort({ primary: -1, order: 1 }).lean(),
  );

export const listBrands = () =>
  cached('brands', TTL, async () => {
    const [brands, counts] = await Promise.all([
      Brand.find(PUBLISHED)
        .select('name slug logo country featured isSample')
        .sort({ order: 1, name: 1 })
        .populate('logo', MEDIA_SELECT)
        .lean(),
      Product.aggregate([{ $match: PUBLISHED }, { $group: { _id: '$brand', count: { $sum: 1 } } }]),
    ]);
    return brands.map((brand) => ({
      ...brand,
      productCount: counts.find(({ _id }) => _id.equals(brand._id))?.count ?? 0,
    }));
  });

async function findOne(Model, filter, populate = [], code = 'not_found') {
  const doc = await Model.findOne({ ...PUBLISHED, ...filter })
    .select(HIDDEN)
    .populate(populate)
    .lean();
  if (!doc) throw notFound(code);
  return doc;
}
export const getBrand = (slug) =>
  findOne(Brand, { slug: String(slug) }, [{ path: 'logo', select: MEDIA_SELECT }]);
export const getService = (slug) => findOne(Service, bySlug(slug), [image]);
export const getPost = (slug) =>
  findOne(Post, { ...bySlug(slug), publishedAt: { $lte: new Date() } }, [image]);

export const listServices = () =>
  cached('services', TTL, () =>
    Service.find(PUBLISHED).select(`${HIDDEN} -seo`).sort({ order: 1, _id: 1 }).populate(image).lean(),
  );
export const listFaqs = () =>
  cached('faqs', TTL, () => Faq.find(PUBLISHED).select(HIDDEN).sort({ order: 1, _id: 1 }).lean());

export async function listPosts(query) {
  const page = parsePagination(query, { defaultLimit: 9, maxLimit: 30 });
  const filter = {
    ...PUBLISHED,
    publishedAt: { $lte: new Date() },
    ...(['article', 'guide'].includes(query.kind) && { kind: query.kind }),
  };
  const [posts, total] = await Promise.all([
    Post.find(filter)
      .select('title slug excerpt image kind author publishedAt isSample')
      .sort({ publishedAt: -1 })
      .skip(page.skip)
      .limit(page.limit)
      .populate(image)
      .lean(),
    Post.countDocuments(filter),
  ]);
  return paginated(posts, total, page);
}

export async function listOffers() {
  const [settings, visible] = await Promise.all([getSettings(), visibleProducts()]);
  const offers = await Offer.find({ ...PUBLISHED, ...withinPeriod() })
    .select(HIDDEN)
    .sort({ order: 1, _id: -1 })
    .limit(50)
    .populate([
      image,
      {
        path: 'products',
        match: visible,
        select: CARD_FIELDS,
        options: { perDocumentLimit: 8 },
        populate: [
          { path: 'brand', select: 'name slug' },
          { path: 'images', select: MEDIA_SELECT },
        ],
      },
    ])
    .lean();
  return offers.map((offer) => ({
    ...offer,
    products: offer.products.map((product) => toPublic(product, settings)),
  }));
}

export const listBanners = (placement) =>
  Banner.find({ ...PUBLISHED, ...withinPeriod(), placement: String(placement ?? 'home') })
    .select(HIDDEN)
    .sort({ order: 1 })
    .limit(10)
    .populate(image)
    .lean();

/** Loads a published page by its key or slug. */
export async function getPage(ref) {
  const page = await Page.findOne({ ...PUBLISHED, $or: [{ key: String(ref) }, ...bySlug(ref).$or] })
    .select('key title slug sections seo publishedAt')
    .lean();
  if (!page) throw notFound('page_not_found');
  return { ...page, sections: await resolveSections(page.sections) };
}

/** The draft behind a preview token created by the admin API. */
export async function getPagePreview(ref, token) {
  const preview = await PagePreview.findOne({
    tokenHash: sha256(String(token)),
    expiresAt: { $gt: new Date() },
  }).lean();
  const page = preview?.page;
  if (!page || ![page.key, ...Object.values(page.slug ?? {})].includes(ref)) throw notFound('page_not_found');
  return page;
}

/** One category with the characteristics it inherits. */
export async function getCategory(slug) {
  const category = await findOne(Category, bySlug(slug), [image], 'category_not_found');
  return { ...category, attributes: attributeDefinitions(category, await listPublicCategories()) };
}
