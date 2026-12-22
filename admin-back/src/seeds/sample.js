/** Installs or removes clearly marked development data. */
import mongoose from 'mongoose';
import sharp from 'sharp';
import { bySlug } from '@lumen/server-core/common/plugins';
import { Brand } from '@lumen/server-core/modules/brands/brand.model';
import { Category } from '@lumen/server-core/modules/categories/category.model';
import { resolveVehiclePath } from '../modules/compatibility/compatibility.resource.js';
import { Compatibility } from '@lumen/server-core/modules/compatibility/compatibility.model';
import { Location, Offer, Post } from '@lumen/server-core/modules/content/content.models';
import { Media } from '@lumen/server-core/modules/media/media.model';
import { createMedia, removeFiles } from '../modules/media/media.service.js';
import { Product } from '@lumen/server-core/modules/products/product.model';
import { indexProduct } from '../modules/search/indexer.js';
import { Setting } from '@lumen/server-core/modules/settings/setting.model';
import {
  Engine,
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
  VehicleSpecification,
} from '@lumen/server-core/modules/vehicles/vehicle.models';
import { ARTWORK } from './artwork.js';
import { attachSamplePhotographs } from './installPhotographs.js';
import {
  BRANDS,
  COMPATIBILITY,
  LOCATION,
  OFFERS,
  POSTS,
  PRODUCTS,
  SPECIFICATIONS,
  VEHICLES,
} from './sampleCatalog.js';

const sample = { isSample: true, status: 'published' };
/** Uploads accept raster images only, so the drawings are rasterised first. */
async function picture(svg, name, alt) {
  const buffer = await sharp(svg).png().toBuffer();
  return createMedia({ buffer, originalname: `${name}.png` }, { alt, folder: 'sample', isSample: true });
}

async function installProducts() {
  const brands = new Map();
  for (const brand of BRANDS) brands.set(brand.name, await Brand.create({ ...brand, ...sample }));
  const products = new Map();
  for (const { brand, category, art, salePrice, ...data } of PRODUCTS) {
    const [kind, options] = art;
    const image = await picture(ARTWORK[kind](options), data.sku.toLowerCase(), data.name);
    const doc = new Product({
      ...data,
      ...sample,
      images: [image._id],
      brand: brands.get(brand)._id,
      category: (await Category.findOne(bySlug(category)))._id,
      salePriceTetri: salePrice ? salePrice * 100 : undefined,
    });
    await indexProduct(doc);
    products.set(data.sku, await doc.save());
  }
  const link = (sku, field, ...targets) =>
    Product.updateOne({ sku }, { [field]: targets.map((target) => products.get(target)._id) });
  await link('OIL-5W30', 'relatedProducts', 'FLT-409', 'AER-210', 'CLT-G12');
  await link('OIL-5W30', 'alternatives', 'OIL-0W30', 'NDV-5W40');
  await link('BRK-882', 'relatedProducts', 'BRK-540', 'BRF-DOT4');
  return products;
}

async function installVehicles() {
  const engines = new Map();
  for (const { make: name, aliases, models } of VEHICLES) {
    const make = await VehicleMake.create({ name, aliases, isSample: true });
    for (const { generations, ...modelData } of models) {
      const model = await VehicleModel.create({ ...modelData, make: make._id, isSample: true });
      for (const { engines: list, ...generationData } of generations) {
        const generation = await VehicleGeneration.create({
          ...generationData,
          model: model._id,
          isSample: true,
        });
        engines.set(generation.name, {
          generation,
          list: await Engine.create(
            list.map((engine) => ({ ...engine, generation: generation._id, isSample: true })),
          ),
        });
      }
    }
  }
  return engines;
}

async function installEvidence(products, vehicles) {
  const verifiedAt = new Date('2026-01-01');
  const engineOf = (generation, name) => vehicles.get(generation).list.find((engine) => engine.name === name);
  for (const [sku, generation, engineName, status, extra] of COMPATIBILITY) {
    const engine = engineName ? engineOf(generation, engineName)._id : null;
    const path = await resolveVehiclePath({ generation: vehicles.get(generation).generation._id, engine });
    await Compatibility.create({
      ...path,
      ...extra,
      product: products.get(sku)._id,
      allEngines: !engine,
      status,
      isSample: true,
      sourceType: 'sample',
      sourceReference: 'SAMPLE DATA: not a real verification',
      verifiedAt,
      adminNotes: 'Development sample. Replace with a real source.',
    });
  }
  await VehicleSpecification.create(
    SPECIFICATIONS.map(({ generation, engine, ...data }) => ({
      ...data,
      engine: engineOf(generation, engine)._id,
      source: 'SAMPLE DATA',
      isSample: true,
    })),
  );
}

async function installContent(products) {
  for (const [index, { slug, ...post }] of POSTS.entries())
    await Post.create({
      ...post,
      ...sample,
      slug: { ka: slug, en: slug, ru: slug },
      publishedAt: new Date(Date.now() - (index + 1) * 86_400_000),
    });
  for (const { skus, ...offer } of OFFERS)
    await Offer.create({ ...offer, ...sample, products: skus.map((sku) => products.get(sku)._id) });
  await attachSamplePhotographs();
  await Location.create({ ...LOCATION, ...sample });
  const setting = await Setting.findById('site');
  if (!setting.contact.phone) {
    setting.contact = { phone: LOCATION.phone, email: LOCATION.email, isSample: true };
    await setting.save();
  }
}

/** Adds the records in dependency order. The caller announces the change. */
export async function installSampleData() {
  if (await Product.exists({ isSample: true })) return false;
  const products = await installProducts();
  await installEvidence(products, await installVehicles());
  await installContent(products);
  return true;
}

/** Removes sample records only; anything created by administrators is untouched. */
export async function removeSampleData() {
  for await (const media of Media.find({ isSample: true }).cursor()) await removeFiles(media);
  let removed = 0;
  for (const model of Object.values(mongoose.models)) {
    if (!model.schema.path('isSample')) continue;
    removed += (await model.deleteMany({ isSample: true })).deletedCount;
  }
  const setting = await Setting.findById('site');
  if (setting?.contact.isSample) {
    setting.contact = {};
    await setting.save();
  }
  return removed;
}
