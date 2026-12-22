import { AppError, invalid } from '@lumen/server-core/common/errors';
import { escapeRegex } from '@lumen/server-core/common/text';
import { logger } from '@lumen/server-core/config/logger';
import { getSettings } from '@lumen/server-core/modules/settings/settings.service';
import {
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
} from '@lumen/server-core/modules/vehicles/vehicle.models';
import { nhtsaProvider } from './providers/nhtsa.js';

/** Licensed providers can be registered here; they read their key from VIN_API_KEY. */
export const providers = { nhtsa: nhtsaProvider };

const VIN = /^[A-HJ-NPR-Z0-9]{17}$/;
const TIMEOUT_MS = 8000;
const sameName = (name) => ({ $regex: `^${escapeRegex(name)}$`, $options: 'i' });

/** ISO 3779 check digit. Mandatory in North America only, so a mismatch is just a hint. */
export function hasValidCheckDigit(vin) {
  const values = {
    A: 1,
    B: 2,
    C: 3,
    D: 4,
    E: 5,
    F: 6,
    G: 7,
    H: 8,
    J: 1,
    K: 2,
    L: 3,
    M: 4,
    N: 5,
    P: 7,
    R: 9,
    S: 2,
    T: 3,
    U: 4,
    V: 5,
    W: 6,
    X: 7,
    Y: 8,
    Z: 9,
  };
  const weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
  const sum = [...vin].reduce(
    (total, char, index) => total + (values[char] ?? Number(char)) * weights[index],
    0,
  );
  return vin[8] === (sum % 11 === 10 ? 'X' : String(sum % 11));
}

/** Finds the catalogue vehicle corresponding to decoder output, as far as it is unambiguous. */
async function matchCatalog(decoded) {
  const make = await VehicleMake.findOne({
    deletedAt: null,
    $or: [{ name: sameName(decoded.make) }, { aliases: sameName(decoded.make) }],
  })
    .select('name')
    .lean();
  if (!make || !decoded.model) return { make, model: null, generation: null };
  const model = await VehicleModel.findOne({
    make: make._id,
    deletedAt: null,
    $or: [{ name: sameName(decoded.model) }, { aliases: sameName(decoded.model) }],
  })
    .select('name')
    .lean();
  if (!model || !decoded.year) return { make, model, generation: null };
  const generations = await VehicleGeneration.find({
    model: model._id,
    deletedAt: null,
    yearFrom: { $lte: decoded.year },
    $or: [{ yearTo: null }, { yearTo: { $gte: decoded.year } }],
  })
    .select('name code yearFrom yearTo')
    .lean();
  return { make, model, generation: generations.length === 1 ? generations[0] : null };
}

export async function decodeVin(input) {
  const vin = String(input ?? '')
    .trim()
    .toUpperCase();
  if (!VIN.test(vin)) throw invalid({ vin: 'invalid_vin' });
  const { vin: config } = await getSettings();
  const provider = providers[config.provider];
  if (!config.enabled || !provider) throw new AppError(503, 'vin_not_configured');
  let decoded;
  try {
    decoded = await provider.decode(vin, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    logger.warn({ err: error }, 'VIN provider failed');
    throw new AppError(502, 'vin_provider_unavailable');
  }
  if (!decoded) throw new AppError(404, 'vin_not_decoded');
  return {
    decoded,
    match: await matchCatalog(decoded),
    provider: provider.label,
    checkDigitValid: hasValidCheckDigit(vin),
  };
}
