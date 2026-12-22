import { useSuspenseQuery } from '@tanstack/react-query';
import { PackageSearchIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { Seo } from '../components/common/Seo.jsx';
import { PageTrail } from '../components/layout/PageHeading.jsx';
import { useSite } from '../contexts/SiteContext.jsx';
import { CatalogView } from '../features/catalog/CatalogView.jsx';
import { searchPath } from '../features/search/links.js';
import { RelatedResults } from '../features/search/RelatedResults.jsx';
import { SearchBox } from '../features/search/SearchBox.jsx';
import { searchQuery } from '../services/queries.js';

function NoResults({ q, popular }) {
  const { t } = useTranslation();
  const { to } = useSite();
  return (
    <EmptyState
      icon={PackageSearchIcon}
      title={t('search.noResults', { q })}
      text={t('search.noResultsText')}
    >
      <Button to={to('/contact?topic=consultation')}>{t('request.consultation')}</Button>
      <Button variant="outline" to={to('/finder')}>
        {t('search.help.finder')}
      </Button>
      <Button variant="outline" to={to('/products')}>
        {t('search.help.catalog')}
      </Button>
      {popular.length > 0 && (
        <p className="basis-full pt-4">
          <span className="mr-4 text-muted-foreground">{t('search.group.popular')}:</span>
          {popular.map((query) => (
            <Link
              key={query}
              to={searchPath(to, query)}
              className="mr-6 inline-flex min-h-11 items-center font-medium underline decoration-border underline-offset-4 hover:decoration-current"
            >
              {query}
            </Link>
          ))}
        </p>
      )}
    </EmptyState>
  );
}

function Results({ q }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  // The same key as the first request of the catalog view below, so it is sent once.
  const { data: summary } = useSuspenseQuery(searchQuery({ q, lang }));
  return (
    <>
      {summary.correctedQuery && (
        <p className="mb-8 text-lg">
          {t('search.corrected')} <strong className="font-semibold">{summary.correctedQuery}</strong>
        </p>
      )}
      {summary.related && <RelatedResults related={summary.related} />}
      <CatalogView
        query={(params) => searchQuery({ ...params, lang })}
        onlyWithResults
        emptyState={<NoResults q={q} popular={summary.popular} />}
      />
    </>
  );
}

export default function SearchPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const q = params.get('q')?.trim() ?? '';
  const title = q ? t('search.resultsFor', { q }) : t('search.promptTitle');
  return (
    <div className="container-site pb-20">
      <Seo title={title} noindex />
      <div className="pt-6 pb-10 lg:pt-8 lg:pb-14">
        <PageTrail title={t('search.submit')} />
        <h1 className="type-title mt-6 lg:mt-10">{title}</h1>
        <SearchBox className="mt-7 max-w-4xl" />
      </div>
      {q && <Results key={q} q={q} />}
    </div>
  );
}
