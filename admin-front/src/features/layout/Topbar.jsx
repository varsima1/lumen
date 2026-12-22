import { useMemo } from 'react';
import { MenuIcon, PanelLeftIcon, SearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Breadcrumbs } from '@lumen/ui/components/Breadcrumbs';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Kbd } from '@lumen/ui/components/Kbd';
import { LanguageMenu } from '@lumen/ui/components/LanguageMenu';
import { useSidebar } from '@lumen/ui/components/sidebar';
import { ThemeSwitcher } from '@lumen/ui/components/ThemeSwitcher';
import { languageStore } from '@/features/preferences.js';
import { currentEntry } from './navigation.js';
import { Notifications } from './Notifications.jsx';
import { useScreenTitleValue } from './ScreenTitle.jsx';

const isApple = /mac|iphone|ipad/i.test(navigator.userAgent);

/** Dashboard, the list and the open record. */
function useTrail() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const title = useScreenTitleValue();
  return useMemo(() => {
    const home = { label: t('admin.screen.dashboard'), to: '/' };
    const entry = currentEntry(pathname);
    if (!entry) return [home, { label: title }];
    if (entry.to === '/') return [home];
    const list = { label: t(entry.label), to: entry.to };
    return pathname === entry.to ? [home, list] : [home, list, { label: title }];
  }, [t, pathname, title]);
}

export function Topbar({ onSearch }) {
  const { t } = useTranslation();
  const { toggleSidebar, isMobile, open } = useSidebar();
  const trail = useTrail();
  const ToggleIcon = isMobile ? MenuIcon : PanelLeftIcon;
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-1 border-b border-border bg-background px-2 sm:gap-2 sm:px-4 lg:px-6">
      <IconButton
        label={t('common.toggleSidebar')}
        aria-expanded={isMobile ? undefined : open}
        onClick={toggleSidebar}
      >
        <ToggleIcon strokeWidth={1.75} aria-hidden />
      </IconButton>
      <Breadcrumbs
        items={trail}
        className="min-w-0 grow overflow-hidden max-md:hidden [&_ol]:flex-nowrap [&_li:last-child]:min-w-0 [&_li:last-child>*]:truncate [&_li]:whitespace-nowrap"
      />
      <p className="min-w-0 grow truncate font-semibold md:hidden">{trail.at(-1).label}</p>
      <button
        type="button"
        onClick={onSearch}
        aria-keyshortcuts="Control+K Meta+K"
        className="hidden h-11 w-56 items-center gap-2.5 rounded-md border border-input bg-card px-3 text-left text-muted-foreground transition-colors hover:border-foreground hover:text-foreground lg:flex xl:w-72"
      >
        <SearchIcon className="size-5" strokeWidth={1.75} aria-hidden />
        <span className="grow">{t('common.search')}</span>
        <Kbd>{isApple ? '⌘ K' : 'Ctrl K'}</Kbd>
      </button>
      <IconButton label={t('common.search')} className="lg:hidden" onClick={onSearch}>
        <SearchIcon strokeWidth={1.75} aria-hidden />
      </IconButton>
      <Notifications />
      <div className="hidden items-center md:flex">
        <LanguageMenu variant="menu" onSelect={languageStore.set} />
        <ThemeSwitcher variant="menu" />
      </div>
    </header>
  );
}
