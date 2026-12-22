import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Button } from './button.jsx';
import { Modal } from './Modal.jsx';

/** Asks before an action. With `danger`, focus starts on "Cancel". */
export function ConfirmDialog({
  open,
  title,
  text,
  action,
  cancel,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      role="alertdialog"
      described={Boolean(text)}
      footer={
        <>
          <Button variant="outline" onClick={onCancel} data-autofocus={danger || undefined}>
            {cancel ?? t('common.cancel')}
          </Button>
          <Button
            variant={danger ? 'destructive' : 'default'}
            busy={busy}
            onClick={onConfirm}
            data-autofocus={!danger || undefined}
          >
            {action ?? t(danger ? 'common.delete' : 'common.confirm')}
          </Button>
        </>
      }
    >
      {text && <Dialog.Description>{text}</Dialog.Description>}
    </Modal>
  );
}
