import { CircleAlertIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './button.jsx';
import { EmptyState } from './EmptyState.jsx';

/** Failed loading, announced at once. `onRetry` adds a button. */
export function ErrorState({ title, text, onRetry, className }) {
  const { t } = useTranslation();
  return (
    <div role="alert">
      <EmptyState
        icon={CircleAlertIcon}
        title={title ?? t('states.errorTitle')}
        text={text ?? t('states.errorText')}
        className={className}
      >
        {onRetry && (
          <Button variant="outline" onClick={() => onRetry()}>
            {t('common.retry')}
          </Button>
        )}
      </EmptyState>
    </div>
  );
}
