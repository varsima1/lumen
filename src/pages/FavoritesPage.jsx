import { HeartIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { SkeletonGrid } from '@lumen/ui/components/Skeletons';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { ProductGrid } from '../features/products/ProductGrid.jsx';
import { favoritesStore } from '../features/products/stores.js';
import { SuggestedProducts } from '../features/products/SuggestedProducts.jsx';
import { useStoredProducts } from '../features/products/useStoredProducts.js';

function FavoriteProducts() {
  const { t } = useTranslation();
  const { to } = useSite();
  const ids = favoritesStore.use();
  const { products, isPending, isError, refetch } = useStoredProducts(ids, (missing) =>
    favoritesStore.set((list) => list.filter((id) => !missing.includes(id))),
  );
  if (!ids.length)
    return (
      <>
        <EmptyState icon={HeartIcon} title={t('favorites.empty')} text={t('favorites.emptyText')}>
          <Button to={to('/products')}>{t('catalog.open')}</Button>
        </EmptyState>
        <SuggestedProducts />
      </>
    );
  if (isError) return <ErrorState onRetry={refetch} />;
  if (isPending) return <SkeletonGrid count={ids.length} />;
  return <ProductGrid products={products} />;
}

export default function FavoritesPage() {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  return (
    <div className="container-site pb-20 lg:pb-28">
      <Seo title={t('favorites.title')} noindex />
      <PageHeading title={t('favorites.title')} text={t('favorites.text')} />
      <h2 className="sr-only">{t('catalog.products')}</h2>
      {/* The list exists only on this device; until it is read, nothing is said about it. */}
      {hydrated ? <FavoriteProducts /> : <SkeletonGrid count={4} />}
    </div>
  );
}
