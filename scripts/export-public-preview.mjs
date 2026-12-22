// Run locally to refresh the frontend preview. Never run this during a Vercel build.
// Only published, public service responses are exported; no accounts, sessions or drafts.
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const sourceRoot = process.env.PREVIEW_SOURCE_ROOT || (existsSync(path.join(root, 'server/src')) ? root : path.resolve(root, '..'));
const load = (file) => import(pathToFileURL(path.join(sourceRoot, file)).href);
await load('server/src/config/role.js');
const [{ connectDatabase, disconnectDatabase }, { PUBLISHED }, { Page }, { listProducts, getProduct },
  { VehicleMake, VehicleModel, VehicleGeneration, Engine }, content] = await Promise.all([
  load('packages/server-core/src/config/database.js'), load('packages/server-core/src/common/plugins.js'),
  load('packages/server-core/src/modules/content/content.models.js'), load('packages/server-core/src/modules/products/product.service.js'),
  load('packages/server-core/src/modules/vehicles/vehicle.models.js'), load('server/src/modules/public/content.service.js'),
]);
const snapshot = { bootstraps: {}, records: {}, products: [], vehicles: {} };
const saveRecord = (kind, record, aliases = []) => {
  for (const key of [record._id, ...Object.values(typeof record.slug === 'object' ? record.slug : { slug: record.slug }), ...aliases]) {
    if (key) snapshot.records[`/${kind}/${key}`] = record;
  }
};
await connectDatabase(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lumen_automotive');
try {
  for (const lang of ['ka', 'en', 'ru']) snapshot.bootstraps[lang] = await content.bootstrap(lang);
  const pages = await Page.find(PUBLISHED).select('key').lean();
  for (const page of pages) saveRecord('pages', await content.getPage(page.key), [page.key]);
  snapshot.brands = await content.listBrands();
  snapshot.services = await content.listServices();
  snapshot.faqs = await content.listFaqs();
  snapshot.offers = await content.listOffers();
  snapshot.banners = {};
  for (const placement of ['home', 'catalog', 'product', 'footer']) snapshot.banners[placement] = await content.listBanners(placement);
  for (const category of snapshot.bootstraps.ka.categories) {
    const slug = Object.values(category.slug).find(Boolean);
    saveRecord('categories', await content.getCategory(slug));
  }
  for (const brand of snapshot.brands) saveRecord('brands', await content.getBrand(brand.slug));
  for (const service of snapshot.services) saveRecord('services', await content.getService(Object.values(service.slug).find(Boolean)));
  snapshot.posts = [];
  for (let page = 1; ; page++) {
    const result = await content.listPosts({ page, limit: 30 });
    for (const post of result.data) {
      snapshot.posts.push(post);
      saveRecord('posts', await content.getPost(Object.values(post.slug).find(Boolean)));
    }
    if (page >= result.meta.pages) break;
  }
  for (let page = 1; ; page++) {
    const result = await listProducts({ page, limit: 100 });
    for (const card of result.data) {
      snapshot.products.push(card);
      saveRecord('products', await getProduct(Object.values(card.slug).find(Boolean), {}));
    }
    if (page >= result.meta.pages) break;
  }
  for (const [key, Model] of Object.entries({ makes: VehicleMake, models: VehicleModel, generations: VehicleGeneration, engines: Engine })) {
    snapshot.vehicles[key] = await Model.find({ deletedAt: null })
      .select('name code make model generation yearFrom yearTo fuel displacementCc powerKw transmissions drivetrains isSample').lean();
  }
} finally {
  await disconnectDatabase();
}

// Carry along only media actually referenced by public responses.
const uploads = path.resolve(process.env.PREVIEW_UPLOAD_DIR || path.join(root, '../server/uploads'));
const media = new Set();
const visit = (value) => {
  if (typeof value === 'string' && value.startsWith('/uploads/')) media.add(value);
  else if (value && typeof value === 'object') Object.values(value).forEach(visit);
};
const publicData = JSON.parse(JSON.stringify(snapshot));
visit(publicData);
for (const url of media) {
  const relative = url.slice('/uploads/'.length);
  const source = path.resolve(uploads, relative);
  if (!source.startsWith(uploads + path.sep)) throw new Error('Invalid media path');
  const target = path.join(root, 'public/preview-media', relative);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(source, target);
}
const json = JSON.stringify(publicData, (_key, value) =>
  typeof value === 'string' && value.startsWith('/uploads/') ? value.replace('/uploads/', '/preview-media/') : value);
await mkdir(path.join(root, 'src/preview'), { recursive: true });
await writeFile(path.join(root, 'src/preview/public-content.json'), json + '\n');
console.log(`Exported published content: ${pagesCount(snapshot)} pages, ${snapshot.products.length} products, ${media.size} media files`);
function pagesCount(data) {
  return new Set(Object.entries(data.records).filter(([key]) => key.startsWith('/pages/')).map(([, value]) => String(value._id))).size;
}
