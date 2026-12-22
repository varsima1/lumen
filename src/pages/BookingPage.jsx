import { useSuspenseQuery } from '@tanstack/react-query';
import { CalendarXIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { BookingForm } from '../features/services/BookingForm.jsx';
import { servicesQuery } from '../services/queries.js';

export default function BookingPage() {
  const { t } = useTranslation();
  const { settings, to } = useSite();
  const services = useSuspenseQuery(servicesQuery()).data.filter(({ bookable }) => bookable);
  const open = settings.booking.enabled && services.length > 0;
  return (
    <div className="container-site pb-16 lg:pb-24">
      <Seo
        title={t('booking.title')}
        description={t('booking.text')}
        pathFor={() => '/booking'}
        hasFilters={false}
      />
      <PageHeading title={t('booking.title')} text={t('booking.text')} />
      {open ? (
        <BookingForm services={services} />
      ) : (
        <EmptyState icon={CalendarXIcon} title={t('booking.closed')} text={t('booking.byContact')}>
          <Button to={to('/contact')}>{t('contact.write')}</Button>
        </EmptyState>
      )}
    </div>
  );
}
