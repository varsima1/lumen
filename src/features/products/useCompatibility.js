import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsByIdsQuery } from '../../services/queries.js';
import { activeVehicleStore, vehicleParams } from '../vehicles/garage.js';

/** Verdicts for the active vehicle, loaded after the page so that public pages stay cacheable. */
export function useCompatibility(ids) {
  const vehicle = activeVehicleStore.use();
  const { data } = useQuery({
    ...productsByIdsQuery(ids, vehicleParams(vehicle)),
    enabled: Boolean(vehicle && ids.length),
  });
  const verdicts = useMemo(
    () => new Map(data?.map((product) => [product._id, product.compatibility])),
    [data],
  );
  return { vehicle, verdictFor: (id) => (vehicle ? verdicts.get(id) : undefined) };
}
