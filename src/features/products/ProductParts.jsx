import { ImageOffIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@lumen/ui/components/Badge';
import { Picture } from '@lumen/ui/components/Picture';
import { formatPrice } from '@lumen/shared-utils/format';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';

const PRICE_SIZES = {
  sm: ['text-lg', 'text-sm'],
  md: ['text-xl sm:text-2xl', 'text-sm'],
  lg: ['text-4xl sm:text-5xl', 'text-base'],
};

/**
 * Icon buttons on a picture: a target of 44 px whose visible plate is only 32 px, slightly transparent and
 * away from the corner. The icon is readable on any photograph and the picture keeps its outline.
 */
export const ON_PICTURE =
  "isolate bg-transparent hover:bg-transparent before:absolute before:inset-1.5 before:-z-1 before:rounded-md before:bg-background/85 before:transition-colors hover:before:bg-background [&_svg:not([class*='size-'])]:size-4.5";

/** Product name whose technical codes ("5W-30") never break at the hyphen. */
export function ProductName({ product }) {
  const { pick } = useSite();
  return pick(product.name)
    .split(/(\S*\d\S*-\S+)/)
    .map((part, index) =>
      index % 2 ? (
        <span key={index} className="whitespace-nowrap">
          {part}
        </span>
      ) : (
        part
      ),
    );
}

/** Price in large tabular figures; a reduction is the old price and a small percentage, never a badge. */
export function Price({ item, size = 'md', from = false, className }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  const [main, small] = PRICE_SIZES[size];
  if (!settings.showPrices || item.priceTetri == null)
    return (
      <p className={cn('font-semibold', size === 'lg' ? 'text-2xl' : 'text-base', className)}>
        {t('product.priceOnRequest')}
      </p>
    );
  const sale = item.salePriceTetri != null;
  const price = formatPrice(item.salePriceTetri ?? item.priceTetri);
  return (
    <p className={cn('type-figure flex flex-wrap items-baseline gap-x-2.5 leading-none', className)}>
      <span className={cn('whitespace-nowrap', main)}>{from ? t('product.from', { price }) : price}</span>
      {sale && (
        <span className={cn('flex items-baseline gap-x-2 font-normal whitespace-nowrap', small)}>
          <s className="text-muted-foreground">
            <span className="sr-only">{t('product.oldPrice')} </span>
            {formatPrice(item.priceTetri)}
          </s>
          <span className="font-semibold text-brand-ink">
            −{Math.round((1 - item.salePriceTetri / item.priceTetri) * 100)}%
          </span>
        </span>
      )}
    </p>
  );
}

const TONES = { in_stock: 'ok', low_stock: 'warn', on_order: 'neutral', out_of_stock: 'bad' };
export function Availability({ value, className }) {
  const { t } = useTranslation();
  return (
    <StatusBadge tone={TONES[value]} className={cn('text-sm', className)}>
      {t(`availability.${value}`)}
    </StatusBadge>
  );
}

/**
 * Packshots are nearly square, so they fill the stage edge to edge. Other proportions are shown whole.
 * The dimming equals the dark `stage` colour, which keeps the edge of a packshot invisible.
 */
export const pictureFit = ({ width, height }) =>
  cn(
    'size-full dark:brightness-[0.875]',
    width / height > 0.7 && width / height < 1.25 ? 'object-cover' : 'object-contain p-[8%]',
  );

export function ProductImage({ product, sizes, priority, className }) {
  const { pick } = useSite();
  const [image] = product.images ?? [];
  if (!image)
    return (
      <span className={cn('grid size-full place-items-center text-[#565d66]', className)}>
        <ImageOffIcon className="size-8" strokeWidth={1.25} aria-hidden />
      </span>
    );
  return (
    <Picture
      media={image}
      alt={pick(image.alt) || pick(product.name)}
      sizes={sizes}
      priority={priority}
      className={cn(pictureFit(image), className)}
    />
  );
}

/** Deciding facts of a card: the leading characteristic, the package size, then the rest. */
export function keySpecs(product, pick) {
  const [first, ...rest] = (product.highlights ?? []).map(pick);
  return [...new Set([first, product.packageSize, ...rest].filter(Boolean))].slice(0, 4);
}

/** One line of facts. Facts that do not fit are left out whole, never cut in the middle. */
export function SpecLine({ product, className }) {
  const { pick } = useSite();
  const specs = keySpecs(product, pick);
  if (!specs.length) return null;
  return (
    <ul
      className={cn('flex h-5 flex-wrap gap-x-4 overflow-hidden text-sm leading-5 tabular-nums', className)}
    >
      {specs.map((spec) => (
        <li key={spec} className="max-w-full truncate">
          {spec}
        </li>
      ))}
    </ul>
  );
}
