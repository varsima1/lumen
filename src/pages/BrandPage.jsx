import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Picture } from '@lumen/ui/components/Picture';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { CatalogView } from '../features/catalog/CatalogView.jsx';
import { Markdown } from '../features/content/Markdown.jsx';
import { useOrigin } from '../hooks/useOrigin.js';
import { breadcrumbJsonLd } from '../lib/structuredData.js';
import { brandQuery } from '../services/queries.js';
import NotFoundPage from './NotFoundPage.jsx';

export default function BrandPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const origin = useOrigin();
  const { pick, to } = useSite();
  const { data: brand } = useSuspenseQuery(brandQuery(slug));
  if (!brand) return <NotFoundPage />;
  const description = pick(brand.description);
  const trail = [{ label: t('brands.title'), to: to('/brands') }];
  return (
    <div className="container-site pb-20 lg:pb-28">
      <Seo
        title={pick(brand.seo?.title) || brand.name}
        description={
          pick(brand.seo?.description) || description || t('brands.brandDescription', { name: brand.name })
        }
        noindex={brand.seo?.noindex}
        pathFor={() => `/brands/${brand.slug}`}
        jsonLd={[
          breadcrumbJsonLd([...trail, { label: brand.name, to: to(`/brands/${brand.slug}`) }], origin),
        ]}
      />
      <PageHeading title={brand.name} trail={trail} compact className="pb-4 lg:pb-6">
        {brand.logo && (
          <Picture media={brand.logo} alt="" sizes="12rem" className="max-h-16 w-auto object-contain" />
        )}
        {(brand.country || brand.isSample) && (
          <p className="flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground lg:justify-self-end">
            {brand.country}
            {brand.isSample && <SampleBadge />}
          </p>
        )}
      </PageHeading>
      {description && <Markdown className="prose-site mb-6 max-sm:hidden lg:mb-8">{description}</Markdown>}
      <CatalogView key={brand._id} scope={{ brand: brand.slug }} />
    </div>
  );
}
