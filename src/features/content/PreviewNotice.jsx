import { EyeIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Stays in view, so a draft is never mistaken for the published page. */
export function PreviewNotice() {
  const { t } = useTranslation();
  return (
    <p
      role="status"
      className="fixed inset-x-4 bottom-4 z-40 mx-auto flex w-fit items-center gap-3 rounded-md bg-night px-5 py-3 text-sm font-medium text-white shadow-float ring-1 ring-night-line"
    >
      <EyeIcon className="size-4.5 shrink-0" aria-hidden />
      {t('common.preview')}
    </p>
  );
}
