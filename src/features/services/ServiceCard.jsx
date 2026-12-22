import { ArrowRightIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatPrice } from '@lumen/shared-utils/format';
import { Icon } from '@lumen/ui/components/Icon';
import { Picture } from '@lumen/ui/components/Picture';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Usual duration and starting price, as two plain values. */
export function ServiceMeta({ service, className }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  return (
    <p className={cn('flex flex-wrap gap-x-6 gap-y-1 text-muted-foreground', className)}>
      <span>{t('services.duration', { minutes: service.durationMinutes })}</span>
      {settings.showPrices && service.priceFromTetri != null && (
        <span className="type-figure text-foreground">
          {t('services.priceFrom', { price: formatPrice(service.priceFromTetri) })}
        </span>
      )}
    </p>
  );
}

/** One service across the full width of a list: name and summary left, terms right. */
export function ServiceCard({ service, as: Heading = 'h2' }) {
  const { pick, linkTo } = useSite();
  return (
    <article className="group relative grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-t border-border py-7 lg:grid-cols-12 lg:gap-x-10 lg:py-9">
      <div className="col-span-2 min-w-0 lg:col-span-7">
        <Heading className="text-2xl leading-tight font-semibold lg:text-3xl">
          <Link
            to={linkTo('services', service)}
            className="decoration-brand-ink decoration-2 underline-offset-[0.3em] after:absolute after:inset-0 group-hover:underline"
          >
            {pick(service.name)}
          </Link>
        </Heading>
        <p className="mt-2.5 max-w-[58ch] text-lg leading-relaxed text-muted-foreground">
          {pick(service.summary)}
        </p>
      </div>
      <ServiceMeta service={service} className="lg:col-span-3 lg:flex-col" />
      <div className="flex items-center justify-end gap-6 lg:col-span-2">
        {service.image ? (
          <Picture
            media={service.image}
            alt=""
            sizes="10rem"
            className="hidden aspect-[3/2] w-36 rounded-md object-cover lg:block"
          />
        ) : (
          <Icon name={service.icon} className="hidden size-8 text-muted-foreground lg:block" />
        )}
        <ArrowRightIcon
          className="size-6 shrink-0 transition-transform duration-240 group-hover:translate-x-1.5"
          aria-hidden
        />
      </div>
    </article>
  );
}
