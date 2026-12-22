import { useState } from 'react';
import { RadioGroup } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { useSite } from '../../contexts/SiteContext.jsx';
import { ServiceMeta } from './ServiceCard.jsx';

/** Services as rows of one radio group. The list folds to the chosen row once a choice is made. */
export function ServicePicker({ ref, services, value, onChange, error }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const [open, setOpen] = useState(!value);
  const chosen = services.find(({ _id }) => _id === value);

  if (chosen && !open)
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-y border-border py-4">
        <div>
          <p className="text-xl font-semibold">{pick(chosen.name)}</p>
          <ServiceMeta service={chosen} className="mt-1" />
        </div>
        <Button variant="link" onClick={() => setOpen(true)}>
          {t('booking.changeService')}
        </Button>
      </div>
    );
  return (
    <>
      <RadioGroup.Root
        ref={ref}
        tabIndex={-1}
        value={value ?? ''}
        onValueChange={onChange}
        aria-label={t('booking.service')}
        aria-required
        aria-invalid={Boolean(error) || undefined}
        className="border-t border-border outline-none"
      >
        {services.map((service) => (
          <RadioGroup.Item
            key={service._id}
            value={service._id}
            // Arrow keys only move the choice; a click or Enter also confirms it.
            onClick={(event) => event.detail > 0 && setOpen(false)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              onChange(service._id);
              setOpen(false);
            }}
            aria-label={pick(service.name)}
            className="group grid min-h-16 w-full grid-cols-[auto_1fr] items-center gap-x-5 border-b border-border py-3.5 text-left transition-colors hover:bg-muted/60 sm:grid-cols-[auto_1fr_auto]"
          >
            <span className="ml-1 grid size-5 place-items-center rounded-full border border-input group-hover:border-foreground group-data-[state=checked]:border-brand">
              <RadioGroup.Indicator className="size-2.5 rounded-full bg-brand" />
            </span>
            <span className="text-lg font-semibold">{pick(service.name)}</span>
            <ServiceMeta service={service} className="max-sm:col-start-2" />
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      {error && <p className="mt-3 font-medium text-destructive">{t(`errors.${error}`)}</p>}
    </>
  );
}
