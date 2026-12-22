import { useState } from 'react';
import { ArrowRightIcon, PlusIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Drawer } from '@lumen/ui/components/Drawer';
import { useSite } from '../../contexts/SiteContext.jsx';
import { activeVehicleStore, saveVehicle, selectVehicle } from './garage.js';
import { KnownVehicles, useKnownVehicles } from './KnownVehicles.jsx';
import { labelParts } from './specs.js';
import { VehicleFinder } from './VehicleFinder.jsx';

function ActiveVehicle({ vehicle, onClose }) {
  const { t } = useTranslation();
  const { to } = useSite();
  const { title, detail } = labelParts(vehicle);
  return (
    <section className="dark night-surface -mx-5 -mt-5 mb-6 px-5 py-6 sm:-mx-6 sm:px-6">
      <h3 className="text-sm text-muted-foreground">{t('garage.activeTitle')}</h3>
      <p className="type-title mt-1.5">{title}</p>
      <p className="mt-1.5 text-muted-foreground">{detail}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button to={to('/finder')} onClick={onClose}>
          {t('garage.products')}
          <ArrowRightIcon aria-hidden />
        </Button>
        <Button variant="outline" onClick={() => selectVehicle(null)}>
          {t('garage.clear')}
        </Button>
      </div>
    </section>
  );
}

function PanelContent({ onClose }) {
  const { t } = useTranslation();
  const { to } = useSite();
  const active = activeVehicleStore.use();
  const known = useKnownVehicles();
  const [adding, setAdding] = useState(known.length === 0);
  const finish = (vehicle) => {
    saveVehicle(vehicle);
    onClose();
  };
  return (
    <>
      {active && <ActiveVehicle vehicle={active} onClose={onClose} />}
      <KnownVehicles
        as="h3"
        limit={25}
        onChoose={(vehicle) => {
          selectVehicle(vehicle);
          onClose();
        }}
        className="mb-6"
      />
      {adding ? (
        <section>
          {known.length > 0 && <h3 className="mb-3 font-semibold">{t('garage.add')}</h3>}
          <VehicleFinder variant="dialog" submitLabel={t('garage.useVehicle')} onSelect={finish} />
        </section>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setAdding(true)}>
            <PlusIcon aria-hidden />
            {t('garage.another')}
          </Button>
          <Button variant="ghost" to={to('/garage')} onClick={onClose}>
            {t('garage.manage')}
          </Button>
        </div>
      )}
    </>
  );
}

/** Garage panel: the active vehicle, a quick switch between known ones, and the finder for another. */
export function VehicleDialog({ open, onClose }) {
  const { t } = useTranslation();
  return (
    <Drawer open={open} onClose={onClose} title={t('garage.title')} size="lg">
      <PanelContent onClose={onClose} />
    </Drawer>
  );
}
