import { useEffect, useId, useRef, useState } from 'react';
import { XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { useOverflow } from '@lumen/ui/hooks/useOverflow';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { ON_PICTURE, ProductImage, ProductName } from './ProductParts.jsx';
import { toggleCompare } from './stores.js';
import { useQuickAdd } from './useProductActions.jsx';

/** On a phone exactly two products fit beside each other; the row title then stands above its values. */
const COLUMN =
  'w-[calc(50vw-1rem)] min-w-[calc(50vw-1rem)] pr-4 sm:w-60 sm:min-w-60 lg:w-auto lg:min-w-52 lg:pr-8';
const LABEL = 'w-60 min-w-60 pr-6';

function ProductHead({ product }) {
  const { t } = useTranslation();
  const { linkTo } = useSite();
  const { quickAdd, busy } = useQuickAdd(product, useId());
  return (
    <>
      <div className="relative aspect-square overflow-hidden rounded-md bg-stage">
        <ProductImage product={product} sizes="(min-width: 1024px) 20vw, 50vw" />
        <IconButton
          label={t('product.uncompare')}
          onClick={() => toggleCompare(product._id)}
          className={cn(ON_PICTURE, 'absolute top-0 right-0')}
        >
          <XIcon aria-hidden />
        </IconButton>
      </div>
      <Link
        to={linkTo('products', product)}
        className="type-item mt-3 mb-3 block pointer-coarse:min-h-11 decoration-brand-ink decoration-2 underline-offset-4 hover:underline"
      >
        <ProductName product={product} />
      </Link>
      <Button variant="outline" busy={busy} onClick={quickAdd} className="px-3.5">
        {t('product.addToList')}
      </Button>
    </>
  );
}

/** Whether the pictures have scrolled away, and how far the table is scrolled sideways. */
function useScrolledHead() {
  const headRef = useRef(null);
  const barRef = useRef(null);
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: '-80px 0px 0px' },
    );
    observer.observe(headRef.current);
    return () => observer.disconnect();
  }, []);
  const onScroll = ({ currentTarget }) => {
    barRef.current.style.transform = `translateX(${-currentTarget.scrollLeft}px)`;
  };
  return { headRef, barRef, passed, onScroll };
}

/** Product names that stay under the site header. They repeat the column titles, so only for the eye. */
function StickyNames({ products, barRef, visible }) {
  return (
    <div className="pointer-events-none sticky top-(--header-height) z-20 h-0" aria-hidden>
      <div
        className={cn(
          'overflow-hidden border-b border-foreground/80 bg-background transition-opacity duration-140',
          !visible && 'opacity-0',
        )}
      >
        <div ref={barRef} className="flex py-3">
          <span className={cn(LABEL, 'hidden shrink-0 lg:block')} />
          {products.map((product) => (
            <span
              key={product._id}
              className={cn(COLUMN, 'type-item line-clamp-2 shrink-0 text-sm lg:shrink lg:grow lg:basis-0')}
            >
              <ProductName product={product} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Compared products in columns; `rows` come from `useComparison`. */
export function CompareTable({ products, rows }) {
  const { t } = useTranslation();
  const [regionRef, scrolls] = useOverflow();
  const { headRef, barRef, passed, onScroll } = useScrolledHead();
  return (
    <div>
      <StickyNames products={products} barRef={barRef} visible={passed} />
      <div
        ref={regionRef}
        onScroll={onScroll}
        role="region"
        aria-label={t('compare.title')}
        tabIndex={scrolls ? 0 : undefined}
        className="-mx-4 snap-x overflow-x-auto px-4 scroll-px-4 sm:mx-0 sm:px-0 sm:scroll-px-0"
      >
        <table className="border-collapse text-left lg:w-full lg:table-fixed">
          <caption className="sr-only">{t('compare.text')}</caption>
          <thead ref={headRef}>
            <tr>
              <th scope="col" className={cn(LABEL, 'max-lg:sr-only')}>
                <span className="sr-only">{t('compare.property')}</span>
              </th>
              {products.map((product) => (
                <th
                  key={product._id}
                  scope="col"
                  className={cn(COLUMN, 'snap-start pb-8 align-top font-normal')}
                >
                  <ProductHead product={product} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, label, cells }) => (
              <CompareRow key={id} label={label} cells={cells} products={products} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CompareRow({ label, cells, products }) {
  return (
    <>
      <tr aria-hidden className="border-t border-border lg:hidden">
        <td colSpan={cells.length} className="pt-3 text-sm text-muted-foreground">
          <span className="sticky left-0">{label}</span>
        </td>
      </tr>
      <tr className="lg:border-t lg:border-border">
        <th scope="row" className="py-3.5 pr-6 align-top font-normal text-muted-foreground max-lg:sr-only">
          {label}
        </th>
        {cells.map((cell, index) => (
          <td
            key={products[index]._id}
            className="pt-0.5 pr-4 pb-3.5 align-top font-medium lg:py-3.5 lg:pr-8"
          >
            {cell}
          </td>
        ))}
      </tr>
    </>
  );
}
