import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { weekdayOf } from '@lumen/ui/lib/calendar';
import { formatDate, formatTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { WorkStatus } from '@/features/table/WorkStatus.jsx';
import { openingHours } from './schedule.js';

/** The same days as a list, for narrow screens where a time scale would be unreadable. */
export function Agenda({ dates, bookings, config, now, onOpen, titled = true }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  return dates.map((date) => {
    const items = bookings.filter((booking) => booking.date === date);
    return (
      <section key={date} className={cn(titled && 'border-t border-foreground/80 pt-3 pb-6')}>
        {titled && (<h2 className={cn('type-item', date === now.today && 'text-brand-ink')}>
          {t(`weekday.${weekdayOf(date)}`)}, {formatDate(date, lang)}
        </h2>)}
        {!items.length && (
          <p className="mt-1 text-muted-foreground">
            {t(openingHours(config, date) ? 'admin.calendar.free' : 'admin.calendar.closed')}
          </p>
        )}
        <ul>
          {items.map((booking) => (
            <li key={booking._id} className="border-b border-border last:border-0">
              <button
                type="button"
                onClick={() => onOpen(booking)}
                className="grid min-h-14 w-full grid-cols-[4rem_minmax(0,1fr)] gap-3 py-2.5 text-left"
              >
                <span className="type-figure font-semibold">{formatTime(booking.startMinute)}</span>
                <span>
                  <span className="block font-medium">{booking.serviceName}</span>
                  <span className="block text-sm text-muted-foreground">
                    {[booking.name, booking.vehicle?.label].filter(Boolean).join(', ')}
                  </span>
                  <WorkStatus name="bookingStatus" value={booking.status} className="mt-1 text-sm" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
