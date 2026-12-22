import { Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { ErrorBoundary } from '@lumen/ui/components/ErrorBoundary';
import { ThemeProvider } from '@lumen/ui/contexts/ThemeContext';
import { Localized } from './Localized.jsx';
import { Unavailable } from './Unavailable.jsx';

export function AdminApp({ queryClient, router }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ErrorBoundary fallback={(retry) => <Unavailable onRetry={retry} />}>
          <Suspense fallback={<div className="min-h-dvh" />}>
            <Localized>
              <RouterProvider router={router} />
            </Localized>
          </Suspense>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
