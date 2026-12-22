import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { todayIso } from '@lumen/shared-utils/format';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { DatePicker } from '@lumen/ui/components/DatePicker';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { useSite } from '../../contexts/SiteContext.jsx';
import { closedDaysOf } from './schedule.js';
import { ServiceMeta } from './ServiceCard.jsx';
import { SlotPicker } from './SlotPicker.jsx';

/** Books one service from its own page: pick a day and a free time here, leave the contact on the booking page. */
export function BookingPanel({ service, className }) {
  const { t } = useTranslation();
  const { to, settings } = useSite();
  const hydrated = useHydrated();
  const [date, setDate] = useState('');
  const [time, setTime] = useState(null);
  const bookable = service.bookable && settings.booking.enabled;
  const params = new URLSearchParams({
    service: service._id,
    ...(date && { date }),
    ...(time !== null && { time }),
  });
  return (
    <section className={className} aria-label={t('booking.title')}>
      <ServiceMeta service={service} className="mb-6 text-lg" />
      {!bookable && (
        <>
          <p className="mb-6 text-muted-foreground">{t('booking.byContact')}</p>
          <Button size="lg" to={to('/contact')} className="w-full">
            {t('contact.write')}
          </Button>
        </>
      )}
      {bookable && (
        <div className="space-y-6">
          {hydrated ? (
            <DatePicker
              label={t('booking.date')}
              value={date}
              onChange={(iso) => {
                setDate(iso);
                setTime(null);
              }}
              min={todayIso()}
              max={todayIso(settings.booking.maxDaysAhead)}
              {...closedDaysOf(settings.booking)}
            />
          ) : (
            <Skeleton className="h-18" />
          )}
          {date && (
            <SlotPicker showDate={false} service={service._id} date={date} value={time} onChange={setTime} />
          )}
          <Button size="lg" to={`${to('/booking')}?${params}`} className="w-full">
            {t(time === null ? 'booking.title' : 'booking.continue')}
          </Button>
          <p className="text-sm text-muted-foreground">{t('booking.notConfirmed')}</p>
        </div>
      )}
    </section>
  );
}
