import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

/**
 * The previous page stays on screen until the next one is ready, so the address can be ahead of the page.
 * A thin line shows that, and only when it takes long enough to be noticed. Browsers without the
 * Navigation API show nothing.
 */
export function NavigationProgress() {
  const { pathname, search } = useLocation();
  const [address, setAddress] = useState(null);
  useEffect(() => {
    const { navigation } = window;
    if (!navigation) return undefined;
    const onChange = () => setAddress(window.location.pathname + window.location.search);
    navigation.addEventListener('currententrychange', onChange);
    return () => navigation.removeEventListener('currententrychange', onChange);
  }, []);
  if (!address || address === pathname + search) return null;
  return <div aria-hidden className="navigation-progress fixed inset-x-0 top-0 z-60 h-0.5 bg-brand" />;
}
