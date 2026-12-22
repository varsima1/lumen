import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { Seo } from '../components/common/Seo.jsx';
import { FinderBand } from '../features/vehicles/FinderBand.jsx';
import { FinderResults } from '../features/vehicles/FinderResults.jsx';
import { activeVehicleStore, selectVehicle, vehicleParams } from '../features/vehicles/garage.js';
import { SelectedVehicle, VehicleHeading } from '../features/vehicles/SelectedVehicle.jsx';
import { VehicleFinder } from '../features/vehicles/VehicleFinder.jsx';
import { finderQuery } from '../services/queries.js';

function FinderTitle() {
  const { t } = useTranslation();
  return (
    <>
      <h1 className="type-page">{t('finder.title')}</h1>
      <p className="mt-4 max-w-[44ch] text-lg leading-relaxed text-muted-foreground">{t('finder.intro')}</p>
    </>
  );
}

/** Records of the result as answers for the configurator. */
const answersOf = (record) =>
  Object.fromEntries(Object.entries(record ?? {}).filter(([key, value]) => value && key !== 'isSample'));

export default function FinderPage() {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const vehicle = activeVehicleStore.use();
  /** `{ initial, step }` while the configurator is open over an existing choice. */
  const [editing, setEditing] = useState(null);
  const { key, state } = useLocation();
  // The site search hands over a make and model whose version is still open.
  useEffect(() => {
    if (state?.answers) setEditing({ initial: state.answers, key });
  }, [key, state]);
  const result = useQuery(finderQuery(vehicleParams(vehicle)));
  const record = result.isError ? null : result.data?.vehicle;
  const showsFinder = !vehicle || editing;

  const edit = (step) => {
    setEditing(step ? { initial: answersOf(record), step } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const select = () => {
    setEditing(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <FinderBand
        trailTitle={t('finder.title')}
        heading={showsFinder ? <FinderTitle /> : <VehicleHeading vehicle={vehicle} />}
      >
        <div className={showsFinder ? 'mt-8 min-h-96 lg:mt-10' : undefined}>
          {!hydrated && <Skeleton className="h-16 lg:w-2/3" />}
          {hydrated && showsFinder && (
            <>
              <VehicleFinder
                key={editing?.key ?? editing?.step ?? 'new'}
                initial={editing?.initial}
                step={editing?.step}
                onSelect={select}
              />
              {vehicle && (
                <Button variant="ghost" onClick={() => setEditing(null)} className="mt-8 -ml-5">
                  {t('finder.keep')}
                </Button>
              )}
            </>
          )}
          {hydrated && !showsFinder && <SelectedVehicle vehicle={vehicle} record={record} onEdit={edit} />}
        </div>
      </FinderBand>
      {hydrated && !showsFinder && (
        <div className="container-site py-16 lg:py-24">
          <FinderResults result={result} onReset={() => selectVehicle(null)} />
        </div>
      )}
      <Seo title={t('finder.title')} description={t('finder.text')} />
    </>
  );
}
