import { BookmarkIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { STEPS } from './finderSteps.js';
import { garageStore, refineVehicle, sameVehicle } from './garage.js';
import { SpecLine } from './SpecLine.jsx';
import { displacement, labelParts, power, yearRange } from './specs.js';
import { useGarageActions } from './useGarageActions.jsx';
import { VehicleName } from './VehicleName.jsx';

/** The stored vehicle, or its saved copy when it is in the garage. */
export function useSavedVehicle(vehicle) {
  return garageStore.use().find((item) => sameVehicle(item, vehicle));
}

export function VehicleHeading({ vehicle }) {
  const { t } = useTranslation();
  const saved = useSavedVehicle(vehicle);
  const shown = saved ?? vehicle;
  return (
    <>
      <p className="mb-3 text-muted-foreground">{t('garage.activeTitle')}</p>
      <VehicleName vehicle={shown} as="h1" className="type-page" buttonClassName="lg:mt-1.5" />
      <p className="mt-4 max-w-[52ch] text-lg text-muted-foreground">{labelParts(shown).detail}</p>
    </>
  );
}

/** Facts the choice implies: production years, displacement and power of the recorded engine. */
function Facts({ record }) {
  const { t } = useTranslation();
  const facts = [
    ['finder.fact.years', yearRange(record.generation, t)],
    ['vehicle.fuel', record.engine && t(`fuel.${record.engine.fuel}`)],
    ['finder.fact.displacement', record.engine && displacement(record.engine, t)],
    ['finder.fact.power', record.engine && power(record.engine, t)],
  ].filter(([, value]) => value);
  return (
    <div className="flex flex-wrap items-end gap-x-10 gap-y-3">
      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        {facts.map(([key, value]) => (
          <div key={key}>
            <dt className="text-sm text-muted-foreground">{t(key)}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {record.isSample && <SampleBadge />}
    </div>
  );
}

/** Asks for recorded options that decide about some products and are still unknown. */
function MissingDetails({ vehicle, engine }) {
  const { t } = useTranslation();
  const missing = ['transmission', 'drivetrain'].filter(
    (field) => !vehicle[field] && engine?.[`${field}s`]?.length > 1,
  );
  if (!missing.length) return null;
  return (
    <div className="flex flex-wrap gap-x-12 gap-y-6">
      {missing.map((field) => (
        <div key={field} role="group" aria-label={t(`finder.question.${field}`)}>
          <p className="mb-2.5 font-semibold">{t(`finder.question.${field}`)}</p>
          <div className="flex flex-wrap gap-2">
            {engine[`${field}s`].map((value) => (
              <Button
                key={value}
                variant="outline"
                onClick={() => refineVehicle(vehicle, { [field]: value })}
              >
                {t(`${field}.${value}`)}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Everything known about the selected vehicle. `record` is the finder answer: undefined while loading, null when it
 * could not be loaded;
 * `onEdit(step)` reopens the configurator at one part, `onEdit(null)` starts with another vehicle.
 */
export function SelectedVehicle({ vehicle, record, onEdit }) {
  const { t } = useTranslation();
  const saved = useSavedVehicle(vehicle);
  const { save } = useGarageActions();
  const steps = record ? STEPS.map((id) => ({ id, value: record[id] })).filter(({ value }) => value) : [];
  return (
    <div className="mt-8 space-y-7">
      {record === undefined && <Skeleton className="h-16.5" />}
      {record && <SpecLine steps={steps.filter(({ id }) => id !== 'fuel')} onEdit={onEdit} />}
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        {record === undefined && <Skeleton className="h-12 w-80 max-w-full" />}
        {record && <Facts record={record} />}
        <div className="flex flex-wrap gap-3">
          {!saved && (
            <Button variant="secondary" onClick={() => save(vehicle)}>
              <BookmarkIcon aria-hidden />
              {t('garage.save')}
            </Button>
          )}
          <Button variant="outline" onClick={() => onEdit(null)}>
            {t('garage.another')}
          </Button>
        </div>
      </div>
      <MissingDetails vehicle={vehicle} engine={record?.engine} />
    </div>
  );
}
