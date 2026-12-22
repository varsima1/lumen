import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { SectionHeading } from '../components/layout/SectionHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { OfferBands } from '../features/content/OfferBand.jsx';
import { ProductGrid } from '../features/products/ProductGrid.jsx';
import { DISCOUNTED } from '../services/lists.js';
import { offersQuery, productsQuery } from '../services/queries.js';

export default function OffersPage() {
  const { t } = useTranslation();
  const { to } = useSite();
  const { data: offers } = useSuspenseQuery(offersQuery());
  const { data: discounted } = useSuspenseQuery(productsQuery(DISCOUNTED));
  const empty = !offers.length && !discounted.data.length;
  return (
    <>
      <Seo title={t('offers.title')} description={t('offers.text')} />
      <div className="container-site">
        <PageHeading title={t('offers.title')} text={t('offers.text')} />
        {empty && (
          <EmptyState title={t('offers.empty')} className="mb-16">
            <Button to={to('/products')}>{t('nav.allProducts')}</Button>
          </EmptyState>
        )}
      </div>
      {offers.length > 0 && <OfferBands offers={offers} as="h2" />}
      {discounted.data.length > 0 && (
        <section className="container-site py-16 lg:py-28">
          <SectionHeading title={t('offers.discounted')} />
          <ProductGrid products={discounted.data} />
        </section>
      )}
    </>
  );
}
