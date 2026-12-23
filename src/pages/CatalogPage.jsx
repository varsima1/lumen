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
      <div className="container-site pb-20 lg:pt-6 lg:pb-28">
        <Banners placement="catalog" className="my-6 lg:mt-0" />
        <CatalogView />
      </div>
    </>
  );
}
