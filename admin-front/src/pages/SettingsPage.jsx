import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminSettingsQuery } from '@/features/adminQueries.js';
import { Panel } from '@/components/Panel.jsx';
import { AdminForm } from '@/features/form/AdminForm.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { SETTINGS_SECTIONS } from '@/features/resources/settings.js';
import { useAdminMutation, useCan } from '@/features/useAdmin.js';
import { Button } from '@lumen/ui/components/button';
import { StatusBadge } from '@lumen/ui/components/Badge';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { api } from '@lumen/shared-utils/api';

/** Services that depend on credentials kept in environment variables. */
function Integrations({ integrations, analyticsId }) {
  const { t } = useTranslation();
  const states = {
    smtp: integrations.smtp ? 'configured' : 'notConfigured',
    storage: integrations.storage === 's3' ? 'storageS3' : 'storageLocal',
    analytics: analyticsId ? 'configured' : 'notConfigured',
  };
  return (
    <Panel title={t('admin.settings.integrations')} text={t('admin.settings.integrationsText')}>
      <ul>
        {Object.entries(states).map(([key, state]) => (
          <li
            key={key}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-2.5 last:border-0"
          >
            <span>
              <span className="font-medium">{t(`admin.integration.${key}`)}</span>
              <span className="block text-sm text-muted-foreground">{t(`admin.integrationText.${key}`)}</span>
            </span>
            <StatusBadge tone={state === 'notConfigured' ? 'neutral' : 'ok'}>
              {t(`admin.settings.${state}`)}
            </StatusBadge>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const { data, isError, refetch } = useQuery(adminSettingsQuery());
  const save = useAdminMutation((values) => api.patch('/admin/settings', values), {
    success: t('common.saved'),
  });
  return (
    <>
      <ScreenHeading title={t('admin.screen.settings')} />
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : !data ? (
        <Skeleton className="h-96" />
      ) : (
        <AdminForm
          sections={SETTINGS_SECTIONS}
          record={data.settings}
          readOnly={!can('settings:write')}
          after={
            <Integrations integrations={data.integrations} analyticsId={data.settings.seo?.analyticsId} />
          }
          onSave={(values, { showErrors }) =>
            save.mutate(values, { onError: (error) => showErrors(error.fields) })
          }
          actions={({ isDirty }) => (
            <Button type="submit" busy={save.isPending} disabled={!isDirty}>
              {t('common.save')}
            </Button>
          )}
        />
      )}
    </>
  );
}
