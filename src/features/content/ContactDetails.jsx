import { useTranslation } from 'react-i18next';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { mapHref, messengerLinks, telHref } from '../../lib/contact.js';
import { timeRange, weekOrder } from '../../lib/openingHours.js';

const LINK =
  'inline-flex min-h-11 items-center underline decoration-border decoration-1 underline-offset-[0.4em] hover:decoration-current';

export function OpeningHours({ className }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  return (
    <dl className={cn('divide-y divide-border border-y border-border', className)}>
      {weekOrder(settings.booking.hours).map((entry) => (
        <div key={entry.day} className="flex justify-between gap-6 py-2.5">
          <dt>{t(`weekday.${entry.day}`)}</dt>
          <dd className={entry.closed ? 'text-muted-foreground' : 'type-figure'}>
            {timeRange(entry) ?? t('contact.closed')}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Phone, e-mail and messengers: the ways to reach a person. */
function ContactChannels() {
  const { t } = useTranslation();
  const { contact } = useSite().settings;
  return (
    <div>
      {contact.phone && (
        <a
          href={telHref(contact.phone)}
          className="type-figure quiet-link flex min-h-12 items-center text-[clamp(1.75rem,3vw,2.75rem)] leading-tight"
        >
          {contact.phone}
        </a>
      )}
      <p className="mt-2 flex flex-wrap gap-x-7">
        {contact.email && (
          <a href={`mailto:${contact.email}`} className={LINK}>
            {contact.email}
          </a>
        )}
        {messengerLinks(contact).map(([name, href]) => (
          <a key={name} href={href} rel="noopener noreferrer" className={LINK}>
            {name}
          </a>
        ))}
      </p>
      {contact.isSample && (
        <p className="mt-4 flex max-w-[56ch] flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <SampleBadge />
          {t('contact.sampleNotice')}
        </p>
      )}
    </div>
  );
}

function Locations() {
  const { t } = useTranslation();
  const { locations, pick } = useSite();
  return locations.map((location) => (
    <address key={location._id} className="not-italic">
      <strong className="type-item block text-lg">{pick(location.title)}</strong>
      <span className="text-muted-foreground">{pick(location.address)}</span>
      {mapHref(location) && (
        <a href={mapHref(location)} rel="noopener noreferrer" target="_blank" className={cn(LINK, 'flex')}>
          {t('contact.openMap')}
        </a>
      )}
    </address>
  ));
}

/** Every way to reach the company, without the opening hours. */
export const ContactDetails = ({ className }) => (
  <div className={cn('space-y-8', className)}>
    <ContactChannels />
    <Locations />
  </div>
);
