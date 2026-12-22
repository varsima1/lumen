import { useId } from 'react';
import { CircleAlertIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@lumen/shared-utils/format';
import { cn } from '@lumen/ui/lib/utils';
import { useSite } from '../../contexts/SiteContext.jsx';

/** Variants as one ruled list of radio buttons: name, availability when it matters, price. */
export function VariantPicker({ variants, value, onChange, missing, groupRef }) {
  const { t } = useTranslation();
  const { pick, settings } = useSite();
  const id = useId();
  return (
    <fieldset ref={groupRef} aria-describedby={missing ? `${id}-error` : undefined}>
      <legend className="mb-2 text-sm font-medium">{t('product.chooseVariant')}</legend>
      <div
        className={cn(
          'grid gap-px overflow-hidden rounded-md border bg-border',
          missing ? 'border-danger' : 'border-input',
        )}
      >
        {variants.map((option) => {
          const price = option.salePriceTetri ?? option.priceTetri;
          return (
            <label
              key={option._id}
              className="flex min-h-12 cursor-pointer items-center gap-3 bg-card px-4 py-2 transition-colors hover:bg-muted has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-current"
            >
              <input
                type="radio"
                name={id}
                value={option._id}
                checked={option._id === value}
                onChange={() => onChange(option._id)}
                className="size-4 shrink-0 appearance-none rounded-full border border-current outline-none checked:border-5"
              />
              <span className="min-w-0 grow font-medium">
                {pick(option.name) || option.packageSize}
                {option.availability !== 'in_stock' && (
                  <span className="block text-sm font-normal opacity-80">
                    {t(`availability.${option.availability}`)}
                  </span>
                )}
              </span>
              {settings.showPrices && price != null && (
                <span className="type-figure shrink-0">{formatPrice(price)}</span>
              )}
            </label>
          );
        })}
      </div>
      {missing && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-2 flex items-center gap-1.5 text-sm font-medium text-danger"
        >
          <CircleAlertIcon className="size-4 shrink-0" aria-hidden />
          {t('product.variantMissing')}
        </p>
      )}
    </fieldset>
  );
}
