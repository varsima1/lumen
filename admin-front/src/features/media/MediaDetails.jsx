import { useTranslation } from 'react-i18next';
import { api } from '@lumen/shared-utils/api';
import { FileButton } from '@/components/FileButton.jsx';
import { useCopy } from '@/components/useCopy.js';
import { AdminForm } from '@/features/form/AdminForm.jsx';
import { MediaThumb } from '@/features/media/MediaThumb.jsx';
import { Button } from '@lumen/ui/components/button';
import { Modal } from '@lumen/ui/components/Modal';
import { useConfirm } from '@lumen/ui/contexts/Confirm';
import { useAdminMutation, useCan, useRecordActions } from '@/features/useAdmin.js';

const SECTIONS = [
  {
    title: 'mediaDetails',
    fields: [
      { name: 'alt', type: 'localized', hint: 'alt', wide: true },
      { name: 'filename', type: 'text', required: true },
      { name: 'folder', type: 'text' },
    ],
  },
];

function FileActions({ media, onClose }) {
  const { t } = useTranslation();
  const copy = useCopy();
  const confirm = useConfirm();
  const { destroy } = useRecordActions('media');
  const replace = useAdminMutation(
    (file) => {
      const body = new FormData();
      body.append('file', file);
      return api.post(`/admin/media/${media._id}/replace`, body);
    },
    { success: t('admin.media.replaced'), onSuccess: onClose },
  );
  async function remove() {
    if (
      await confirm({
        danger: true,
        title: t('admin.confirm.deleteTitle', { count: 1 }),
        text: t('admin.confirm.deleteOne', { name: media.filename }),
        action: t('admin.action.delete'),
      })
    )
      destroy.mutate(media._id, { onSuccess: onClose });
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => copy(new URL(media.url, window.location.origin).href)}>
        {t('admin.media.copyUrl')}
      </Button>
      <FileButton
        accept={media.kind === 'image' ? 'image/*' : 'application/pdf'}
        busy={replace.isPending}
        onFiles={([file]) => replace.mutate(file)}
      >
        {t('admin.media.replace')}
      </FileButton>
      <Button variant="ghost" className="text-danger" busy={destroy.isPending} onClick={remove}>
        {t('admin.action.delete')}
      </Button>
    </div>
  );
}

export function MediaDetails({ media, onClose }) {
  const { t } = useTranslation();
  const canWrite = useCan()('media:write');
  const save = useAdminMutation((data) => api.patch(`/admin/media/${media._id}`, data), {
    success: t('common.saved'),
    onSuccess: onClose,
  });
  return (
    <Modal open={Boolean(media)} onClose={onClose} title={media?.filename ?? ''} size="lg">
      {media && (
        <div className="space-y-5">
          <MediaThumb media={media} className="h-64 w-full" />
          <p className="text-sm text-muted-foreground">
            {media.width && `${media.width} × ${media.height}, `}
            {Math.ceil(media.size / 1024)} KB
          </p>
          {canWrite && <FileActions media={media} onClose={onClose} />}
            <AdminForm
              plain
              sections={SECTIONS}
              record={media}
              readOnly={!canWrite}
              onSave={(data, { showErrors }) =>
                save.mutate(data, { onError: (error) => showErrors(error.fields) })
              }
              actions={({ isDirty }) => (
                <Button type="submit" busy={save.isPending} disabled={!isDirty}>
                  {t('common.save')}
                </Button>
              )}
            />
        </div>
      )}
    </Modal>
  );
}
