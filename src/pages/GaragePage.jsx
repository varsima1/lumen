import { useState } from 'react';
import { ArrowRightIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Modal } from '@lumen/ui/components/Modal';
import { SkeletonList } from '@lumen/ui/components/Skeletons';
import { StaggeredList } from '@lumen/ui/motion/StaggeredList';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { useSession } from '../features/authentication/useSession.js';
import {
  activeVehicleStore,
  garageStore,
  recentVehiclesStore,
  sameVehicle,
  saveVehicle,
  selectVehicle,
} from '../features/vehicles/garage.js';
import { labelParts } from '../features/vehicles/specs.js';
import { useGarageActions } from '../features/vehicles/useGarageActions.jsx';
import { VehicleFinder } from '../features/vehicles/VehicleFinder.jsx';
import { VehicleName } from '../features/vehicles/VehicleName.jsx';

const keyOf = (vehicle) => vehicle.clientId ?? vehicle.label;

function RemoveButton({ vehicle }) {
  const { t } = useTranslation();
  const { remove } = useGarageActions();
  return (
    <IconButton
      label={t('garage.remove', { name: labelParts(vehicle).title })}
      onClick={() => remove(vehicle)}
    >
      <Trash2Icon strokeWidth={1.75} aria-hidden />
    </IconButton>
  );
}

/** The vehicle every price and verdict on the site refers to. */
function ActiveVehicle({ vehicle }) {
  const { t } = useTranslation();
  const { to } = useSite();
  const { save } = useGarageActions();
  return (
    <section className="dark night-surface">
      <div className="container-site grid gap-x-10 gap-y-8 py-12 lg:grid-cols-12 lg:items-end lg:py-16">
        <div className="min-w-0 lg:col-span-7">
          <p className="mb-3 text-muted-foreground">{t('garage.activeTitle')}</p>
          <VehicleName vehicle={vehicle} className="type-page" buttonClassName="lg:mt-1.5" />
          <p className="mt-4 text-lg text-muted-foreground">{labelParts(vehicle).detail}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
          <Button size="lg" to={to('/finder')} className="max-sm:px-5">
            {t('garage.products')}
            <ArrowRightIcon aria-hidden />
          </Button>
          {vehicle.clientId ? (
            <RemoveButton vehicle={vehicle} />
          ) : (
            <Button size="lg" variant="outline" onClick={() => save(vehicle)}>
              {t('garage.save')}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function VehicleRow({ vehicle }) {
  const { t } = useTranslation();
  const { save } = useGarageActions();
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-border py-5">
      <div className="min-w-0 grow basis-72">
        <VehicleName
          vehicle={vehicle}
          as="h3"
          className="py-2 text-xl leading-tight font-semibold sm:text-2xl"
        />
        <p className="text-muted-foreground">{labelParts(vehicle).detail}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => selectVehicle(vehicle)}>
          {t('garage.select')}
        </Button>
        {vehicle.clientId ? (
          <RemoveButton vehicle={vehicle} />
        ) : (
          <Button variant="ghost" onClick={() => save(vehicle)}>
            {t('garage.save')}
          </Button>
        )}
      </div>
    </div>
  );
}

function VehicleList({ title, vehicles }) {
  if (!vehicles.length) return null;
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      <StaggeredList items={vehicles} getKey={keyOf} className="border-t border-foreground/80">
        {(vehicle) => <VehicleRow vehicle={vehicle} />}
      </StaggeredList>
    </section>
  );
}

function Garage() {
  const { t } = useTranslation();
  const garage = garageStore.use();
  const active = activeVehicleStore.use();
  const recent = recentVehiclesStore
    .use()
    .filter((item) => !garage.some((saved) => sameVehicle(saved, item)) && !sameVehicle(item, active));
  const [adding, setAdding] = useState(false);
  const others = garage.filter((item) => !sameVehicle(item, active));
  const isEmpty = !active && !garage.length;
  const add = (vehicle) => {
    saveVehicle(vehicle);
    setAdding(false);
  };

  if (isEmpty)
    return (
      <section className="dark night-surface">
        <div className="container-site py-12 lg:py-16">
          <h2 className="type-title">{t('garage.empty')}</h2>
          <p className="mt-4 mb-10 max-w-[52ch] text-lg text-muted-foreground">{t('garage.emptyText')}</p>
          <VehicleFinder submitLabel={t('garage.save')} onSelect={add} />
        </div>
      </section>
    );
  return (
    <>
      {active && <ActiveVehicle vehicle={garage.find((item) => sameVehicle(item, active)) ?? active} />}
      <div className="container-site space-y-16 py-14 lg:py-20">
        <VehicleList title={t('garage.others')} vehicles={others} />
        <VehicleList title={t('garage.recent')} vehicles={recent} />
        <Button size="lg" variant="outline" onClick={() => setAdding(true)}>
          <PlusIcon aria-hidden />
          {t('garage.add')}
        </Button>
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} title={t('garage.add')} size="lg">
        <VehicleFinder variant="dialog" submitLabel={t('garage.save')} onSelect={add} />
      </Modal>
    </>
  );
}

export default function GaragePage() {
  const { t } = useTranslation();
  const { to } = useSite();
  const { user, isPending } = useSession();
  const hydrated = useHydrated();
  return (
    <>
      <Seo title={t('garage.title')} noindex />
      <div className="container-site">
        <PageHeading title={t('garage.title')} text={t(user ? 'garage.synced' : 'garage.local')}>
          {!user && !isPending && (
            <Button variant="link" to={to('/account/login')} className="-mt-3">
              {t('garage.signIn')}
            </Button>
          )}
        </PageHeading>
      </div>
      {hydrated ? (
        <Garage />
      ) : (
        <div className="container-site pb-20">
          <SkeletonList count={3} />
        </div>
      )}
    </>
  );
}
