import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Logo } from '@lumen/ui/components/Logo';
import { ThemeSwitcher } from '@lumen/ui/components/ThemeSwitcher';
import { useSite } from '../../contexts/SiteContext.jsx';
import { mapHref, messengerLinks, socialLinks, telHref } from '../../lib/contact.js';
import { groupedHours } from '../../lib/openingHours.js';
import { consentStore } from '../common/analyticsConsent.js';
import { SmartLink } from '../common/SmartLink.jsx';
import { visibleChildren, visibleItems } from './menus.js';
import { SiteLanguageMenu } from './SiteLanguageMenu.jsx';

const LINK = 'quiet-link inline-flex min-h-11 items-center text-night-muted hover:text-white lg:min-h-9';
const COLUMN_TITLE = 'mb-3 font-semibold text-white';

function Hours() {
  const { t } = useTranslation();
  const { settings } = useSite();
  return (
    <div>
      <h2 className={COLUMN_TITLE}>{t('contact.hours')}</h2>
      <dl className="space-y-2 text-night-muted">
        {groupedHours(settings.booking.hours).map(({ from, to, range }) => (
          <div key={from}>
            <dt>
              {t(`weekday.${from}`)}
              {to !== from && ` – ${t(`weekday.${to}`)}`}
            </dt>
            <dd className={range ? 'type-figure text-white' : undefined}>{range ?? t('contact.closed')}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Contacts() {
  const { t } = useTranslation();
  const { settings, locations, pick } = useSite();
  const { contact, social } = settings;
  const [location] = locations;
  const map = location && mapHref(location);
  const external = [...messengerLinks(contact), ...socialLinks(social)];
  return (
    <div className="lg:col-span-5">
      <address className="grid justify-items-start not-italic">
        {contact.phone && (
          <a
            href={telHref(contact.phone)}
            className="type-figure quiet-link flex min-h-11 items-center text-[clamp(1.75rem,3vw,2.75rem)] leading-tight"
          >
            {contact.phone}
          </a>
        )}
        {contact.email && (
          <a href={`mailto:${contact.email}`} className={`${LINK} mt-2 text-lg`}>
            {contact.email}
          </a>
        )}
        {location && <span className="mt-1 max-w-[36ch] text-night-muted">{pick(location.address)}</span>}
        {map && (
          <a href={map} rel="noopener noreferrer" target="_blank" className={`${LINK} underline!`}>
            {t('contact.openMap')}
          </a>
        )}
      </address>
      {contact.isSample && (
        <p className="mt-4 flex max-w-[52ch] flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-night-muted">
          <SampleBadge />
          {t('contact.sampleNotice')}
        </p>
      )}
      {external.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-x-6">
          {external.map(([name, href]) => (
            <li key={name}>
              <a href={href} rel="noopener noreferrer" className={LINK}>
                {name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Safari on iPhone shows the page background below the end of the page, behind its floating toolbar.
 * While the footer is on screen that background takes the footer's colour instead of a pale strip.
 */
function useDarkPageEnd(ref) {
  useEffect(() => {
    const root = document.documentElement;
    const observer = new IntersectionObserver(([entry]) =>
      root.toggleAttribute('data-footer-visible', entry.isIntersecting),
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      root.removeAttribute('data-footer-visible');
    };
  }, [ref]);
}

export function Footer() {
  const { t } = useTranslation();
  const ref = useRef(null);
  useDarkPageEnd(ref);
  const { settings, menus, pick, to } = useSite();
  return (
    <footer ref={ref} className="dark night-surface border-t border-night-line">
      <div className="container-site grid gap-x-10 gap-y-14 pt-16 pb-14 lg:grid-cols-12 lg:pt-28 lg:pb-24">
        <Contacts />
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-7">
          {visibleItems(menus.footer).map((group) => (
            <nav key={pick(group.label)} aria-label={pick(group.label)}>
              <h2 className={COLUMN_TITLE}>{pick(group.label)}</h2>
              <ul>
                {visibleChildren(group).map((item) => (
                  <li key={item.link}>
                    <SmartLink link={item.link} className={LINK}>
                      {pick(item.label)}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <Hours />
        </div>
      </div>
      <div className="container-site">
        <div className="grid gap-x-10 gap-y-6 border-t border-night-line py-6 lg:flex lg:items-center">
          <Link to={to('/')} aria-label={t('nav.homeLink')} className="flex min-h-11 items-center">
            <Logo settings={settings} onDark />
          </Link>
          <ul className="flex flex-wrap items-center gap-x-6 text-sm text-night-muted lg:grow">
            <li>
              © {new Date().getFullYear()} {pick(settings.siteName)}
            </li>
            {visibleItems(menus.legal).map((item) => (
              <li key={item.link}>
                <SmartLink link={item.link} className={LINK}>
                  {pick(item.label)}
                </SmartLink>
              </li>
            ))}
            <li>
              <Link to={to('/credits')} className={LINK}>
                {t('credits.title')}
              </Link>
            </li>
            {settings.seo.analyticsId && (
              <li>
                <button type="button" onClick={() => consentStore.set(null)} className={LINK}>
                  {t('nav.statistics')}
                </button>
              </li>
            )}
          </ul>
          <div className="-mx-3 flex flex-wrap items-center justify-between gap-x-6 lg:mx-0">
            <SiteLanguageMenu />
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </footer>
  );
}
