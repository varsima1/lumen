import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { LANGUAGE_CODES, slugOf } from '@lumen/shared-contracts/languages';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { useSite } from '../../contexts/SiteContext.jsx';
import { loadQuickViewDialog, QuickViewContext, VIEW_PARAM } from './quickViewContext.js';

export { useQuickView } from './quickViewContext.js';

const QuickViewDialog = lazy(() =>
  loadQuickViewDialog().then((module) => ({ default: module.QuickViewDialog })),
);

const withView = (search, slug) => {
  const params = new URLSearchParams(search);
  if (slug) params.set(VIEW_PARAM, slug);
  else params.delete(VIEW_PARAM);
  return params.size ? `?${params}` : '';
};

/**
 * Product preview over any page. It lives in the address as `?view=<slug>`: Back closes it, a shared link
 * opens it, and the page below keeps its filters and scroll position.
 */
export function QuickViewProvider({ children }) {
  const { lang } = useSite();
  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const [origin, setOrigin] = useState(null);
  const slug = (hydrated && new URLSearchParams(location.search).get(VIEW_PARAM)) || null;

  // Every card uses the context, so `open` must not change with the address.
  const latest = useRef(null);
  useEffect(() => {
    latest.current = { location, navigate, lang };
  });

  const open = useCallback((product, originId = null) => {
    const { location: current, navigate: go, lang: language } = latest.current;
    setOrigin({ product, originId });
    go(
      { pathname: current.pathname, search: withView(current.search, slugOf(product, language)) },
      { state: { quickView: true }, preventScrollReset: true },
    );
  }, []);
  const close = useCallback(() => {
    const { location: current, navigate: go } = latest.current;
    if (current.state?.quickView) go(-1);
    else
      go(
        { pathname: current.pathname, search: withView(current.search, null) },
        { replace: true, preventScrollReset: true },
      );
  }, []);

  const value = useMemo(() => ({ open }), [open]);
  const known = origin && LANGUAGE_CODES.some((code) => slugOf(origin.product, code) === slug);
  // Mounted at the first opening and kept, so that closing can be animated.
  const [used, setUsed] = useState(false);
  if (slug && !used) setUsed(true);
  return (
    <QuickViewContext value={value}>
      {children}
      {used && (
        <Suspense>
          <QuickViewDialog
            slug={slug}
            card={known ? origin.product : null}
            originId={known ? origin.originId : null}
            onClose={close}
          />
        </Suspense>
      )}
    </QuickViewContext>
  );
}
