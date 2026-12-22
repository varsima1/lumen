import { FileQuestionIcon } from 'lucide-react';
import { Button } from '@lumen/ui/components/button';
import { EmptyState } from '@lumen/ui/components/EmptyState';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="py-10">
      <EmptyState icon={FileQuestionIcon} title={t('notFound.title')}>
        <Button to="/">{t('admin.screen.dashboard')}</Button>
      </EmptyState>
    </div>
  );
}
