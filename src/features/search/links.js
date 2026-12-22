import { describeVehicle, toVehicle } from '../vehicles/garage.js';

export const searchPath = (to, query) => `${to('/search')}?q=${encodeURIComponent(query)}`;

/**
 * A vehicle found by the search. With a known generation it can be selected at once; otherwise `answers`
 * opens the finder at the first open question.
 */
export function vehicleHit(hit) {
  return hit.generation
    ? { label: describeVehicle(hit), vehicle: toVehicle(hit) }
    : { label: `${hit.make.name} ${hit.model.name}`, answers: { make: hit.make, model: hit.model } };
}
