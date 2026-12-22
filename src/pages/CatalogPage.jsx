import { useTranslation } from 'react-i18next';
import { Seo } from '../components/common/Seo.jsx';
import { CatalogHead } from '../features/catalog/CatalogHead.jsx';
import { CatalogView } from '../features/catalog/CatalogView.jsx';
import { Banners } from '../features/content/Banners.jsx';

export default function CatalogPage() {
  const { t } = useTranslation();
  return (
    <>
      <Seo title={t('catalog.title')} description={t('catalog.description')} pathFor={() => '/products'} />
      <CatalogHead title={t('catalog.title')} text={t('catalog.description')} />
      <div className="container-site pt-8 pb-20 lg:pt-12 lg:pb-28">
        <Banners placement="catalog" className="mb-10" />
        <CatalogView />
      </div>
    </>
  );
}
