import { useTranslation } from 'react-i18next';
import { api } from '@lumen/shared-utils/api';
import { useToast } from '@lumen/ui/components/Toast';
import { useAdminMutation } from '@/features/useAdmin.js';

const MAX_FILES = 20;

/** Uploads files and names the ones the server refused. Resolves to the stored records. */
export function useUpload(folder = '') {
  const { t } = useTranslation();
  const toast = useToast();
  return useAdminMutation(async (files) => {
    const body = new FormData();
    body.append('folder', folder);
    files.slice(0, MAX_FILES).forEach((file) => body.append('files', file));
    const { data, failed } = await api.raw('/admin/media/upload', { method: 'POST', body });
    failed.forEach(({ filename, code }) => toast.error(`${filename}: ${t(`errors.${code}`)}`));
    if (data.length) toast.success(t('admin.media.uploaded'));
    return data;
  });
}
