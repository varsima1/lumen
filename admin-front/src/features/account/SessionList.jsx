import { MonitorIcon, SmartphoneIcon } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { ErrorState } from '@lumen/ui/components/ErrorState';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { api } from '@lumen/shared-utils/api';
import { formatDateTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { useAdminMutation } from '@/features/useAdmin.js';
import { describeAgent } from './describeAgent.js';

/** Open sessions of one account. `path` is where a single session is closed. */
export function SessionList({ query, path, canRevoke = true }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const { data, isError, refetch } = useQuery(query);
  const revoke = useAdminMutation((id) => api.remove(`${path}/${id}`), {
    success: t('admin.session.closed'),
  });
  if (isError) return <ErrorState onRetry={refetch} />;
  if (!data) return <Skeleton className="h-32" />;
  if (!data.length) return <p className="text-muted-foreground">{t('admin.session.none')}</p>;
  return (
    <ul>
      {data.map((session) => {
        const { name, isMobile } = describeAgent(session.userAgent);
        const DeviceIcon = isMobile ? SmartphoneIcon : MonitorIcon;
        const device = name || t('admin.session.unknown');
        return (
          <li
            key={session._id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border py-3 last:border-0"
          >
            <DeviceIcon className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
            <div className="min-w-0 grow basis-48">
              <p className="font-medium">{device}</p>
              <p className="text-sm text-muted-foreground">
                {[
                  session.ip,
                  t('admin.session.lastSeen', {
                    time: formatDateTime(session.lastSeenAt ?? session.createdAt, lang),
                  }),
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
            {session.current ? (
              <span className="text-sm font-medium text-success">{t('admin.session.current')}</span>
            ) : (
              canRevoke && (
                <Button
                  variant="outline"
                  aria-label={`${t('admin.session.close')}: ${device}`}
                  busy={revoke.isPending && revoke.variables === session._id}
                  onClick={() => revoke.mutate(session._id)}
                >
                  {t('admin.session.close')}
                </Button>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
}
