import { useState } from 'react';
import { ArrowRightIcon, CheckIcon, LinkIcon } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { useToast } from '@lumen/ui/components/Toast';
import { MotionButton } from '@lumen/ui/motion/MotionButton';
import { useSite } from '../../contexts/SiteContext.jsx';
import { DocumentList } from './DocumentList.jsx';
import { FactList } from './FactList.jsx';
import { useProductFacts } from './productFacts.js';
import { Availability, Price, ProductName, SpecLine } from './ProductParts.jsx';
import { CompareButton, FavoriteButton } from './ProductToggles.jsx';
import { QuantityInput } from './QuantityInput.jsx';
import { usePurchase } from './usePurchase.js';
import { VariantPicker } from './VariantPicker.jsx';
import { VehicleCheck } from './VehicleCheck.jsx';

const MAX_FACTS = 6;

function CopyLink({ path }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
    } catch {
      toast.error(t('product.copyFailed'));
    }
  };
  return (
    <Button variant="link" onClick={copy}>
      {copied ? <CheckIcon aria-hidden /> : <LinkIcon aria-hidden />}
      <span aria-live="polite">{t(copied ? 'product.linkCopied' : 'product.copyLink')}</span>
    </Button>
  );
}

/**
 * Facts, choices and actions of the quick view. Card data is shown at once; `placeholder` stands in for
 * what only the full record has. The price and the main button stay visible below the scrolling part.
 */
export function QuickViewDetails({ product, loading, placeholder, picture }) {
  const { t } = useTranslation();
  const { linkTo } = useSite();
  const purchase = usePurchase(product);
  const facts = useProductFacts()(product).technical.slice(0, MAX_FACTS);
  const { variants, variant, undecided, item } = purchase;
  const path = linkTo('products', product);

  return (
    <>
      <div className="min-h-0 grow overflow-y-auto overscroll-contain">
        {picture}
        <div className="space-y-5 px-5 pt-5 pb-6 sm:px-8 md:pt-8">
          <div className="space-y-2">
            <p className="flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground md:pr-10">
              {product.brand?.name}
              {product.isSample && <SampleBadge />}
            </p>
            <Dialog.Title className="text-2xl leading-tight font-semibold text-balance md:pr-10 lg:text-3xl">
              <ProductName product={product} />
            </Dialog.Title>
            <p className="flex items-center justify-between gap-4">
              <Availability value={item.availability} />
              <span className="-mr-2 flex">
                <FavoriteButton product={product} />
                <CompareButton product={product} />
              </span>
            </p>
          </div>
          {loading ? (
            <>
              <SpecLine product={product} />
              {placeholder}
            </>
          ) : (
            <>
              {variants.length > 1 && (
                <VariantPicker
                  variants={variants}
                  value={variant?._id}
                  onChange={purchase.setVariantId}
                  missing={purchase.missing}
                  groupRef={purchase.pickerRef}
                />
              )}
              <FactList rows={facts} dense />
              <VehicleCheck product={product} variant={variant} />
              <DocumentList documents={product.documents} />
            </>
          )}
          <div className="flex flex-wrap items-center gap-x-7">
            <Button variant="link" to={path}>
              {t('product.fullPage')}
              <ArrowRightIcon aria-hidden />
            </Button>
            <CopyLink path={path} />
          </div>
        </div>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 border-t border-border bg-popover px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
        <Price item={item} from={undecided} className="min-w-full grow lg:min-w-0" />
        <QuantityInput
          value={purchase.quantity}
          onChange={purchase.setQuantity}
          label={t('product.quantity')}
        />
        <MotionButton
          size="lg"
          busy={loading}
          done={purchase.added}
          doneLabel={t('product.inList')}
          onClick={purchase.submit}
          className="grow px-4"
        >
          {t('product.addToList')}
        </MotionButton>
      </footer>
    </>
  );
}
