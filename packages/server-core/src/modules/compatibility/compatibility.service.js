import { DRIVETRAINS, TRANSMISSIONS } from '@lumen/shared-contracts/enums';
import { AppError, notFound } from '../../common/errors.js';
import { isObjectId } from '../../common/validators.js';
import { appliesToPowertrain, listPublicCategories } from '../categories/category.service.js';
import { MEDIA_SELECT } from '../media/media.model.js';
import { CARD_FIELDS, Product } from '../products/product.model.js';
import { visibleProducts } from '../products/product.query.js';
import { Engine, VehicleGeneration, VehicleSpecification } from '../vehicles/vehicle.models.js';
import { Compatibility } from './compatibility.model.js';
import { resolveCompatibility } from './evaluate.js';

const MAX_FINDER_PRODUCTS = 200;
const MODEL_PATH = { path: 'model', select: 'name make', populate: { path: 'make', select: 'name' } };

/** Loads and validates the vehicle described by query parameters. Returns null when none was sent. */
export async function loadVehicle({ generation, engine, year, transmission, drivetrain }) {
  if (!generation && !engine) return null;
  if (![generation, engine].every((id) => !id || isObjectId(id)))
    throw new AppError(400, 'invalid_identifier');
  const engineDoc = engine ? await Engine.findOne({ _id: engine, deletedAt: null }).lean() : null;
  if (engine && !engineDoc) throw notFound('vehicle_not_found');
  const generationDoc = await VehicleGeneration.findOne({
    _id: engineDoc?.generation ?? generation,
    deletedAt: null,
  })
    .populate(MODEL_PATH)
    .lean();
  // An archived manufacturer or model hides everything below it.
  if (!generationDoc?.model?.make) throw notFound('vehicle_not_found');

  const only = (list) => (list?.length === 1 ? list[0] : undefined);
  return {
    make: generationDoc.model.make,
    model: { _id: generationDoc.model._id, name: generationDoc.model.name },
    generation: {
      _id: generationDoc._id,
      name: generationDoc.name,
      code: generationDoc.code,
      yearFrom: generationDoc.yearFrom,
      yearTo: generationDoc.yearTo,
    },
    engine: engineDoc,
    year: Number.parseInt(year, 10) || undefined,
    // A single recorded option needs no question; anything else must come from the visitor.
    transmission: TRANSMISSIONS.includes(transmission) ? transmission : only(engineDoc?.transmissions),
    drivetrain: DRIVETRAINS.includes(drivetrain) ? drivetrain : only(engineDoc?.drivetrains),
    isSample: Boolean(generationDoc.isSample || engineDoc?.isSample),
  };
}

const selection = (vehicle) => ({
  engine: vehicle.engine?._id,
  year: vehicle.year,
  transmission: vehicle.transmission,
  drivetrain: vehicle.drivetrain,
});

const PUBLIC_RECORD = '-adminNotes -verifiedBy -createdAt -updatedAt -__v';

function present({ status, record }) {
  return {
    status,
    source:
      record && status !== 'unverified'
        ? { type: record.sourceType, reference: record.sourceReference }
        : null,
    verifiedAt: record?.verifiedAt ?? null,
    note: record?.publicNote ?? null,
    isSample: Boolean(record?.isSample),
  };
}

const vehicleRecords = (vehicle, filter = {}) => ({
  generation: vehicle.generation._id,
  ...(vehicle.engine && { engine: { $in: [vehicle.engine._id, null] } }),
  ...filter,
});

/** Map of product id to its compatibility verdict for the vehicle. */
export async function compatibilityFor(vehicle, productIds) {
  const records = await Compatibility.find(vehicleRecords(vehicle, { product: { $in: productIds } }))
    .select(PUBLIC_RECORD)
    .lean();
  const chosen = selection(vehicle);
  return new Map(
    productIds.map((id) => [
      String(id),
      present(
        resolveCompatibility(
          records.filter((record) => record.product.equals(id)),
          chosen,
        ),
      ),
    ]),
  );
}

