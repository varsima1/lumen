import { Trash2Icon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatPrice } from '@lumen/shared-utils/format';
import { IconButton } from '@lumen/ui/components/IconButton';
import { useSite } from '../../contexts/SiteContext.jsx';
import { CompatibilityStatus } from '../products/CompatibilityStatus.jsx';
import { Price, ProductImage, ProductName } from '../products/ProductParts.jsx';
import { QuantityInput } from '../products/QuantityInput.jsx';
import { removeFromInquiry, setInquiryQuantity } from '../products/stores.js';

const amount = (item) => item?.salePriceTetri ?? item?.priceTetri;
/** Price of one piece in tetri; undefined when it is only given on request. */
export const unitPrice = ({ product, variant }) =>
  amount(variant) ?? product.effectivePriceTetri ?? amount(product);

/** One product of the inquiry list. `entry`: `{ item, product, variant }`. */
export function InquiryItem({ entry }) {
  const { t } = useTranslation();
  const { pick, linkTo } = useSite();
  const { item, product, variant } = entry;
  const name = pick(product.name);
  const price = unitPrice(entry);
  const path = linkTo('products', product);
  return (
    <li className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-5 gap-y-4 border-b border-border py-6 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:gap-x-7">
      <Link
        to={path}
        tabIndex={-1}
        aria-hidden
        className="aspect-square self-start overflow-hidden rounded-md bg-stage"
      >
        <ProductImage product={product} sizes="8rem" />
      </Link>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">
          {[product.brand?.name, variant?.sku ?? product.sku].filter(Boolean).join(', ')}
        </p>
        <h2 className="type-item mt-1 text-lg">
          <Link
            to={path}
            className="-my-2.5 inline-block py-2.5 decoration-brand-ink decoration-2 underline-offset-4 hover:underline"
          >
            <ProductName product={product} />
          </Link>
        </h2>
        {variant && <p className="mt-1">{pick(variant.name)}</p>}
        <Price item={amount(variant) == null ? product : variant} size="sm" className="mt-2.5" />
        <CompatibilityStatus compatibility={product.compatibility} className="mt-2.5" />
      </div>
      <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:flex-col sm:items-end">
        <div className="flex items-center gap-1">
          <QuantityInput
            value={item.quantity}
            onChange={(quantity) => setInquiryQuantity(item, quantity)}
            label={t('inquiry.quantityOf', { name })}
          />
          <IconButton label={t('inquiry.remove', { name })} onClick={() => removeFromInquiry(item)}>
            <Trash2Icon strokeWidth={1.75} aria-hidden />
          </IconButton>
        </div>
        {price != null && item.quantity > 1 && (
          <p className="type-figure text-lg sm:pr-12">{formatPrice(price * item.quantity)}</p>
        )}
      </div>
    </li>
  );
}
