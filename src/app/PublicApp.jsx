import { Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Route, Routes } from 'react-router';
import { ErrorBoundary } from '@lumen/ui/components/ErrorBoundary';
import { ThemeProvider } from '@lumen/ui/contexts/ThemeContext';
import { PUBLIC_ROUTES } from '../routes/publicRoutes.js';
import { LanguageRoot } from './LanguageRoot.jsx';

/** Shown only when the API itself is unreachable, before any language has been loaded. */
const Unavailable = (retry) => (
  <div role="alert" className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
    <h1 className="text-2xl font-semibold">საიტი დროებით მიუწვდომელია</h1>
    <p lang="en">The website is temporarily unavailable.</p>
    <button
      type="button"
      onClick={retry}
      className="mx-auto min-h-11 rounded-md bg-brand px-6 font-semibold text-white"
    >
      თავიდან ცდა / Retry
    </button>
  </div>
);

export function PublicApp({ queryClient }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ErrorBoundary fallback={Unavailable}>
          <Suspense fallback={<div className="min-h-dvh" />}>
            <Routes>
              <Route element={<LanguageRoot />}>
                {PUBLIC_ROUTES.map(({ path, Component }) => (
                  <Route key={path} path={`/:lang/${path}`} element={<Component />} />
                ))}
                <Route path="*" element={null} />
              </Route>
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
