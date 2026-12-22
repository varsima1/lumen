import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeOffIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { RowActions } from '@lumen/ui/components/RowActions';
import { useSite } from '@/contexts/SiteContext.jsx';
import { recordLabel } from '@/features/references.js';
import { hasArchive } from '@/features/resources/index.js';
import { useRecordActions } from '@/features/useAdmin.js';
import { openTab } from '@/lib/openTab.js';
import { publicRecordUrl } from '@/lib/publicSite.js';

const isPublishable = (config) => config.bulk?.some(({ enum: name }) => name === 'publishStatus');

/** Everything that can be done with one row, limited to what the role and the resource allow. */
export function RecordMenu({ resource, config, record, archived, canWrite, onRemove }) {
  const { t } = useTranslation();
  const { pick, lang } = useSite();
  const { change, restore } = useRecordActions(resource);
  const name = recordLabel(resource, record, pick);
  const published = record.status === 'published';
  const live = !archived && canWrite;
  const removal = archived || !hasArchive(resource) ? 'delete' : 'archive';
  return (
    <RowActions
      name={name}
      items={[
        !archived && {
          label: t(canWrite ? 'admin.action.edit' : 'common.open'),
          icon: PencilIcon,
          to: `/${resource}/${record._id}`,
        },
        !archived &&
          published &&
          config.publicPath && {
            label: t('admin.action.view'),
            icon: ExternalLinkIcon,
            onSelect: () => openTab(publicRecordUrl(config.publicPath, record, lang)),
          },
        live &&
          isPublishable(config) &&
          !config.drafts && {
            label: t(published ? 'admin.action.unpublish' : 'admin.action.publish'),
            icon: published ? EyeOffIcon : SendIcon,
            onSelect: () =>
              change.mutate({ id: record._id, data: { status: published ? 'draft' : 'published' } }),
          },
        live &&
          !config.noCreate && {
            label: t('admin.action.duplicate'),
            icon: CopyIcon,
            to: `/${resource}/new?from=${record._id}`,
          },
        canWrite &&
          archived && {
            label: t('admin.action.restore'),
            icon: ArchiveRestoreIcon,
            onSelect: () => restore.mutate(record._id),
          },
        canWrite &&
          !config.noDelete && {
            label: t(`admin.action.${removal}`),
            icon: removal === 'delete' ? Trash2Icon : ArchiveIcon,
            danger: true,
            onSelect: () => onRemove(removal, { id: record._id, name }),
          },
      ]}
    />
  );
}
