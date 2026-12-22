import { useState } from 'react';
import { CarFrontIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { cn } from '@lumen/ui/lib/utils';
import { activeVehicleStore } from '../vehicles/garage.js';
import { labelParts } from '../vehicles/specs.js';
import { VehicleDialog } from '../vehicles/VehicleDialog.jsx';

export const vehiclePayload = (vehicle) => ({
  label: vehicle?.label ?? '',
  generation: vehicle?.generation ?? null,
  engine: vehicle?.engine ?? null,
  year: vehicle?.year ?? null,
});

/** Shows which vehicle accompanies a request and lets the visitor change it. */
export function VehicleNote({ className }) {
  const { t } = useTranslation();
  const vehicle = activeVehicleStore.use();
  const [open, setOpen] = useState(false);
  const parts = vehicle && labelParts(vehicle);
  return (
    <div
      className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-border py-2.5', className)}
    >
      <CarFrontIcon className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
      <p className="min-w-0 grow basis-40 leading-snug">
        <span className="block font-semibold">{parts?.title ?? t('request.noVehicle')}</span>
        <span className="text-sm text-muted-foreground">{parts?.detail ?? t('request.noVehicleText')}</span>
      </p>
      <Button variant="link" onClick={() => setOpen(true)}>
        {t(vehicle ? 'garage.change' : 'garage.select')}
      </Button>
      <VehicleDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
