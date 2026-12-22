import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { SharedLayoutCard } from '@lumen/ui/motion/SharedLayoutCard';
import { useSite } from '../../contexts/SiteContext.jsx';
import { CompatibilityStatus } from './CompatibilityStatus.jsx';
import { FactList } from './FactList.jsx';
import { Availability, Price, ProductImage, ProductName, keySpecs } from './ProductParts.jsx';
import { useQuickView } from './quickViewContext.js';
import { usePrefetchProduct, useQuickAdd } from './useProductActions.jsx';

/** One product given room: a large picture beside its name, facts, price and actions. */
export function LeadProduct({ product, compatibility }) {
  const { t } = useTranslation();
  const { pick, linkTo } = useSite();
  const originId = useId();
  const { open } = useQuickView();
  const { quickAdd, busy } = useQuickAdd(product, originId);
  const path = linkTo('products', product);
  const approvals = (product.approvals ?? []).slice(0, 3).map(({ standard }) => standard);
  const rows = [
    [t('product.category'), pick(product.category?.name)],
    [t('product.mainFacts'), keySpecs(product, pick).join(', ')],
    [t('product.standards'), approvals.join(', ')],
    ['SKU', product.sku],
  ].filter(([, value]) => value);
  return (
    <article
      className="grid items-end gap-x-12 gap-y-6 md:grid-cols-2 lg:grid-cols-12"
      {...usePrefetchProduct(product)}
    >
      <Link to={path} tabIndex={-1} aria-hidden className="group block lg:col-span-6">
        <SharedLayoutCard layoutId={originId} className="aspect-square overflow-hidden rounded-md bg-stage">
          <ProductImage
            product={product}
            sizes="(min-width: 1024px) 42rem, (min-width: 768px) 50vw, 100vw"
            className="transition-transform duration-900 ease-(--ease-out-quint) motion-safe:group-hover:scale-[1.03]"
          />
        </SharedLayoutCard>
      </Link>
      <div className="min-w-0 lg:col-span-6 xl:col-span-5 xl:col-start-8">
        <p className="flex flex-wrap items-center gap-x-4 text-muted-foreground">
          {product.brand?.name}
          {product.isSample && <SampleBadge />}
        </p>
        <h3 className="mt-2 text-3xl leading-[1.12] font-semibold lg:text-4xl">
          <Link to={path} className="decoration-brand-ink decoration-2 underline-offset-6 hover:underline">
            <ProductName product={product} />
          </Link>
        </h3>
        <CompatibilityStatus compatibility={compatibility} className="mt-4 text-base" />
        <FactList rows={rows} className="mt-7" />
        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <Price item={product} size="lg" />
          <Availability value={product.availability} />
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button variant="dark" size="lg" busy={busy} onClick={quickAdd}>
            {t('product.addToList')}
          </Button>
          <Button variant="outline" size="lg" onClick={() => open(product, originId)}>
            {t('product.quickView')}
          </Button>
        </div>
      </div>
    </article>
  );
}
