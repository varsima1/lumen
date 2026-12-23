import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { slugOf } from '@lumen/shared-contracts/languages';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Seo } from '../components/common/Seo.jsx';
import { PageTrail } from '../components/layout/PageHeading.jsx';
import { SectionHeading } from '../components/layout/SectionHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { ProductDetails } from '../features/products/ProductDetails.jsx';
import { ProductGallery } from '../features/products/ProductGallery.jsx';
import { ProductName } from '../features/products/ProductParts.jsx';
import { ProductRail } from '../features/products/ProductRail.jsx';
import { PurchasePanel } from '../features/products/PurchasePanel.jsx';
import { useOrigin } from '../hooks/useOrigin.js';
import { breadcrumbJsonLd, productJsonLd } from '../lib/structuredData.js';
import { useReportedView } from '../services/events.js';
import { productQuery } from '../services/queries.js';
import NotFoundPage from './NotFoundPage.jsx';

function MoreProducts({ title, products }) {
  if (!products.length) return null;
  return (
    <section className="border-t border-foreground/80 pt-10 pb-14 lg:pt-14 lg:pb-20">
      <SectionHeading title={title} />
      <ProductRail products={products} label={title} />
    </section>
  );
}

export default function ProductPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const origin = useOrigin();
  const site = useSite();
  const { pick, linkTo, to } = site;
  const { data: product } = useSuspenseQuery(productQuery(slug));
  useReportedView('product_view', product?._id);
  if (!product) return <NotFoundPage />;

  const { category, brand } = product;
  const name = pick(product.name);
  const summary = pick(product.shortDescription);
  const trail = [
    { label: t('catalog.title'), to: to('/products') },
    ...category.ancestors.map((item) => ({ label: pick(item.name), to: linkTo('categories', item) })),
    { label: pick(category.name), to: linkTo('categories', category) },
  ];
  return (
    <div className="container-site">
      <Seo
        title={pick(product.seo?.title) || name}
        description={pick(product.seo?.description) || summary || name}
        image={product.images[0]?.url}
        type="product"
        noindex={product.seo?.noindex}
        pathFor={(code) => `/products/${slugOf(product, code)}`}
        jsonLd={[
          productJsonLd(product, site, origin),
          breadcrumbJsonLd([...trail, { label: name, to: linkTo('products', product) }], origin),
        ]}
      />
      <PageTrail title={name} trail={trail} short className="py-3 lg:py-6" />
      <div className="grid gap-x-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:gap-x-16">
        <ProductGallery
          key={product._id}
          product={product}
          sizes="(min-width: 1024px) 60vw, 100vw"
          priority
          imageClassName="md:max-lg:object-contain"
          className="-mx-4 aspect-square sm:-mx-6 md:aspect-[6/5] lg:mr-0 lg:-ml-10 lg:aspect-square 3xl:-ml-[max(2.5rem,calc((100vw-104rem)/2+2.5rem))]"
        />
        <div className="min-w-0 pt-7 pb-12 lg:row-span-2 lg:pt-0">
          {/* Sticks only where the whole panel fits; on lower screens the buy bar takes over. */}
          <div className="lg:top-[calc(var(--header-height)+1.5rem)] lg:[@media(min-height:58rem)]:sticky">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link
                to={linkTo('brands', brand)}
                className="flex min-h-11 items-center font-semibold underline decoration-brand-ink decoration-2 underline-offset-6"
              >
                {brand.name}
              </Link>
              <span className="text-sm text-muted-foreground tabular-nums">SKU {product.sku}</span>
              {product.isSample && <SampleBadge />}
            </p>
            <h1 className="mt-2 text-3xl leading-[1.12] font-semibold lg:text-4xl">
              <ProductName product={product} />
            </h1>
            {summary && <p className="mt-4 max-w-[58ch] text-muted-foreground">{summary}</p>}
            <div className="mt-7">
              <PurchasePanel key={product._id} product={product} />
            </div>
          </div>
        </div>
        <div className="min-w-0 lg:pt-14">
          <ProductDetails product={product} />
        </div>
      </div>
      <MoreProducts title={t('product.alternatives')} products={product.alternatives} />
      <MoreProducts title={t('product.related')} products={product.relatedProducts} />
    </div>
  );
}
