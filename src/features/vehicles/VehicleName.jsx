import { useRef, useState } from 'react';
import { CheckIcon, PencilIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TextField } from '@lumen/ui/components/Field';
import { IconButton } from '@lumen/ui/components/IconButton';
import { cn } from '@lumen/ui/lib/utils';
import { renameVehicle } from './garage.js';
import { labelParts } from './specs.js';

const MAX_LENGTH = 60;

/** Name of a vehicle. A saved one can be renamed in place: Enter keeps the name, Escape drops it. */
export function VehicleName({ vehicle, as: Heading = 'h2', className, buttonClassName }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(null);
  const buttonRef = useRef(null);
  const { title } = labelParts(vehicle);
  const close = () => {
    setDraft(null);
    requestAnimationFrame(() => buttonRef.current?.focus());
  };
  const keep = () => {
    renameVehicle(vehicle.clientId, draft.trim());
    close();
  };

  if (draft !== null)
    return (
      <div className="flex max-w-md items-end gap-1">
        <TextField
          autoFocus
          label={t('garage.nickname')}
          value={draft}
          maxLength={MAX_LENGTH}
          placeholder={labelParts({ label: vehicle.label }).title}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (event.key === 'Enter') keep();
            else close();
          }}
          className="grow"
        />
        <IconButton label={t('common.save')} onClick={keep}>
          <CheckIcon aria-hidden />
        </IconButton>
        <IconButton label={t('common.cancel')} onClick={close}>
          <XIcon aria-hidden />
        </IconButton>
      </div>
    );
  return (
    <div className="flex items-start gap-1">
      <Heading className={cn('min-w-0', className)}>{title}</Heading>
      {vehicle.clientId && (
        <IconButton
          ref={buttonRef}
          label={t('garage.rename', { name: title })}
          onClick={() => setDraft(vehicle.nickname ?? '')}
          className={buttonClassName}
        >
          <PencilIcon className="size-4.5" strokeWidth={1.75} aria-hidden />
        </IconButton>
      )}
    </div>
  );
}
