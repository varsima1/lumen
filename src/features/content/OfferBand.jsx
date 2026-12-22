import { useTranslation } from 'react-i18next';
import { formatDate } from '@lumen/shared-utils/format';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { PHOTOS } from '../../lib/photos.js';
import { Markdown } from './Markdown.jsx';

/** One offer as a wide photograph with its text beside it. `flip` puts the photograph on the right. */
export function OfferBand({ offer, flip = false, as: Heading = 'h3' }) {
  const { t } = useTranslation();
  const { pick, lang, to } = useSite();
  const link = offer.link || (offer.products.length ? `/products?offer=${offer._id}` : '');
  return (
    <article className="grid lg:min-h-[27rem] lg:grid-cols-12">
      <div
        className={cn(
          'relative aspect-[16/9] overflow-hidden lg:col-span-7 lg:aspect-auto',
          flip && 'lg:order-2',
        )}
      >
        <Picture
          media={offer.image ?? PHOTOS['wheel-nut']}
          alt=""
          sizes="(min-width: 64rem) 60vw, 100vw"
          className="absolute inset-0 size-full object-cover"
        />
      </div>
      <div
        className={cn(
          'flex flex-col items-start justify-center gap-5 py-10 lg:col-span-5 lg:py-16',
          flip ? 'band-start lg:pr-14' : 'band-end lg:pl-14',
        )}
      >
        {(pick(offer.badge) || offer.isSample) && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium text-night-muted">
            {pick(offer.badge)}
            {offer.isSample && <SampleBadge />}
          </p>
        )}
        <Heading className="type-title">{pick(offer.title)}</Heading>
        <Markdown className="max-w-[52ch] space-y-3 text-lg leading-relaxed text-night-muted">
          {pick(offer.description)}
        </Markdown>
        {offer.endsAt && (
          <p className="text-sm">{t('offers.until', { date: formatDate(offer.endsAt, lang) })}</p>
        )}
        {link && (
          <Button variant="onDark" to={to(link)} aria-label={`${t('offers.view')}: ${pick(offer.title)}`}>
            {t('offers.view')}
          </Button>
        )}
      </div>
    </article>
  );
}

/** Offers stacked without gaps, the photographs changing sides. */
export const OfferBands = ({ offers, as }) => (
  <div className="dark night-surface">
    {offers.map((offer, index) => (
      <OfferBand key={offer._id} offer={offer} flip={index % 2 === 1} as={as} />
    ))}
  </div>
);
