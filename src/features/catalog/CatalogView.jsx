import { useState } from 'react';
import { PackageSearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Drawer } from '@lumen/ui/components/Drawer';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Pagination } from '@lumen/ui/components/Pagination';
import { useMediaQuery } from '@lumen/ui/hooks/useMediaQuery';
import { cn } from '@lumen/ui/lib/utils';
import { useHydrated } from '@lumen/shared-utils/persistentStore';
import { useSite } from '../../contexts/SiteContext.jsx';
import { productsQuery } from '../../services/queries.js';
import { ProductGrid } from '../products/ProductGrid.jsx';
import { ActiveFilters } from './ActiveFilters.jsx';
import { CatalogToolbar } from './CatalogToolbar.jsx';
import { Filters } from './Filters.jsx';
import { layoutStore } from './layoutStore.js';
import { useActiveFilters } from './useActiveFilters.js';
import { useCatalogData } from './useCatalogData.js';
import { useCatalogParams } from './useCatalogParams.js';

const PRIORITY_PICTURES = 3;

function NoProducts({ filtered, onClear }) {
  const { t } = useTranslation();
  const { to } = useSite();
  return (
    <EmptyState
      icon={PackageSearchIcon}
      title={t('catalog.emptyTitle')}
      text={t(filtered ? 'catalog.emptyFilters' : 'catalog.emptyText')}
      className="border-t-0"
    >
      {filtered && <Button onClick={onClear}>{t('filters.clear')}</Button>}
      <Button variant="outline" to={to('/contact?topic=consultation')}>
        {t('request.consultation')}
      </Button>
    </EmptyState>
  );
}

/**
 * Product list with filters; its whole state is in the address.
 * @param {object} props
 * @param {object} [props.scope]    Fixed parameters such as category or brand
 * @param {(params: object) => object} [props.query]  Query definition; the search page supplies its own
 * @param {boolean} [props.onlyWithResults]  Show `emptyState` instead of an unfiltered list without products
 */
export function CatalogView({ scope = {}, query = productsQuery, emptyState, onlyWithResults = false }) {
  const { t } = useTranslation();
  const catalog = useCatalogParams();
  const [drawer, setDrawer] = useState(false);
  const layout = layoutStore.use();
  const wide = useMediaQuery('(min-width: 1024px)');
  const hydrated = useHydrated();
  const { list, facets, retry } = useCatalogData(query, { ...catalog.params, ...scope });
  const active = useActiveFilters(catalog, facets);
  const { data, isError, isPlaceholderData } = list;
  const products = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  if (onlyWithResults && data && !total && !active.length) return emptyState;

  const filters = (
    <Filters
      facets={facets}
      catalog={catalog}
      hideBrand={Boolean(scope.brand)}
      inCategory={Boolean(scope.category)}
    />
  );
  return (
    <div className="grid gap-x-10 lg:grid-cols-[16rem_minmax(0,1fr)] xl:gap-x-14 3xl:grid-cols-[18rem_minmax(0,1fr)]">
      <aside className="hidden lg:block" aria-label={t('filters.title')}>
        <div className="sticky top-[calc(var(--header-height)+1.5rem)] -mx-1 max-h-[calc(100dvh-var(--header-height)-3rem)] overflow-y-auto overscroll-contain px-1 [scrollbar-width:thin]">
          {/* The server cannot know the width; phones drop this copy and use the sheet. */}
          {(wide || !hydrated) && filters}
        </div>
      </aside>
      <div className="min-w-0">
        <h2 className="sr-only">{t('catalog.products')}</h2>
        <CatalogToolbar
          total={isError ? null : total}
          sort={catalog.params.sort}
          onSort={(sort) => catalog.update({ sort })}
          filterCount={active.length}
          onFilters={() => setDrawer(true)}
        />
        <ActiveFilters active={active} onClear={catalog.clear} />
        {isError && <ErrorState onRetry={retry} className="border-t-0" />}
        {!isError && !products.length && <NoProducts filtered={active.length > 0} onClear={catalog.clear} />}
        {products.length > 0 && (
          <div
            className={cn('transition-opacity duration-240', isPlaceholderData && 'opacity-45')}
            aria-busy={isPlaceholderData}
          >
            <ProductGrid
              products={products}
              layout={layout}
              priorityCount={PRIORITY_PICTURES}
              className="grid-cols-2 md:grid-cols-3 3xl:grid-cols-4"
            />
            <Pagination
              page={data.meta.page}
              pages={data.meta.pages}
              hrefFor={catalog.pageHref}
              className="mt-14 border-t border-border pt-4 sm:justify-center"
            />
          </div>
        )}
      </div>
      <Drawer
        open={drawer && !wide}
        onClose={() => setDrawer(false)}
        title={t('filters.title')}
        side="left"
        className="max-sm:max-w-none"
        footer={
          <>
            {active.length > 0 && (
              <Button variant="ghost" onClick={catalog.clear}>
                {t('filters.clear')}
              </Button>
            )}
            <Button className="grow" busy={isPlaceholderData} onClick={() => setDrawer(false)}>
              {t('filters.show', { count: total })}
            </Button>
          </>
        }
      >
        {filters}
      </Drawer>
    </div>
  );
}
