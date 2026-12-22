import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { DatePicker } from '@lumen/ui/components/DatePicker';
import { TextField } from '@lumen/ui/components/Field';
import { cn } from '@lumen/ui/lib/utils';
import { formatTime, todayIso } from '@lumen/shared-utils/format';
import { calendarQuery } from '@/features/adminQueries.js';
import { useRecordActions } from '@/features/useAdmin.js';
import { FieldGroup } from '@/features/form/fields/FieldGroup.jsx';
import { isActive, openingHours, startTimes } from './schedule.js';
import { useBookingConfig } from './useBookingConfig.js';

const toMinutes = (text) => {
  const [hours, minutes] = text.split(':').map(Number);
  return hours * 60 + minutes;
};

function StartTimes({ times, value, onChange }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1.5">
      {times.map(({ start, free }) => (
        <button
          key={start}
          type="button"
          aria-pressed={start === value}
          onClick={() => onChange(start)}
          className={cn(
            'type-figure min-h-12 rounded-md border px-2 py-1 leading-tight transition-colors',
            start === value
              ? 'border-foreground bg-foreground text-background'
              : 'border-input hover:border-foreground',
          )}
        >
          {formatTime(start)}
          {free !== null && (
            <span
              className={cn(
                'block text-xs font-normal',
                start === value ? 'opacity-80' : free ? 'text-muted-foreground' : 'text-danger',
              )}
            >
              {free ? t('admin.calendar.placesFree', { count: free }) : t('admin.calendar.full')}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** New date and time. Full times stay selectable: a request that is not confirmed may wait there. */
export function RescheduleForm({ booking, onDone }) {
  const { t } = useTranslation();
  const config = useBookingConfig();
  const { change } = useRecordActions('bookings');
  const [date, setDate] = useState(booking.date);
  const [start, setStart] = useState(booking.startMinute);
  const duration = booking.endMinute - booking.startMinute;
  const { data } = useQuery(calendarQuery(date, date));
  const others = (data ?? []).filter((item) => item._id !== booking._id && isActive(item));
  const times = startTimes({ config, date, duration, bookings: others });
  const unchanged = date === booking.date && start === booking.startMinute;
  const save = () =>
    change.mutate({ id: booking._id, data: { date, startMinute: start } }, { onSuccess: onDone });
  return (
    <div className="space-y-4">
      <DatePicker
        label={t('admin.field.date')}
        value={date}
        onChange={setDate}
        min={booking.date < todayIso() ? booking.date : todayIso()}
        isClosed={(day) => !openingHours(config, day)}
        className="max-w-72"
      />
      {times.length > 0 ? (
        <FieldGroup label={t('booking.time')}>
          <StartTimes times={times} value={start} onChange={setStart} />
        </FieldGroup>
      ) : (
        <TextField
          type="time"
          label={t('booking.time')}
          hint={t('admin.calendar.closedHint')}
          value={formatTime(start)}
          onChange={(event) => event.target.value && setStart(toMinutes(event.target.value))}
          className="max-w-72"
        />
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="dark" busy={change.isPending} disabled={unchanged} onClick={save}>
          {t('admin.calendar.move')}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  );
}
