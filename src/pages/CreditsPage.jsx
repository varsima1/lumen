import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Seo } from '../components/common/Seo.jsx';
import { PageHeading } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { CreditSheet } from '../features/credits/CreditSheet.jsx';
import { SHIPPED_PHOTOGRAPHS } from '../features/credits/shippedPhotographs.js';
import { creditsQuery } from '../services/queries.js';

/** Authors and licences of the photographs: those in the site's own code, then those in the media library. */
export default function CreditsPage() {
  const { t } = useTranslation();
  const { pick } = useSite();
  const { data, isError, refetch } = useQuery(creditsQuery());
  const shipped = SHIPPED_PHOTOGRAPHS.map(({ text, ...item }) => ({
    ...item,
    key: text,
    alt: t(`credits.photo.${text}`),
  }));
  // The same photograph can also be in the library.
  const known = new Set(shipped.map(({ source }) => source));
  const library = (data ?? [])
    .filter(({ author, source }) => author && !known.has(source))
    .map(({ _id, author, source, license, ...media }) => ({
      key: _id,
      media,
      alt: pick(media.alt),
      author,
      source,
      license,
    }));
  return (
    <div className="container-site">
      <Seo title={t('credits.title')} description={t('credits.text')} />
      <PageHeading title={t('credits.title')} text={t('credits.text')} />
      <p className="mb-12 max-w-[72ch] leading-relaxed text-muted-foreground lg:mb-16">
        {t('credits.changes')}
      </p>
      {library.length > 0 && <CreditSheet title={t('credits.library')} photographs={library} />}
      <CreditSheet title={t('credits.site')} photographs={shipped} />
      {isError && <ErrorState title={t('credits.failed')} onRetry={refetch} />}
    </div>
  );
}
