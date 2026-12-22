import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';
import { ErrorBoundary } from '@lumen/ui/components/ErrorBoundary';
import { ToastProvider } from '@lumen/ui/components/Toast';
import { TooltipProvider } from '@lumen/ui/components/tooltip';
import { ConfirmProvider } from '@lumen/ui/contexts/Confirm';
import { LumenUiProvider } from '@lumen/ui/contexts/LumenUi';
import { MotionProvider } from '@lumen/ui/motion/MotionProvider';
import { useSite } from '@/contexts/SiteContext.jsx';
import { Unavailable } from './Unavailable.jsx';

/** Providers that need the router, around every route. */
export function Root() {
  const { lang, pick } = useSite();
  const { pathname } = useLocation();
  return (
    <LumenUiProvider lang={lang} pick={pick}>
      <MotionProvider>
        <TooltipProvider>
          <ToastProvider>
            <ConfirmProvider>
              <ErrorBoundary resetKey={pathname} fallback={(retry) => <Unavailable onRetry={retry} />}>
                <Suspense fallback={<div className="min-h-dvh" />}>
                  <Outlet />
                </Suspense>
              </ErrorBoundary>
            </ConfirmProvider>
          </ToastProvider>
        </TooltipProvider>
      </MotionProvider>
    </LumenUiProvider>
  );
}
