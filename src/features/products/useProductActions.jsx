import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useToast } from '@lumen/ui/components/Toast';
import { slugOf } from '@lumen/shared-contracts/languages';
import { useSite } from '../../contexts/SiteContext.jsx';
import { productQuery } from '../../services/queries.js';
import { loadQuickViewDialog, useQuickView } from './quickViewContext.js';
import { addToInquiry } from './stores.js';

const INTENT_DELAY_MS = 90;
const DONE_MS = 2200;

/** Loads the product when a pointer rests on it or it receives focus, so opening it does not wait. */
export function usePrefetchProduct(product) {
  const queryClient = useQueryClient();
  const { lang } = useSite();
  const timer = useRef(null);
  const cancel = () => clearTimeout(timer.current);
  const load = () => {
    queryClient.prefetchQuery(productQuery(slugOf(product, lang)));
    loadQuickViewDialog().catch(() => {});
  };
  useEffect(() => cancel, []);
  return {
    onPointerEnter: () => {
      cancel();
      timer.current = setTimeout(load, INTENT_DELAY_MS);
    },
    onPointerLeave: cancel,
    onFocus: load,
  };
}

/** Adds one exact item to the request list and says so. `added` stays true for a moment. */
export function useAddItem(product) {
  const { t } = useTranslation();
  const { pick, to } = useSite();
  const toast = useToast();
  const [added, setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const add = (options) => {
    addToInquiry(product._id, options);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), DONE_MS);
    toast.success(
      t('product.added', { name: pick(product.name) }),
      <Link to={to('/inquiry')}>{t('product.openList')}</Link>,
    );
  };
  return { add, added };
}

/**
 * "Add" on a card. Cards do not know the variants of a product, so they are looked up first; a product
 * with variants opens in the quick view, where one has to be chosen.
 */
export function useQuickAdd(product, originId) {
  const queryClient = useQueryClient();
  const { lang } = useSite();
  const { open } = useQuickView();
  const { add, added } = useAddItem(product);
  const [busy, setBusy] = useState(false);
  const quickAdd = async () => {
    setBusy(true);
    try {
      const variants =
        product.variants ?? (await queryClient.fetchQuery(productQuery(slugOf(product, lang))))?.variants;
      if (variants?.length === 0) add();
      else open(product, originId);
    } catch {
      // The quick view explains the failure and offers another attempt.
      open(product, originId);
    } finally {
      setBusy(false);
    }
  };
  return { quickAdd, added, busy };
}
