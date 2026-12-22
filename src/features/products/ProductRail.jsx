import { useEffect, useRef, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@lumen/ui/components/IconButton';
import { LeadProduct } from './LeadProduct.jsx';
import { ProductCard } from './ProductCard.jsx';
import { useCompatibility } from './useCompatibility.js';

/** Scroll position of a horizontal track: which ends are reached, and moving by a screenful. */
function useTrack(count) {
  const ref = useRef(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const measure = () => {
      const start = node.scrollLeft < 8;
      const end = node.scrollLeft + node.clientWidth > node.scrollWidth - 8;
      setEnds((current) => (current.start === start && current.end === end ? current : { start, end }));
    };
    measure();
    node.addEventListener('scroll', measure, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => {
      node.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, [count]);
  const move = (direction) => {
    const { current: node } = ref;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: reduced ? 'instant' : 'smooth' });
  };
  return { ref, ends, move };
}

/**
 * Horizontal, snapping row of products. `lead` puts one product in front with a large picture and its
 * facts: a product record, or `true` for the first of `products`. `label` names the row for screen readers.
 */
export function ProductRail({ products = [], lead, label }) {
  const { t } = useTranslation();
  const leading = lead === true ? products[0] : lead;
  const rest = leading ? products.filter(({ _id }) => _id !== leading._id) : products;
  const { verdictFor } = useCompatibility((leading ? [leading, ...rest] : rest).map(({ _id }) => _id));
  const { ref, ends, move } = useTrack(rest.length);
  const verdict = (product) => product.compatibility ?? verdictFor(product._id);
  const scrolls = !(ends.start && ends.end);
  if (!leading && !rest.length) return null;

  return (
    <div>
      {leading && <LeadProduct product={leading} compatibility={verdict(leading)} />}
      {rest.length > 0 && (
        <div className={leading ? 'mt-12 lg:mt-16' : undefined}>
          <ul
            ref={ref}
            aria-label={label ?? t('product.rail')}
            className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:gap-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
          >
            {rest.map((product) => (
              <li
                key={product._id}
                className="w-[68%] shrink-0 snap-start sm:w-[38%] lg:w-[23.5%] 3xl:w-[19%]"
              >
                <ProductCard product={product} layout="rail" compatibility={verdict(product)} />
              </li>
            ))}
          </ul>
          {/* Always in the layout, so measuring the row after loading moves nothing. */}
          <div className="mt-6 flex justify-end gap-2" style={{ visibility: scrolls ? undefined : 'hidden' }}>
            <IconButton
              label={t('common.previous')}
              variant="outline"
              disabled={ends.start}
              onClick={() => move(-1)}
            >
              <ArrowLeftIcon aria-hidden />
            </IconButton>
            <IconButton
              label={t('common.next')}
              variant="outline"
              disabled={ends.end}
              onClick={() => move(1)}
            >
              <ArrowRightIcon aria-hidden />
            </IconButton>
          </div>
        </div>
      )}
    </div>
  );
}
