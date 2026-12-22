import { useId } from 'react';
import { PlusIcon, ScanSearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { IconButton } from '@lumen/ui/components/IconButton';
import { SharedLayoutCard } from '@lumen/ui/motion/SharedLayoutCard';
import { useSite } from '../../contexts/SiteContext.jsx';
import { CompatibilityStatus } from './CompatibilityStatus.jsx';
import { Availability, Price, ProductImage, ProductName, keySpecs } from './ProductParts.jsx';
import { CompareButton, FavoriteButton } from './ProductToggles.jsx';
import { useQuickView } from './quickViewContext.js';
import { usePrefetchProduct, useQuickAdd } from './useProductActions.jsx';

/** Product as one technical row: small picture, name with part number, facts, stock, price, actions. */
export function ProductRow({ product, compatibility }) {
  const { t } = useTranslation();
  const { pick, linkTo } = useSite();
  const originId = useId();
  const { open } = useQuickView();
  const { quickAdd, busy } = useQuickAdd(product, originId);
  return (
    <article
      className="group relative grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-x-6 xl:grid-cols-[6rem_minmax(0,1fr)_9rem_minmax(8.5rem,auto)_auto]"
      {...usePrefetchProduct(product)}
    >
      <SharedLayoutCard
        layoutId={originId}
        className="relative row-span-2 aspect-4/5 self-start overflow-hidden rounded-md bg-stage sm:row-span-1 sm:aspect-square"
      >
        <ProductImage product={product} sizes="6rem" />
      </SharedLayoutCard>
      <div className="min-w-0 self-center">
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          {product.brand?.name}
          <span className="tabular-nums">{product.sku}</span>
          {product.isSample && <SampleBadge />}
        </p>
        <h3 className="type-item mt-0.5 text-[1.0625rem]">
          <Link
            to={linkTo('products', product)}
            className="underline-offset-4 after:absolute after:inset-0 group-hover:underline group-hover:decoration-brand-ink group-hover:decoration-2"
          >
            <ProductName product={product} />
          </Link>
        </h3>
        <CompatibilityStatus compatibility={compatibility} className="mt-1" />
        <Availability value={product.availability} className="mt-1.5 xl:hidden" />
      </div>
      <ul className="hidden self-center text-sm leading-snug tabular-nums xl:block">
        {keySpecs(product, pick).map((spec) => (
          <li key={spec}>{spec}</li>
        ))}
      </ul>
      <Availability value={product.availability} className="hidden self-center xl:inline-flex" />
      <div className="col-start-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 self-center sm:col-start-auto sm:flex-col sm:items-end xl:min-w-52">
        <Price item={product} className="sm:justify-end" />
        <div className="z-10 -mr-2 flex">
          <FavoriteButton product={product} className="max-sm:hidden" />
          <CompareButton product={product} className="max-sm:hidden" />
          <IconButton label={t('product.quickView')} onClick={() => open(product, originId)}>
            <ScanSearchIcon strokeWidth={1.75} aria-hidden />
          </IconButton>
          <IconButton label={t('product.addToList')} busy={busy} onClick={quickAdd}>
            <PlusIcon aria-hidden />
          </IconButton>
        </div>
      </div>
    </article>
  );
}
