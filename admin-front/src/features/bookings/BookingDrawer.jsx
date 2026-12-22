import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Drawer } from '@lumen/ui/components/Drawer';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { useSite } from '@/contexts/SiteContext.jsx';
import { recordQuery } from '@/features/adminQueries.js';
import { BookingDetail } from './BookingDetail.jsx';

/** The booking beside the calendar. `booking` is its entry in the calendar, shown until details load. */
export function BookingDrawer({ booking, onClose }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { data, isError, refetch } = useQuery(recordQuery('bookings', booking?._id));
  return (
    <Drawer
      open={Boolean(booking)}
      onClose={onClose}
      title={pick(data?.service?.name) || booking?.serviceName || ''}
    >
      {isError ? <ErrorState onRetry={refetch} /> : !data && <Skeleton className="h-96" />}
      {data && (
        <>
          <BookingDetail record={data} />
          <p className="mt-6 text-sm">
            <Link
              to={`/bookings/${data._id}`}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {t('admin.calendar.openPage', { number: data.number })}
            </Link>
          </p>
        </>
      )}
    </Drawer>
  );
}
