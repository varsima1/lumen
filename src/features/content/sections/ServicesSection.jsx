import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Picture } from '@lumen/ui/components/Picture';
import { useSite } from '../../../contexts/SiteContext.jsx';
import { PHOTOS } from '../../../lib/photos.js';
import { servicesQuery } from '../../../services/queries.js';
import { ServiceLedger } from '../ServiceLedger.jsx';
import { SectionButton } from './SectionButton.jsx';

const BOOKING_LINK = '/booking';

/** The workshop: a photograph that runs to the edge of the screen beside the ruled list of work. */
export function ServicesSection({ data }) {
  const { t } = useTranslation();
  const { pick, to, settings } = useSite();
  const { data: services } = useSuspenseQuery(servicesQuery());
  const shown = [...services]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, data.limit ?? 6);
  if (!shown.length) return null;
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[5fr_7fr]">
      <div className="relative aspect-[4/3] overflow-hidden bg-night lg:aspect-auto">
        <Picture
          media={PHOTOS.workshop}
          alt=""
          sizes="(min-width: 64rem) 42vw, 100vw"
          className="absolute inset-0 size-full object-cover"
        />
      </div>
      <div className="band-end py-14 lg:py-24 lg:pl-16 xl:pl-24">
        {pick(data.eyebrow) && <p className="mb-3 font-medium text-muted-foreground">{pick(data.eyebrow)}</p>}
        <h2 className="type-title">{pick(data.title)}</h2>
        {pick(data.subtitle) && (
          <p className="mt-4 max-w-[60ch] text-lg text-muted-foreground">{pick(data.subtitle)}</p>
        )}
        <ServiceLedger services={shown} className="mt-8 lg:mt-10" />
        <div className="mt-8 flex flex-wrap gap-3">
          {settings.booking.enabled && (
            <Button size="lg" to={to(BOOKING_LINK)}>
              {t('booking.title')}
            </Button>
          )}
          <SectionButton data={data} size="lg" />
        </div>
      </div>
    </section>
  );
}
