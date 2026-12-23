import { Suspense, useEffect, useRef, ViewTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';
import { ErrorBoundary } from '@lumen/ui/components/ErrorBoundary';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { PageSkeleton } from '@lumen/ui/components/Skeletons';
import { Analytics } from '../components/common/Analytics.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { Header } from '../components/layout/Header.jsx';
import { NavigationProgress } from '../components/layout/NavigationProgress.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { QuickViewProvider } from '../features/products/QuickView.jsx';
import { SearchDialogProvider } from '../features/search/SearchDialog.jsx';
import { GarageSync } from '../features/vehicles/GarageSync.jsx';
import { useLinkPrefetch } from './useLinkPrefetch.js';
import { useScrollMemory, withoutLanguage } from './useScrollMemory.js';

/** Applies the appearance settings after navigation; the server also writes them into the page. */
function useAppearance({ colors, design }) {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand', colors.primary);
    root.style.setProperty('--brand-dark', colors.primaryDark);
    root.dataset.radius = design?.radius ?? 'sharp';
    root.dataset.headings = design?.headings ?? 'display';
  }, [colors, design]);
}

/**
 * React holds back server markup that would "enter" with pictures and reveals it with an inline script.
 * The first page therefore has no entrance: it is complete in the HTML and readable without JavaScript.
 */
const ENTER = import.meta.env.SSR ? 'none' : 'page';

export function PublicLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { settings } = useSite();
  const mainRef = useRef(null);
  useAppearance(settings);
  useScrollMemory(mainRef);
  useLinkPrefetch();
  const page = withoutLanguage(pathname);

  return (
    <SearchDialogProvider>
      <QuickViewProvider>
        <a
          href="#main"
          className="fixed top-2 left-2 z-60 -translate-y-24 rounded-md bg-foreground px-5 py-3 font-semibold text-background focus:translate-y-0"
        >
          {t('nav.skip')}
        </a>
        <NavigationProgress />
        {/* On <html> only after hydration, so the first paint takes the title style from here. */}
        <div data-headings={settings.design?.headings} className="bg-background">
          <Header />
          <main id="main" ref={mainRef} tabIndex={-1} className="min-h-[70svh] outline-none">
            <ErrorBoundary
              resetKey={pathname}
              fallback={(retry) => (
                <div className="container-site py-16">
                  <ErrorState onRetry={retry} />
                </div>
              )}
            >
              <Suspense fallback={<PageSkeleton />}>
                <ViewTransition key={page} enter={ENTER} exit="page" update="none" default="none">
                  <div>
                    <Outlet />
                  </div>
                </ViewTransition>
              </Suspense>
            </ErrorBoundary>
          </main>
          <Footer />
        </div>
        <Analytics />
        <GarageSync />
      </QuickViewProvider>
    </SearchDialogProvider>
  );
}
