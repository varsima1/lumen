import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Seo } from '../components/common/Seo.jsx';
import { PageHero } from '../components/layout/PageHero.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { Banners } from '../features/content/Banners.jsx';
import { ServiceCard } from '../features/services/ServiceCard.jsx';
import { PHOTOS } from '../lib/photos.js';
import { servicesQuery } from '../services/queries.js';

export default function ServicesPage() {
  const { t } = useTranslation();
  const { to, settings } = useSite();
  const { data: services } = useSuspenseQuery(servicesQuery());
  return (
    <>
      <Seo title={t('services.title')} description={t('services.text')} />
      <PageHero title={t('services.title')} text={t('services.text')} media={PHOTOS.workshop}>
        {settings.booking.enabled && (
          <Button size="lg" to={to('/booking')} className="justify-self-start">
            {t('booking.title')}
          </Button>
        )}
      </PageHero>
      <Banners placement="services" />
      <ul className="container-site py-10 lg:py-20">
        {services.map((service) => (
          <li key={service._id}>
            <ServiceCard service={service} />
          </li>
        ))}
      </ul>
    </>
  );
}
