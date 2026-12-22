import { useEffect, useRef } from 'react';
import { ArrowRightIcon, PhoneIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@lumen/ui/components/accordion';
import { Drawer } from '@lumen/ui/components/Drawer';
import { ThemeSwitcher } from '@lumen/ui/components/ThemeSwitcher';
import { useSite } from '../../contexts/SiteContext.jsx';
import { messengerLinks, telHref } from '../../lib/contact.js';
import { SmartLink } from '../common/SmartLink.jsx';
import { CATALOG_LINK, childrenOf, rootsOf, visibleItems } from './menus.js';
import { usePersonalLinks } from './personalLinks.js';
import { SiteLanguageMenu } from './SiteLanguageMenu.jsx';

const LINE = 'flex min-h-11 items-center justify-between gap-4';

function CategoryAccordion() {
  const { t } = useTranslation();
  const { categories, pick, linkTo } = useSite();
  return (
    <Accordion type="single" collapsible>
      {rootsOf(categories).map((root) => {
        const address = linkTo('categories', root);
        const children = childrenOf(categories, root._id);
        if (!children.length)
          return (
            <div key={root._id} className="border-b border-border last:border-b-0">
              <Link to={address} className="flex min-h-13 items-center py-2 text-lg font-medium">
                {pick(root.name)}
              </Link>
            </div>
          );
        return (
          <AccordionItem key={root._id} value={root._id}>
            <AccordionTrigger className="min-h-13 py-2 text-lg font-medium">
              {pick(root.name)}
            </AccordionTrigger>
            <AccordionContent className="pb-4 pl-4 [&_a]:no-underline">
              <ul>
                {[...children, null].map((child) => (
                  <li key={child?._id ?? 'all'}>
                    <Link
                      to={child ? linkTo('categories', child) : address}
                      className={child ? `${LINE} text-muted-foreground` : `${LINE} font-semibold`}
                    >
                      {child ? pick(child.name) : t('nav.allIn', { name: pick(root.name) })}
                    </Link>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

function Contacts() {
  const { settings } = useSite();
  const { contact } = settings;
  if (!contact.phone && !contact.email) return null;
  return (
    <div className="border-t border-border pt-5">
      {contact.phone && (
        <a href={telHref(contact.phone)} className={`${LINE} type-figure text-xl`}>
          {contact.phone}
          <PhoneIcon className="size-5 text-muted-foreground" aria-hidden />
        </a>
      )}
      <p className="flex flex-wrap gap-x-6">
        {[
          ...(contact.email ? [[contact.email, `mailto:${contact.email}`]] : []),
          ...messengerLinks(contact),
        ].map(([name, href]) => (
          <a key={name} href={href} rel="noopener noreferrer" className={`${LINE} text-muted-foreground`}>
            {name}
          </a>
        ))}
      </p>
    </div>
  );
}

/** Full-screen menu for phones and small tablets. */
export function MobileMenu({ open, onClose }) {
  const { t } = useTranslation();
  const { menus, pick } = useSite();
  const { pathname } = useLocation();
  const personal = usePersonalLinks();
  const items = visibleItems(menus.header);
  const catalog = items.find(({ link }) => link === CATALOG_LINK);
  const buttonRef = useRef(null);
  const openedOn = useRef(null);
  // Also when the visitor goes back while the menu is open.
  useEffect(() => onClose(), [pathname, onClose]);
  function onOpenAutoFocus(event) {
    event.preventDefault();
    buttonRef.current = document.activeElement;
    openedOn.current = window.location.pathname;
    event.currentTarget.focus({ preventScroll: true });
  }
  /** After choosing a link, focus belongs to the new page and not to the menu button. */
  function onCloseAutoFocus(event) {
    event.preventDefault();
    if (openedOn.current === window.location.pathname) buttonRef.current?.focus({ preventScroll: true });
  }
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('nav.menu')}
      className="dark night-surface sm:max-w-none"
      bodyClassName="py-0"
      onOpenAutoFocus={onOpenAutoFocus}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <nav
        aria-label={t('nav.menu')}
        onClick={(event) => event.target.closest('a') && onClose()}
        className="container-site grid gap-10 px-0! py-6 md:grid-cols-2"
      >
        <div>
          {catalog && (
            <SmartLink
              link={catalog.link}
              className="type-title mb-2 flex min-h-13 items-center justify-between text-[1.75rem]"
            >
              {pick(catalog.label)}
              <ArrowRightIcon className="size-6" aria-hidden />
            </SmartLink>
          )}
          <CategoryAccordion />
        </div>
        <div>
          <ul>
            {items
              .filter((item) => item !== catalog)
              .map((item) => (
                <li key={item.link}>
                  <SmartLink
                    link={item.link}
                    className="type-title flex min-h-13 items-center py-2 text-[1.75rem]"
                  >
                    {pick(item.label)}
                  </SmartLink>
                </li>
              ))}
          </ul>
          <ul className="mt-6 grid grid-cols-2 gap-x-6 border-t border-border pt-4">
            {personal.map(({ to, label, count }) => (
              <li key={to}>
                <Link
                  to={to}
                  aria-label={count ? `${t(label)} (${count})` : undefined}
                  className={`${LINE} justify-start! text-muted-foreground`}
                >
                  {t(label)}
                  {count > 0 && <span className="type-figure text-foreground">{count}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4 md:col-span-2">
          <Contacts />
          <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-border pt-4 pb-2">
            <SiteLanguageMenu className="-ml-3" />
            <ThemeSwitcher className="-mr-3" />
          </div>
        </div>
      </nav>
    </Drawer>
  );
}
