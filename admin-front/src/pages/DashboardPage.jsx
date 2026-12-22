import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { formatNumber } from '@lumen/shared-utils/format';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { dashboardQuery, missingTranslationsQuery } from '@/features/adminQueries.js';
import { Trends } from '@/features/charts/Trends.jsx';
import { Attention } from '@/features/dashboard/Attention.jsx';
import { OpenInquiries } from '@/features/dashboard/OpenInquiries.jsx';
import { ShortList } from '@/features/dashboard/ShortList.jsx';
import { WorkshopDay } from '@/features/dashboard/WorkshopDay.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { useCan } from '@/features/useAdmin.js';

const SHOWN = 6;

function MissingTranslations() {
  const { t } = useTranslation();
  const { lang } = useSite();
  const { data } = useQuery(missingTranslationsQuery());
  if (!data) return <Skeleton className="h-60" />;
  return (
    <ShortList
      title={t('admin.dashboard.missingTranslations')}
      all="/translations?view=content"
      empty={t('admin.dashboard.allTranslated')}
      items={data.groups.slice(0, SHOWN).map(({ resource, total }) => ({
        key: resource,
        label: t(`admin.resource.${resource}`),
        value: formatNumber(total, lang),
        to: `/translations?view=content`,
      }))}
    />
  );
}

function Shortages({ data }) {
  const { t } = useTranslation();
  const { lang, pick } = useSite();
  const can = useCan();
  return (
    <div className="grid items-start gap-x-10 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
      {can('catalog:read') && (
        <ShortList
          title={t('admin.dashboard.lowStock')}
          empty={t('admin.dashboard.stockFine')}
          items={data.lowStock.slice(0, SHOWN).map((item) => ({
            key: item._id,
            label: pick(item.name),
            note: item.sku,
            value: t('admin.dashboard.pieces', { count: item.stock }),
            to: `/products/${item._id}`,
          }))}
        />
      )}
      {can('translations:read') && <MissingTranslations />}
      <ShortList
        title={t('admin.dashboard.failedSearches')}
        all="/analytics"
        items={data.failedSearches.slice(0, SHOWN).map(({ _id, count }) => ({
          key: _id,
          label: _id,
          value: formatNumber(count, lang),
        }))}
      />
    </div>
  );
}

function Insights() {
  const { t } = useTranslation();
  const { data, isError, refetch } = useQuery(dashboardQuery());
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!data) return <Skeleton className="h-96" />;
  return (
    <>
      <Shortages data={data} />
      <Panel title={t('admin.dashboard.trends')}>
        <Trends report={data.report} />
      </Panel>
    </>
  );
}

function Counts() {
  const { data } = useQuery(dashboardQuery());
  return data ? <Attention counts={data.counts} /> : <Skeleton className="h-14" />;
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const can = useCan();
  const seesFigures = can('analytics:read');
  return (
    <>
      <ScreenHeading title={t('admin.screen.dashboard')} />
      <div className="space-y-10">
        {seesFigures && <Counts />}
        {can('bookings:read') && <WorkshopDay />}
        {can('inquiries:read') && <OpenInquiries />}
        {seesFigures && <Insights />}
      </div>
    </>
  );
}
