import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { analyticsQuery } from '@/features/adminQueries.js';
import { RankedList } from '@/features/charts/RankedList.jsx';
import { Trends } from '@/features/charts/Trends.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { SearchableSelect } from '@lumen/ui/components/Select';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { useSite } from '@/contexts/SiteContext.jsx';
import { recordLabel } from '@/features/references.js';

const PERIODS = [7, 30, 90, 180];

function Report({ report }) {
  const { t } = useTranslation();
  const { pick } = useSite();
  const records = (rows, resource) =>
    rows.map(({ id, count, item }) => ({
      label: recordLabel(resource, item, pick),
      count,
      to: `/${resource}/${id}`,
    }));
  const queries = (rows) => rows.map(({ _id, count }) => ({ label: _id, count }));
  return (
    <div className="space-y-12">
      <Trends report={report} />
      <div className="grid items-start gap-10 md:grid-cols-2 xl:grid-cols-3">
        <RankedList title={t('admin.analytics.viewed')} items={records(report.viewed, 'products')} />
        <RankedList title={t('admin.analytics.requested')} items={records(report.requested, 'products')} />
        <RankedList
          title={t('admin.analytics.categories')}
          items={records(report.categories, 'categories')}
        />
        <RankedList
          title={t('admin.analytics.vehicles')}
          items={records(report.vehicles, 'vehicle-generations')}
        />
        <RankedList title={t('admin.analytics.popularSearches')} items={queries(report.popularSearches)} />
        <RankedList title={t('admin.analytics.emptySearches')} items={queries(report.emptySearches)} />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { t } = useTranslation();
  const [days, setDays] = useState(30);
  const { data, isError, refetch } = useQuery({ ...analyticsQuery(days), placeholderData: keepPreviousData });
  return (
    <>
      <ScreenHeading title={t('admin.screen.analytics')} text={t('admin.analytics.text')}>
        <SearchableSelect
          label={t('admin.analytics.period')}
          labelHidden
          searchable={false}
          className="w-48"
          value={days}
          onChange={setDays}
          options={PERIODS.map((period) => ({
            value: period,
            label: t('admin.analytics.days', { count: period }),
          }))}
        />
      </ScreenHeading>
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : data ? (
        <Report report={data} />
      ) : (
        <Skeleton className="h-96" />
      )}
    </>
  );
}
