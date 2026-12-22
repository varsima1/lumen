import { useTranslation } from 'react-i18next';
import { formatDate, formatPrice, formatTime } from '@lumen/shared-utils/format';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { activeVehicleStore } from '../vehicles/garage.js';
import { labelParts } from '../vehicles/specs.js';

const EMPTY = '–';

/** The visit as it stands: beside the steps on wide screens. */
export function BookingSummary({ service, date, startMinute, children }) {
  const { t } = useTranslation();
  const { pick, lang, settings } = useSite();
  const vehicle = activeVehicleStore.use();
  const rows = [
    ['booking.service', service && pick(service.name)],
    ['booking.date', date && formatDate(date, lang)],
    ['booking.time', startMinute !== null && formatTime(startMinute)],
    ['booking.duration', service && t('services.duration', { minutes: service.durationMinutes })],
    [
      'booking.price',
      settings.showPrices &&
        service?.priceFromTetri != null &&
        t('services.priceFrom', { price: formatPrice(service.priceFromTetri) }),
    ],
    ['booking.vehicle', vehicle && labelParts(vehicle).title],
  ].filter(
    ([key, value]) => value || !['booking.price', 'booking.vehicle', 'booking.duration'].includes(key),
  );
  return (
    <div className="dark night-surface rounded-md p-7">
      <h2 className="text-2xl font-semibold">{t('booking.summary')}</h2>
      <dl className="mt-5 border-t border-border">
        {rows.map(([key, value]) => (
          <div key={key} className="flex justify-between gap-6 border-b border-border py-3">
            <dt className="text-muted-foreground">{t(key)}</dt>
            <dd className={cn('text-right font-semibold', !value && 'text-muted-foreground')}>
              {value || EMPTY}
            </dd>
          </div>
        ))}
      </dl>
      {children}
    </div>
  );
}

/** The same in one line, held at the lower edge of a phone. Hidden from assistive technology. */
export function BookingSummaryBar({ service, date, startMinute }) {
  const { pick, lang } = useSite();
  if (!service) return null;
  const when = [date && formatDate(date, lang), startMinute !== null && formatTime(startMinute)];
  return (
    <p
      aria-hidden
      className="dark night-surface sticky bottom-0 z-20 -mx-4 flex min-h-14 items-center justify-between gap-5 px-4 sm:-mx-6 sm:px-6 py-2.5 leading-snug lg:hidden"
    >
      <strong className="line-clamp-2 font-semibold">{pick(service.name)}</strong>
      <span className="shrink-0 text-right text-sm tabular-nums">{when.filter(Boolean).join(', ')}</span>
    </p>
  );
}
