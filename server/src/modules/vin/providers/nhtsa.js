/** Adapter for the public NHTSA vPIC decoder (free, no key, mainly North American vehicles). */
const ENDPOINT = 'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues';

const ELECTRIFICATION = [
  [/plug-?in|PHEV/i, 'plugin_hybrid'],
  [/battery electric|\bBEV\b/i, 'electric'],
  [/hybrid|HEV/i, 'hybrid'],
];
const PRIMARY_FUEL = { Gasoline: 'petrol', Diesel: 'diesel', Electric: 'electric' };

export const nhtsaProvider = {
  name: 'nhtsa',
  label: 'NHTSA vPIC',
  async decode(vin, { signal }) {
    const response = await fetch(`${ENDPOINT}/${encodeURIComponent(vin)}?format=json`, { signal });
    if (!response.ok) throw new Error(`vPIC responded with ${response.status}`);
    const result = (await response.json()).Results?.[0];
    if (!result?.Make) return null;
    const displacement = Number(result.DisplacementL);
    return {
      make: result.Make,
      model: result.Model || null,
      year: Number(result.ModelYear) || null,
      engine:
        [displacement && `${displacement.toFixed(1)}L`, result.EngineModel].filter(Boolean).join(' ') || null,
      trim: result.Trim || result.Series || null,
      fuel:
        ELECTRIFICATION.find(([pattern]) => pattern.test(result.ElectrificationLevel ?? ''))?.[1] ??
        PRIMARY_FUEL[result.FuelTypePrimary] ??
        null,
      complete: result.ErrorCode?.split(',')[0] === '0',
    };
  },
};