/** Adds `compatibility` to products whose category needs evidence and applies to the vehicle. */
export async function annotateProducts(products, vehicle) {
  if (!vehicle || !products.length) return products;
  const categories = await listPublicCategories();
  const verdicts = await compatibilityFor(
    vehicle,
    products.map(({ _id }) => _id),
  );
  return products.map((product) => {
    const category = categories.find((item) => item._id.equals(product.category?._id ?? product.category));
    if (category && !appliesToPowertrain(category, categories, vehicle.engine?.fuel)) {
      return { ...product, compatibility: { status: 'incompatible', reason: 'powertrain' } };
    }
    return category?.requiresCompatibility === false
      ? product
      : { ...product, compatibility: verdicts.get(String(product._id)) };
  });
}

/** Ids of products with evidence (verified, or pending details) for the vehicle. */
export async function evidencedProducts(vehicle, statuses = ['verified']) {
  const records = await Compatibility.find(vehicleRecords(vehicle)).select(PUBLIC_RECORD).limit(5000).lean();
  const byProduct = Map.groupBy(records, ({ product }) => String(product));
  const chosen = selection(vehicle);
  return [...byProduct].flatMap(([id, list]) =>
    statuses.includes(resolveCompatibility(list, chosen).status) ? [id] : [],
  );
}

async function publicSpecifications(vehicle) {
  if (!vehicle.engine) return [];
  return VehicleSpecification.find({
    engine: vehicle.engine._id,
    $or: [{ verifiedAt: { $ne: null } }, { isSample: true }],
    transmission: { $in: ['', ...(vehicle.transmission ? [vehicle.transmission] : [])] },
  })
    .select('type value transmission source verifiedAt isSample')
    .lean();
}

/** Everything the finder shows for one vehicle, grouped by applicable category. */
export async function findForVehicle(query) {
  const vehicle = await loadVehicle(query);
  if (!vehicle) throw new AppError(400, 'vehicle_required');
  const [categories, ids, specifications] = await Promise.all([
    listPublicCategories(),
    evidencedProducts(vehicle, ['verified', 'needs_info']),
    publicSpecifications(vehicle),
  ]);
  const applicable = categories.filter(
    (category) =>
      category.requiresCompatibility && appliesToPowertrain(category, categories, vehicle.engine?.fuel),
  );
  const products = await Product.find({
    ...(await visibleProducts()),
    _id: { $in: ids },
    category: { $in: applicable.map(({ _id }) => _id) },
  })
    .select(CARD_FIELDS)
    .limit(MAX_FINDER_PRODUCTS)
    .populate([
      { path: 'brand', select: 'name slug' },
      { path: 'images', select: MEDIA_SELECT },
    ])
    .lean();
  const annotated = await annotateProducts(products, vehicle);
  const isLeaf = (category) => !categories.some(({ parent }) => parent?.equals(category._id));
  const groups = applicable
    .map(({ _id, name, slug, icon, ...category }) => ({
      category: { _id, name, slug, icon },
      products: annotated.filter((product) => product.category.equals(_id)),
      leaf: isLeaf({ _id, ...category }),
    }))
    .filter(({ leaf, products: list }) => leaf || list.length)
    .sort((a, b) => Number(b.products.length > 0) - Number(a.products.length > 0));
  return { vehicle, specifications, groups };
}

/** Vehicles with sourced evidence for a product, for the product page. */
export async function vehiclesForProduct(productId, limit = 60) {
  const records = await Compatibility.find({ product: productId, status: 'verified' })
    .select(PUBLIC_RECORD)
    .limit(limit)
    .populate([
      { path: 'make', select: 'name' },
      { path: 'model', select: 'name' },
      { path: 'generation', select: 'name code yearFrom yearTo' },
      { path: 'engine', select: 'name fuel' },
    ])
    .lean();
  return records.filter(({ make, model, generation }) => make && model && generation);
}
