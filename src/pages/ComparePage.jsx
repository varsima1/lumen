import { useState } from 'react';
import { ScaleIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { SwitchField } from '@lumen/ui/components/Field';
import { SkeletonGrid } from '@lumen/ui/components/Skeletons';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { CompareTable } from '../features/products/CompareTable.jsx';
import { compareStore } from '../features/products/stores.js';
import { useComparison } from '../features/products/useComparison.jsx';
import { SuggestedProducts } from '../features/products/SuggestedProducts.jsx';
import { useStoredProducts } from '../features/products/useStoredProducts.js';

function Comparison() {
  const { t } = useTranslation();
  const { to } = useSite();
  const ids = compareStore.use();
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const { products, vehicle, isPending, isError, refetch } = useStoredProducts(ids, (missing) =>
    compareStore.set((list) => list.filter((id) => !missing.includes(id))),
  );
  const rows = useComparison(products, vehicle);

  if (!ids.length)
    return (
      <>
        <EmptyState icon={ScaleIcon} title={t('compare.empty')} text={t('compare.emptyText')}>
          <Button to={to('/products')}>{t('catalog.open')}</Button>
        </EmptyState>
        <SuggestedProducts />
      </>
    );
  if (isError) return <ErrorState onRetry={refetch} />;
  if (isPending || !products.length) return <SkeletonGrid count={ids.length} />;
  return (
    <>
      {products.length > 1 && (
        <SwitchField
          label={t('compare.differences')}
          checked={onlyDifferences}
          onChange={(event) => setOnlyDifferences(event.target.checked)}
          className="mb-6 w-fit"
        />
      )}
      <CompareTable
        products={products}
        rows={onlyDifferences && products.length > 1 ? rows.filter(({ differs }) => differs) : rows}
      />
    </>
  );
}

export default function ComparePage() {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  return (
    <div className="container-site pb-20 lg:pb-28">
      <Seo title={t('compare.title')} noindex />
      <PageHeading title={t('compare.title')} text={t('compare.text')} className="lg:pb-9" />
      {/* The list exists only on this device; until it is read, nothing is said about it. */}
      {hydrated ? <Comparison /> : <SkeletonGrid count={4} />}
    </div>
  );
}
