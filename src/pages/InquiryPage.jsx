import { useState } from 'react';
import { ClipboardListIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@lumen/shared-utils/format';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { SkeletonList } from '@lumen/ui/components/Skeletons';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { inquiryStore } from '../features/products/stores.js';
import { SuggestedProducts } from '../features/products/SuggestedProducts.jsx';
import { useStoredProducts } from '../features/products/useStoredProducts.js';
import { InquiryItem, unitPrice } from '../features/requests/InquiryItem.jsx';
import { RequestForm } from '../features/requests/RequestForm.jsx';
import { RequestSuccess } from '../features/requests/RequestSuccess.jsx';

/** Stored items joined with their products, in stored order. Items that no longer exist are dropped. */
function useInquiry() {
  const items = inquiryStore.use();
  const ids = [...new Set(items.map(({ product }) => product))];
  const stored = useStoredProducts(ids, (missing) =>
    inquiryStore.set((list) => list.filter(({ product }) => !missing.includes(product))),
  );
  const entries = items.flatMap((item) => {
    const product = stored.products.find(({ _id }) => _id === item.product);
    if (!product) return [];
    return [{ item, product, variant: product.variants?.find(({ _id }) => _id === item.variant) }];
  });
  return { ...stored, items, entries };
}

function Estimate({ entries }) {
  const { t } = useTranslation();
  const { settings } = useSite();
  if (!settings.showPrices) return null;
  const total = entries.reduce((sum, entry) => sum + (unitPrice(entry) ?? 0) * entry.item.quantity, 0);
  const incomplete = entries.some((entry) => unitPrice(entry) == null);
  return (
    <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
      <p className="text-lg font-semibold">{t('inquiry.estimate')}</p>
      <p className="type-figure text-4xl">{formatPrice(total)}</p>
      <p className="basis-full text-muted-foreground">
        {t(incomplete ? 'inquiry.incomplete' : 'inquiry.estimateNote')}
      </p>
    </div>
  );
}

function InquiryList() {
  const { t } = useTranslation();
  const { to } = useSite();
  const { items, entries, isPending, isError, refetch } = useInquiry();
  const [sent, setSent] = useState(null);

  if (sent)
    return (
      <RequestSuccess
        number={sent.number}
        text={t('request.sentText')}
        className="max-w-2xl border-t border-foreground/80 pt-10"
      >
        <Button to={to('/products')} variant="dark" size="lg">
          {t('inquiry.toCatalog')}
        </Button>
      </RequestSuccess>
    );
  if (!items.length)
    return (
      <>
        <EmptyState icon={ClipboardListIcon} title={t('inquiry.empty')} text={t('inquiry.emptyText')}>
          <Button size="lg" to={to('/products')}>
            {t('inquiry.toCatalog')}
          </Button>
          <Button size="lg" variant="outline" to={to('/finder')}>
            {t('search.help.finder')}
          </Button>
        </EmptyState>
        <SuggestedProducts />
      </>
    );
  if (isError) return <ErrorState onRetry={refetch} />;
  if (isPending) return <SkeletonList count={items.length} />;
  return (
    <div className="grid gap-x-16 gap-y-14 lg:grid-cols-12">
      <section className="min-w-0 lg:col-span-7" aria-label={t('inquiry.title')}>
        <ul className="border-t border-foreground/80">
          {entries.map((entry) => (
            <InquiryItem key={`${entry.item.product}-${entry.item.variant}`} entry={entry} />
          ))}
        </ul>
        <Estimate entries={entries} />
      </section>
      <section className="lg:col-span-5 xl:col-span-4 xl:col-start-9">
        <h2 className="text-2xl font-semibold">{t('inquiry.formTitle')}</h2>
        <p className="mt-2 mb-6 text-muted-foreground">{t('inquiry.formText')}</p>
        <RequestForm
          type="inquiry"
          items={entries.map(({ item }) => item)}
          submitLabel={t('inquiry.submit')}
          onSent={(result) => {
            setSent(result);
            inquiryStore.set([]);
          }}
        />
      </section>
    </div>
  );
}

export default function InquiryPage() {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  return (
    <div className="container-site pb-20 lg:pb-28">
      <Seo title={t('inquiry.title')} noindex />
      <PageHeading title={t('inquiry.title')} text={t('inquiry.explain')} />
      {hydrated ? <InquiryList /> : <SkeletonList count={3} />}
    </div>
  );
}
