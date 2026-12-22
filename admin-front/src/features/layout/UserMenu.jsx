import { ChevronsUpDownIcon, ExternalLinkIcon, LogOutIcon, UserRoundIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@lumen/ui/components/dropdown-menu';
import { useSidebar } from '@lumen/ui/components/sidebar';
import { useTheme } from '@lumen/ui/contexts/ThemeContext';
import { cn } from '@lumen/ui/lib/utils';
import { LANGUAGES } from '@lumen/shared-contracts/languages';
import { useSite } from '@/contexts/SiteContext.jsx';
import { languageStore } from '@/features/preferences.js';
import { useSession, useSessionActions } from '@/features/session/useSession.js';
import { publicUrl } from '@/lib/publicSite.js';

const initials = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

const Initials = ({ name }) => (
  <span
    aria-hidden
    className="grid size-9 shrink-0 place-items-center rounded-md bg-white/12 text-sm font-semibold text-white"
  >
    {initials(name)}
  </span>
);

function Preferences() {
  const { t } = useTranslation();
  const { lang } = useSite();
  const { theme, setTheme } = useTheme();
  const item = 'min-h-10 text-base pointer-coarse:min-h-11';
  return (
    <>
      <DropdownMenuLabel className="text-sm">{t('common.language')}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={lang} onValueChange={languageStore.set}>
        {LANGUAGES.map(({ code, name }) => (
          <DropdownMenuRadioItem key={code} value={code} lang={code} className={item}>
            {name}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="text-sm">{t('theme.label')}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
        {['light', 'dark', 'system'].map((value) => (
          <DropdownMenuRadioItem key={value} value={value} className={item}>
            {t(`theme.${value}`)}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
    </>
  );
}

/** The account at the foot of the sidebar. On a phone it also holds language and theme. */
export function UserMenu({ collapsed }) {
  const { t } = useTranslation();
  const { pick, lang } = useSite();
  const { user } = useSession();
  const { signOut } = useSessionActions();
  const { isMobile, setOpenMobile } = useSidebar();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${t('admin.nav.account')}: ${user.name}`}
        className={cn(
          'flex min-h-12 w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent',
          collapsed && 'justify-center px-0',
        )}
      >
        <Initials name={user.name} />
        {!collapsed && (
          <>
            <span className="min-w-0 grow leading-tight">
              <span className="block font-medium text-white">{user.name}</span>
              <span className="block text-sm text-night-muted">{pick(user.role?.name)}</span>
            </span>
            <ChevronsUpDownIcon className="size-4 shrink-0" aria-hidden />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={isMobile ? 'top' : 'right'}
        align="end"
        sideOffset={10}
        className="w-auto min-w-64"
      >
        <DropdownMenuLabel className="text-sm break-all">{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isMobile && <Preferences />}
        <DropdownMenuItem asChild>
          <Link to="/profile" onClick={() => setOpenMobile(false)}>
            <UserRoundIcon aria-hidden />
            {t('admin.screen.profile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={publicUrl('/', lang)} target="_blank" rel="noopener">
            <ExternalLinkIcon aria-hidden />
            {t('admin.nav.viewSite')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => signOut.mutate()}>
          <LogOutIcon aria-hidden />
          {t('auth.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
