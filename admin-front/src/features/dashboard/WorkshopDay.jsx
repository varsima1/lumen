import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { useMediaQuery } from '@lumen/ui/hooks/useMediaQuery';
import { cn } from '@lumen/ui/lib/utils';
import { formatDate, formatTime } from '@lumen/shared-utils/format';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { calendarQuery } from '@/features/adminQueries.js';
import { Agenda } from '@/features/bookings/Agenda.jsx';
import { BookingDrawer } from '@/features/bookings/BookingDrawer.jsx';
import { bookingLook } from '@/features/bookings/bookingLook.js';
import { isActive, layoutLanes, openingHours, visibleRange } from '@/features/bookings/schedule.js';
import { useBookingConfig } from '@/features/bookings/useBookingConfig.js';
import { useNow } from '@/features/bookings/useNow.js';
import { useEnums } from '@/features/useAdmin.js';

const ROW = 4;

/** Bookings along the working day. Overlapping ones take rows of their own. */
function Timeline({ bookings, config, now, onOpen }) {
  const { label } = useEnums();
  const range = visibleRange(config, [now.today], bookings);
  const percent = (minutes) => `${(minutes / (range.to - range.from)) * 100}%`;
  const hours = Array.from({ length: (range.to - range.from) / 60 }, (_, index) => range.from + index * 60);
  const placed = layoutLanes(bookings);
  const rows = Math.max(1, ...placed.map(({ lane }) => lane + 1));
  return (
    <div>
      <ol
        aria-hidden
        className="type-figure flex text-sm font-normal text-muted-foreground"
      >
        {hours.map((hour) => (
          <li key={hour} className="flex-1 border-l border-border pb-1 pl-1.5">
            {formatTime(hour)}
          </li>
        ))}
      </ol>
      <div className="relative" style={{ height: `${rows * ROW}rem` }}>
        <div aria-hidden className="absolute inset-0 flex">
          {hours.map((hour) => (
            <span key={hour} className="flex-1 border-l border-border" />
          ))}
        </div>
        <ul>
          {placed.map((booking) => (
            <li
              key={booking._id}
              className="absolute p-px"
              style={{
                left: percent(booking.startMinute - range.from),
                width: percent(booking.endMinute - booking.startMinute),
                top: `${booking.lane * ROW}rem`,
                height: `${ROW}rem`,
              }}
            >
              <button
                type="button"
                onClick={() => onOpen(booking)}
                className={cn(
                  'size-full overflow-hidden px-2 py-1 text-left text-sm leading-tight -outline-offset-2',
                  bookingLook(booking.status),
                )}
              >
                <span className="type-figure block font-semibold">{formatTime(booking.startMinute)}</span>
                <span className="line-clamp-2">{booking.serviceName}</span>
                <span className="sr-only">
                  , {booking.name}, {label('bookingStatus', booking.status)}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {now.minute >= range.from && now.minute <= range.to && (
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-y-1 z-10 w-0.5 bg-brand-ink"
            style={{ left: percent(now.minute - range.from) }}
          />
        )}
      </div>
    </div>
  );
}

export function WorkshopDay() {
  const { t } = useTranslation();
  const { lang } = useSite();
  const now = useNow();
  const config = useBookingConfig();
  const hasRoom = useMediaQuery('(min-width: 64rem)');
  const [open, setOpen] = useState(null);
  const { data, isError, refetch } = useQuery(calendarQuery(now.today, now.today));
  const bookings = data?.filter(isActive);
  const props = { bookings, config, now, onOpen: setOpen };
  return (
    <Panel
      title={t('admin.dashboard.today', { date: formatDate(now.today, lang) })}
      actions={
        <Button variant="link" to="/calendar" className="px-0">
          {t('admin.dashboard.openCalendar')}
        </Button>
      }
    >
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : !bookings ? (
        <Skeleton className="h-24" />
      ) : !bookings.length ? (
        <p className="text-muted-foreground">
          {t(openingHours(config, now.today) ? 'admin.calendar.free' : 'admin.calendar.closed')}
        </p>
      ) : hasRoom ? (
        <Timeline {...props} />
      ) : (
        <Agenda {...props} dates={[now.today]} titled={false} />
      )}
      <BookingDrawer booking={open} onClose={() => setOpen(null)} />
    </Panel>
  );
}
