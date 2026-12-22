import { ChevronDownIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@lumen/ui/components/dropdown-menu';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { withoutLanguage } from '../../layouts/useScrollMemory.js';
import { SmartLink } from '../common/SmartLink.jsx';
import { CatalogMenu } from './CatalogMenu.jsx';
import { CATALOG_LINK, FINDER_LINK, visibleChildren, visibleItems } from './menus.js';
import { NAV_ITEM } from './navItem.js';

const CATALOG_PAGES = /^\/(products|categories)(\/|$)/;

function NavGroup({ item }) {
  const { pick } = useSite();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(NAV_ITEM, 'group gap-1.5')}>
        {pick(item.label)}
        <ChevronDownIcon className="size-4 transition-transform group-aria-expanded:rotate-180" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto">
        {visibleChildren(item).map((child) => (
          <DropdownMenuItem key={child.link} asChild>
            <SmartLink link={child.link}>{pick(child.label)}</SmartLink>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Main menu from the settings. The catalogue entry opens the category panel; the vehicle finder is not
 * repeated here because the vehicle button stands in the same row.
 */
export function HeaderNav({ className }) {
  const { t } = useTranslation();
  const { menus, pick, to } = useSite();
  const { pathname } = useLocation();
  return (
    <nav aria-label={t('nav.main')} className={className}>
      {visibleItems(menus.header)
        .filter(({ link }) => link !== FINDER_LINK)
        .map((item) => {
          if (item.link === CATALOG_LINK)
            return (
              <CatalogMenu
                key={item.link}
                label={pick(item.label)}
                current={CATALOG_PAGES.test(withoutLanguage(pathname))}
              />
            );
          if (visibleChildren(item).length) return <NavGroup key={item.link} item={item} />;
          return item.link.startsWith('/') ? (
            <NavLink key={item.link} to={to(item.link)} end={item.link === '/'} className={NAV_ITEM}>
              {pick(item.label)}
            </NavLink>
          ) : (
            <SmartLink key={item.link} link={item.link} className={NAV_ITEM}>
              {pick(item.label)}
            </SmartLink>
          );
        })}
    </nav>
  );
}
