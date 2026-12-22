import { useId } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RadioGroup } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { formatDate, formatTime } from '@lumen/shared-utils/format';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { availabilityQuery } from '../../services/queries.js';
import { slotsByPart } from './schedule.js';

/**
 * Start times of one day as a single radio group, split into parts of the day. `ref` receives the element
 * that takes the focus when the time is missing. `showDate={false}` where the day stands right above.
 */
export function SlotPicker({ ref, service, date, value, onChange, error, showDate = true, className }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const errorId = useId();
  const { data, isFetching, isError, refetch } = useQuery(availabilityQuery(service, date));
  const parts = slotsByPart(data?.slots ?? []);
  const free = parts.some(({ slots }) => slots.some(({ available }) => available));

  if (!service || !date)
    return (
      <div ref={ref} tabIndex={-1} className={cn('outline-none', className)}>
        <p className="text-lg text-muted-foreground">{t('booking.chooseFirst')}</p>
        {error && <p className="mt-2 font-medium text-destructive">{t(`errors.${error}`)}</p>}
      </div>
    );
  if (isError) return <ErrorState onRetry={refetch} />;
  return (
    <div className={className}>
      {showDate && <p className="mb-5 text-lg font-semibold">{formatDate(date, lang)}</p>}
      {!data && <Skeleton className="h-56" />}
      {data && !free && (
        <p role="status" className="text-lg text-muted-foreground">
          {t('booking.noSlots')}
        </p>
      )}
      {data && free && (
        <RadioGroup.Root
          ref={ref}
          tabIndex={-1}
          value={value === null ? '' : String(value)}
          onValueChange={(next) => onChange(Number(next))}
          aria-label={t('booking.time')}
          aria-required
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          aria-busy={isFetching}
          loop
          className="space-y-6 outline-none"
        >
          {parts.map(({ id, slots }) => (
            <div key={id} role="presentation">
              <p className="mb-2.5 text-sm text-muted-foreground">{t(`booking.part.${id}`)}</p>
              <div role="presentation" className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">
                {slots.map(({ start, available }) => (
                  <RadioGroup.Item
                    key={start}
                    value={String(start)}
                    disabled={!available}
                    className="type-figure min-h-12 rounded-md border border-input bg-card transition-colors hover:border-foreground disabled:border-transparent disabled:bg-transparent disabled:text-muted-foreground disabled:line-through disabled:opacity-60 data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-white"
                  >
                    {formatTime(start)}
                  </RadioGroup.Item>
                ))}
              </div>
            </div>
          ))}
        </RadioGroup.Root>
      )}
      {error && (
        <p id={errorId} className="mt-4 font-medium text-destructive">
          {t(`errors.${error}`)}
        </p>
      )}
    </div>
  );
}
