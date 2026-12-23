import { memo, useId } from 'react';
import { PlusIcon, ScanSearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { IconButton } from '@lumen/ui/components/IconButton';
import { Picture } from '@lumen/ui/components/Picture';
import { MotionButton } from '@lumen/ui/motion/MotionButton';
import { SharedLayoutCard } from '@lumen/ui/motion/SharedLayoutCard';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';
import { CompatibilityStatus } from './CompatibilityStatus.jsx';
import {
  Availability,
  ON_PICTURE,
  Price,
  ProductImage,
  ProductName,
  SpecLine,
  pictureFit,
} from './ProductParts.jsx';
import { ProductRow } from './ProductRow.jsx';
import { CompareButton, FavoriteButton } from './ProductToggles.jsx';
import { useQuickView } from './quickViewContext.js';
import { usePrefetchProduct, useQuickAdd } from './useProductActions.jsx';

const SIZES = {
  grid: '(min-width: 1280px) 22rem, (min-width: 768px) 33vw, 50vw',
  rail: '(min-width: 1024px) 19rem, (min-width: 640px) 40vw, 70vw',
};
/** With a mouse the icons appear on hover; a pressed one always stays visible. */
const ON_HOVER =
  'transition-opacity duration-200 [@media(hover:hover)]:not-aria-pressed:opacity-0 group-hover:opacity-100! group-focus-within:opacity-100!';

/** The product's second picture replaces the first on hover; a single picture comes slightly closer. */
function CardPicture({ product, sizes, priority }) {
  const second = product.images?.[1];
  return (
    <>
      <ProductImage
        product={product}
        sizes={sizes}
        priority={priority}
        className={cn(
          !second &&
            'transition-transform duration-900 ease-(--ease-out-quint) motion-safe:group-hover:scale-[1.04]',
        )}
      />
      {second && (
        <Picture
          media={second}
          alt=""
          sizes={sizes}
          className={cn(
            pictureFit(second),
            'absolute inset-0 bg-stage opacity-0 transition-opacity duration-500 [@media(hover:hover)]:group-hover:opacity-100',
          )}
        />
      )}
    </>
  );
}

function PictureCard({ product, compatibility, priority, layout }) {
  const { t } = useTranslation();
  const { linkTo } = useSite();
  const originId = useId();
  const { open } = useQuickView();
  const { quickAdd, added, busy } = useQuickAdd(product, originId);
  const rail = layout === 'rail';
  const preview = () => open(product, originId);

  return (
    <article className="group relative flex h-full min-w-0 flex-col" {...usePrefetchProduct(product)}>
      <SharedLayoutCard
        layoutId={originId}
        className="relative aspect-square overflow-hidden rounded-md bg-stage"
      >
        <CardPicture product={product} sizes={SIZES[layout]} priority={priority} />
      </SharedLayoutCard>

      <div className="flex grow flex-col pt-3.5 sm:pt-4">
        <p className="flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted-foreground">
          {product.brand?.name}
          {product.isSample && <SampleBadge />}
        </p>
        <h3 className="type-item mt-1 sm:text-[1.0625rem]">
          {/* The link covers the whole card; the actions lie above it. */}
          <Link
            to={linkTo('products', product)}
            className="underline-offset-4 after:absolute after:inset-0 group-hover:underline group-hover:decoration-brand-ink group-hover:decoration-2"
          >
            <ProductName product={product} />
          </Link>
        </h3>
        <SpecLine product={product} className="mt-2 text-muted-foreground" />
        <CompatibilityStatus compatibility={compatibility} className="mt-2" />
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="min-w-0 space-y-2">
            <Price item={product} />
            {!rail && <Availability value={product.availability} />}
          </div>
          <IconButton
            label={t('product.addToList')}
            variant="dark"
            busy={busy}
            onClick={quickAdd}
            className="z-10 [@media(hover:hover)]:hidden"
          >
            <PlusIcon aria-hidden />
          </IconButton>
        </div>
      </div>

      {/* Laid over the picture, but outside it: the picture is clipped and moves into the quick view. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 aspect-square overflow-hidden">
        <div className="pointer-events-auto absolute top-0 right-0 flex flex-col">
          <FavoriteButton product={product} className={cn(ON_PICTURE, ON_HOVER)} />
          <CompareButton product={product} className={cn(ON_PICTURE, ON_HOVER, 'max-sm:hidden')} />
        </div>
        <IconButton
          label={t('product.quickView')}
          onClick={preview}
          className={cn(
            ON_PICTURE,
            'pointer-events-auto absolute right-0 bottom-0 [@media(hover:hover)]:hidden',
          )}
        >
          <ScanSearchIcon strokeWidth={1.75} aria-hidden />
        </IconButton>
        <div className="absolute inset-x-0 bottom-0 grid translate-y-full grid-cols-2 gap-px bg-night-line opacity-0 transition-[translate,opacity] duration-240 ease-(--ease-out-quint) group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:hidden">
          <Button className={BAR_BUTTON} onClick={preview}>
            {t('product.quickView')}
          </Button>
          <MotionButton
            className={BAR_BUTTON}
            busy={busy}
            done={added}
            doneLabel={t('product.inList')}
            onClick={quickAdd}
          >
            {t('product.addToList')}
          </MotionButton>
        </div>
      </div>
    </article>
  );
}
const BAR_BUTTON =
  'min-h-12 rounded-none bg-night px-2 text-sm text-white hover:bg-night-raised focus-visible:-outline-offset-4 focus-visible:outline-white';

/**
 * A product in a list. `layout`: `grid` (picture card), `rail` (the same, shorter text, for
 * `ProductRail`), `list` (dense technical row). `compatibility` is the verdict for the active vehicle.
 */
export const ProductCard = memo(function ProductCard({ layout = 'grid', priority = false, ...props }) {
  return layout === 'list' ? <ProductRow {...props} /> : <PictureCard {...{ layout, priority }} {...props} />;
});
