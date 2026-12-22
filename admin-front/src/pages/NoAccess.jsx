import { Lock } from 'lucide-react';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { useTranslation } from 'react-i18next';

export default function NoAccess() {
  const { t } = useTranslation();
  return (
    <div className="py-10">
      <EmptyState icon={Lock} title={t('admin.noAccess.title')} text={t('admin.noAccess.text')} />
    </div>
  );
}
