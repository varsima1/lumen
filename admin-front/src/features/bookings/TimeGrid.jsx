import { useTranslation } from 'react-i18next';
import { cn } from '@lumen/ui/lib/utils';
import { weekdayOf } from '@lumen/ui/lib/calendar';
import { formatTime } from '@lumen/shared-utils/format';
import { DayColumn } from './DayColumn.jsx';
import { openingHours, peakLoad, visibleRange } from './schedule.js';

const HOUR_HEIGHT = { week: 3.75, day: 5 };

/** Confirmed work against the number of places, at the busiest moment of the day. */
function DayLoad({ date, bookings, config }) {
  const { t } = useTranslation();
  const day = openingHours(config, date);
  if (!day || !config.capacity) return null;
  const confirmed = bookings.filter(({ status }) => status === 'confirmed');
  const load = peakLoad(confirmed, day.open, day.close);
  return (
    <span className={cn('block text-sm', load >= config.capacity ? 'text-warning' : 'text-muted-foreground')}>
      {t('admin.calendar.load', { load, capacity: config.capacity })}
    </span>
  );
}

/** One or seven days on a shared time scale. */
export function TimeGrid({ dates, bookings, config, now, onOpen, onDay }) {
  const { t } = useTranslation();
  const range = visibleRange(config, dates, bookings);
  const hours = Array.from({ length: (range.to - range.from) / 60 }, (_, index) => range.from + index * 60);
  const isDay = dates.length === 1;
  const height = `${hours.length * HOUR_HEIGHT[isDay ? 'day' : 'week']}rem`;
  const columns = { gridTemplateColumns: `3.25rem repeat(${dates.length}, minmax(0, 1fr))` };
  const ofDate = (date) => bookings.filter((booking) => booking.date === date);
  return (
    <div className="border-t border-foreground/80">
      <div className="sticky top-16 z-20 grid border-b border-border bg-background" style={columns}>
        <span />
        {dates.map((date) => {
          const isToday = date === now.today;
          return (
            <h2 key={date} className="border-l border-border px-2 py-2 leading-tight">
              <button
                type="button"
                disabled={isDay}
                aria-current={isToday ? 'date' : undefined}
                onClick={() => onDay(date)}
                className="text-left enabled:hover:underline"
              >
                <span
                  className={cn(
                    'type-figure text-lg font-semibold',
                    isToday && 'shadow-[inset_0_-2px_0_var(--brand-ink)]',
                  )}
                >
                  {Number(date.slice(8))}
                </span>{' '}
                <span className="text-[0.9375rem]">{t(`weekday.${weekdayOf(date)}`)}</span>
              </button>
              <DayLoad {...{ date, config }} bookings={ofDate(date)} />
            </h2>
          );
        })}
      </div>
      <div className="relative grid" style={{ ...columns, height }}>
        <div aria-hidden className="pointer-events-none absolute inset-0 left-13 grid auto-rows-fr">
          {hours.map((hour) => (
            <span key={hour} className="border-b border-border/70" />
          ))}
        </div>
        <ol aria-hidden className="grid auto-rows-fr">
          {hours.map((hour) => (
            <li key={hour} className="type-figure pt-0.5 text-sm text-muted-foreground">
              {formatTime(hour)}
            </li>
          ))}
        </ol>
        {dates.map((date) => (
          <DayColumn
            key={date}
            {...{ date, config, range, onOpen }}
            bookings={ofDate(date)}
            detailed={isDay}
            now={date === now.today ? now.minute : undefined}
          />
        ))}
      </div>
    </div>
  );
}
