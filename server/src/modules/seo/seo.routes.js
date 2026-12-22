/** robots.txt, sitemaps and database-driven redirects. */
import { Router } from 'express';
import { notFound } from '@lumen/server-core/common/errors';
import { PUBLISHED } from '@lumen/server-core/common/plugins';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Page, Post } from '@lumen/server-core/modules/content/content.models';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { visibleProducts } from '@lumen/server-core/modules/products/product.query';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import { Redirect } from '@lumen/server-core/modules/seo/redirect.model';
import { env } from '../../config/env.js';

const PER_FILE = 5000;
const SECTIONS = {
  products: { model: Product, path: 'products', filter: visibleProducts },
  categories: { model: Category, path: 'categories' },
  brands: { model: Brand, path: 'brands' },
  services: { model: Service, path: 'services' },
  posts: { model: Post, path: 'blog', filter: () => ({ publishedAt: { $lte: new Date() } }) },
  pages: { model: Page, path: 'pages', filter: () => ({ key: null }) },
};
/** Records of a section that search engines may list. */
const indexable = async ({ filter }) => ({
  ...PUBLISHED,
  'seo.noindex': { $ne: true },
  ...(await filter?.()),
});

const STATIC_PATHS = [
  '',
  '/products',
  '/finder',
  '/services',
  '/booking',
  '/brands',
  '/offers',
  '/blog',
  '/faq',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
];

const escapeXml = (value) =>
  value.replace(
    /[<>&'"]/g,
    (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char],
  );
const sendXml = (res, body) =>
  res
    .type('application/xml')
    .set('Cache-Control', 'public, max-age=300')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`);

/** One <url> per language, each listing every language as an hreflang alternate. */
function urlEntries(pathFor, { activeLanguages, defaultLanguage }, updatedAt) {
  const href = (lang) => escapeXml(`${env.PUBLIC_SITE_URL}/${lang}${pathFor(lang)}`);
  const link = (code, lang) => `<xhtml:link rel="alternate" hreflang="${code}" href="${href(lang)}"/>`;
  const alternates =
    activeLanguages.map((lang) => link(lang, lang)).join('') + link('x-default', defaultLanguage);
  const modified = updatedAt ? `<lastmod>${updatedAt.toISOString()}</lastmod>` : '';
  return activeLanguages
    .map((lang) => `<url><loc>${href(lang)}</loc>${modified}${alternates}</url>`)
    .join('');
}
const urlset = (entries) =>
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>`;

export const seoRouter = Router();

seoRouter.get('/robots.txt', async (_req, res) => {
  const { seo } = await getSettings();
  const rules = seo.allowIndexing
    ? ['Disallow: /api/', 'Disallow: /*/search', 'Disallow: /*/account', 'Disallow: /*?*preview=']
    : ['Disallow: /'];
  res
    .type('text/plain')
    .send(['User-agent: *', ...rules, '', `Sitemap: ${env.PUBLIC_SITE_URL}/sitemap.xml`, ''].join('\n'));
});

seoRouter.get('/sitemap.xml', async (_req, res) => {
  const files = await Promise.all(
    Object.entries(SECTIONS).map(async ([name, section]) => {
      const total = await section.model.countDocuments(await indexable(section));
      return Array.from({ length: Math.ceil(total / PER_FILE) }, (_, index) => `${name}-${index + 1}`);
    }),
  );
  const entries = ['static-1', ...files.flat()].map(
    (file) => `<sitemap><loc>${escapeXml(`${env.PUBLIC_SITE_URL}/sitemaps/${file}.xml`)}</loc></sitemap>`,
  );
  sendXml(
    res,
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('')}</sitemapindex>`,
  );
});

seoRouter.get('/sitemaps/:file', async (req, res) => {
  const [, name, page] = /^([a-z]+)-([1-9]\d{0,3})\.xml$/.exec(req.params.file) ?? [];
  const settings = await getSettings();
  if (name === 'static')
    return sendXml(res, urlset(STATIC_PATHS.map((path) => urlEntries(() => path, settings)).join('')));
  const section = Object.hasOwn(SECTIONS, name ?? '') ? SECTIONS[name] : null;
  if (!section) throw notFound();
  const docs = await section.model
    .find(await indexable(section))
    .select('slug updatedAt')
    .sort({ _id: 1 })
    .skip((page - 1) * PER_FILE)
    .limit(PER_FILE)
    .lean();
  const entries = docs.map(({ slug, updatedAt }) =>
    urlEntries(
      (lang) => `/${section.path}/${typeof slug === 'string' ? slug : slug[lang]}`,
      settings,
      updatedAt,
    ),
  );
  return sendXml(res, urlset(entries.join('')));
});

export async function applyRedirects(req, res, next) {
  if (req.method !== 'GET') return next();
  let path = req.path;
  try {
    path = decodeURI(path);
  } catch {
    return next();
  }
  const redirect = await Redirect.findOne({ from: path }).lean();
  if (!redirect) return next();
  const [, query] = /^[^?]*(\?.*)$/.exec(req.originalUrl) ?? [];
  return res.redirect(redirect.permanent ? 301 : 302, encodeURI(redirect.to) + (query ?? ''));
}
