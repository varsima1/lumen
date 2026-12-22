import { useEffect } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { productsByIdsQuery } from '../../services/queries.js';
import { activeVehicleStore, vehicleParams } from '../vehicles/garage.js';

/** Loads products saved on this device, in saved order. Ids that no longer exist are reported once. */
export function useStoredProducts(ids, onMissing) {
  const vehicle = activeVehicleStore.use();
  const query = useQuery({
    ...productsByIdsQuery(ids, vehicleParams(vehicle)),
    placeholderData: keepPreviousData,
  });
  const { data, isPlaceholderData } = query;
  const products = ids.map((id) => data?.find(({ _id }) => _id === id)).filter(Boolean);
  const missing =
    data && !isPlaceholderData ? ids.filter((id) => !data.some(({ _id }) => _id === id)).join() : '';
  useEffect(() => {
    if (missing) onMissing(missing.split(','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missing]);
  return { products, vehicle, isPending: query.isPending, isError: query.isError, refetch: query.refetch };
}
