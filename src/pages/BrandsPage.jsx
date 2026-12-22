import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Picture } from '@lumen/ui/components/Picture';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { brandsQuery } from '../services/queries.js';

/** An index in two columns: name, country, number of products. */
export default function BrandsPage() {
  const { t } = useTranslation();
  const { linkTo } = useSite();
  const { data: brands } = useSuspenseQuery(brandsQuery());
  return (
    <div className="container-site pb-16 lg:pb-28">
      <Seo title={t('brands.title')} description={t('brands.description')} />
      <PageHeading title={t('brands.title')} text={t('brands.description')} />
      <ul className="grid gap-x-10 lg:grid-cols-2">
        {brands.map((brand) => (
          <li key={brand._id} className="border-t border-border">
            <Link
              to={linkTo('brands', brand)}
              className="group grid min-h-24 grid-cols-[1fr_auto] items-center gap-x-6 py-5"
            >
              <h2 className="type-title transition-colors group-hover:text-brand-ink">
                {brand.logo ? (
                  <Picture
                    media={brand.logo}
                    alt={brand.name}
                    sizes="12rem"
                    className="h-10 w-auto max-w-48 object-contain"
                  />
                ) : (
                  brand.name
                )}
              </h2>
              <p className="text-right text-muted-foreground">
                {brand.country && <span className="block">{brand.country}</span>}
                <span className="block text-sm">{t('brands.products', { count: brand.productCount })}</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
