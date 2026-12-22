import { useEffect, useRef } from 'react';
import { api } from '@lumen/shared-utils/api';
import { useToast } from '@lumen/ui/components/Toast';
import { useTranslation } from 'react-i18next';
import { useSession } from '../authentication/useSession.js';
import { garageOwnerStore, garageStore, mergeGarages } from './garage.js';

const SAVE_DELAY_MS = 800;
const FIELDS = [
  'clientId',
  'generation',
  'engine',
  'year',
  'transmission',
  'drivetrain',
  'nickname',
  'label',
];
const toPayload = (vehicles) =>
  vehicles.map((vehicle) =>
    Object.fromEntries(FIELDS.filter((key) => vehicle[key]).map((key) => [key, vehicle[key]])),
  );

/** Keeps the garage of a signed-in customer in step with the account. */
export function GarageSync() {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useSession();
  const garage = garageStore.use();
  const synced = useRef(null);
  const customerId = user?.kind === 'customer' ? user.id : null;

  useEffect(() => {
    if (!customerId) return;
    const owner = garageOwnerStore.get();
    // Vehicles added as a guest join the account; an already linked device follows the account.
    const next = owner ? user.garage : mergeGarages(user.garage, garageStore.get());
    synced.current = JSON.stringify(toPayload(user.garage));
    garageOwnerStore.set(customerId);
    garageStore.set(next);
    // Runs once per sign-in; later changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  useEffect(() => {
    if (!customerId || synced.current === null) return undefined;
    const payload = toPayload(garage);
    const signature = JSON.stringify(payload);
    if (signature === synced.current) return undefined;
    const timer = setTimeout(() => {
      api.put('/auth/garage', { vehicles: payload }).then(
        () => {
          synced.current = signature;
        },
        () => toast.error(t('garage.syncFailed')),
      );
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [customerId, garage, t, toast]);
  return null;
}
