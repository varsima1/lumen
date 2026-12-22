import { ArchiveIcon, CopyIcon, ExternalLinkIcon, Trash2Icon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { SampleBadge } from '@lumen/ui/components/Badge';
import { Button } from '@lumen/ui/components/button';
import { RowActions } from '@lumen/ui/components/RowActions';
import { formatDateTime } from '@lumen/shared-utils/format';
import { useSite } from '@/contexts/SiteContext.jsx';
import { ScreenHeading } from '@/features/layout/ScreenHeading.jsx';
import { useRemoval } from '@/features/removal/useRemoval.jsx';
import { hasArchive } from '@/features/resources/index.js';
import { WorkStatus } from '@/features/table/WorkStatus.jsx';
import { useCan } from '@/features/useAdmin.js';
import { publicRecordUrl } from '@/lib/publicSite.js';

/** Name of a record with its state, related lists and the actions that concern it as a whole. */
export function EditHeading({ resource, config, record, title }) {
  const { t } = useTranslation();
  const { lang } = useSite();
  const can = useCan();
  const navigate = useNavigate();
  const removal = useRemoval(resource, { onRemoved: () => navigate(`/${resource}`) });
  if (!record?._id) return <ScreenHeading title={title} />;
  const canWrite = can(`${config.permission}:write`);
  const removeAction = hasArchive(resource) ? 'archive' : 'delete';
  const isPublic = config.publicPath && record.status === 'published';
  return (
    <>
      <ScreenHeading title={title} className="mb-3">
        {isPublic && (
          <Button variant="outline" href={publicRecordUrl(config.publicPath, record, lang)} target="_blank">
            <ExternalLinkIcon aria-hidden />
            {t('admin.action.view')}
          </Button>
        )}
        {canWrite && (!config.noCreate || !config.noDelete) && (
          <RowActions
            name={title}
            items={[
              !config.noCreate && {
                label: t('admin.action.duplicate'),
                icon: CopyIcon,
                to: `/${resource}/new?from=${record._id}`,
              },
              !config.noDelete && {
                label: t(`admin.action.${removeAction}`),
                icon: removeAction === 'delete' ? Trash2Icon : ArchiveIcon,
                danger: true,
                onSelect: () => removal.ask(removeAction, { id: record._id, name: title }),
              },
            ]}
          />
        )}
      </ScreenHeading>
      <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.9375rem] text-muted-foreground">
        {['published', 'draft'].includes(record.status) && (
          <WorkStatus name="publishStatus" value={record.status} className="text-foreground" />
        )}
        {record.isSample && <SampleBadge />}
        {record.updatedAt && (
          <span>
            {t('admin.field.updatedAt')}: {formatDateTime(record.updatedAt, lang)}
          </span>
        )}
        {config.links
          ?.filter(({ permission }) => can(permission))
          .map(({ to, label }) => (
            <Link
              key={label}
              to={to(record)}
              className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4"
            >
              {t(label)}
            </Link>
          ))}
      </div>
      {removal.dialog}
    </>
  );
}
