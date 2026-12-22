import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Price } from './ProductParts.jsx';

/**
 * Wraps the main action of a product page. Once it has scrolled above the screen, the price and
 * the action return in a bar at the lower edge.
 */
export function StickyBuyBar({ name, item, from, onAdd, children }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    // The watched area reaches far below the screen, so only a position above the screen counts as left,
    // even after a jump that skips the action itself.
    const observer = new IntersectionObserver(([entry]) => setPassed(!entry.isIntersecting), {
      rootMargin: '0px 0px 100000px',
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <div ref={ref}>{children}</div>
      {passed && (
        <div
          role="group"
          aria-label={name}
          className="fixed inset-x-0 bottom-0 z-30 m-0! animate-in border-t border-border bg-card pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] duration-240 slide-in-from-bottom"
        >
          <div className="container-site flex items-center justify-between gap-6 lg:justify-end">
            <span className="mr-auto truncate font-semibold max-lg:hidden">{name}</span>
            <Price item={item} from={from} size="sm" />
            <Button onClick={onAdd}>{t('product.addToList')}</Button>
          </div>
        </div>
      )}
    </>
  );
}
