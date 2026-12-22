import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { formatTime } from '@lumen/shared-utils/format';
import { useEnums } from '@/features/useAdmin.js';
import { bookingLook } from './bookingLook.js';
import { layoutLanes, openingHours } from './schedule.js';

const SHORT = 45;

function Block({ booking, range, onOpen, detailed }) {
  const { label } = useEnums();
  const { startMinute, endMinute, lane, lanes } = booking;
  const percent = (minutes) => `${(minutes / (range.to - range.from)) * 100}%`;
  return (
    <li
      className="absolute p-px"
      style={{
        top: percent(startMinute - range.from),
        height: percent(endMinute - startMinute),
        left: `${(lane / lanes) * 100}%`,
        width: `${100 / lanes}%`,
      }}
    >
      <button
        type="button"
        onClick={() => onOpen(booking)}
        className={cn(
          'flex size-full flex-col items-start overflow-hidden px-1.5 py-1 text-left text-sm leading-tight -outline-offset-2 hover:brightness-95 dark:hover:brightness-125',
          bookingLook(booking.status),
        )}
      >
        <span className="type-figure font-semibold">
          {formatTime(startMinute)}
          {(detailed || lanes === 1) && `–${formatTime(endMinute)}`}
        </span>
        <span className={cn('max-w-full', endMinute - startMinute <= SHORT && !detailed && 'truncate')}>
          {booking.serviceName}
        </span>
        {(detailed || endMinute - startMinute > SHORT) && (
          <span className="max-w-full text-muted-foreground">
            {booking.name}
            {detailed && booking.vehicle?.label && `, ${booking.vehicle.label}`}
          </span>
        )}
        <span className="sr-only">, {label('bookingStatus', booking.status)}</span>
      </button>
    </li>
  );
}

/** Bookings of one date on a time scale. Hours outside the opening times are shaded. */
export function DayColumn({ date, bookings, config, range, now, onOpen, detailed }) {
  const { t } = useTranslation();
  const day = openingHours(config, date);
  const percent = (minutes) => `${((minutes - range.from) / (range.to - range.from)) * 100}%`;
  return (
    <div className="relative h-full border-l border-border">
      {day ? (
        <>
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 bg-muted"
            style={{ height: percent(day.open) }}
          />
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 bg-muted"
            style={{ top: percent(day.close) }}
          />
        </>
      ) : (
        <span className="absolute inset-0 bg-muted p-2 text-sm text-muted-foreground">
          {t('admin.calendar.closed')}
        </span>
      )}
      <ul>
        {layoutLanes(bookings).map((booking) => (
          <Block key={booking._id} {...{ booking, range, onOpen, detailed }} />
        ))}
      </ul>
      {now >= range.from && now <= range.to && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-brand-ink"
          style={{ top: percent(now) }}
        />
      )}
    </div>
  );
}
