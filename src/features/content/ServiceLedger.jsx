import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatPrice } from '@lumen/shared-utils/format';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Price list of the workshop: name, usual duration and the starting price, one ruled line each. */
export function ServiceLedger({ services, as: Heading = 'h3', className }) {
  const { t } = useTranslation();
  const { pick, linkTo, settings } = useSite();
  return (
    <ul className={cn('border-b border-border', className)}>
      {services.map((service) => (
        <li key={service._id} className="border-t border-border">
          <Link
            to={linkTo('services', service)}
            className="group grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-0.5 py-4 sm:grid-cols-[1fr_9rem_8rem]"
          >
            <Heading className="type-item text-lg break-words transition-colors group-hover:text-brand-ink lg:text-xl">
              {pick(service.name)}
            </Heading>
            <span className="text-sm whitespace-nowrap text-muted-foreground sm:text-base">
              {t('services.duration', { minutes: service.durationMinutes })}
            </span>
            {settings.showPrices && (
              <span className="type-figure whitespace-nowrap max-sm:col-start-2 sm:text-right">
                {service.priceFromTetri != null &&
                  t('services.priceFrom', { price: formatPrice(service.priceFromTetri) })}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
