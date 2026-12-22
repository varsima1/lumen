import { CalendarDaysIcon, Trash2Icon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { RowActions } from '@lumen/ui/components/RowActions';
import { useSite } from '@/contexts/SiteContext.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { useRemoval } from '@/features/removal/useRemoval.jsx';
import { useCan } from '@/features/useAdmin.js';
import { BookingDetail } from './BookingDetail.jsx';

/** One booking on its own page, for links from notifications, search and the list. */
export function BookingScreen({ record }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const navigate = useNavigate();
  const canWrite = useCan()('bookings:write');
  const removal = useRemoval('bookings', { onRemoved: () => navigate('/bookings') });
  return (
    <>
      <ScreenHeading title={pick(record.service?.name) || record.serviceName} text={record.number}>
        <Button variant="outline" to={`/calendar?view=day&date=${record.date}`}>
          <CalendarDaysIcon aria-hidden />
          {t('admin.calendar.showDay')}
        </Button>
        {canWrite && (
          <RowActions
            name={record.number}
            items={[
              {
                label: t('admin.action.delete'),
                icon: Trash2Icon,
                danger: true,
                onSelect: () => removal.ask('delete', { id: record._id, name: record.number }),
              },
            ]}
          />
        )}
      </ScreenHeading>
      <div className="max-w-3xl">
        <BookingDetail record={record} />
      </div>
      {removal.dialog}
    </>
  );
}
