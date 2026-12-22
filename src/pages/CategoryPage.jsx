import { useEffect } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { slugOf } from '@lumen/shared-contracts/languages';
import { api } from '@lumen/shared-utils/api';
import { Seo } from '../components/common/Seo.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { CatalogHead } from '../features/catalog/CatalogHead.jsx';
import { CatalogView } from '../features/catalog/CatalogView.jsx';
import { useOrigin } from '../hooks/useOrigin.js';
import { breadcrumbJsonLd } from '../lib/structuredData.js';
import { categoryQuery } from '../services/queries.js';
import NotFoundPage from './NotFoundPage.jsx';

/** The category's own picture, otherwise that of the nearest category above it that has one. */
const pictureOf = (category, ancestors) =>
  category.image ?? ancestors.findLast(({ image }) => image)?.image ?? null;

export default function CategoryPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const origin = useOrigin();
  const { pick, linkTo, to, categories } = useSite();
  const { data: category } = useSuspenseQuery(categoryQuery(slug));
  const id = category?._id;
  useEffect(() => {
    if (id) api.post('/events', { metric: 'category_view', subject: id }).catch(() => {});
  }, [id]);
  if (!category) return <NotFoundPage />;

  const name = pick(category.name);
  const ancestors = category.ancestors
    .map((ancestor) => categories.find(({ _id }) => _id === ancestor))
    .filter(Boolean);
  const trail = [
    { label: t('catalog.title'), to: to('/products') },
    ...ancestors.map((item) => ({ label: pick(item.name), to: linkTo('categories', item) })),
  ];
  return (
    <>
      <Seo
        title={pick(category.seo?.title) || name}
        description={
          pick(category.seo?.description) ||
          pick(category.description) ||
          t('catalog.categoryDescription', { name })
        }
        image={category.image?.url}
        noindex={category.seo?.noindex}
        pathFor={(code) => `/categories/${slugOf(category, code)}`}
        jsonLd={[breadcrumbJsonLd([...trail, { label: name, to: linkTo('categories', category) }], origin)]}
      />
      <CatalogHead
        title={name}
        text={pick(category.description)}
        trail={trail}
        media={pictureOf(category, ancestors)}
        category={category}
      />
      <div className="container-site pt-8 pb-20 lg:pt-12 lg:pb-28">
        <CatalogView key={id} scope={{ category: slugOf(category, 'en') }} />
      </div>
    </>
  );
}
