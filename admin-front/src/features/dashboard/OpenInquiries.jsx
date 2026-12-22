import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { DataTable } from '@lumen/ui/components/DataTable';
import { formatDateTime, formatPrice } from '@lumen/shared-utils/format';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { resourceListQuery } from '@/features/adminQueries.js';
import { INQUIRY_VIEWS } from '@/features/requests/lifecycle.js';
import { WorkStatus } from '@/features/table/WorkStatus.jsx';
import { useEnums } from '@/features/useAdmin.js';

const QUERY = { status: INQUIRY_VIEWS.open.join(','), sort: 'createdAt', limit: 8 };

/** Requests nobody has finished yet, the longest waiting first. */
export function OpenInquiries() {
  const { t } = useTranslation();
  const { lang } = useSite();
  const { label } = useEnums();
  const { data, isPending, isError, refetch } = useQuery(resourceListQuery('inquiries', QUERY));
  return (
    <Panel
      title={t('admin.dashboard.openInquiries')}
      actions={
        <Button variant="link" to="/inquiries" className="px-0">
          {t('admin.dashboard.all')}
        </Button>
      }
    >
      <DataTable
        caption={t('admin.dashboard.openInquiries')}
        density="compact"
        loading={isPending}
        error={isError}
        onRetry={refetch}
        rows={data?.data ?? []}
        rowLabel={({ name }) => name}
        rowTo={({ _id }) => `/inquiries/${_id}`}
        empty={<p className="text-muted-foreground">{t('admin.dashboard.nothing')}</p>}
        columns={[
          { key: 'name', header: t('form.name'), primary: true, cell: ({ name }) => name },
          { key: 'type', header: t('admin.field.type'), cell: ({ type }) => label('requestType', type) },
          {
            key: 'estimate',
            header: t('inquiry.estimate'),
            align: 'end',
            cell: ({ estimatedTotalTetri }) => (
              <span className="type-figure font-normal">
                {estimatedTotalTetri > 0 ? formatPrice(estimatedTotalTetri) : '—'}
              </span>
            ),
          },
          {
            key: 'createdAt',
            header: t('admin.dashboard.waiting'),
            cell: ({ createdAt }) => (
              <span className="type-figure font-normal">{formatDateTime(createdAt, lang)}</span>
            ),
          },
          {
            key: 'status',
            header: t('admin.field.status'),
            cell: ({ status }) => <WorkStatus name="status" value={status} />,
          },
        ]}
      />
    </Panel>
  );
}
