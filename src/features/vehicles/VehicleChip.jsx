import { useState } from 'react';
import { CarFrontIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { cn } from '@lumen/ui/lib/utils';
import { activeVehicleStore } from './garage.js';
import { labelParts } from './specs.js';
import { VehicleDialog } from './VehicleDialog.jsx';

/** Header button with the vehicle products are checked against. Opens the garage panel. */
export function VehicleChip({ className }) {
  const { t } = useTranslation();
  const vehicle = activeVehicleStore.use();
  const [open, setOpen] = useState(false);
  const title = vehicle && labelParts(vehicle).title;
  const label = vehicle ? t('garage.chip', { name: title }) : t('garage.choose');
  return (
    <>
      <Button
        variant="ghost"
        aria-haspopup="dialog"
        aria-label={label}
        title={label}
        onClick={() => setOpen(true)}
        className={cn('px-0 max-xl:size-11 xl:max-w-60 xl:px-3', className)}
      >
        <span className="relative">
          <CarFrontIcon className="size-5.5" strokeWidth={1.75} aria-hidden />
          {vehicle && <span className="absolute inset-x-0.5 -bottom-1.5 h-[3px] -skew-x-[14deg] bg-brand" />}
        </span>
        <span className="truncate max-xl:hidden">{title ?? t('garage.choose')}</span>
      </Button>
      <VehicleDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
