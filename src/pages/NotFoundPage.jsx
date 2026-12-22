import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { Picture } from '@lumen/ui/components/Picture';
import { Seo } from '../components/common/Seo.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { SearchBox } from '../features/search/SearchBox.jsx';
import { PHOTOS } from '../lib/photos.js';

export default function NotFoundPage() {
  const { t } = useTranslation();
  const { to } = useSite();
  return (
    <div className="grid lg:min-h-[calc(100svh-var(--header-height))] lg:grid-cols-[7fr_5fr]">
      <Seo title={t('notFound.title')} status={404} noindex />
      <div className="band-start self-center py-14 lg:py-20 lg:pr-16">
        <p className="type-figure text-lg text-muted-foreground">404</p>
        <h1 className="type-page mt-3">{t('notFound.title')}</h1>
        <p className="mt-5 max-w-[52ch] text-lg text-muted-foreground">{t('notFound.text')}</p>
        <SearchBox className="mt-8 max-w-xl" />
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="dark" to={to('/')}>
            {t('notFound.home')}
          </Button>
          <Button variant="outline" to={to('/products')}>
            {t('nav.allProducts')}
          </Button>
        </div>
      </div>
      <div className="relative aspect-[16/9] overflow-hidden bg-night lg:aspect-auto">
        <Picture
          media={PHOTOS['kazbegi-road']}
          alt=""
          sizes="(min-width: 64rem) 42vw, 100vw"
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    </div>
  );
}
