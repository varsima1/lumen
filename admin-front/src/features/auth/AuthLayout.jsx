import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { LanguageMenu } from '@lumen/ui/components/LanguageMenu';
import { Logo } from '@lumen/ui/components/Logo';
import { ThemeSwitcher } from '@lumen/ui/components/ThemeSwitcher';
import workshop from '@/assets/workshop.webp';
import { useSite } from '@/contexts/SiteContext.jsx';
import { languageStore } from '@/features/preferences.js';

/** Sign-in screens: the form on a quiet surface, the workshop behind the slant of the logo. */
export function AuthLayout() {
  const { t } = useTranslation();
  const { settings } = useSite();
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-background lg:grid-cols-[minmax(30rem,5fr)_7fr] lg:grid-rows-1">
      <div className="relative h-32 overflow-hidden bg-night sm:h-44 lg:order-last lg:h-auto lg:bg-transparent">
        <img
          src={workshop}
          alt=""
          width={1400}
          height={1123}
          className="slant-open absolute inset-0 size-full object-cover object-[35%_60%] lg:cut-slant max-lg:animate-none!"
        />
      </div>
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10 lg:py-8 xl:px-16">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Logo settings={settings} />
          <div className="flex items-center max-sm:-ml-3">
            <LanguageMenu variant="menu" onSelect={languageStore.set} />
            <ThemeSwitcher variant="menu" />
          </div>
        </header>
        <main className="flex w-full max-w-md grow flex-col justify-center py-10">
          <Outlet />
        </main>
        <p className="text-sm text-muted-foreground">{t('admin.login.text')}</p>
      </div>
    </div>
  );
}
