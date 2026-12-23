import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { slugOf } from '@lumen/shared-contracts/languages';
import { formatPrice } from '@lumen/shared-utils/format';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Seo } from '../components/common/Seo.jsx';
import { PageHero } from '../components/layout/PageHero.jsx';
import { SectionHeading } from '../components/layout/SectionHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { Markdown } from '../features/content/Markdown.jsx';
import { ServiceLedger } from '../features/content/ServiceLedger.jsx';
import { BookingPanel } from '../features/services/BookingPanel.jsx';
import { useOrigin } from '../hooks/useOrigin.js';
import { PHOTOS } from '../lib/photos.js';
import { breadcrumbJsonLd, serviceJsonLd } from '../lib/structuredData.js';
import { serviceQuery, servicesQuery } from '../services/queries.js';
import NotFoundPage from './NotFoundPage.jsx';

const OTHERS = 4;

function Facts({ service }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  return (
    <p className="type-figure flex flex-wrap items-baseline gap-x-8 gap-y-2 text-xl">
      <span>{t('services.duration', { minutes: service.durationMinutes })}</span>
      {settings.showPrices && service.priceFromTetri != null && (
        <span>{t('services.priceFrom', { price: formatPrice(service.priceFromTetri) })}</span>
      )}
    </p>
  );
}

function OtherServices({ current, className }) {
  const { t } = useTranslation();
  const { data: services } = useSuspenseQuery(servicesQuery());
  const others = services.filter(({ _id }) => _id !== current).slice(0, OTHERS);
  if (!others.length) return null;
  return (
    <section className={className}>
      <SectionHeading title={t('nav.otherServices')} className="lg:mb-8" />
      <ServiceLedger services={others} />
    </section>
  );
}

const COLUMNS = 'container-site grid gap-x-10 gap-y-14 py-14 lg:grid-cols-12 lg:py-24';

export default function ServicePage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const origin = useOrigin();
  const site = useSite();
  const { pick, to, linkTo, settings } = site;
  const { data: service } = useSuspenseQuery(serviceQuery(slug));
  if (!service) return <NotFoundPage />;
  const name = pick(service.name);
  const summary = pick(service.summary);
  // The summary already stands on the photograph.
  const description = pick(service.description) === summary ? '' : pick(service.description);
  const hasDetails = Boolean(description) || service.includes.length > 0;
  const trail = [{ label: t('services.title'), to: to('/services') }];
  return (
    <>
      <Seo
        title={pick(service.seo?.title) || name}
        description={pick(service.seo?.description) || summary}
        image={service.image?.url}
        noindex={service.seo?.noindex}
        pathFor={(code) => `/services/${slugOf(service, code)}`}
        jsonLd={[
          serviceJsonLd(service, site, origin),
          breadcrumbJsonLd([...trail, { label: name, to: linkTo('services', service) }], origin),
        ]}
      />
      <PageHero title={name} text={summary} trail={trail} media={service.image ?? PHOTOS.wrenches}>
        {/* The booking panel states the same facts next to the date. */}
        {service.isSample && (
          <p>
            <SampleBadge />
          </p>
        )}
        {!settings.booking.enabled && <Facts service={service} />}
      </PageHero>
      {hasDetails ? (
        <>
          <div className={COLUMNS}>
            <div className="space-y-12 lg:col-span-6">
              {description && <Markdown className="prose-site text-lg">{description}</Markdown>}
              {service.includes.length > 0 && (
                <section>
                  <h2 className="type-item mb-4 text-xl">{t('services.includes')}</h2>
                  <ul className="divide-y divide-border border-y border-border">
                    {service.includes.map((item, index) => (
                      <li key={index} className="py-3.5 text-lg leading-snug">
                        {pick(item)}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            <div className="lg:col-span-5 lg:col-start-8">
              <BookingPanel service={service} />
            </div>
          </div>
          <OtherServices current={service._id} className="container-site pb-16 lg:pb-28" />
        </>
      ) : (
        <div className={COLUMNS}>
          <div className="lg:col-span-5">
            <BookingPanel service={service} />
          </div>
          <OtherServices current={service._id} className="lg:col-span-6 lg:col-start-7" />
        </div>
      )}
    </>
  );
}
