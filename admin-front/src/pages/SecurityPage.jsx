import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { Panel } from '@/components/Panel.jsx';
import { securityQuery } from '@/features/adminQueries.js';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { PolicyForm } from '@/features/security/PolicyForm.jsx';
import { SecurityEvents } from '@/features/security/SecurityEvents.jsx';
import { useCan } from '@/features/useAdmin.js';

export default function SecurityPage() {
  const { t } = useTranslation();
  const canWrite = useCan()('users:write');
  const { data, isError, refetch } = useQuery(securityQuery());
  return (
    <>
      <ScreenHeading title={t('admin.screen.security')} text={t('admin.security.text')} />
      <div className="grid items-start gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]">
        <Panel title={t('admin.security.policy')}>
          {isError ? (
            <ErrorState onRetry={refetch} />
          ) : data ? (
            <PolicyForm policy={data} canWrite={canWrite} />
          ) : (
            <Skeleton className="h-72" />
          )}
        </Panel>
        <Panel title={t('admin.security.events')} text={t('admin.security.eventsText')}>
          <SecurityEvents />
        </Panel>
      </div>
    </>
  );
}
