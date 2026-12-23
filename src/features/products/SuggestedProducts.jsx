import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { SectionHeading } from '../../components/layout/SectionHeading.jsx';
import { useSite } from '../../contexts/SiteContext.jsx';
import { productsQuery } from '../../services/queries.js';
import { ProductRail } from './ProductRail.jsx';

/** Featured products below an empty personal list, so the page leads somewhere. Absent while loading. */
export function SuggestedProducts() {
  const { t } = useTranslation();
  const { to } = useSite();
  const { data } = useQuery(productsQuery({ featured: true, limit: 8 }));
  if (!data?.data.length) return null;
  return (
    <section className="border-t border-foreground/80 pt-8 lg:pt-12">
      <SectionHeading
        title={t('product.suggested')}
        action={
          <Button variant="outline" to={to('/products')}>
            {t('catalog.all')}
          </Button>
        }
        className="lg:mb-8"
      />
      <ProductRail products={data.data} label={t('product.suggested')} />
    </section>
  );
}
