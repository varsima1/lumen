import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { seoReportQuery } from '@/features/adminQueries.js';
import { Panel } from '@/components/Panel.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { PUBLIC_SITE_URL } from '@/lib/publicSite.js';
import { useAdminMutation, useCan } from '@/features/useAdmin.js';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { api } from '@lumen/shared-utils/api';

const COLUMNS = ['total', 'withoutTitle', 'withoutDescription', 'noindex'];

function Report({ report }) {
  const { t } = useTranslation();
  const facts = [
    ['productsWithoutImage', '/products'],
    ['imagesWithoutAlt', '/media'],
    ['redirects', '/redirects'],
  ];
  return (
    <>
      <Panel title={t('admin.seo.coverage')} text={t('admin.seo.coverageText')}>
        <div className="relative overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-sm text-muted-foreground">
                <th className="py-2 pr-3 font-medium">{t('admin.seo.section')}</th>
                {COLUMNS.map((key) => (
                  <th key={key} className="px-3 text-right font-medium">
                    {t(`admin.seo.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.sections.map((row) => (
                <tr key={row.resource} className="border-b border-border">
                  <th scope="row" className="py-2.5 pr-3 font-medium">
                    <Link to={`/${row.resource}`} className="underline-offset-4 hover:underline">
                      {t(`admin.resource.${row.resource}`)}
                    </Link>
                  </th>
                  {COLUMNS.map((key) => (
                    <td key={key} className="px-3 text-right tabular-nums">
                      {row[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title={t('admin.seo.checks')}>
        <ul>
          {facts.map(([key, to]) => (
            <li key={key} className="flex justify-between gap-4 border-b border-border py-2.5 last:border-0">
              <Link to={to} className="font-medium underline-offset-4 hover:underline">
                {t(`admin.seo.${key}`)}
              </Link>
              <span className="font-bold tabular-nums">{report[key]}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

export default function SeoPage() {
  const { t } = useTranslation();
  const can = useCan();
  const { data, isError, refetch } = useQuery(seoReportQuery());
  const reindex = useAdminMutation(() => api.post('/admin/search/reindex'), {
    success: t('admin.seo.reindexed'),
  });
  const file = 'inline-flex min-h-11 items-center font-medium underline underline-offset-4';
  return (
    <>
      <ScreenHeading title={t('admin.screen.seo')} text={t('admin.seo.text')}>
        <Button variant="outline" to="/settings#section-seo">
          {t('admin.seo.settings')}
        </Button>
      </ScreenHeading>
      <div className="space-y-10">
        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : data ? (
          <Report report={data} />
        ) : (
          <Skeleton className="h-80" />
        )}
        <Panel title={t('admin.seo.files')}>
          <div className="flex flex-wrap gap-6">
            <a href={`${PUBLIC_SITE_URL}/sitemap.xml`} target="_blank" rel="noopener" className={file}>
              sitemap.xml
            </a>
            <a href={`${PUBLIC_SITE_URL}/robots.txt`} target="_blank" rel="noopener" className={file}>
              robots.txt
            </a>
          </div>
        </Panel>
        {can('seo:write') && (
          <Panel title={t('admin.seo.reindexTitle')} text={t('admin.seo.reindexText')}>
            <Button variant="outline" busy={reindex.isPending} onClick={() => reindex.mutate()}>
              {t('admin.seo.reindex')}
            </Button>
          </Panel>
        )}
      </div>
    </>
  );
}
