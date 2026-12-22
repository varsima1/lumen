import { useRef, useState } from 'react';
import { useAddItem } from './useProductActions.jsx';

/** A variant without its own price has the price of the product. */
const pricedVariant = (variant, product) =>
  variant.priceTetri == null
    ? { ...variant, priceTetri: product.priceTetri, salePriceTetri: product.salePriceTetri }
    : variant;
const amount = (item) => item.salePriceTetri ?? item.priceTetri ?? Infinity;

/**
 * Choice of variant and quantity for one product. With several variants nothing is preselected: `item` is
 * then the cheapest one, `undecided` is true, and `submit` asks for a choice instead of adding.
 */
export function usePurchase(product) {
  const variants = (product.variants ?? []).map((variant) => pricedVariant(variant, product));
  const [variantId, setVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [missing, setMissing] = useState(false);
  const pickerRef = useRef(null);
  const { add, added } = useAddItem(product);

  const variant =
    variants.find(({ _id }) => _id === variantId) ?? (variants.length === 1 ? variants[0] : undefined);
  const undecided = variants.length > 0 && !variant;
  const item =
    variant ??
    (undecided ? variants.reduce((best, next) => (amount(next) < amount(best) ? next : best)) : product);

  const submit = () => {
    if (undecided) {
      setMissing(true);
      pickerRef.current?.querySelector('input')?.focus();
      return;
    }
    add({ variant: variant?._id ?? null, quantity });
  };
  return {
    variants,
    variant,
    undecided,
    item,
    quantity,
    setQuantity,
    missing: missing && undecided,
    setVariantId,
    pickerRef,
    submit,
    added,
  };
}
