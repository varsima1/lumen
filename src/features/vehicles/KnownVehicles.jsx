import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { activeVehicleStore, garageStore, mergeGarages, recentVehiclesStore, sameVehicle } from './garage.js';
import { labelParts } from './specs.js';

/** Saved vehicles first, then recently used ones. */
export const useKnownVehicles = () => mergeGarages(garageStore.use(), recentVehiclesStore.use());

/** Saved and recent vehicles as shortcuts. Renders nothing when there are none. */
export function KnownVehicles({ onChoose, limit = 5, as: Heading = 'h2', className }) {
  const { t } = useTranslation();
  const active = activeVehicleStore.use();
  const vehicles = useKnownVehicles().slice(0, limit);
  if (!vehicles.length) return null;
  return (
    <section className={className} aria-label={t('garage.yours')}>
      <Heading className="mb-1 font-semibold">{t('garage.yours')}</Heading>
      <ul className="divide-y divide-border">
        {vehicles.map((vehicle) => {
          const { title, detail } = labelParts(vehicle);
          const isActive = sameVehicle(vehicle, active);
          return (
            <li key={vehicle.clientId ?? vehicle.label}>
              <button
                type="button"
                onClick={() => onChoose(vehicle)}
                aria-current={isActive ? 'true' : undefined}
                className="group flex min-h-14 w-full items-center gap-3 py-2.5 text-left -outline-offset-2"
              >
                <span
                  className={cn('h-4 w-1.5 shrink-0 -skew-x-[14deg]', isActive ? 'bg-brand' : 'bg-input')}
                  aria-hidden
                />
                <span className="min-w-0 grow">
                  <span className="block font-semibold decoration-brand-ink decoration-2 underline-offset-4 group-hover:underline">
                    {title}
                  </span>
                  <span className="text-sm text-muted-foreground">{detail}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
