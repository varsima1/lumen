import { useState } from 'react';
import { CalendarClockIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { formatDate, formatDateTime, formatTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { ContactActions } from '@/features/requests/ContactActions.jsx';
import { Facts } from '@/features/requests/Facts.jsx';
import { BOOKING_COURSE } from '@/features/requests/lifecycle.js';
import { Notes } from '@/features/requests/Notes.jsx';
import { StatusActions } from '@/features/requests/StatusActions.jsx';
import { StatusCourse } from '@/features/requests/StatusCourse.jsx';
import { useCan } from '@/features/useAdmin.js';
import { isActive } from './schedule.js';
import { RescheduleForm } from './RescheduleForm.jsx';

/** Everything needed to work on one booking: state, time, person, vehicle and remarks. */
export function BookingDetail({ record }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const canWrite = useCan()('bookings:write');
  const [moving, setMoving] = useState(false);
  return (
    <div className="@container space-y-7">
      <StatusCourse course={BOOKING_COURSE} status={record.status} enumName="bookingStatus" />
      <div>
        <p className="type-figure text-2xl leading-tight font-semibold">
          {formatDate(record.date, lang)}, {formatTime(record.startMinute)}–{formatTime(record.endMinute)}
        </p>
        <p className="mt-1 text-muted-foreground">
          {t('admin.calendar.duration', { count: record.endMinute - record.startMinute })}
        </p>
      </div>
      {canWrite &&
        (moving ? (
          <RescheduleForm booking={record} onDone={() => setMoving(false)} />
        ) : (
          <div className="flex flex-wrap gap-2">
            <StatusActions
              resource="bookings"
              record={record}
              course={BOOKING_COURSE}
              enumName="bookingStatus"
            />
            {isActive(record) && record.status !== 'completed' && (
              <Button variant="outline" onClick={() => setMoving(true)}>
                <CalendarClockIcon aria-hidden />
                {t('admin.calendar.reschedule')}
              </Button>
            )}
          </div>
        ))}
      <Facts
        items={[
          [t('form.name'), record.name],
          [
            t('admin.field.vehicle'),
            [record.vehicle?.label, record.vehicle?.year].filter(Boolean).join(', '),
          ],
          [t('form.message'), record.message],
          [t('admin.field.language'), record.lang && t(`admin.language.${record.lang}`)],
          [t('admin.field.createdAt'), formatDateTime(record.createdAt, lang)],
        ]}
      />
      <ContactActions record={record} />
      <Notes resource="bookings" record={record} canWrite={canWrite} />
    </div>
  );
}
