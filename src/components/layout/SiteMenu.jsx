import { useState } from 'react';
import { MenuIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { Popover, PopoverContent, PopoverTrigger } from '@lumen/ui/components/popover';
import { ThemeSwitcher } from '@lumen/ui/components/ThemeSwitcher';
import { useSite } from '../../contexts/SiteContext.jsx';
import { usePersonalLinks } from './personalLinks.js';
import { SiteLanguageMenu } from './SiteLanguageMenu.jsx';

/** Desktop: everything personal behind one button. Language, theme, account, garage and kept products. */
export function SiteMenu({ className }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const [open, setOpen] = useState(false);
  const links = usePersonalLinks();
  const close = () => setOpen(false);
  const setting = 'flex items-center justify-between gap-6 py-1 pl-4 pr-2';
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className={className}
          aria-label={`${lang.toUpperCase()}, ${t('nav.preferences')}`}
          title={t('nav.preferences')}
        >
          <span className="text-sm">{lang.toUpperCase()}</span>
          <MenuIcon className="size-5" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        aria-label={t('nav.preferences')}
        className="w-72 gap-0 p-0"
      >
        <ul className="py-2" onClick={(event) => event.target.closest('a') && close()}>
          {links.map(({ to, label, count }) => (
            <li key={to}>
              <Link
                to={to}
                aria-label={count ? `${t(label)} (${count})` : undefined}
                className="flex min-h-11 items-center justify-between px-4 font-medium hover:bg-muted"
              >
                {t(label)}
                {count > 0 && <span className="type-figure text-sm text-muted-foreground">{count}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <div className="border-t border-border py-2 text-sm">
          <div className={setting}>
            <span className="text-muted-foreground">{t('common.language')}</span>
            <SiteLanguageMenu />
          </div>
          <div className={setting}>
            <span className="text-muted-foreground">{t('theme.label')}</span>
            <ThemeSwitcher />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
