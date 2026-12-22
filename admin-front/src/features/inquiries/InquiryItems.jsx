import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatPrice } from '@lumen/shared-utils/format';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';

/** Requested products with the prices shown to the customer at that moment. */
export function InquiryItems({ record }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  return (
    <Panel title={t('admin.summary.items')} as="h3">
      <ul>
        {record.items.map((item, index) => (
          <li
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-border pb-3 not-first:pt-3"
          >
            <div>
              <Link to={`/products/${item.product}`} className="font-medium underline-offset-4 hover:underline">
                {pick(item.name)}
              </Link>
              <p className="type-figure text-sm font-normal text-muted-foreground">
                {[item.sku, pick(item.variantName)].filter(Boolean).join(', ')}
              </p>
            </div>
            <p className="type-figure text-right">
              {item.quantity} ×{' '}
              {item.unitPriceTetri === null ? t('product.priceOnRequest') : formatPrice(item.unitPriceTetri)}
            </p>
          </li>
        ))}
      </ul>
      {record.estimatedTotalTetri > 0 && (
        <p className="mt-3 flex justify-between gap-4 text-lg font-semibold">
          {t('inquiry.estimate')}
          <span className="type-figure">{formatPrice(record.estimatedTotalTetri)}</span>
        </p>
      )}
    </Panel>
  );
}
