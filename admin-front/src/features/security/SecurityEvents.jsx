import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@lumen/ui/components/Badge';
import { DataTable } from '@lumen/ui/components/DataTable';
import { FacetedFilter } from '@lumen/ui/components/FacetedFilter';
import { Pagination } from '@lumen/ui/components/Pagination';
import { formatDateTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { describeAgent } from '@/features/account/describeAgent.js';
import { securityEventsQuery } from '@/features/adminQueries.js';

const PAGE_SIZE = 25;
/** What each event says about the safety of an account. */
const EVENTS = {
  login: 'neutral',
  logout: 'neutral',
  password_accepted: 'neutral',
  login_failed: 'bad',
  mfa_failed: 'bad',
  mfa_enabled: 'ok',
  mfa_disabled: 'warn',
  mfa_reset: 'warn',
  recovery_code_used: 'warn',
  recovery_codes_created: 'neutral',
  password_changed: 'neutral',
  password_reset: 'neutral',
  password_reset_requested: 'neutral',
  reset_link_created: 'warn',
  sessions_revoked: 'neutral',
  policy_updated: 'warn',
};

function useColumns() {
  const { t } = useTranslation();
  const { lang } = useSite();
  return [
    {
      key: 'action',
      header: t('admin.field.action'),
      primary: true,
      cell: ({ action }) => (
        <StatusBadge tone={EVENTS[action]}>
          {t(`admin.securityEvent.${action}`, { defaultValue: action })}
        </StatusBadge>
      ),
    },
    {
      key: 'account',
      header: t('admin.security.account'),
      className: 'break-all',
      cell: ({ label, userName }) => label || userName || '—',
    },
    {
      key: 'device',
      header: t('admin.security.device'),
      cell: ({ ip, userAgent }) => (
        <>
          {describeAgent(userAgent).name || '—'}
          <span className="type-figure block text-sm font-normal text-muted-foreground">{ip}</span>
        </>
      ),
    },
    {
      key: 'createdAt',
      header: t('admin.security.time'),
      cell: ({ createdAt }) => (
        <time dateTime={createdAt} className="type-figure font-normal">
          {formatDateTime(createdAt, lang)}
        </time>
      ),
    },
  ];
}

export function SecurityEvents() {
  const { t } = useTranslation();
  const [params, setParams] = useState({ page: 1, limit: PAGE_SIZE });
  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
    ...securityEventsQuery(params),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <FacetedFilter
        label={t('admin.field.action')}
        className="mb-4"
        multiple={false}
        value={params.action ? [params.action] : []}
        onChange={([action]) => setParams({ ...params, page: 1, action })}
        options={Object.keys(EVENTS).map((value) => ({
          value,
          label: t(`admin.securityEvent.${value}`),
        }))}
      />
      <DataTable
        caption={t('admin.security.events')}
        columns={useColumns()}
        density="compact"
        rows={data?.data ?? []}
        loading={isPending}
        busy={isPlaceholderData}
        error={isError}
        onRetry={refetch}
      />
      {data && (
        <Pagination
          className="mt-3"
          page={data.meta.page}
          pages={data.meta.pages}
          total={data.meta.total}
          limit={PAGE_SIZE}
          onPage={(page) => setParams({ ...params, page })}
        />
      )}
    </>
  );
}
