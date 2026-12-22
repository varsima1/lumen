import { LANGUAGES } from '@lumen/server-core/common/localized';
import { PUBLISHED } from '@lumen/server-core/common/plugins';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Page, Post } from '@lumen/server-core/modules/content/content.models';
import { Media } from '@lumen/server-core/modules/media/media.model';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { Redirect } from '@lumen/server-core/modules/seo/redirect.model';

const SOURCES = {
  products: Product,
  categories: Category,
  brands: Brand,
  services: Service,
  posts: Post,
  pages: Page,
};
const blank = (path) => ({ $or: LANGUAGES.map((lang) => ({ [`${path}.${lang}`]: { $in: ['', null] } })) });

/** Coverage of hand-written metadata. Pages without it use generated titles and descriptions. */
export async function seoReport() {
  const sections = await Promise.all(
    Object.entries(SOURCES).map(async ([resource, model]) => {
      const [total, withoutTitle, withoutDescription, noindex] = await Promise.all([
        model.countDocuments(PUBLISHED),
        model.countDocuments({ ...PUBLISHED, ...blank('seo.title') }),
        model.countDocuments({ ...PUBLISHED, ...blank('seo.description') }),
        model.countDocuments({ ...PUBLISHED, 'seo.noindex': true }),
      ]);
      return { resource, total, withoutTitle, withoutDescription, noindex };
    }),
  );
  const [productsWithoutImage, imagesWithoutAlt, redirects] = await Promise.all([
    Product.countDocuments({ ...PUBLISHED, images: { $size: 0 } }),
    Media.countDocuments({ kind: 'image', ...blank('alt') }),
    Redirect.countDocuments(),
  ]);
  return { sections, productsWithoutImage, imagesWithoutAlt, redirects };
}
