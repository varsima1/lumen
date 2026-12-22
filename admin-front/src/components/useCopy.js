import { useTranslation } from 'react-i18next';
import { useToast } from '@lumen/ui/components/Toast';

/** Copies a text and says whether it worked: browsers refuse without permission or HTTPS. */
export function useCopy() {
  const { t } = useTranslation();
  const toast = useToast();
  return async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t('admin.toast.copied'));
    } catch {
      toast.error(t('admin.toast.copyFailed'));
    }
  };
}
