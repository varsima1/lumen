import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@lumen/ui/components/skeleton';
import { formatDateTime } from '@lumen/shared-utils/format';
import { Panel } from '@/components/Panel.jsx';
import { useSite } from '@/contexts/SiteContext.jsx';
import { historyQuery } from '@/features/adminQueries.js';
import { useCan } from '@/features/useAdmin.js';

const SHOWN = 12;

/** Who changed this record, when and which fields, from the audit log. */
export function History({ resource, record, label }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const allowed = useCan()('audit:read');
  const { data, isError } = useQuery({
    ...historyQuery(resource, record._id, label),
    enabled: allowed,
  });
  if (!allowed || isError) return null;
  return (
    <Panel title={t('admin.form.history')}>
      {!data && <Skeleton className="h-20" />}
      {data?.length === 0 && <p className="text-muted-foreground">{t('admin.form.noHistory')}</p>}
      <ol>
        {data?.slice(0, SHOWN).map((entry) => (
          <li
            key={entry._id}
            className="grid gap-x-6 border-b border-border py-2.5 last:border-0 @md:grid-cols-[11rem_minmax(0,1fr)]"
          >
            <time dateTime={entry.createdAt} className="type-figure text-sm text-muted-foreground">
              {formatDateTime(entry.createdAt, lang)}
            </time>
            <p>
              <span className="font-medium">{t(`admin.auditAction.${entry.action}`)}</span>, {entry.userName}
              {entry.changes?.length > 0 && (
                <span className="block text-sm text-muted-foreground">
                  {entry.changes
                    .map((field) => t(`admin.field.${field}`, { defaultValue: field }))
                    .join(', ')}
                </span>
              )}
            </p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
