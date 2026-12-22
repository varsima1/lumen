import { useCallback, useEffect, useRef, useState } from 'react';
import { ClipboardListIcon, MenuIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Logo } from '@lumen/ui/components/Logo';
import { useSite } from '../../contexts/SiteContext.jsx';
import { inquiryStore } from '../../features/products/stores.js';
import { SearchTrigger } from '../../features/search/SearchDialog.jsx';
import { VehicleChip } from '../../features/vehicles/VehicleChip.jsx';
import { Announcement } from './Announcement.jsx';
import { HeaderNav } from './HeaderNav.jsx';
import { MobileMenu } from './MobileMenu.jsx';
import { SearchField } from './SearchField.jsx';
import { SiteMenu } from './SiteMenu.jsx';

const SOLID_AFTER_PX = 24;

/** Marks the header once the page has moved, without rendering it again. */
function useScrolledMark(ref) {
  useEffect(() => {
    const update = () => ref.current.toggleAttribute('data-scrolled', window.scrollY > SOLID_AFTER_PX);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [ref]);
}

export function Header() {
  const { t } = useTranslation();
  const { settings, to } = useSite();
  const headerRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const inquiries = inquiryStore.use().length;
  useScrolledMark(headerRef);
  return (
    <>
      <Announcement />
      <header ref={headerRef} className="site-header sticky top-0 z-40">
        <div className="container-site flex h-(--header-height) items-center gap-1 lg:gap-4 xl:gap-6">
          <Link
            to={to('/')}
            aria-label={t('nav.homeLink')}
            className="mr-auto flex min-h-11 shrink-0 items-center lg:mr-0"
          >
            <span className="on-surface">
              <Logo settings={settings} className="max-[359px]:[&>svg+svg]:hidden" />
            </span>
            <span className="on-photo">
              <Logo settings={settings} onDark className="max-[359px]:[&>svg+svg]:hidden" />
            </span>
          </Link>
          <HeaderNav className="hidden grow lg:flex" />
          <div className="flex shrink-0 items-center lg:gap-1">
            <SearchField className="hidden xl:flex" />
            <SearchTrigger className="xl:hidden" />
            <VehicleChip className="xl:max-w-72" />
            <IconButton label={t('inquiry.title')} count={inquiries} to={to('/inquiry')}>
              <ClipboardListIcon aria-hidden />
            </IconButton>
            <SiteMenu className="hidden px-3 lg:inline-flex" />
            <IconButton
              label={t('nav.menu')}
              aria-haspopup="dialog"
              onClick={() => setMenuOpen(true)}
              className="-mr-2 lg:hidden"
            >
              <MenuIcon className="size-6" aria-hidden />
            </IconButton>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </>
  );
}
