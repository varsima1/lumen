import { Suspense, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useCommandHotkey } from '@lumen/ui/components/CommandMenu';
import { ErrorBoundary } from '@lumen/ui/components/ErrorBoundary';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { SidebarProvider } from '@lumen/ui/components/sidebar';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { PageTransition } from '@lumen/ui/motion/PageTransition';
import { sidebarStore } from '@/features/preferences.js';
import { AppSidebar } from './AppSidebar.jsx';
import { CommandPalette } from './CommandPalette.jsx';
import { ScreenTitleProvider } from './ScreenTitle.jsx';
import { Topbar } from './Topbar.jsx';

const WIDTHS = { '--sidebar-width': '16.5rem', '--sidebar-width-icon': '4rem' };

const Loading = () => (
  <div className="space-y-6" aria-busy>
    <Skeleton className="h-9 w-64" />
    <Skeleton className="h-96" />
  </div>
);

export function AdminLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [searching, setSearching] = useState(false);
  const openSearch = useCallback(() => setSearching(true), []);
  useCommandHotkey(openSearch);
  return (
    <ScreenTitleProvider>
      <SidebarProvider open={sidebarStore.use()} onOpenChange={sidebarStore.set} style={WIDTHS}>
        <a
          href="#content"
          className="sr-only z-50 rounded-md bg-night px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {t('nav.skip')}
        </a>
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onSearch={openSearch} />
          <main
            id="content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[108rem] grow px-4 pt-6 pb-10 outline-none sm:px-6 lg:px-8"
          >
            <ErrorBoundary resetKey={pathname} fallback={(retry) => <ErrorState onRetry={retry} />}>
              <Suspense fallback={<Loading />}>
                <PageTransition id={pathname}>
                  <Outlet />
                </PageTransition>
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
        <CommandPalette open={searching} onClose={() => setSearching(false)} />
        <ScrollRestoration />
      </SidebarProvider>
    </ScreenTitleProvider>
  );
}
