/** Adds the delivered photographs to the media library and to records without a picture of their own. */
import { readFile } from 'node:fs/promises';
import { bySlug } from '@lumen/server-core/common/plugins';
import { isObjectId } from '@lumen/server-core/common/validators';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { Offer, Page, Post } from '@lumen/server-core/modules/content/content.models';
import { Media } from '@lumen/server-core/modules/media/media.model';
import { Service } from '@lumen/server-core/modules/services/service.model';
import { createMedia } from '../modules/media/media.service.js';
import {
  CATEGORY_PHOTOGRAPHS,
  HERO_PHOTOGRAPH,
  OFFER_PHOTOGRAPHS,
  PHOTOGRAPHS,
  POST_PHOTOGRAPHS,
  SERVICE_PHOTOGRAPHS,
} from './photography.js';
import { POSTS, PRODUCTS } from './sampleCatalog.js';

const FOLDER = 'photography';
/** File names of the drawings Phase 1 generated. A file replaced by staff has another name. */
const GENERATED = [...PRODUCTS.map(({ sku }) => sku.toLowerCase()), ...POSTS.map(({ slug }) => slug)].map(
  (name) => `${name}.png`,
);

/** Creates missing library entries and returns the media id of every photograph. */
async function registerPhotographs() {
  const ids = new Map();
  for (const [name, alt] of Object.entries(PHOTOGRAPHS)) {
    const originalname = `${name}.webp`;
    const existing = await Media.findOne({ folder: FOLDER, filename: originalname }).select('_id').lean();
    const media =
      existing ??
      (await createMedia(
        { buffer: await readFile(new URL(`./photos/${originalname}`, import.meta.url)), originalname },
        { alt, folder: FOLDER },
      ));
    ids.set(name, media._id);
  }
  return ids;
}

/** Nobody chose the picture: there is none, its file is gone, or it is a generated drawing. */
async function isReplaceable(id) {
  if (!isObjectId(String(id))) return true;
  const media = await Media.findById(id).select('filename folder isSample').lean();
  return !media || (media.isSample && media.folder === 'sample' && GENERATED.includes(media.filename));
}

async function attach(Model, filter, photograph) {
  const record = await Model.findOne(filter).select('image').lean();
  if (!record || !(await isReplaceable(record.image))) return;
  // Repeating the value read above keeps a picture that was chosen in the meantime.
  await Model.updateOne({ _id: record._id, image: record.image ?? null }, { image: photograph });
}

async function attachHero(photograph) {
  const page = await Page.findOne({ key: 'home' }).select('sections draftSections').lean();
  for (const field of ['sections', 'draftSections']) {
    const index = page?.[field]?.findIndex(({ type }) => type === 'hero') ?? -1;
    if (index < 0) continue;
    const { id, data } = page[field][index];
    if (!(await isReplaceable(data?.image))) continue;
    const path = `${field}.${index}`;
    await Page.updateOne(
      { _id: page._id, [`${path}.id`]: id, [`${path}.data.image`]: data?.image ?? null },
      // Section data stores ids as text.
      { $set: { [`${path}.data.image`]: String(photograph) } },
    );
  }
}

async function attachAll(Model, photographs, filterOf, ids) {
  for (const [key, name] of Object.entries(photographs)) await attach(Model, filterOf(key), ids.get(name));
}

/** Sample articles and offers, which are installed after the migrations. */
export async function attachSamplePhotographs(ids) {
  const media = ids ?? (await registerPhotographs());
  await attachAll(Post, POST_PHOTOGRAPHS, bySlug, media);
  await attachAll(Offer, OFFER_PHOTOGRAPHS, (title) => ({ isSample: true, 'title.en': title }), media);
}

/** Additive and repeatable: never deletes media and never replaces a picture somebody chose. */
export async function installPhotographs() {
  const ids = await registerPhotographs();
  await attachAll(Category, CATEGORY_PHOTOGRAPHS, bySlug, ids);
  await attachAll(Service, SERVICE_PHOTOGRAPHS, bySlug, ids);
  await attachSamplePhotographs(ids);
  await attachHero(ids.get(HERO_PHOTOGRAPH));
}
