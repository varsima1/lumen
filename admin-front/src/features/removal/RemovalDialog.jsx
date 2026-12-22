import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { TextField } from '@lumen/ui/components/Field';
import { Modal } from '@lumen/ui/components/Modal';
import { consequencesOf } from './consequences.js';

const SHOWN_NAMES = 5;

function RemovalForm({ request, resource, busy, onConfirm, onClose }) {
  const { t } = useTranslation();
  const id = useId();
  const [typed, setTyped] = useState('');
  const { action, names } = request;
  const isDelete = action === 'delete';
  const word = t('admin.confirm.word');
  // Several records at once cannot be deleted by a single careless click.
  const mustType = isDelete && names.length > 1;
  const ready = !mustType || typed.trim().toLowerCase() === word.toLowerCase();
  const more = names.length - SHOWN_NAMES;
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title={t(`admin.confirm.${action}Title`, { count: names.length })}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form={id}
            variant={isDelete ? 'destructive' : 'dark'}
            busy={busy}
            disabled={!ready}
          >
            {t(`admin.action.${action}`)}
          </Button>
        </>
      }
    >
      <form
        id={id}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (ready) onConfirm();
        }}
        className="space-y-4"
      >
        <ul className="font-medium">
          {names.slice(0, SHOWN_NAMES).map((name, index) => (
            <li key={index}>{name}</li>
          ))}
          {more > 0 && <li>{t('admin.confirm.andMore', { count: more })}</li>}
        </ul>
        <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
          {consequencesOf(resource, action).map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        {mustType && (
          <TextField
            label={t('admin.confirm.typeWord', { word })}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
          />
        )}
      </form>
    </Modal>
  );
}

/** Asks before archiving or deleting. `request` is `{ action, names }` or null. */
export const RemovalDialog = ({ request, ...props }) =>
  request && <RemovalForm request={request} {...props} />;
