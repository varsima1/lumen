import { useTranslation } from 'react-i18next';
import { MotionButton } from '@lumen/ui/motion/MotionButton';
import { useSite } from '../../contexts/SiteContext.jsx';
import { Availability, Price } from './ProductParts.jsx';
import { CompareButton, FavoriteButton } from './ProductToggles.jsx';
import { QuantityInput } from './QuantityInput.jsx';
import { StickyBuyBar } from './StickyBuyBar.jsx';
import { usePurchase } from './usePurchase.js';
import { VariantPicker } from './VariantPicker.jsx';
import { VehicleCheck } from './VehicleCheck.jsx';

/** Variants, price, fit check and request actions of the product page. */
export function PurchasePanel({ product }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const purchase = usePurchase(product);
  const { variants, variant, undecided, item, added, submit } = purchase;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <Price item={item} from={undecided} size="lg" />
        <Availability value={item.availability} className="text-base" />
      </div>
      {variants.length > 1 && (
        <VariantPicker
          variants={variants}
          value={variant?._id}
          onChange={purchase.setVariantId}
          missing={purchase.missing}
          groupRef={purchase.pickerRef}
        />
      )}
      <VehicleCheck product={product} variant={variant} />
      <StickyBuyBar name={pick(product.name)} item={item} from={undecided} onAdd={submit}>
        <div className="flex flex-wrap gap-3">
          <QuantityInput
            value={purchase.quantity}
            onChange={purchase.setQuantity}
            label={t('product.quantity')}
          />
          <MotionButton
            size="lg"
            done={added}
            doneLabel={t('product.inList')}
            onClick={submit}
            className="min-w-48 grow"
          >
            {t('product.addToList')}
          </MotionButton>
        </div>
      </StickyBuyBar>
      <div className="flex items-start justify-between gap-6">
        <p className="max-w-[44ch] text-sm text-muted-foreground">{t('product.listExplain')}</p>
        <div className="-mt-2 -mr-2 flex shrink-0">
          <FavoriteButton product={product} />
          <CompareButton product={product} />
        </div>
      </div>
    </div>
  );
}
